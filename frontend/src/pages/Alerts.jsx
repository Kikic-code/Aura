import { useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceDot } from 'recharts';
import Sidebar from '../components/Sidebar';
import '../styles/alerts.css';

function Alerts() {
  const [filter, setFilter] = useState('All');
  
  // Mock Data
  const initialAlerts = [
    {
      id: 1,
      brand: 'Apple',
      title: 'Negative sentiment spike detected',
      date: '2023-10-30 14:30',
      severity: 'High',
      resolved: false,
      summary: 'Negative sentiment rose 23% in 24 hours, primarily around the aspect: Battery. Many users are reporting rapid battery drain after the latest OS update.',
      suggestions: [
        'Acknowledge the issue publicly on support channels.',
        'Provide a temporary workaround (e.g., turning off background app refresh).',
        'Expedite the release of a patch to fix the battery drain bug.'
      ],
      chartData: [
        { day: 'Oct 24', score: 85 }, { day: 'Oct 25', score: 82 },
        { day: 'Oct 26', score: 80 }, { day: 'Oct 27', score: 81 },
        { day: 'Oct 28', score: 79 }, { day: 'Oct 29', score: 78 },
        { day: 'Oct 30', score: 55 } // Anomaly
      ],
      anomalyIndex: 6
    },
    {
      id: 2,
      brand: 'Samsung',
      title: 'Increasing complaints about delivery',
      date: '2023-10-29 09:15',
      severity: 'Medium',
      resolved: false,
      summary: 'A gradual increase in negative mentions regarding delivery times for the new flagship model over the past 5 days.',
      suggestions: [
        'Investigate logistics partners in the affected regions.',
        'Update estimated delivery times on the checkout page to manage expectations.',
        'Offer small compensation (e.g., store credit) for heavily delayed orders.'
      ],
      chartData: [
        { day: 'Oct 23', score: 90 }, { day: 'Oct 24', score: 88 },
        { day: 'Oct 25', score: 85 }, { day: 'Oct 26', score: 75 },
        { day: 'Oct 27', score: 70 }, { day: 'Oct 28', score: 65 },
        { day: 'Oct 29', score: 60 } // Anomaly
      ],
      anomalyIndex: 6
    },
    {
      id: 3,
      brand: 'Nike',
      title: 'Positive mention surge (Influencer)',
      date: '2023-10-28 18:45',
      severity: 'Low',
      resolved: true,
      summary: 'A sudden burst of positive sentiment connected to a recent influencer unboxing video.',
      suggestions: [
        'Engage with the influencer\'s post to boost visibility.',
        'Feature the unboxing video on official social media channels.',
      ],
      chartData: [
         { day: 'Oct 22', score: 65 }, { day: 'Oct 23', score: 66 },
        { day: 'Oct 24', score: 65 }, { day: 'Oct 25', score: 68 },
        { day: 'Oct 26', score: 70 }, { day: 'Oct 27', score: 72 },
        { day: 'Oct 28', score: 95 } // Anomaly
      ],
      anomalyIndex: 6
    }
  ];

  const [alerts, setAlerts] = useState(initialAlerts);
  const [selectedAlert, setSelectedAlert] = useState(initialAlerts[0]);

  const filteredAlerts = alerts.filter(alert => {
    if (filter === 'All') return true;
    if (filter === 'Unresolved') return !alert.resolved;
    if (filter === 'Resolved') return alert.resolved;
    return true;
  });

  const handleResolve = (id) => {
    const updatedAlerts = alerts.map(a => 
      a.id === id ? { ...a, resolved: !a.resolved } : a
    );
    setAlerts(updatedAlerts);
    if(selectedAlert.id === id) {
      setSelectedAlert({ ...selectedAlert, resolved: !selectedAlert.resolved });
    }
  };

  return (
    <div className="dashboard-layout">
      <Sidebar />

      <main className="dashboard-main alerts-main">
        <div className="alerts-container">
          
          {/* Left Panel: Alert List */}
          <div className="alerts-list-panel">
             <div className="alerts-list-header">
               <h2>Triggered Alerts</h2>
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
                   className={`alert-nav-card ${selectedAlert.id === alert.id ? 'active' : ''} ${alert.resolved ? 'resolved' : 'unresolved'}`}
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
                  <h3>7-Day Sentiment Trend</h3>
                  <ResponsiveContainer width="100%" height={200}>
                    <LineChart data={selectedAlert.chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                      <XAxis dataKey="day" stroke="rgba(255,255,255,0.4)" fontSize={12} />
                      <YAxis stroke="rgba(255,255,255,0.4)" fontSize={12} domain={[0, 100]}/>
                      <Tooltip contentStyle={{ background: '#0e1420', border: '1px solid rgba(255,255,255,0.1)' }} />
                      <Line 
                         type="monotone" 
                         dataKey="score" 
                         stroke="#4f46e5" 
                         strokeWidth={3}
                         dot={false}
                      />
                      {/* Highlight the anomaly point */}
                      {selectedAlert.chartData[selectedAlert.anomalyIndex] && (
                        <ReferenceDot 
                          x={selectedAlert.chartData[selectedAlert.anomalyIndex].day} 
                          y={selectedAlert.chartData[selectedAlert.anomalyIndex].score} 
                          r={6} 
                          fill="#ef4444" 
                          stroke="none" 
                        />
                      )}
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                <div className="summary-box">
                  <h3>Situation Summary</h3>
                  <p>{selectedAlert.summary}</p>
                </div>

                <div className="ai-suggestion-box">
                  <h3>✨ AI Suggested Response</h3>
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
                  >
                    {selectedAlert.resolved ? 'Mark as Unresolved' : 'Mark as Resolved ✓'}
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
