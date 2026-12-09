import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, X } from 'lucide-react';
import { ScrollTypewriter } from '../components/ScrollTypewriter';
import { HeroCoinStage } from '../components/HeroCoinStage';
import '../styles/onboarding.css';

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
    <div className="chip-input-container">
      {value.map(chip => (
        <span key={chip} className="chip">
          {chip}
          <button type="button" onClick={() => removeChip(chip)} className="chip-remove">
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
        className="chip-text-input"
      />
    </div>
  );
}

function Onboarding() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  
  // Verify auth before allowing onboarding setup
  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    if (!token) {
       navigate('/');
    }
  }, [navigate]);

  // Form State
  const [formData, setFormData] = useState({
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
  });

  const handleNext = () => setStep(prev => Math.min(prev + 1, 3));
  const handleBack = () => setStep(prev => Math.max(prev - 1, 1));
  
  const handleFinish = async () => {
    const token = localStorage.getItem('auth_token');
    const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

    try {
      const response = await fetch(`${API_BASE_URL}/brands`, {
        method: 'POST',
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
        navigate('/dashboard');
      } else {
        console.error("Failed to save brand data");
      }
    } catch (e) {
      console.error(e);
    }
  };

  const renderProgress = () => {
    const steps = [
      { num: 1, label: 'Business info' },
      { num: 2, label: 'Keywords' },
      { num: 3, label: 'Competitors' },
    ];
    
    return (
      <div className="onboarding-progress">
        {steps.map((s, index) => {
           let stateContent = s.num;
           let statusClass = '';
           
           if (step > s.num) {
             stateContent = <Check size={16} strokeWidth={3} />;
             statusClass = 'completed';
           } else if (step === s.num) {
             statusClass = 'active';
           } else {
             statusClass = 'pending';
           }

           return (
            <div key={s.num} className={`progress-node-wrapper ${statusClass}`}>
              <div className="progress-node">
                <div className="node-circle">{stateContent}</div>
                <div className="node-label">{s.label}</div>
              </div>
              {index < steps.length - 1 && <div className="progress-line"></div>}
            </div>
           );
        })}
      </div>
    );
  };

  const renderStep1 = () => (
    <div className="step-content animate-fade-in">
      <h2 style={{minHeight: '38px'}}><ScrollTypewriter text="Tell us about your business" speed={40} /></h2>
      <p className="step-subtitle">This helps us find relevant conversations across the web</p>
      
      <div className="form-group">
        <label>BUSINESS / BRAND NAME</label>
        <input 
          type="text" 
          placeholder="e.g. Nike, Apple, Zomato"
          value={formData.businessName}
          onChange={e => setFormData({...formData, businessName: e.target.value})}
        />
      </div>

      <div className="form-group">
        <label>INDUSTRY</label>
        <select 
          value={formData.industry}
          onChange={e => setFormData({...formData, industry: e.target.value})}
        >
           <option value="Electronics">Electronics</option>
           <option value="Apparel">Apparel</option>
           <option value="Food & Beverage">Food & Beverage</option>
           <option value="SaaS">SaaS</option>
           <option value="Other">Other</option>
        </select>
      </div>

      <div className="form-group">
        <label>BRIEF DESCRIPTION (OPTIONAL)</label>
        <textarea 
           placeholder="What does your brand sell or do?"
           value={formData.description}
           onChange={e => setFormData({...formData, description: e.target.value})}
           rows={4}
        ></textarea>
      </div>

      <div className="step-footer single-button">
        <button 
          className="btn-primary full-width" 
          onClick={handleNext}
          disabled={!formData.businessName.trim()}
        >
          Continue &rarr;
        </button>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="step-content animate-fade-in">
      <h2 style={{minHeight: '38px'}}><ScrollTypewriter text="What should we track?" speed={40} /></h2>
      <p className="step-subtitle">Add keywords people use when talking about your brand. Press Enter after each.</p>
      
      <div className="form-group">
        <label>BRAND KEYWORDS</label>
        <ChipInput 
           value={formData.brandKeywords} 
           onChange={val => setFormData({...formData, brandKeywords: val})}
           placeholder="Add keyword..."
        />
      </div>

      <div className="form-group">
        <label>ASPECTS TO MONITOR</label>
        <ChipInput 
           value={formData.aspects} 
           onChange={val => setFormData({...formData, aspects: val})}
           placeholder="Add aspect..."
        />
        <p className="helper-text">These are the product/service aspects you want sentiment tracked on</p>
      </div>

      <div className="step-footer split-buttons">
        <button className="btn-secondary" onClick={handleBack}>
          &larr; Back
        </button>
        <button 
          className="btn-primary flex-grow" 
          onClick={handleNext}
          disabled={formData.brandKeywords.length === 0}
        >
          Continue &rarr;
        </button>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="step-content animate-fade-in">
      <h2 style={{minHeight: '38px'}}><ScrollTypewriter text="Who are your competitors?" speed={40} /></h2>
      <p className="step-subtitle">We'll track their sentiment too so you can compare performance</p>
      
      <div className="form-group">
        <label>COMPETITOR BRANDS</label>
        <ChipInput 
           value={formData.competitorBrands} 
           onChange={val => setFormData({...formData, competitorBrands: val})}
           placeholder="Add competitor..."
        />
      </div>

      <div className="form-group margin-top-large">
        <label>DATA SOURCES TO COLLECT FROM</label>
        <div className="checkbox-grid">
           
           <label className="custom-checkbox-wrapper">
             <input type="checkbox" checked={formData.dataSources.youtube} onChange={e => setFormData({
               ...formData, dataSources: {...formData.dataSources, youtube: e.target.checked}
             })} />
             <span className="checkmark"><Check size={14} strokeWidth={4} /></span>
             <span className="checkbox-label">YouTube comments</span>
           </label>

           <label className="custom-checkbox-wrapper">
             <input type="checkbox" checked={formData.dataSources.reddit} onChange={e => setFormData({
               ...formData, dataSources: {...formData.dataSources, reddit: e.target.checked}
             })} />
             <span className="checkmark"><Check size={14} strokeWidth={4} /></span>
             <span className="checkbox-label">Reddit posts</span>
           </label>

           <label className="custom-checkbox-wrapper">
             <input type="checkbox" checked={formData.dataSources.news} onChange={e => setFormData({
               ...formData, dataSources: {...formData.dataSources, news: e.target.checked}
             })} />
             <span className="checkmark"><Check size={14} strokeWidth={4} /></span>
             <span className="checkbox-label">News articles</span>
           </label>

           <label className="custom-checkbox-wrapper">
             <input type="checkbox" checked={formData.dataSources.rss} onChange={e => setFormData({
               ...formData, dataSources: {...formData.dataSources, rss: e.target.checked}
             })} />
             <span className="checkmark"><Check size={14} strokeWidth={4} /></span>
             <span className="checkbox-label">Blog RSS feeds</span>
           </label>

        </div>
      </div>

      <div className="step-footer split-buttons">
        <button className="btn-secondary" onClick={handleBack}>
          &larr; Back
        </button>
        <button className="btn-primary flex-grow build-btn" onClick={handleFinish}>
          Build my dashboard &rarr;
        </button>
      </div>
    </div>
  );

  return (
    <div className="onboarding-page">
      <HeroCoinStage variant="onboarding" />
      <div className="onboarding-header-area">
         {renderProgress()}
      </div>
      <div className="onboarding-card">
         {step === 1 && renderStep1()}
         {step === 2 && renderStep2()}
         {step === 3 && renderStep3()}
      </div>
    </div>
  );
}

export default Onboarding;
