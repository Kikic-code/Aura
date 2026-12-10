import { useState, useEffect } from 'react';
import TopNav from '../components/TopNav';
import { ScrollTypewriter } from '../components/ScrollTypewriter';
import { X, RefreshCw } from 'lucide-react';
import '../styles/business-info.css';

const SOURCE_META = {
  youtube: { label: 'YouTube', desc: 'Video comments & creator threads' },
  reddit: { label: 'Reddit', desc: 'Subreddit discussions & community feedback' },
  news: { label: 'News', desc: 'Editorial articles & press coverage' },
  rss: { label: 'RSS Feeds', desc: 'Blogs, changelogs & forum feeds' },
};

function ChipInput({ value, onChange, placeholder }) {
  const [inputValue, setInputValue] = useState('');

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && inputValue.trim()) {
      e.preventDefault();
      if (!value.includes(inputValue.trim())) {
        onChange([...value, inputValue.trim()]);
      }
      setInputValue('');
    }
  };

  const removeChip = (chipToRemove) => {
    onChange(value.filter((chip) => chip !== chipToRemove));
  };

  return (
    <div className="info-chip-input-container">
      {value.map((chip) => (
        <span key={chip} className="info-chip">
          {chip}
          <button type="button" onClick={() => removeChip(chip)} className="info-chip-remove">
            <X size={13} />
          </button>
        </span>
      ))}
      <input
        type="text"
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={value.length === 0 ? placeholder : 'Add more...'}
        className="info-chip-text-input"
      />
    </div>
  );
}

