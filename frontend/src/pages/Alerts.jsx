import { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import TopNav from '../components/TopNav';
import { ScrollTypewriter } from '../components/ScrollTypewriter';
import '../styles/alerts.css';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

function Alerts() {
  const [filter, setFilter] = useState('All');
  const [activeBrandId, setActiveBrandId] = useState(null);
  
  const [alerts, setAlerts] = useState([]);
  const [selectedAlert, setSelectedAlert] = useState(null);
  const [isUpdatingAlert, setIsUpdatingAlert] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    if (!token) return;

    fetch(`${API_BASE_URL}/brands/me`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
    .then(res => res.json())
    .then(data => setActiveBrandId(data.id))
    .catch(err => console.error(err));
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    if (!activeBrandId || !token) return;

    fetch(`${API_BASE_URL}/brands/${activeBrandId}/alerts`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
    .then(res => res.json())
    .then(data => {
      setAlerts(data || []);
      if(data && data.length > 0) setSelectedAlert(data[0]);
    })
    .catch(err => console.error(err));
  }, [activeBrandId]);

  const filteredAlerts = alerts.filter(alert => {
    if (filter === 'All') return true;
    if (filter === 'Unresolved') return !alert.resolved;
    if (filter === 'Resolved') return alert.resolved;
    return true;
  });

  const handleResolve = async (id) => {
    const token = localStorage.getItem('auth_token');
    if (!token || !activeBrandId || !selectedAlert) return;

    const nextResolvedState = !selectedAlert.resolved;
    setIsUpdatingAlert(true);
    try {
      const response = await fetch(
        `${API_BASE_URL}/brands/${activeBrandId}/alerts/${id}?resolved=${nextResolvedState}`,
        {
          method: 'PATCH',
          headers: { 'Authorization': `Bearer ${token}` }
        }
      );

      if (!response.ok) {
        throw new Error('Failed to update alert status');
      }

      const updatedAlerts = alerts.map((a) =>
        a.id === id ? { ...a, resolved: nextResolvedState } : a
      );
      setAlerts(updatedAlerts);
      setSelectedAlert((prev) => (prev && prev.id === id ? { ...prev, resolved: nextResolvedState } : prev));
    } catch (error) {
      console.error(error);
    } finally {
      setIsUpdatingAlert(false);
    }
  };

  return (
    <div className="dashboard-layout alerts-page-layout">
      <TopNav />

      <main className="dashboard-main alerts-main">
        <div className="alerts-container">
          
          {/* Left Panel: Alert List */}
          <div className="alerts-list-panel">
             <div className="alerts-list-header">
               <h2 style={{minHeight: '32px'}}><ScrollTypewriter text="Triggered Alerts" speed={40} /></h2>
               <div className="filter-tabs">
                 {['All', 'Unresolved', 'Resolved'].map(tab => (
                   <button 
                     key={tab}
                     className={`filter-tab ${filter === tab ? 'active' : ''}`}
                     onClick={() => setFilter(tab)}
                   >
                     {tab}
                   </button>
                 ))}
               </div>
             </div>

             <div className="alerts-list">
                {filteredAlerts.map(alert => (
                  <div 
                   key={alert.id}
                   className={`alert-nav-card ${selectedAlert && selectedAlert.id === alert.id ? 'active' : ''} ${alert.resolved ? 'resolved' : 'unresolved'}`}
                   onClick={() => setSelectedAlert(alert)}
                 >
                   <div className="alert-card-header">
                     <span className="brand-name">{alert.brand}</span>
                     <span className="alert-date">{alert.date}</span>
                   </div>
                   <h4>{alert.title}</h4>
                   <span className={`severity-badge severity-${alert.severity.toLowerCase()}`}>
                     {alert.severity}
                   </span>
                 </div>
               ))}
               {filteredAlerts.length === 0 && (
                 <div className="no-alerts">No alerts found.</div>
               )}
             </div>
          </div>

          {/* Right Panel: Alert Detail */}
          <div className="alert-detail-panel">
            {selectedAlert ? (
              <div className="detail-content">
                <div className="detail-header">
                  <div className="title-area">
                    <span className="brand-name">{selectedAlert.brand}</span>
                    <span className={`severity-badge severity-${selectedAlert.severity.toLowerCase()}`}>
                      {selectedAlert.severity} Severity
                    </span>
                    <span className="date">{selectedAlert.date}</span>
                  </div>
                  <h2>{selectedAlert.title}</h2>
                </div>

                <div className="spike-chart-box">
                  <h3 style={{minHeight: '28px'}}><ScrollTypewriter text="30-Day Sentiment Trend" speed={40} /></h3>
                  <ResponsiveContainer width="100%" height={200}>
                    <LineChart data={selectedAlert.chartData || []}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                      <XAxis dataKey="day" stroke="rgba(255,255,255,0.4)" fontSize={12} />
                      <YAxis stroke="rgba(255,255,255,0.4)" fontSize={12} domain={[0, 100]}/>
                      <Tooltip contentStyle={{ background: '#222225', border: '1px solid #333336', borderRadius: '10px' }} />
                      <Line 
                         type="monotone" 
                         dataKey="score" 
                         stroke="var(--color-primary)" 
                         strokeWidth={3}
                         dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                <div className="summary-box">
                  <h3 style={{minHeight: '28px'}}><ScrollTypewriter text="Situation Summary" speed={40} /></h3>
                  <p>{selectedAlert.summary}</p>
                </div>

                <div className="ai-suggestion-box">
                  <h3 style={{minHeight: '28px'}}><ScrollTypewriter text="✨ AI Suggested Response" speed={40} /></h3>
                  <ul>
                    {selectedAlert.suggestions.map((suggestion, idx) => (
                      <li key={idx}>{suggestion}</li>
                    ))}
                  </ul>
                </div>

                <div className="action-footer">
                  <button 
                    className={`resolve-btn ${selectedAlert.resolved ? 'is-resolved' : ''}`}
                    onClick={() => handleResolve(selectedAlert.id)}
                    disabled={isUpdatingAlert}
                  >
                    {isUpdatingAlert
                      ? 'Updating...'
                      : selectedAlert.resolved
                        ? 'Mark as Unresolved'
                        : 'Mark as Resolved ✓'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="empty-detail">
                <p>Select an alert to view details</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default Alerts;
