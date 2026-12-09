import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import TopNav from '../components/TopNav';
import '../styles/dashboard.css';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

function Dashboard() {
  const [selectedBrand, setSelectedBrand] = useState('');
  const [activeBrandId, setActiveBrandId] = useState(null);
  const [dateRange, setDateRange] = useState('30d');
  const [chartSource, setChartSource] = useState('All');

  const [sentimentData, setSentimentData] = useState([]);
  const [emotionData, setEmotionData] = useState([]);
  const [recentAlerts, setRecentAlerts] = useState([]);
  const [metrics, setMetrics] = useState({
    totalReviews: 0,
    alertCount: 0,
    positivePct: 0,
    neutralPct: 0,
    negativePct: 0,
  });
  const [workerProgress, setWorkerProgress] = useState({ total: 0, processed: 0, pending: 0, percent: 0, eta: '' });
  const [isAnalysisOnly, setIsAnalysisOnly] = useState(false);
  const [actionNotice, setActionNotice] = useState('');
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
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        setSelectedBrand(data.name || 'Your Brand');
        setActiveBrandId(data.id);
      })
      .catch((err) => console.error('Error fetching primary brand:', err));
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    if (!activeBrandId || !token) return;

    fetch(`${API_BASE_URL}/brands/${activeBrandId}/dashboard_metrics?date_range=${encodeURIComponent(dateRange)}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        setSentimentData(data.sentimentData || []);

        const colorMap = {
          Happy: '#22c55e',
          Angry: '#ef4444',
          Sad: '#3b82f6',
          Fear: '#a855f7',
          Surprise: '#f59e0b',
        };
        if (data.emotionData) {
          setEmotionData(data.emotionData.map((e) => ({ ...e, fill: colorMap[e.name] || e.fill })));
        }

        const total = data.totalReviews || 0;
        let pos = 0;
        let neu = 0;
        let neg = 0;
        if (data.sentimentData && data.sentimentData.length > 0) {
          const sumPos = data.sentimentData.reduce((acc, d) => acc + (d.positive || 0), 0);
          const sumNeu = data.sentimentData.reduce((acc, d) => acc + (d.neutral || 0), 0);
          const sumNeg = data.sentimentData.reduce((acc, d) => acc + (d.negative || 0), 0);
          const totSent = sumPos + sumNeu + sumNeg;
          if (totSent > 0) {
            pos = Math.round((sumPos / totSent) * 100);
            neg = Math.round((sumNeg / totSent) * 100);
            neu = Math.max(0, 100 - pos - neg);
          }
        }
        setMetrics({
          totalReviews: total,
          alertCount: data.alertCount || 0,
          positivePct: pos,
          neutralPct: neu,
          negativePct: neg,
        });
      })
      .catch((err) => console.error(err));

    fetch(`${API_BASE_URL}/brands/${activeBrandId}/alerts`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setRecentAlerts(
            data
              .map((d) => ({
                id: d.id,
                title: d.title,
                date: d.date,
                time: d.date.split(' ')[1] || '00:00',
                badge: d.severity,
                resolved: d.resolved,
              }))
              .slice(0, 5)
          );
        }
      })
      .catch((err) => console.error(err));
  }, [activeBrandId, dateRange, refreshKey]);

  const handleTestModel = async () => {
    if (!testInput.trim()) return;
    const token = localStorage.getItem('auth_token');
    setIsTesting(true);
    setTestResult(null);
    const aspects = testAspects
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    try {
      const response = await fetch(`${API_BASE_URL}/brands/playground/test`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text: testInput, aspects }),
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
    setActionNotice('');
    try {
      const response = await fetch(`${API_BASE_URL}/brands/${activeBrandId}/process`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      if (!response.ok) throw new Error();
      setActionNotice('Analysis queued for background processing.');
      setRefreshKey((prev) => prev + 1);
    } catch {
      setActionNotice('Could not queue analysis right now.');
    } finally {
      setIsAnalysisOnly(false);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    if (!activeBrandId || !token) return;

    const fetchProgress = () => {
      fetch(`${API_BASE_URL}/brands/${activeBrandId}/worker_progress`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((res) => res.json())
        .then((data) => {
          if (data.pending === 0 && lastProcessed.current === 0) return;

          let etaText = '';
          if (data.pending > 0 && data.processed > 0) {
            const elapsedSec = (Date.now() - startTime.current) / 1000;
            const rowsPerSec = data.processed / elapsedSec;
            const etaSec = data.pending / rowsPerSec;
            etaText = etaSec > 60 ? `~${Math.ceil(etaSec / 60)}m left` : `~${Math.ceil(etaSec)}s left`;
          }

          setWorkerProgress({ ...data, eta: etaText });

          if (data.processed > lastProcessed.current || (lastProcessed.current > 0 && data.pending === 0)) {
            setRefreshKey((prev) => prev + 1);
          }
          lastProcessed.current = data.processed;
        })
        .catch(() => {});
    };

    fetchProgress();
    const interval = setInterval(fetchProgress, 3000);
    return () => clearInterval(interval);
  }, [activeBrandId]);

  const topEmotion =
    emotionData.length > 0
      ? [...emotionData].sort((a, b) => b.value - a.value)[0].name
      : 'Balanced';

  const headerBadges = [
    { label: 'Positive', value: `${metrics.positivePct}%`, tone: 'pos' },
    { label: 'Mentions', value: metrics.totalReviews.toLocaleString(), tone: 'amber' },
    {
      label: 'Alerts',
      value: metrics.alertCount,
      tone: metrics.alertCount > 0 ? 'neg' : '',
    },
  ];

  const headerControls = (
    <>
      <select
        className="pill-select"
        value={dateRange}
        onChange={(e) => setDateRange(e.target.value)}
        aria-label="Date range"
      >
        <option value="30d">Last 30 days</option>
        <option value="90d">Last 90 days</option>
      </select>
      <button
        type="button"
        className="pill-btn primary"
        onClick={handleRunAnalysisOnly}
        disabled={isAnalysisOnly || !activeBrandId}
      >
        {isAnalysisOnly ? 'Queueing...' : 'Analyze Data'}
      </button>
    </>
  );

  return (
    <div className="dashboard-layout">
      <TopNav
        brandName={selectedBrand}
        badges={headerBadges}
        rightControls={headerControls}
      />

      <main className="dashboard-main">
        <div className="dash-container">
          {actionNotice && (
            <div className="dash-notice-bar">{actionNotice}</div>
          )}

          {workerProgress.pending > 0 && (() => {
            const pct = Math.max(0, Math.min(100, Number(workerProgress.percent) || 0));
            const radius = 8;
            const circumference = 2 * Math.PI * radius;
            const dashOffset = circumference - (pct / 100) * circumference;

            return (
              <div className="worker-telemetry-bar" role="status" aria-live="polite">
                <div className="telemetry-left">
                  <svg className="telemetry-ring" width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
                    <circle
                      cx="11"
                      cy="11"
                      r={radius}
                      fill="none"
                      stroke="#2a2a2e"
                      strokeWidth="2.2"
                    />
                    <circle
                      cx="11"
                      cy="11"
                      r={radius}
                      fill="none"
                      stroke="var(--color-primary)"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      strokeDashoffset={dashOffset}
                      transform="rotate(-90 11 11)"
                      style={{ transition: 'stroke-dashoffset 0.5s ease' }}
                    />
                  </svg>
                  <div className="telemetry-copy">
                    <span className="telemetry-title">Updating sentiment index</span>
                    <span className="telemetry-sub">
                      {workerProgress.processed.toLocaleString()}
                      {workerProgress.total ? ` / ${workerProgress.total.toLocaleString()}` : ''} mentions analyzed
                    </span>
                  </div>
                </div>

                <div className="telemetry-metrics">
                  <div className="telemetry-cell">
                    <span className="telemetry-key">Queued</span>
                    <span className="telemetry-val">{workerProgress.pending.toLocaleString()}</span>
                  </div>
                  {workerProgress.eta && (
                    <div className="telemetry-cell">
                      <span className="telemetry-key">Est. time</span>
                      <span className="telemetry-val">{workerProgress.eta.replace(/^~/, '')}</span>
                    </div>
                  )}
                  <div className="telemetry-cell telemetry-pct">
                    <span className="telemetry-val">{pct}%</span>
                  </div>
                </div>

                <div className="telemetry-trace" aria-hidden="true">
                  <div className="telemetry-trace-fill" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })()}

          {/* ── TOP 3-CARD ROW (Mirroring Reference Hierarchy) ── */}
          <div className="dash-top-cards">
            {/* Card 1: Overall Sentiment Ratio + Summary */}
            <div className="dash-card">
              <div className="card-kicker-row">
                <span className="card-kicker">Brand Sentiment Health</span>
                <span className="card-meta">{dateRange === '90d' ? '90d window' : '30d window'}</span>
              </div>

              <div className="health-big-row">
                <h2>{metrics.positivePct}%</h2>
                <span className="metric-badge positive">Positive</span>
                <span className="metric-badge negative">{metrics.negativePct}% Neg</span>
              </div>

              <p className="card-sub-copy">
                Share of positive mentions across all connected sources
              </p>

              {/* Segmented Horizontal Distribution Bar */}
              <div className="health-split-bar" aria-label="Sentiment ratio">
                <div className="split-seg pos" style={{ width: `${metrics.positivePct}%` }} />
                <div className="split-seg neu" style={{ width: `${metrics.neutralPct}%` }} />
                <div className="split-seg neg" style={{ width: `${metrics.negativePct}%` }} />
              </div>

              <div className="health-sub-stats">
                <div>
                  <span>Total Mentions</span>
                  <strong>{metrics.totalReviews.toLocaleString()}</strong>
                </div>
                <div>
                  <span>Neutral</span>
                  <strong>{metrics.neutralPct}%</strong>
                </div>
                <div>
                  <span>Active Alerts</span>
                  <strong>{metrics.alertCount}</strong>
                </div>
              </div>
            </div>

            {/* Card 2: Sentiment Timeline Trend */}
            <div className="dash-card">
              <div className="card-kicker-row">
                <span className="card-kicker">Sentiment Timeline</span>
                <div className="chart-tabs">
                  {['All', 'YouTube', 'Reddit'].map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      className={`chart-tab ${chartSource === tab ? 'active' : ''}`}
                      onClick={() => setChartSource(tab)}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ flex: 1, minHeight: 190 }}>
                <ResponsiveContainer width="100%" height={200}>
                  <AreaChart data={sentimentData} margin={{ top: 10, right: 6, left: -24, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorPos" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4ade80" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#4ade80" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="colorNeg" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f87171" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#f87171" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="colorNeu" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.1)" vertical={false} />
                    <XAxis dataKey="date" stroke="rgba(255,255,255,0.3)" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis stroke="rgba(255,255,255,0.3)" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        background: '#222225',
                        border: '1px solid #333336',
                        borderRadius: '10px',
                      }}
                    />
                    <Area type="monotone" dataKey="positive" stroke="#4ade80" strokeWidth={2.2} fillOpacity={1} fill="url(#colorPos)" />
                    <Area type="monotone" dataKey="negative" stroke="#f87171" strokeWidth={2.2} fillOpacity={1} fill="url(#colorNeg)" />
                    <Area type="monotone" dataKey="neutral" stroke="#f59e0b" strokeWidth={2} fillOpacity={1} fill="url(#colorNeu)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Card 3: Emotion Breakdown */}
            <div className="dash-card">
              <div className="card-kicker-row">
                <span className="card-kicker">Emotion Breakdown</span>
                <span className="card-meta">Lead: {topEmotion}</span>
              </div>

              <div style={{ flex: 1, minHeight: 190 }}>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={emotionData} margin={{ top: 10, right: 6, left: -24, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.1)" vertical={false} />
                    <XAxis dataKey="name" stroke="rgba(255,255,255,0.3)" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis stroke="rgba(255,255,255,0.3)" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        background: '#222225',
                        border: '1px solid #333336',
                        borderRadius: '10px',
                      }}
                      cursor={{ fill: 'rgba(255, 255, 255, 0.04)' }}
                    />
                    <Bar dataKey="value" radius={[5, 5, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* ── BOTTOM FULL-WIDTH ROW: Alerts Overview + Quick Model Tester ── */}
          <div className="dash-bottom-grid">
            <div className="dash-card overview-table-card">
              <div className="activity-header">
                <h3>Recent Alerts Overview</h3>
                <Link to="/alerts" className="dash-view-all">
                  View all →
                </Link>
              </div>

              {recentAlerts.length === 0 ? (
                <p style={{ color: 'var(--color-muted)', fontSize: '0.88rem', padding: '24px 0' }}>
                  No active alerts detected across your monitored streams.
                </p>
              ) : (
                <div className="overview-table-wrap">
                  <table className="overview-table">
                    <thead>
                      <tr>
                        <th>Alert</th>
                        <th>Type</th>
                        <th>Severity</th>
                        <th>Status</th>
                        <th>Time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentAlerts.map((al) => (
                        <tr key={al.id}>
                          <td className="ov-title">{al.title}</td>
                          <td className="ov-muted">Sentiment Spike</td>
                          <td>
                            <span className={`activity-status status-${al.badge.toLowerCase()}`}>
                              {al.badge}
                            </span>
                          </td>
                          <td className="ov-muted">{al.resolved ? 'Resolved' : 'Open'}</td>
                          <td className="ov-muted">{al.time}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="dash-card playground-card">
              <div className="activity-header">
                <h3>Quick Sentence Check</h3>
              </div>
              <div className="dash-pg-form">
                <textarea
                  value={testInput}
                  onChange={(e) => setTestInput(e.target.value)}
                  placeholder="Type a sentence to test sentiment & aspects..."
                  className="dash-pg-textarea"
                />
                <div className="dash-pg-row">
                  <input
                    value={testAspects}
                    onChange={(e) => setTestAspects(e.target.value)}
                    placeholder="Aspects (e.g. battery, price)"
                    className="dash-pg-input"
                  />
                  <button
                    type="button"
                    onClick={handleTestModel}
                    disabled={isTesting || !testInput.trim()}
                    className="pill-btn primary"
                  >
                    {isTesting ? 'Analyzing...' : 'Analyze'}
                  </button>
                </div>

                {testResult && (
                  <div className="dash-pg-result">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                      <span className={`pg-res-badge ${testResult.sentiment.label}`}>
                        {testResult.sentiment.label} ({Math.round(testResult.sentiment.confidence * 100)}%)
                      </span>
                      {testResult.sarcasm && (
                        <span
                          style={{
                            fontSize: '0.7rem',
                            fontWeight: 600,
                            padding: '2px 8px',
                            borderRadius: '6px',
                            background: testResult.sarcasm.label === 'sarcastic' ? 'rgba(251, 146, 60, 0.14)' : '#1b1b1e',
                            color: testResult.sarcasm.label === 'sarcastic' ? '#fb923c' : 'var(--color-muted)',
                            border: `1px solid ${testResult.sarcasm.label === 'sarcastic' ? 'rgba(251, 146, 60, 0.35)' : '#2b2b30'}`,
                            textTransform: 'uppercase',
                            letterSpacing: '0.04em',
                          }}
                        >
                          {testResult.sarcasm.label === 'sarcastic' ? 'Sarcasm' : 'No Sarcasm'} ({Math.round(testResult.sarcasm.confidence * 100)}%)
                        </span>
                      )}
                    </div>
                    <p>{testResult.summary.split('\n\n')[0]}</p>
                    {testResult.aspects && testResult.aspects.length > 0 && (
                      <div className="dash-pg-aspects">
                        {testResult.aspects.map((a, i) => (
                          <span key={i} className={`dash-pg-asp ${a.sentiment_label}`}>
                            {a.aspect}: {a.sentiment_label}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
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
