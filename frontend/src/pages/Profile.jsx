import { useState, useEffect } from 'react';
import { ShieldCheck, Sparkles } from 'lucide-react';
import TopNav from '../components/TopNav';
import '../styles/profile.css';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

function getDisplayName(user) {
  if (user?.name && user.name.trim()) return user.name.trim();
  const email = user?.email;
  if (!email || typeof email !== 'string' || !email.includes('@')) return 'Workspace Member';
  const local = email.split('@')[0].trim();
  const tokens = local
    .split(/[._-]+/)
    .map((part) => part.replace(/\d+/g, '').trim())
    .filter(Boolean);
  if (tokens.length === 0) return 'Workspace Member';
  const primary = tokens[0].length === 1 && tokens[1] ? tokens[1] : tokens[0];
  return primary.charAt(0).toUpperCase() + primary.slice(1).toLowerCase();
}

function getInitials(name) {
  const parts = String(name || 'A').trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return parts[0]?.slice(0, 2).toUpperCase() || 'AU';
}

function formatTag(value) {
  return `#${String(value || '')
    .trim()
    .replace(/^#+/, '')
    .replace(/\s+/g, '-')}`;
}

function Profile() {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || '{}');
    } catch {
      return {};
    }
  });
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [brandId, setBrandId] = useState(null);
  const [brandMeta, setBrandMeta] = useState({
    aspects: [],
    dataSources: {},
  });
  const [formData, setFormData] = useState({
    company: '',
    industry: '',
    role: localStorage.getItem('role') || '',
  });
  const [savedFormData, setSavedFormData] = useState({
    company: '',
    industry: '',
    role: localStorage.getItem('role') || '',
  });
  const [stats, setStats] = useState({
    loaded: false,
    totalReviews: null,
    brandsTracked: null,
    positivePct: null,
    alertCount: null,
  });

  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    if (!token) {
      setStats((prev) => ({ ...prev, loaded: true }));
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };

    const loadProfileData = async () => {
      try {
        const [userRes, brandRes, brandsListRes] = await Promise.allSettled([
          fetch(`${API_BASE_URL}/auth/me`, { headers }),
          fetch(`${API_BASE_URL}/brands/me`, { headers }),
          fetch(`${API_BASE_URL}/brands`, { headers }),
        ]);

        if (userRes.status === 'fulfilled' && userRes.value.ok) {
          const freshUser = await userRes.value.json();
          setUser((prev) => {
            const merged = {
              ...prev,
              ...freshUser,
              picture: freshUser.picture || prev.picture || null,
            };
            localStorage.setItem('user', JSON.stringify(merged));
            return merged;
          });
          if (freshUser.picture) {
            setAvatarFailed(false);
          }
        }

        let brandsTracked = null;
        if (brandsListRes.status === 'fulfilled' && brandsListRes.value.ok) {
          const list = await brandsListRes.value.json();
          if (Array.isArray(list)) {
            brandsTracked = list.length;
          }
        }

        let primaryBrand = null;
        if (brandRes.status === 'fulfilled' && brandRes.value.ok) {
          primaryBrand = await brandRes.value.json();
          setBrandId(primaryBrand.id);
          setBrandMeta({
            aspects: Array.isArray(primaryBrand.aspects) ? primaryBrand.aspects : [],
            dataSources: primaryBrand.data_sources || {},
          });
          const nextForm = {
            company: primaryBrand.name || '',
            industry: primaryBrand.industry || '',
            role: localStorage.getItem('role') || '',
          };
          setFormData(nextForm);
          setSavedFormData(nextForm);
          if (brandsTracked === null) brandsTracked = 1;
        }

        if (primaryBrand?.id) {
          const [dashRes, sentRes] = await Promise.allSettled([
            fetch(`${API_BASE_URL}/brands/${primaryBrand.id}/dashboard_metrics?date_range=30d`, { headers }),
            fetch(`${API_BASE_URL}/brands/${primaryBrand.id}/sentiment?page=1&page_size=1`, { headers }),
          ]);

          let alertCount = null;
          if (dashRes.status === 'fulfilled' && dashRes.value.ok) {
            const dashData = await dashRes.value.json();
            if (typeof dashData.alertCount === 'number') {
              alertCount = dashData.alertCount;
            }
          }

          let totalReviews = null;
          let positivePct = null;
          if (sentRes.status === 'fulfilled' && sentRes.value.ok) {
            const sentData = await sentRes.value.json();
            if (typeof sentData?.pagination?.totalItems === 'number') {
              totalReviews = sentData.pagination.totalItems;
            }
            if (Array.isArray(sentData?.sentimentDistribution)) {
              const dist = sentData.sentimentDistribution;
              const sum = dist.reduce((acc, item) => acc + (Number(item.value) || 0), 0);
              const posItem = dist.find((item) => String(item.name).toLowerCase() === 'positive');
              if (sum > 0 && posItem) {
                positivePct = Math.round(((Number(posItem.value) || 0) / sum) * 100);
              }
            }
          }

          setStats({
            loaded: true,
            totalReviews,
            brandsTracked,
            positivePct,
            alertCount,
          });
        } else {
          setStats({
            loaded: true,
            totalReviews: 0,
            brandsTracked: brandsTracked ?? 0,
            positivePct: null,
            alertCount: 0,
          });
        }
      } catch (err) {
        console.error('Failed to load profile details:', err);
        setStats((prev) => ({ ...prev, loaded: true }));
      }
    };

    loadProfileData();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleCancelEdit = () => {
    setFormData(savedFormData);
    setEditMode(false);
    setSaveMessage('');
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveMessage('');
    const trimmedRole = formData.role.trim();
    if (trimmedRole) {
      localStorage.setItem('role', trimmedRole);
    } else {
      localStorage.removeItem('role');
    }

    if (brandId) {
      const token = localStorage.getItem('auth_token');
      try {
        const res = await fetch(`${API_BASE_URL}/brands/${brandId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const existingData = await res.json();
          const putRes = await fetch(`${API_BASE_URL}/brands/${brandId}`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              ...existingData,
              name: formData.company.trim() || existingData.name,
              industry: formData.industry.trim() || existingData.industry,
            }),
          });
          if (!putRes.ok) {
            setSaveMessage('Failed to update workspace settings.');
            setSaving(false);
            return;
          }
        }
      } catch (err) {
        console.error('Error saving profile:', err);
        setSaveMessage('Network error while saving changes.');
        setSaving(false);
        return;
      }
    }

    const committed = {
      company: formData.company.trim(),
      industry: formData.industry.trim(),
      role: trimmedRole,
    };
    setFormData(committed);
    setSavedFormData(committed);
    setEditMode(false);
    setSaving(false);
    setSaveMessage('Changes saved.');
  };

  const displayName = getDisplayName(user);
  const activeSources = Object.entries(brandMeta.dataSources || {})
    .filter(([, enabled]) => Boolean(enabled))
    .map(([key]) => key.charAt(0).toUpperCase() + key.slice(1));

  const memberSince = user?.created_at
    ? new Date(user.created_at).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : 'Not available';

  const authLabel = user?.google_id ? 'Google OAuth' : 'Email OTP';
  const roleSubtitle = formData.role || (user?.google_id ? 'Google Workspace' : 'Brand Analyst');
  const aspectTags = brandMeta.aspects.map(formatTag).filter((t) => t.length > 1);
  const showPicture = Boolean(user?.picture) && !avatarFailed;

  return (
    <div className="profile-layout">
      <TopNav brandName={formData.company || undefined} />

      <main className="profile-main">
        <div className="profile-container">
          <header className="profile-header">
            <h1>Profile</h1>
            <p>View and manage all your profile and workspace details here.</p>
          </header>

          <div className="profile-split-grid">
            {/* Left Identity Card */}
            <section className="profile-identity-card">
              <div className="identity-heading">
                <h2>{displayName}</h2>
                <p className="identity-subtitle">{roleSubtitle}</p>
              </div>

              <div className="identity-avatar-ring">
                {showPicture ? (
                  <img
                    src={user.picture}
                    alt={displayName}
                    className="identity-avatar-img"
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarFailed(true)}
                  />
                ) : (
                  <div className="identity-avatar-monogram" aria-label={displayName}>
                    <span>{getInitials(displayName)}</span>
                  </div>
                )}
              </div>

              {user?.email && <p className="identity-email-caption">{user.email}</p>}
            </section>

            {/* Right Unified Details Card */}
            <section className="profile-details-card">
              <div className="details-card-header">
                <h3>Account &amp; workspace details</h3>
                <div className="details-header-actions">
                  {!editMode ? (
                    <button
                      type="button"
                      className="profile-action-btn"
                      onClick={() => {
                        setEditMode(true);
                        setSaveMessage('');
                      }}
                    >
                      Edit
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="profile-action-btn primary"
                        onClick={handleSave}
                        disabled={saving}
                      >
                        {saving ? 'Saving...' : 'Save'}
                      </button>
                      <button
                        type="button"
                        className="profile-action-btn"
                        onClick={handleCancelEdit}
                        disabled={saving}
                      >
                        Cancel
                      </button>
                    </>
                  )}
                </div>
              </div>

              {saveMessage && <p className="profile-save-notice">{saveMessage}</p>}

              <div className="details-grid">
                <div className="detail-item">
                  <span className="detail-label">Full Name</span>
                  <span className="detail-value">{user?.name || displayName}</span>
                </div>

                <div className="detail-item">
                  <span className="detail-label">Email Address</span>
                  <span className="detail-value">{user?.email || 'Not specified'}</span>
                </div>

                <div className="detail-item">
                  <span className="detail-label">Company Name</span>
                  {editMode ? (
                    <input
                      type="text"
                      name="company"
                      value={formData.company}
                      onChange={handleChange}
                      placeholder="Enter company name"
                      className="detail-input"
                    />
                  ) : (
                    <span className="detail-value">{formData.company || 'Not configured'}</span>
                  )}
                </div>

                <div className="detail-item">
                  <span className="detail-label">Industry</span>
                  {editMode ? (
                    <input
                      type="text"
                      name="industry"
                      value={formData.industry}
                      onChange={handleChange}
                      placeholder="Enter industry"
                      className="detail-input"
                    />
                  ) : (
                    <span className="detail-value">{formData.industry || 'Not specified'}</span>
                  )}
                </div>

                <div className="detail-item">
                  <span className="detail-label">Job Title</span>
                  {editMode ? (
                    <input
                      type="text"
                      name="role"
                      value={formData.role}
                      onChange={handleChange}
                      placeholder="e.g. Brand Manager"
                      className="detail-input"
                    />
                  ) : (
                    <span className="detail-value">{formData.role || 'Not specified'}</span>
                  )}
                </div>

                <div className="detail-item">
                  <span className="detail-label">Member Since</span>
                  <span className="detail-value">{memberSince}</span>
                </div>

                <div className="detail-item">
                  <span className="detail-label">Workspace Status</span>
                  <span className="detail-value status-active-text">
                    {activeSources.length > 0
                      ? `Monitoring ${activeSources.length} Source${activeSources.length > 1 ? 's' : ''}`
                      : brandId
                      ? 'Workspace Active'
                      : 'Awaiting Brand Setup'}
                  </span>
                </div>

                <div className="detail-item">
                  <span className="detail-label">Sign-in Method</span>
                  <span className="detail-badge">
                    <ShieldCheck size={14} />
                    <span>{authLabel}</span>
                  </span>
                </div>
              </div>

              {/* Inline Account Statistics Strip (No extra cards) */}
              <div className="details-stats-divider">
                <div className="detail-item">
                  <span className="detail-label">Total Reviews Analyzed</span>
                  <span className="detail-stat-value">
                    {!stats.loaded
                      ? '—'
                      : stats.totalReviews !== null
                      ? stats.totalReviews.toLocaleString()
                      : '—'}
                  </span>
                </div>

                <div className="detail-item">
                  <span className="detail-label">Brands Tracked</span>
                  <span className="detail-stat-value">
                    {!stats.loaded
                      ? '—'
                      : stats.brandsTracked !== null
                      ? stats.brandsTracked
                      : '—'}
                  </span>
                </div>

                <div className="detail-item">
                  <span className="detail-label">Positive Sentiment</span>
                  <span className="detail-stat-value">
                    {!stats.loaded
                      ? '—'
                      : stats.positivePct !== null
                      ? `${stats.positivePct}%`
                      : '—'}
                  </span>
                </div>

                <div className="detail-item">
                  <span className="detail-label">Active Alerts</span>
                  <span className="detail-stat-value">
                    {!stats.loaded
                      ? '—'
                      : stats.alertCount !== null
                      ? stats.alertCount
                      : '—'}
                  </span>
                </div>
              </div>

              {/* Bottom Meta Row: Active Sources + Aspect Tags (Matching Badges & Tags) */}
              <div className="details-bottom-grid">
                <div className="detail-item">
                  <span className="detail-label">Active Sources</span>
                  <span className="detail-badge subtle">
                    <Sparkles size={13} />
                    <span>{activeSources.length > 0 ? activeSources.join(', ') : 'None enabled'}</span>
                  </span>
                </div>

                <div className="detail-item">
                  <span className="detail-label">Tracked Aspects</span>
                  <span className="detail-tags">
                    {aspectTags.length > 0 ? aspectTags.join(', ') : 'No aspects configured'}
                  </span>
                </div>
              </div>

              {/* Minimal Danger Row (No extra card wrapper) */}
              <div className="details-danger-row">
                <div className="danger-copy">
                  <span className="detail-label danger-title">Delete Account</span>
                  <p>Account removal must be confirmed by a workspace administrator.</p>
                </div>
                {!confirmDelete ? (
                  <button
                    type="button"
                    className="delete-account-btn"
                    onClick={() => setConfirmDelete(true)}
                  >
                    Delete Account
                  </button>
                ) : (
                  <div className="delete-confirm-group">
                    <span className="delete-confirm-note">
                      Self-serve account deletion is not enabled on the server yet.
                    </span>
                    <button
                      type="button"
                      className="profile-action-btn"
                      onClick={() => setConfirmDelete(false)}
                    >
                      Dismiss
                    </button>
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}

export default Profile;
