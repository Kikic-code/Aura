import { useState, useEffect, useRef } from 'react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import Sidebar from '../components/Sidebar';
import MetricCard from '../components/MetricCard';
import '../styles/dashboard.css';

const API_BASE_URL = 'http://127.0.0.1:8000';

function Dashboard() {
  const [selectedBrand, setSelectedBrand] = useState('Loading Data...');
  const [activeBrandId, setActiveBrandId] = useState(null);
  const [dateRange, setDateRange] = useState('7d');

  // Dynamic Hooks for API
  const [sentimentData, setSentimentData] = useState([]);
  const [emotionData, setEmotionData] = useState([]);
  const [recentAlerts, setRecentAlerts] = useState([]);
  const [metrics, setMetrics] = useState({ totalReviews: 0, alertCount: 0, positiveSentiment: "0%", negativeSentiment: "0%" });
  const [workerProgress, setWorkerProgress] = useState({ total: 0, processed: 0, pending: 0, percent: 0, eta: '' });
  const [isAnalysisOnly, setIsAnalysisOnly] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const startTime = useRef(Date.now());
  const lastProcessed = useRef(0);

  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    if (!token) return;

    fetch(`${API_BASE_URL}/brands/me`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
    .then(res => res.json())
    .then(data => {
      setSelectedBrand(data.name || 'Your Brand');
      setActiveBrandId(data.id);
    })
    .catch(err => console.error("Error fetching primary brand configuration:", err));
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    if (!activeBrandId || !token) return;

    // Load trailing AI calculation metrics
    fetch(`${API_BASE_URL}/brands/${activeBrandId}/dashboard_metrics?date_range=${encodeURIComponent(dateRange)}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
    .then(res => res.json())
    .then(data => {
      setSentimentData(data.sentimentData || []);
      
      // Keep Recharts strict color mapping on dynamic fill values
      const colorMap = { 'Happy': '#22c55e', 'Angry': '#ef4444', 'Sad': '#3b82f6', 'Fear': '#a855f7', 'Surprise': '#f59e0b' };
      if (data.emotionData) {
        setEmotionData(data.emotionData.map(e => ({...e, fill: colorMap[e.name] || e.fill})));
      }
      
      const total = data.totalReviews || 0;
      let pos = 0, neg = 0;
      if (data.sentimentData && data.sentimentData.length > 0) {
        const latest = data.sentimentData[data.sentimentData.length - 1];
        const dayTot = (latest.positive || 0) + (latest.neutral || 0) + (latest.negative || 0);
        if (dayTot > 0) {
           pos = Math.round(((latest.positive || 0) / dayTot) * 100);
           neg = Math.round(((latest.negative || 0) / dayTot) * 100);
        }
      }
      setMetrics({
        totalReviews: total,
        alertCount: data.alertCount || 0,
        positiveSentiment: `${pos}%`,
        negativeSentiment: `${neg}%`
      });
    }).catch(err => console.error("Metric aggregation failed:", err));
    
    // Load top latest alerts logic
    fetch(`${API_BASE_URL}/brands/${activeBrandId}/alerts`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
    .then(res => res.json())
    .then(data => {
      if (Array.isArray(data)) {
        setRecentAlerts(data.map(d => ({
          id: d.id,
          title: d.title,
          type: 'negative',
          time: d.date,
          badge: d.severity
        })).slice(0, 3));
      }
    }).catch(err => console.error(err));
    
  }, [activeBrandId, dateRange, refreshKey]);

  const handleRunAnalysisOnly = async () => {
    const token = localStorage.getItem('auth_token');
    if (!token || !activeBrandId) return;

    setIsAnalysisOnly(true);
    try {
      const response = await fetch(`${API_BASE_URL}/brands/${activeBrandId}/process`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || 'Failed to queue analysis-only run');
      }

      const data = await response.json();
      alert(`Analysis queued. ${data.queued} unprocessed rows will be handled.`);
      setRefreshKey(prev => prev + 1);
    } catch (error) {
      console.error(error);
      alert('Failed to queue analysis-only run.');
    } finally {
      setIsAnalysisOnly(false);
    }
  };

  // Worker Progress Polling
  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    if (!activeBrandId || !token) return;

    const fetchProgress = () => {
      fetch(`${API_BASE_URL}/brands/${activeBrandId}/worker_progress`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      .then(res => res.json())
      .then(data => {
        // ETA calculation
        let etaText = '';
        if (data.pending > 0 && data.processed > 0) {
           const elapsedSec = (Date.now() - startTime.current) / 1000;
           const rowsPerSec = data.processed / elapsedSec;
           const etaSec = data.pending / rowsPerSec;
           if (etaSec > 60) {
             etaText = `⌚ ~${Math.ceil(etaSec/60)}m left`;
           } else {
             etaText = `⌚ ~${Math.ceil(etaSec)}s left`;
           }
        }

        setWorkerProgress({ ...data, eta: etaText });
        
        // Trigger dashboard data refresh if we processed a new batch or finished
        if (data.processed > lastProcessed.current || (lastProcessed.current > 0 && data.pending === 0)) {
           setRefreshKey(prev => prev + 1);
        }
        lastProcessed.current = data.processed;
      })
      .catch(err => console.error("Worker progress error:", err));
    };

    fetchProgress(); // Initial fetch
    
    // Poll every 3 seconds
    const interval = setInterval(() => {
      fetchProgress();
    }, 3000);

    return () => clearInterval(interval);
  }, [activeBrandId]);

  return (
    <div className="dashboard-layout">
      <Sidebar />
      
      <main className="dashboard-main">
        {/* Header */}
        <div className="dashboard-header">
          <div className="header-left">
            <h1>Overview</h1>
            <p>Real-time sentiment analysis dashboard</p>
          </div>

          <div className="header-controls">
            {/* Brand Selector */}
            <select
              className="brand-selector"
              value={selectedBrand}
              onChange={(e) => setSelectedBrand(e.target.value)}
            >
                <option value={selectedBrand}>
                  {selectedBrand}
                </option>
            </select>

            {/* Date Range Picker */}
            <div className="date-range">
              {['7d', '30d', '90d'].map((range) => (
                <button
                  key={range}
                  className={`range-btn ${dateRange === range ? 'active' : ''}`}
                  onClick={() => setDateRange(range)}
                >
                  {range === '7d' ? 'Last 7 days' : range === '30d' ? 'Last 30 days' : 'Last 90 days'}
                </button>
              ))}
            </div>

            <button
              className="run-analysis-btn"
              disabled={isAnalysisOnly || !activeBrandId}
              onClick={handleRunAnalysisOnly}
              style={{
                marginLeft: '16px',
                padding: '10px 18px',
                borderRadius: '12px',
                border: 'none',
                cursor: isAnalysisOnly ? 'not-allowed' : 'pointer',
                background: '#2563eb',
                color: '#fff',
                fontWeight: 600
              }}
            >
              {isAnalysisOnly ? 'Queueing Analysis...' : 'Analyze Existing Data'}
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="dashboard-content">
          
          {/* Progress Bar Widget */}
          {workerProgress.pending > 0 && (
            <div className="worker-progress-panel" style={{
              background: '#1a2235',
              padding: '20px',
              borderRadius: '12px',
              marginBottom: '24px',
              border: '1px solid rgba(255,255,255,0.1)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <h3 style={{ margin: 0, fontSize: '16px', color: '#60a5fa' }}>⚡ AI Processing in Background</h3>
                <span style={{ color: '#9ca3af', fontSize: '14px' }}>
                  ✅ {workerProgress.processed} analyzed  &nbsp;|&nbsp; ⏳ {workerProgress.pending} pending &nbsp;|&nbsp; {workerProgress.eta} ({workerProgress.percent}%)
                </span>
              </div>
              <div style={{ height: '8px', background: 'rgba(255,255,255,0.1)', borderRadius: '4px', overflow: 'hidden', marginBottom: '4px' }}>
                <div style={{
                  height: '100%',
                  width: `${workerProgress.percent}%`,
                  background: 'linear-gradient(90deg, #3b82f6, #60a5fa)',
                  transition: 'width 0.5s ease-in-out',
                  boxShadow: '0 0 10px rgba(59,130,246,0.5)'
                }} />
              </div>
            </div>
          )}

          {/* Metrics Row */}
          <div className="metrics-grid">
            <MetricCard
              title="Total Reviews"
              value={metrics.totalReviews.toString()}
              change={0}
              icon="📝"
              color="blue"
            />
            <MetricCard
              title="Positive Sentiment"
              value={metrics.positiveSentiment}
              change={0}
              icon="😊"
              color="green"
            />
            <MetricCard
              title="Negative Sentiment"
              value={metrics.negativeSentiment}
              change={0}
              icon="😠"
              color="red"
            />
            <MetricCard
              title="Active Alerts"
              value={metrics.alertCount.toString()}
              change={0}
              icon="🚨"
              color="orange"
            />
          </div>

          {/* Charts Row */}
          <div className="charts-grid">
            {/* Sentiment Timeline */}
            <div className="chart-card">
              <div className="chart-header">
                <h3>Sentiment Timeline</h3>
                <span className="chart-legend">
                  <span className="legend-item green">Positive</span>
                  <span className="legend-item gray">Neutral</span>
                  <span className="legend-item red">Negative</span>
                </span>
              </div>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={sentimentData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                  <XAxis dataKey="date" stroke="rgba(255,255,255,0.4)" />
                  <YAxis stroke="rgba(255,255,255,0.4)" />
                  <Tooltip
                    contentStyle={{
                      background: '#0e1420',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '8px',
                    }}
                  />
                  <Line type="monotone" dataKey="positive" stroke="#22c55e" strokeWidth={2} />
                  <Line type="monotone" dataKey="neutral" stroke="#6b7280" strokeWidth={2} />
                  <Line type="monotone" dataKey="negative" stroke="#ef4444" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Emotion Breakdown */}
            <div className="chart-card">
              <div className="chart-header">
                <h3>Emotion Breakdown</h3>
              </div>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart layout="vertical" data={emotionData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                  <XAxis type="number" stroke="rgba(255,255,255,0.4)" />
                  <YAxis dataKey="name" type="category" stroke="rgba(255,255,255,0.4)" width={80} />
                  <Tooltip
                    contentStyle={{
                      background: '#0e1420',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '8px',
                    }}
                  />
                  <Bar dataKey="value" fill="#4f46e5" radius={[0, 8, 8, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Recent Alerts */}
          <div className="alerts-section">
            <div className="alerts-header">
              <h3>Recent Alerts</h3>
              <a href="/alerts" className="view-all-link">View All →</a>
            </div>
            <div className="alerts-grid">
              {recentAlerts.map((alert) => (
                <div key={alert.id} className={`alert-card alert-${alert.type}`}>
                  <div className="alert-content">
                    <h4>{alert.title}</h4>
                    <p>{alert.time}</p>
                  </div>
                  <span className={`alert-badge badge-${alert.badge.toLowerCase()}`}>
                    {alert.badge}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default Dashboard;