function BusinessInfo() {
  const defaultData = {
    businessName: '',
    industry: 'Electronics',
    description: '',
    brandKeywords: [],
    aspects: [],
    competitorBrands: [],
    dataSources: {
      youtube: true,
      reddit: true,
      news: true,
      rss: false,
    },
  };

  const [formData, setFormData] = useState(defaultData);
  const [savedSnapshot, setSavedSnapshot] = useState(defaultData);
  const [editMode, setEditMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [brandId, setBrandId] = useState(null);
  const [collectingTarget, setCollectingTarget] = useState(null);
  const [selectedSources, setSelectedSources] = useState(defaultData.dataSources);
  const [statusNotice, setStatusNotice] = useState('');

  useEffect(() => {
    const fetchBrand = async () => {
      const token = localStorage.getItem('auth_token');
      const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(`${API_BASE_URL}/brands/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (response.ok) {
          const data = await response.json();
          setBrandId(data.id);
          const loaded = {
            businessName: data.name || '',
            industry: data.industry || 'Electronics',
            description: data.description || '',
            brandKeywords: data.keywords || [],
            aspects: data.aspects || [],
            competitorBrands: data.competitors || [],
            dataSources: data.data_sources || defaultData.dataSources,
          };
          setFormData(loaded);
          setSavedSnapshot(loaded);
          setSelectedSources(loaded.dataSources);
        }
      } catch (e) {
        console.error('Failed to load brand data', e);
      } finally {
        setLoading(false);
      }
    };
    fetchBrand();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSourceToggle = (sourceKey) => {
    setFormData((prev) => ({
      ...prev,
      dataSources: {
        ...prev.dataSources,
        [sourceKey]: !prev.dataSources[sourceKey],
      },
    }));
  };

  const handleSave = async () => {
    if (!brandId) return;
    setSaving(true);
    setStatusNotice('');
    const token = localStorage.getItem('auth_token');
    const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

    try {
      const response = await fetch(`${API_BASE_URL}/brands/${brandId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: formData.businessName,
          industry: formData.industry,
          description: formData.description,
          keywords: formData.brandKeywords,
          competitors: formData.competitorBrands,
          aspects: formData.aspects,
          data_sources: formData.dataSources,
        }),
      });

      if (response.ok) {
        setSavedSnapshot(formData);
        setSelectedSources(formData.dataSources);
        setEditMode(false);
        setStatusNotice('Workspace configuration updated.');
      } else {
        setStatusNotice('Failed to save configuration changes.');
      }
    } catch (e) {
      console.error(e);
      setStatusNotice('Network error while saving configuration.');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setFormData(savedSnapshot);
    setEditMode(false);
    setStatusNotice('');
  };

  const handleRunSourceToggle = (sourceKey) => {
    setSelectedSources((prev) => ({
      ...prev,
      [sourceKey]: !prev[sourceKey],
    }));
  };

  const selectedSourceKeys = ['youtube', 'reddit', 'news', 'rss'].filter((key) => selectedSources[key]);

  const handleRunCollection = async (sourcesList = null, targetKey = 'all') => {
    if (!brandId || collectingTarget) return;
    if (Array.isArray(sourcesList) && sourcesList.length === 0) {
      setStatusNotice('Select at least one data source to collect.');
      return;
    }

    setCollectingTarget(targetKey);
    setStatusNotice('');
    const token = localStorage.getItem('auth_token');
    const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

    try {
      const hasCustomSources = Array.isArray(sourcesList) && sourcesList.length > 0;
      const response = await fetch(`${API_BASE_URL}/brands/${brandId}/collect`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          ...(hasCustomSources ? { 'Content-Type': 'application/json' } : {}),
        },
        ...(hasCustomSources ? { body: JSON.stringify({ sources: sourcesList }) } : {}),
      });
      const payload = await response.json().catch(() => ({}));
      if (response.ok) {
        setStatusNotice(payload.message || 'Data collection completed.');
      } else {
        setStatusNotice(payload.detail || 'Failed to run data collection.');
      }
    } catch (e) {
      setStatusNotice('Error triggering data collection.');
    } finally {
      setCollectingTarget(null);
    }
  };

  if (loading) return null;

  return (
    <div className="dashboard-layout">
      <TopNav brandName={formData.businessName || undefined} />

      <main className="dashboard-main">
        <div className="binfo-sheet">
          {/* Open Editorial Top Bar */}
          <header className="binfo-header">
            <div className="binfo-header-copy">
              <h1 style={{ minHeight: '36px' }}>
                <ScrollTypewriter text="Business Information" speed={40} />
              </h1>
              <p>Review and configure your brand parameters, tracking taxonomy, and live streams.</p>
            </div>

            <div className="binfo-header-actions">
              {!editMode ? (
                <>
                  <button
                    type="button"
                    className="collect-btn"
                    onClick={() => handleRunCollection(null, 'all')}
                    disabled={Boolean(collectingTarget) || !brandId}
                  >
                    <RefreshCw size={14} className={collectingTarget === 'all' ? 'spin-icon' : ''} />
                    <span>{collectingTarget === 'all' ? 'Scraping Data...' : 'Run Collection Now'}</span>
                  </button>
                  <button
                    type="button"
                    className="edit-btn"
                    onClick={() => {
                      setEditMode(true);
                      setStatusNotice('');
                    }}
                  >
                    Edit Configuration
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="cancel-btn"
                    onClick={handleCancel}
                    disabled={saving}
                  >
                    Discard
                  </button>
                  <button
                    type="button"
                    className="save-btn"
                    onClick={handleSave}
                    disabled={saving}
                  >
                    {saving ? 'Saving...' : 'Save Configuration'}
                  </button>
                </>
              )}
            </div>
          </header>

          {statusNotice && (
            <div className="binfo-notice" role="status">
              {statusNotice}
            </div>
          )}

          {/* Section 01: General Details */}
          <section className="binfo-section-row">
            <aside className="binfo-section-meta">
              <span className="binfo-step-index">01</span>
              <h2>General Details</h2>
              <p>Core identity used to scope search queries and organize brand monitoring.</p>
            </aside>

            <div className="binfo-section-body">
              <div className="binfo-two-col">
                <div className="binfo-field">
                  <label>Business / Brand Name</label>
                  {editMode ? (
                    <input
                      type="text"
                      name="businessName"
                      value={formData.businessName}
                      onChange={handleChange}
                      className="binfo-input"
                      placeholder="e.g. Nike"
                    />
                  ) : (
                    <p className="binfo-plain-val">{formData.businessName || 'Not specified'}</p>
                  )}
                </div>

                <div className="binfo-field">
                  <label>Industry</label>
                  {editMode ? (
                    <select
                      name="industry"
                      value={formData.industry}
                      onChange={handleChange}
                      className="binfo-input"
                    >
                      <option value="Electronics">Electronics</option>
                      <option value="Apparel">Apparel</option>
                      <option value="Food & Beverage">Food &amp; Beverage</option>
                      <option value="SaaS">SaaS</option>
                      <option value="Other">Other</option>
                    </select>
                  ) : (
                    <p className="binfo-plain-val">{formData.industry || 'Not specified'}</p>
                  )}
                </div>
              </div>

              <div className="binfo-field">
                <label>Brief Description</label>
                {editMode ? (
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    className="binfo-input"
                    rows="3"
                    placeholder="Summarize what your brand offers..."
                  />
                ) : (
                  <p className="binfo-plain-val muted-block">
                    {formData.description || 'No description provided.'}
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* Section 02: Tracking Taxonomy */}
          <section className="binfo-section-row">
            <aside className="binfo-section-meta">
              <span className="binfo-step-index">02</span>
              <h2>Tracking Taxonomy</h2>
              <p>Keywords, product aspects, and rival brands matched across incoming mentions.</p>
            </aside>

            <div className="binfo-section-body">
              <div className="binfo-field">
                <label>Brand Keywords</label>
                {editMode ? (
                  <ChipInput
                    value={formData.brandKeywords}
                    onChange={(val) => setFormData({ ...formData, brandKeywords: val })}
                    placeholder="Add keyword and press Enter..."
                  />
                ) : (
                  <div className="binfo-capsules">
                    {formData.brandKeywords.length > 0 ? (
                      formData.brandKeywords.map((kw) => (
                        <span key={kw} className="binfo-capsule">
                          {kw}
                        </span>
                      ))
                    ) : (
                      <span className="empty-text">No keywords specified</span>
                    )}
                  </div>
                )}
              </div>

              <div className="binfo-field">
                <label>Aspects to Monitor</label>
                {editMode ? (
                  <ChipInput
                    value={formData.aspects}
                    onChange={(val) => setFormData({ ...formData, aspects: val })}
                    placeholder="Add aspect and press Enter..."
                  />
                ) : (
                  <div className="binfo-capsules">
                    {formData.aspects.length > 0 ? (
                      formData.aspects.map((asp) => (
                        <span key={asp} className="binfo-capsule">
                          {asp}
                        </span>
                      ))
                    ) : (
                      <span className="empty-text">No aspects specified</span>
                    )}
                  </div>
                )}
              </div>

              <div className="binfo-field">
                <label>Competitor Brands</label>
                {editMode ? (
                  <ChipInput
                    value={formData.competitorBrands}
                    onChange={(val) => setFormData({ ...formData, competitorBrands: val })}
                    placeholder="Add competitor and press Enter..."
                  />
                ) : (
                  <div className="binfo-capsules">
                    {formData.competitorBrands.length > 0 ? (
                      formData.competitorBrands.map((comp) => (
                        <span key={comp} className="binfo-capsule">
                          {comp}
                        </span>
                      ))
                    ) : (
                      <span className="empty-text">No competitors specified</span>
                    )}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Section 03: Data Collection Sources */}
          <section className="binfo-section-row last">
            <aside className="binfo-section-meta">
              <span className="binfo-step-index">03</span>
              <h2>Data Collection Sources</h2>
              <p>Connected public channels scraped for sentiment, emotion, and aspect signals.</p>
            </aside>

            <div className="binfo-section-body">
              <div className="binfo-source-list">
                {['youtube', 'reddit', 'news', 'rss'].map((source) => {
                  const enabled = Boolean(formData.dataSources[source]);
                  const selected = Boolean(selectedSources[source]);
                  const info = SOURCE_META[source];

                  return (
                    <div key={source} className="source-row-item">
                      <div className="source-row-left">
                        {!editMode && (
                          <input
                            type="checkbox"
                            className="source-run-checkbox"
                            checked={selected}
                            onChange={() => handleRunSourceToggle(source)}
                            aria-label={`Select ${info.label} for collection`}
                          />
                        )}
                        <div className="source-row-info">
                          <strong>{info.label}</strong>
                          <span>{info.desc}</span>
                        </div>
                      </div>

                      {editMode ? (
                        <button
                          type="button"
                          role="switch"
                          aria-checked={enabled}
                          className={`source-switch ${enabled ? 'on' : ''}`}
                          onClick={() => handleSourceToggle(source)}
                        >
                          <span className="source-switch-thumb" />
                        </button>
                      ) : (
                        <div className="source-row-actions">
                          <span className={`source-state-label ${enabled ? 'active' : 'inactive'}`}>
                            {enabled ? 'Enabled' : 'Disabled'}
                          </span>
                          <button
                            type="button"
                            className="source-run-only-btn"
                            onClick={() => handleRunCollection([source], source)}
                            disabled={Boolean(collectingTarget) || !brandId}
                          >
                            <RefreshCw size={12} className={collectingTarget === source ? 'spin-icon' : ''} />
                            <span>{collectingTarget === source ? 'Running...' : 'Run Only'}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {!editMode && (
                <div className="source-run-bar">
                  <span className="source-run-hint">
                    Test specific sources without changing your saved configuration.
                  </span>
                  <button
                    type="button"
                    className="collect-btn"
                    onClick={() => handleRunCollection(selectedSourceKeys, 'selected')}
                    disabled={Boolean(collectingTarget) || !brandId || selectedSourceKeys.length === 0}
                  >
                    <RefreshCw size={14} className={collectingTarget === 'selected' ? 'spin-icon' : ''} />
                    <span>
                      {collectingTarget === 'selected'
                        ? 'Scraping Selected...'
                        : `Run Selected (${selectedSourceKeys.length})`}
                    </span>
                  </button>
                </div>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

export default BusinessInfo;
