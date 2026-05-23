import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import TopNav from '../components/TopNav';
import { ScrollTypewriter } from '../components/ScrollTypewriter';
import { X } from 'lucide-react';
import '../styles/business-info.css';

// Re-use ChipInput logic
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
    onChange(value.filter(chip => chip !== chipToRemove));
  };

  return (
    <div className="info-chip-input-container">
      {value.map(chip => (
        <span key={chip} className="info-chip">
          {chip}
          <button type="button" onClick={() => removeChip(chip)} className="info-chip-remove">
            <X size={14} />
          </button>
        </span>
      ))}
      <input
        type="text"
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={value.length === 0 ? placeholder : ''}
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
      rss: false
    }
  };

  const [formData, setFormData] = useState(defaultData);
  const [editMode, setEditMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [brandId, setBrandId] = useState(null);
  const [isCollecting, setIsCollecting] = useState(false);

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
          setFormData({
            businessName: data.name || '',
            industry: data.industry || 'Electronics',
            description: data.description || '',
            brandKeywords: data.keywords || [],
            aspects: data.aspects || [],
            competitorBrands: data.competitors || [],
            dataSources: data.data_sources || defaultData.dataSources
          });
        }
      } catch (e) {
        console.error('Failed to load brand data');
      } finally {
        setLoading(false);
      }
    };
    fetchBrand();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleCheckboxChange = (e) => {
    const { name, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      dataSources: {
        ...prev.dataSources,
        [name]: checked
      }
    }));
  };

  const handleSave = async () => {
    if (!brandId) return;
    const token = localStorage.getItem('auth_token');
    const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

    try {
      const response = await fetch(`${API_BASE_URL}/brands/${brandId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: formData.businessName,
          industry: formData.industry,
          description: formData.description,
          keywords: formData.brandKeywords,
          competitors: formData.competitorBrands,
          aspects: formData.aspects,
          data_sources: formData.dataSources
        })
      });

      if (response.ok) {
        setEditMode(false);
      } else {
        console.error("Failed to save brand data");
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleCancel = () => {
    window.location.reload();
  };

  const handleRunCollection = async () => {
    if (!brandId) return;
    setIsCollecting(true);
    const token = localStorage.getItem('auth_token');
    const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

    try {
      const response = await fetch(`${API_BASE_URL}/brands/${brandId}/collect`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        alert("Data collection finished successfully! Check terminal for logs.");
      } else {
        alert("Failed to run collection.");
      }
    } catch (e) {
      alert("Error triggering collection.");
    } finally {
      setIsCollecting(false);
    }
  };

  if (loading) return null;

  return (
    <div className="dashboard-layout">
      <TopNav />
      <main className="dashboard-main">
        <div className="dashboard-content" style={{ padding: '0', paddingTop: '48px' }}>
          <div className="binfo-container">
          <div className="binfo-header">
            <div>
              <h1 style={{minHeight: '36px'}}><ScrollTypewriter text="Business Information" speed={40} /></h1>
              <p>Review and configure the base parameters for sentiment tracking.</p>
            </div>
            <button 
              className={`edit-btn ${editMode ? 'cancel' : ''}`}
              onClick={() => editMode ? handleCancel() : setEditMode(true)}
            >
              {editMode ? 'Cancel Edit' : 'Edit Configuration'}
            </button>
          </div>

          <div className="binfo-card">
            <h2 style={{minHeight: '32px'}}><ScrollTypewriter text="General Details" speed={40} /></h2>
            <div className="binfo-grid">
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
                  <p className="binfo-value">{formData.businessName || 'Not specified'}</p>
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
                    <option value="Food & Beverage">Food & Beverage</option>
                    <option value="SaaS">SaaS</option>
                    <option value="Other">Other</option>
                  </select>
                ) : (
                  <p className="binfo-value">{formData.industry || 'Not specified'}</p>
                )}
              </div>

              <div className="binfo-field full-row">
                <label>Brief Description</label>
                {editMode ? (
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    className="binfo-input"
                    rows="3"
                  />
                ) : (
                  <p className="binfo-value text-block">{formData.description || 'No description provided.'}</p>
                )}
              </div>
            </div>
          </div>

          <div className="binfo-card">
            <h2 style={{minHeight: '32px'}}><ScrollTypewriter text="Tracking Taxonomy" speed={40} /></h2>
            <div className="binfo-grid">
              
              <div className="binfo-field full-row">
                <label>Brand Keywords</label>
                {editMode ? (
                  <ChipInput 
                    value={formData.brandKeywords} 
                    onChange={val => setFormData({...formData, brandKeywords: val})}
                    placeholder="Add keyword..."
                  />
                ) : (
                  <div className="binfo-capsules">
                    {formData.brandKeywords.length > 0 
                      ? formData.brandKeywords.map(kw => <span key={kw} className="binfo-capsule">{kw}</span>)
                      : <span className="empty-text">No keywords specified</span>
                    }
                  </div>
                )}
              </div>

              <div className="binfo-field full-row">
                <label>Aspects to Monitor</label>
                {editMode ? (
                  <ChipInput 
                    value={formData.aspects} 
                    onChange={val => setFormData({...formData, aspects: val})}
                    placeholder="Add aspect..."
                  />
                ) : (
                  <div className="binfo-capsules">
                    {formData.aspects.length > 0 
                      ? formData.aspects.map(asp => <span key={asp} className="binfo-capsule">{asp}</span>)
                      : <span className="empty-text">No aspects specified</span>
                    }
                  </div>
                )}
              </div>

              <div className="binfo-field full-row">
                <label>Competitor Brands</label>
                {editMode ? (
                  <ChipInput 
                    value={formData.competitorBrands} 
                    onChange={val => setFormData({...formData, competitorBrands: val})}
                    placeholder="Add competitor..."
                  />
                ) : (
                  <div className="binfo-capsules">
                    {formData.competitorBrands.length > 0 
                      ? formData.competitorBrands.map(comp => <span key={comp} className="binfo-capsule">{comp}</span>)
                      : <span className="empty-text">No competitors specified</span>
                    }
                  </div>
                )}
              </div>

            </div>
          </div>

          <div className="binfo-card">
            <div className="collection-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2 style={{minHeight: '32px'}}><ScrollTypewriter text="Data Collection Sources" speed={40} /></h2>
              {!editMode && (
                <button 
                  className="btn-primary" 
                  onClick={handleRunCollection}
                  disabled={isCollecting}
                  style={{ padding: '0.5rem 1rem', fontSize: '0.875rem' }}
                >
                  {isCollecting ? 'Scraping Data...' : 'Run Data Collection Now'}
                </button>
              )}
            </div>
            <div className="binfo-sources-grid">
              {['youtube', 'reddit', 'news', 'rss'].map((source) => (
                <div key={source} className="source-item">
                  {editMode ? (
                    <label className="source-checkbox-label">
                      <input 
                        type="checkbox" 
                        name={source} 
                        checked={formData.dataSources[source]} 
                        onChange={handleCheckboxChange} 
                      />
                      <span>{source.toUpperCase()}</span>
                    </label>
                  ) : (
                    <div className={`source-status ${formData.dataSources[source] ? 'active' : 'inactive'}`}>
                      <span className="status-dot"></span>
                      <span>{source.toUpperCase()}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {editMode && (
            <div className="binfo-actions">
              <button className="save-btn" onClick={handleSave}>Save Configuration</button>
              <button className="cancel-btn" onClick={handleCancel}>Discard Changes</button>
            </div>
          )}

          </div>
        </div>
      </main>
    </div>
  );
}

export default BusinessInfo;
