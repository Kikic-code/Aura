import { useState, useEffect } from 'react';
import Sidebar from '../components/Sidebar';
import '../styles/profile.css';

function Profile() {
  const [user] = useState(JSON.parse(localStorage.getItem('user') || '{}'));
  const [editMode, setEditMode] = useState(false);
  const [formData, setFormData] = useState({
    name: user.name || '',
    email: user.email || '',
    company: 'Loading...',
    industry: 'Loading...',
    role: localStorage.getItem('role') || 'Not specified',
  });
  const [brandId, setBrandId] = useState(null);

  useEffect(() => {
    const fetchBrand = async () => {
      const token = localStorage.getItem('auth_token');
      const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
      if (!token) return;

      try {
        const response = await fetch(`${API_BASE_URL}/brands/me`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (response.ok) {
          const data = await response.json();
          setBrandId(data.id);
          setFormData(prev => ({
            ...prev,
            company: data.name || 'Not specified',
            industry: data.industry || 'Not specified'
          }));
        }
      } catch (e) {
        console.error('Failed to load brand data for profile');
      }
    };
    fetchBrand();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSave = async () => {
    localStorage.setItem('role', formData.role);
    
    if (brandId) {
      const token = localStorage.getItem('auth_token');
      const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
      try {
        const res = await fetch(`${API_BASE_URL}/brands/${brandId}`, {
           headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const existingData = await res.json();
          await fetch(`${API_BASE_URL}/brands/${brandId}`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
              ...existingData,
              name: formData.company,
              industry: formData.industry,
            })
          });
        }
      } catch (e) {
        console.error(e);
      }
    }
    setEditMode(false);
  };

  return (
    <div className="profile-layout">
      <Sidebar />
      
      <main className="profile-main">
        <div className="profile-container">
          {/* Header */}
          <div className="profile-header">
            <h1>Profile Settings</h1>
            <p>Manage your account information and preferences</p>
          </div>

          {/* Profile Card */}
          <div className="profile-card">
            {/* User Avatar Section */}
            <div className="profile-avatar-section">
              <img src={user.picture} alt={user.name} className="profile-avatar" />
              <div className="profile-status">
                <div className="status-indicator"></div>
                <span>Active</span>
              </div>
            </div>

            {/* User Info Section */}
            <div className="profile-info">
              <div className="info-group">
                <label>Full Name</label>
                <p className="info-value">{user.name || 'Not specified'}</p>
              </div>

              <div className="info-group">
                <label>Email Address</label>
                <p className="info-value">{user.email || 'Not specified'}</p>
              </div>

              <div className="info-group">
                <label>Account Type</label>
                <p className="info-value">Premium</p>
              </div>

              <div className="info-group">
                <label>Member Since</label>
                <p className="info-value">{user.created_at ? new Date(user.created_at).toLocaleDateString() : 'N/A'}</p>
              </div>
            </div>
          </div>

          {/* Additional Settings */}
          <div className="settings-card">
            <div className="settings-header">
              <h3>Business Information</h3>
              <button 
                className={`edit-btn ${editMode ? 'cancel' : ''}`}
                onClick={() => editMode ? setEditMode(false) : setEditMode(true)}
              >
                {editMode ? 'Cancel' : 'Edit'}
              </button>
            </div>

            <div className="settings-grid">
              <div className="setting-field">
                <label>Company Name</label>
                {editMode ? (
                  <input
                    type="text"
                    name="company"
                    value={formData.company}
                    onChange={handleChange}
                    className="setting-input"
                  />
                ) : (
                  <p className="setting-value">{formData.company}</p>
                )}
              </div>

              <div className="setting-field">
                <label>Industry</label>
                {editMode ? (
                  <input
                    type="text"
                    name="industry"
                    value={formData.industry}
                    onChange={handleChange}
                    className="setting-input"
                  />
                ) : (
                  <p className="setting-value">{formData.industry}</p>
                )}
              </div>

              <div className="setting-field">
                <label>Job Title</label>
                {editMode ? (
                  <input
                    type="text"
                    name="role"
                    value={formData.role}
                    onChange={handleChange}
                    className="setting-input"
                  />
                ) : (
                  <p className="setting-value">{formData.role}</p>
                )}
              </div>
            </div>

            {editMode && (
              <div className="settings-actions">
                <button className="save-btn" onClick={handleSave}>
                  Save Changes
                </button>
                <button className="cancel-btn" onClick={() => setEditMode(false)}>
                  Discard
                </button>
              </div>
            )}
          </div>

          {/* Account Stats */}
          <div className="stats-section">
            <h3>Account Statistics</h3>
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-value">12,483</div>
                <div className="stat-label">Total Reviews Analyzed</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">8</div>
                <div className="stat-label">Brands Tracked</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">94%</div>
                <div className="stat-label">Avg. Sentiment Score</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">24</div>
                <div className="stat-label">Active Alerts</div>
              </div>
            </div>
          </div>

          {/* Danger Zone */}
          <div className="danger-zone">
            <h3>Danger Zone</h3>
            <div className="danger-actions">
              <div className="action-description">
                <h4>Delete Account</h4>
                <p>Permanently delete your account and all associated data. This action cannot be undone.</p>
              </div>
              <button className="delete-btn">Delete Account</button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default Profile;
