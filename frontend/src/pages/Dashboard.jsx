import { useState } from 'react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import Sidebar from '../components/Sidebar';
import MetricCard from '../components/MetricCard';
import '../styles/dashboard.css';

function Dashboard() {
  const [selectedBrand, setSelectedBrand] = useState('Nike');
  const [dateRange, setDateRange] = useState('7d');

  // Mock data for charts
  const sentimentData = [
    { date: 'Mon', positive: 65, neutral: 28, negative: 7 },
    { date: 'Tue', positive: 72, neutral: 22, negative: 6 },
    { date: 'Wed', positive: 68, neutral: 25, negative: 7 },
    { date: 'Thu', positive: 75, neutral: 20, negative: 5 },
    { date: 'Fri', positive: 78, neutral: 18, negative: 4 },
    { date: 'Sat', positive: 82, neutral: 15, negative: 3 },
    { date: 'Sun', positive: 80, neutral: 16, negative: 4 },
  ];

  const emotionData = [
    { name: 'Happy', value: 35, fill: '#22c55e' },
    { name: 'Neutral', value: 28, fill: '#6b7280' },
    { name: 'Angry', value: 18, fill: '#ef4444' },
    { name: 'Sad', value: 12, fill: '#3b82f6' },
    { name: 'Surprised', value: 7, fill: '#f59e0b' },
  ];

  const recentAlerts = [
    {
      id: 1,
      title: 'Negative spike detected',
      type: 'negative',
      time: '2 hours ago',
      badge: 'High'
    },
    {
      id: 2,
      title: 'Aspect "quality" trending up',
      type: 'positive',
      time: '4 hours ago',
      badge: 'Medium'
    },
    {
      id: 3,
      title: 'Competitor mention surge',
      type: 'neutral',
      time: '6 hours ago',
      badge: 'Medium'
    },
  ];

  const brands = ['Nike', 'Adidas', 'Puma', 'Apple', 'Samsung'];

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
              {brands.map((brand) => (
                <option key={brand} value={brand}>
                  {brand}
                </option>
              ))}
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
          </div>
        </div>

        {/* Content */}
        <div className="dashboard-content">
          {/* Metrics Row */}
          <div className="metrics-grid">
            <MetricCard
              title="Total Reviews"
              value="12,483"
              change={8}
              icon="📝"
              color="blue"
            />
            <MetricCard
              title="Positive Sentiment"
              value="64%"
              change={12}
              icon="😊"
              color="green"
            />
            <MetricCard
              title="Negative Sentiment"
              value="21%"
              change={-5}
              icon="😠"
              color="red"
            />
            <MetricCard
              title="Active Alerts"
              value="3"
              change={2}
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
