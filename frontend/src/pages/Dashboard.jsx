import { useState, useEffect, useRef } from 'react';
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import TopNav from '../components/TopNav';
import { ScrollTypewriter } from '../components/ScrollTypewriter';
import '../styles/dashboard.css';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

function Dashboard() {
  const [selectedBrand, setSelectedBrand] = useState('Loading Data...');
  const [activeBrandId, setActiveBrandId] = useState(null);
  const [dateRange, setDateRange] = useState('30d');

  // Dynamic Hooks for API
  const [sentimentData, setSentimentData] = useState([]);
  const [emotionData, setEmotionData] = useState([]);
  const [recentAlerts, setRecentAlerts] = useState([]);
  const [metrics, setMetrics] = useState({ totalReviews: 0, alertCount: 0, positiveSentiment: "0%", negativeSentiment: "0%" });
  const [workerProgress, setWorkerProgress] = useState({ total: 0, processed: 0, pending: 0, percent: 0, eta: '' });
  const [isAnalysisOnly, setIsAnalysisOnly] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  // Playground States
  const [testInput, setTestInput] = useState('');
  const [testAspects, setTestAspects] = useState('');
  const [testResult, setTestResult] = useState(null);
  const [isTesting, setIsTesting] = useState(false);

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
      .catch(err => console.error("Error fetching primary brand:", err));
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    if (!activeBrandId || !token) return;

    fetch(`${API_BASE_URL}/brands/${activeBrandId}/dashboard_metrics?date_range=${encodeURIComponent(dateRange)}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        setSentimentData(data.sentimentData || []);

        const colorMap = { 'Happy': '#22c55e', 'Angry': '#ef4444', 'Sad': '#3b82f6', 'Fear': '#a855f7', 'Surprise': '#f59e0b' };
        if (data.emotionData) {
          setEmotionData(data.emotionData.map(e => ({ ...e, fill: colorMap[e.name] || e.fill })));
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
      }).catch(err => console.error(err));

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
            time: d.date.split(' ')[1] || '00:00', // Just show time for brevity
            badge: d.severity
          })).slice(0, 4)); // Show top 4
        }
      }).catch(err => console.error(err));

  }, [activeBrandId, dateRange, refreshKey]);

  const handleTestModel = async () => {
    if (!testInput.trim()) return;
    const token = localStorage.getItem('auth_token');
    setIsTesting(true);
    setTestResult(null);
    const aspects = testAspects.split(',').map(s => s.trim()).filter(Boolean);
    try {
      const response = await fetch(`${API_BASE_URL}/brands/playground/test`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ text: testInput, aspects })
      });
      if (response.ok) {
        const data = await response.json();
        setTestResult(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsTesting(false);
    }
  };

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
      if (!response.ok) throw new Error();
      alert(`Analysis queued.`);
      setRefreshKey(prev => prev + 1);
    } catch (error) {
      alert('Failed to queue analysis.');
    } finally {
      setIsAnalysisOnly(false);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    if (!activeBrandId || !token) return;

    const fetchProgress = () => {
      fetch(`${API_BASE_URL}/brands/${activeBrandId}/worker_progress`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
        .then(res => res.json())
        .then(data => {
          if (data.pending === 0 && lastProcessed.current === 0) return; // Ignore if done

          let etaText = '';
          if (data.pending > 0 && data.processed > 0) {
            const elapsedSec = (Date.now() - startTime.current) / 1000;
            const rowsPerSec = data.processed / elapsedSec;
            const etaSec = data.pending / rowsPerSec;
            etaText = etaSec > 60 ? `⌚ ~${Math.ceil(etaSec / 60)}m left` : `⌚ ~${Math.ceil(etaSec)}s left`;
          }

          setWorkerProgress({ ...data, eta: etaText });

          if (data.processed > lastProcessed.current || (lastProcessed.current > 0 && data.pending === 0)) {
            setRefreshKey(prev => prev + 1);
          }
          lastProcessed.current = data.processed;
        })
        .catch(() => { });
    };

    fetchProgress();
    const interval = setInterval(fetchProgress, 3000);

    return () => clearInterval(interval);
  }, [activeBrandId]);

  return (
    <div className="dashboard-layout">
      <TopNav />

      <main className="dashboard-main">
        {/* Progress Panel */}
        {workerProgress.pending > 0 && (
          <div className="worker-progress-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
              <h3 style={{ margin: 0, fontSize: '16px', color: '#60a5fa' }}>⚡ Processing Background Data</h3>
              <span style={{ color: '#9ca3af', fontSize: '14px' }}>
                {workerProgress.percent}% &nbsp;|&nbsp; {workerProgress.processed} done &nbsp;|&nbsp; {workerProgress.eta}
              </span>
            </div>
            <div style={{ height: '8px', background: 'rgba(14,165,233,0.1)', borderRadius: '999px', overflow: 'hidden' }}>
              <div style={{
                height: '100%',
                width: `${workerProgress.percent}%`,
                background: 'linear-gradient(90deg, #0ea5e9, #38bdf8)',
                transition: 'width 0.5s ease-in-out',
                boxShadow: '0 0 12px rgba(14,165,233,0.6)'
              }} />
            </div>
          </div>
        )}

        <div className="dashboard-grid">
          {/* LEFT COLUMN: Main Chart & Widgets */}
          <div className="dash-left">
            {/* Hero Header */}
            <div className="dash-hero-header">
              <div>
                <h1 className="dash-hero-title" style={{ minHeight: "48px" }}>
                  <ScrollTypewriter text="Sentiment Overview" speed={50} />
                </h1>
                <p className="dash-hero-subtitle" style={{ minHeight: "24px" }}>
                  <ScrollTypewriter text="Real-time analysis and insights" speed={30} />
                </p>
              </div>
              <div className="dash-controls">
                <select className="pill-select" value={dateRange} onChange={(e) => setDateRange(e.target.value)}>
                  <option value="30d">Last 30 days</option>
                  <option value="90d">Last 90 days</option>
                </select>
                <button className="pill-btn primary" onClick={handleRunAnalysisOnly} disabled={isAnalysisOnly || !activeBrandId}>
                  {isAnalysisOnly ? 'Queueing...' : 'Analyze Data'}
                </button>
              </div>
            </div>

            {/* Main Chart */}
            <div className="dash-card main-chart-card">
              <div className="chart-header">
                <h3 style={{ minHeight: "28px" }}><ScrollTypewriter text="Sentiment Timeline" speed={40} /></h3>
                <div className="chart-tabs">
                  <button className="chart-tab active">All Sources</button>
                  <button className="chart-tab">YouTube</button>
                  <button className="chart-tab">Reddit</button>
                </div>
              </div>
              <ResponsiveContainer width="100%" height={400}>
                <AreaChart data={sentimentData} margin={{ top: 20, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorPos" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4ade80" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#4ade80" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorNeg" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f87171" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#f87171" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorNeu" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#38bdf8" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(14,165,233,0.1)" vertical={false} />
                  <XAxis dataKey="date" stroke="rgba(255,255,255,0.3)" tick={{ fontSize: 12 }} tickMargin={10} axisLine={false} tickLine={false} />
                  <YAxis stroke="rgba(255,255,255,0.3)" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ background: 'rgba(6,21,41,0.9)', border: '1px solid rgba(14,165,233,0.3)', borderRadius: '12px', boxShadow: '0 8px 32px rgba(0,0,0,0.4)' }}
                    itemStyle={{ fontWeight: 600 }}
                  />
                  <Area type="monotone" dataKey="positive" stroke="#4ade80" strokeWidth={3} fillOpacity={1} fill="url(#colorPos)" activeDot={{ r: 6, strokeWidth: 0, fill: '#4ade80' }} />
                  <Area type="monotone" dataKey="negative" stroke="#f87171" strokeWidth={3} fillOpacity={1} fill="url(#colorNeg)" activeDot={{ r: 6, strokeWidth: 0, fill: '#f87171' }} />
                  <Area type="monotone" dataKey="neutral" stroke="#38bdf8" strokeWidth={3} fillOpacity={1} fill="url(#colorNeu)" activeDot={{ r: 6, strokeWidth: 0, fill: '#38bdf8' }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Bottom Widgets */}
            <div className="bottom-widgets">
              <div className="dash-card widget-card">
                <div className="chart-header">
                  <h3 style={{ minHeight: "28px" }}><ScrollTypewriter text="Emotion Breakdown" speed={40} /></h3>
                </div>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={emotionData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(14,165,233,0.1)" vertical={false} />
                    <XAxis dataKey="name" stroke="rgba(255,255,255,0.3)" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis stroke="rgba(255,255,255,0.3)" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ background: 'rgba(6,21,41,0.9)', border: '1px solid rgba(14,165,233,0.3)', borderRadius: '12px' }} cursor={{ fill: 'rgba(14,165,233,0.05)' }} />
                    <Bar dataKey="value" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="dash-card widget-card" style={{ display: 'flex', flexDirection: 'column' }}>
                <div className="chart-header">
                  <h3 style={{ minHeight: "28px" }}><ScrollTypewriter text="Model Playground" speed={40} /></h3>
                </div>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <textarea
                    value={testInput}
                    onChange={(e) => setTestInput(e.target.value)}
                    placeholder="Type a sentence to test the AI model..."
                    style={{
                      flex: 1,
                      minHeight: '70px',
                      background: 'rgba(14,165,233,0.05)',
                      border: '1px solid rgba(14,165,233,0.2)',
                      borderRadius: '12px',
                      padding: '12px',
                      color: '#fff',
                      resize: 'none',
                      fontFamily: 'var(--font-family-body)',
                      fontSize: '0.85rem'
                    }}
                  />
                  <input
                    value={testAspects}
                    onChange={(e) => setTestAspects(e.target.value)}
                    placeholder="Aspects (comma-separated, e.g. battery, camera, price)"
                    style={{
                      background: 'rgba(14,165,233,0.03)',
                      border: '1px solid rgba(14,165,233,0.15)',
                      borderRadius: '10px',
                      padding: '10px 12px',
                      color: 'rgba(255,255,255,0.7)',
                      fontFamily: 'var(--font-family-body)',
                      fontSize: '0.8rem',
                      outline: 'none'
                    }}
                  />
                  <button
                    onClick={handleTestModel}
                    disabled={isTesting || !testInput.trim()}
                    className="pill-btn primary"
                    style={{ alignSelf: 'flex-start' }}
                  >
                    {isTesting ? 'Analyzing...' : 'Test Sentence'}
                  </button>

                  {testResult && (() => {
                    const isSarcastic = testResult.sarcasm?.label === 'sarcastic' && testResult.sarcasm?.confidence >= 0.75;
                    const boxBg = isSarcastic ? 'rgba(251, 146, 60, 0.05)' : testResult.sentiment.label === 'positive' ? 'rgba(34, 197, 94, 0.05)' : testResult.sentiment.label === 'negative' ? 'rgba(248, 113, 113, 0.05)' : 'rgba(56, 189, 248, 0.05)';
                    const boxBorder = isSarcastic ? 'rgba(251, 146, 60, 0.2)' : testResult.sentiment.label === 'positive' ? 'rgba(34, 197, 94, 0.2)' : testResult.sentiment.label === 'negative' ? 'rgba(248, 113, 113, 0.2)' : 'rgba(56, 189, 248, 0.2)';
                    return (
                    <div style={{
                      marginTop: '8px',
                      padding: '12px',
                      background: boxBg,
                      border: `1px solid ${boxBorder}`,
                      borderRadius: '12px',
                      fontSize: '0.8rem',
                      color: 'var(--color-muted)'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                        <span style={{ color: testResult.sentiment.label === 'positive' ? '#4ade80' : testResult.sentiment.label === 'negative' ? '#f87171' : '#38bdf8', fontWeight: 600, textTransform: 'uppercase' }}>
                          {testResult.sentiment.label} ({Math.round(testResult.sentiment.confidence * 100)}%)
                        </span>
                        {testResult.sarcasm && (
                          <span style={{
                            fontSize: '0.7rem',
                            fontWeight: 600,
                            padding: '2px 8px',
                            borderRadius: '999px',
                            background: testResult.sarcasm.label === 'sarcastic' ? 'rgba(251, 146, 60, 0.15)' : 'rgba(148, 163, 184, 0.1)',
                            color: testResult.sarcasm.label === 'sarcastic' ? '#fb923c' : '#94a3b8',
                            border: `1px solid ${testResult.sarcasm.label === 'sarcastic' ? 'rgba(251, 146, 60, 0.3)' : 'rgba(148, 163, 184, 0.15)'}`,
                            textTransform: 'uppercase',
                            letterSpacing: '0.5px'
                          }}>
                            {testResult.sarcasm.label === 'sarcastic' ? '⚠ Sarcasm' : 'No Sarcasm'} ({Math.round(testResult.sarcasm.confidence * 100)}%)
                          </span>
                        )}
                      </div>
                      <p style={{ margin: '0 0 8px 0', color: '#fff', lineHeight: 1.4, whiteSpace: 'pre-line' }}>{testResult.summary.split('\n\n')[0]}</p>
                      {testResult.aspects && testResult.aspects.length > 0 && (
                        <div style={{ borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '8px', marginTop: '4px' }}>
                          <div style={{ fontSize: '0.75rem', color: 'var(--color-muted)', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Aspect Analysis</div>
                          {testResult.aspects.map((a, i) => (
                            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 0' }}>
                              <span style={{ color: '#fff', fontSize: '0.85rem' }}>{a.aspect.charAt(0).toUpperCase() + a.aspect.slice(1)}</span>
                              <span style={{
                                color: a.sentiment_label === 'positive' ? '#4ade80' : a.sentiment_label === 'negative' ? '#f87171' : '#9ca3af',
                                fontWeight: 600, fontSize: '0.8rem'
                              }}>
                                {a.sentiment_label} ({Math.round(Math.abs(a.sentiment_score) * 100)}%)
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    );
                  })()}
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Metrics & Alerts */}
          <div className="dash-right">
            <div className="metrics-2x2">
              <div className="metric-squircle">
                <div className="metric-header">
                  <span className="metric-title">Total Reviews</span>
                  <span className="metric-arrow">↗</span>
                </div>
                <div className="metric-value-row">
                  <h2>{metrics.totalReviews}</h2>
                </div>
                <p className="metric-subtitle">Across all sources</p>
              </div>

              <div className="metric-squircle">
                <div className="metric-header">
                  <span className="metric-title">Active Alerts</span>
                  <span className="metric-arrow">↗</span>
                </div>
                <div className="metric-value-row">
                  <h2>{metrics.alertCount}</h2>
                  {metrics.alertCount > 0 && <span className="metric-badge negative">Requires action</span>}
                </div>
                <p className="metric-subtitle">Unresolved issues</p>
              </div>

              <div className="metric-squircle">
                <div className="metric-header">
                  <span className="metric-title">Positive Rating</span>
                  <span className="metric-arrow">↗</span>
                </div>
                <div className="metric-value-row">
                  <h2>{metrics.positiveSentiment}</h2>
                  <span className="metric-badge positive">+2.4%</span>
                </div>
                <p className="metric-subtitle">vs last period</p>
              </div>

              <div className="metric-squircle">
                <div className="metric-header">
                  <span className="metric-title">Negative Rating</span>
                  <span className="metric-arrow">↘</span>
                </div>
                <div className="metric-value-row">
                  <h2>{metrics.negativeSentiment}</h2>
                  <span className="metric-badge negative">-1.2%</span>
                </div>
                <p className="metric-subtitle">vs last period</p>
              </div>
            </div>

            {/* Recent Activity / Alerts */}
            <div className="dash-card activity-card">
              <div className="activity-header">
                <h3 style={{ minHeight: "28px" }}><ScrollTypewriter text="Recent Alerts" speed={40} /></h3>
                <a href="/alerts" style={{ color: 'var(--color-primary)', fontSize: '0.85rem', textDecoration: 'none' }}>View all ↗</a>
              </div>
              <div className="activity-list">
                {recentAlerts.length === 0 ? (
                  <p style={{ color: 'var(--color-muted)', fontSize: '0.85rem', textAlign: 'center', padding: '20px' }}>No active alerts</p>
                ) : (
                  recentAlerts.map(alert => (
                    <div key={alert.id} className="activity-item">
                      <div className="activity-left">
                        <div className="activity-icon">🚨</div>
                        <div className="activity-text">
                          <h4>{alert.title}</h4>
                          <p>Source Anomaly</p>
                        </div>
                      </div>
                      <div className="activity-right">
                        <span className={`activity-status status-${alert.badge.toLowerCase()}`}>{alert.badge}</span>
                        <span className="activity-time">{alert.time}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default Dashboard;
