import { useState } from 'react';
import { AreaChart, Area, PieChart, Pie, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid, Legend } from 'recharts';
import Sidebar from '../components/Sidebar';
import '../styles/sentiment.css';

function Sentiment() {
  const [selectedBrand, setSelectedBrand] = useState('All Brands');
  const [dateRange, setDateRange] = useState('30d');
  const [sourceFilter, setSourceFilter] = useState('All');
  const [selectedReview, setSelectedReview] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Mock Data
  const sentimentDistribution = [
    { name: 'Positive', value: 65, color: '#22c55e' },
    { name: 'Neutral', value: 20, color: '#9ca3af' },
    { name: 'Negative', value: 15, color: '#ef4444' }
  ];

  const polarityData = [
    { date: 'Oct 01', score: 0.2 },
    { date: 'Oct 05', score: 0.4 },
    { date: 'Oct 10', score: 0.1 },
    { date: 'Oct 15', score: -0.3 },
    { date: 'Oct 20', score: 0.5 },
    { date: 'Oct 25', score: 0.6 },
    { date: 'Oct 30', score: 0.3 }
  ];

  const allReviews = [
    { id: 1, source: 'YouTube', date: '2023-10-30', text: 'The camera quality is absolutely amazing on this new model.', sentiment: 'positive', confidence: 95 },
    { id: 2, source: 'Reddit', date: '2023-10-29', text: 'Battery life is subpar compared to the previous generation.', sentiment: 'negative', confidence: 88 },
    { id: 3, source: 'News', date: '2023-10-28', text: 'Company announces new lineup for the holiday season.', sentiment: 'neutral', confidence: 92 },
    { id: 4, source: 'YouTube', date: '2023-10-28', text: 'Display is vibrant, but the software feels a bit sluggish sometimes. Mostly good though.', sentiment: 'positive', confidence: 75 },
    { id: 5, source: 'Reddit', date: '2023-10-27', text: 'Overpriced for what it offers. I regret buying this.', sentiment: 'negative', confidence: 98 },
  ];

  const brands = ['All Brands', 'Nike', 'Adidas', 'Puma', 'Apple', 'Samsung'];
  const sources = ['All', 'YouTube', 'Reddit', 'News'];

  // Filtering
  const filteredReviews = allReviews.filter(review => {
    const matchesSource = sourceFilter === 'All' || review.source === sourceFilter;
    const matchesSearch = review.text.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSource && matchesSearch;
  });

  return (
    <div className="dashboard-layout">
      <Sidebar />

      <main className="dashboard-main sentiment-main">
        {/* Filters Bar */}
        <div className="filters-bar">
          <div className="source-toggles">
            {sources.map(source => (
              <button 
                key={source} 
                className={`toggle-btn ${sourceFilter === source ? 'active' : ''}`}
                onClick={() => setSourceFilter(source)}
              >
                {source}
              </button>
            ))}
          </div>

          <div className="header-controls">
             <select
                className="brand-selector"
                value={selectedBrand}
                onChange={(e) => setSelectedBrand(e.target.value)}
              >
                {brands.map((brand) => (
                  <option key={brand} value={brand}>{brand}</option>
                ))}
              </select>

              <div className="date-range">
                {['7d', '30d', '90d'].map((range) => (
                  <button
                    key={range}
                    className={`range-btn ${dateRange === range ? 'active' : ''}`}
                    onClick={() => setDateRange(range)}
                  >
                    {range}
                  </button>
                ))}
              </div>
          </div>
        </div>

        {/* Charts Row */}
        <div className="charts-row">
          <div className="chart-card pie-chart-card">
            <h3>Sentiment Distribution</h3>
             <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={sentimentDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                    label={({percent}) => `${(percent * 100).toFixed(0)}%`}
                  >
                    {sentimentDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ background: '#0e1420', border: '1px solid rgba(255,255,255,0.1)' }}/>
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
          </div>

          <div className="chart-card area-chart-card">
            <h3>Polarity Score Timeline</h3>
            <ResponsiveContainer width="100%" height={250}>
              <AreaChart data={polarityData}>
                <defs>
                  <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                <XAxis dataKey="date" stroke="rgba(255,255,255,0.4)" />
                <YAxis stroke="rgba(255,255,255,0.4)" domain={[-1, 1]} />
                <Tooltip contentStyle={{ background: '#0e1420', border: '1px solid rgba(255,255,255,0.1)' }} />
                {/* Zero line */}
                <Area type="monotone" dataKey="score" stroke="#4f46e5" fillOpacity={1} fill="url(#colorScore)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Reviews Table Row */}
        <div className="reviews-section">
          <div className="reviews-header">
            <h3>Recent Reviews</h3>
            <input 
              type="text" 
              placeholder="Search reviews..." 
              className="search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          
          <div className="table-container">
            <table className="reviews-table">
              <thead>
                <tr>
                  <th>Source</th>
                  <th>Date</th>
                  <th>Review Text</th>
                  <th>Sentiment</th>
                  <th>Confidence</th>
                </tr>
              </thead>
              <tbody>
                {filteredReviews.map(review => (
                  <tr key={review.id} onClick={() => setSelectedReview(review)}>
                    <td><span className="source-badge">{review.source}</span></td>
                    <td>{review.date}</td>
                    <td className="text-truncate">{review.text}</td>
                    <td>
                      <span className={`sentiment-badge badge-${review.sentiment}`}>
                        {review.sentiment}
                      </span>
                    </td>
                    <td>{review.confidence}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
            
            {filteredReviews.length === 0 && (
              <div className="no-results">No reviews found matching criteria.</div>
            )}
            
            {/* Pagination Mock */}
            <div className="pagination">
              <button className="page-btn">Previous</button>
              <span className="page-info">Page 1 of 5</span>
              <button className="page-btn">Next</button>
            </div>
          </div>
        </div>

      </main>

      {/* Slide-over Panel for Review Details */}
      {selectedReview && (
        <div className="slide-over-overlay" onClick={() => setSelectedReview(null)}>
          <div className="slide-over-panel" onClick={e => e.stopPropagation()}>
            <div className="panel-header">
              <h3>Review Details</h3>
              <button className="close-btn" onClick={() => setSelectedReview(null)}>×</button>
            </div>
            <div className="panel-content">
              <div className="detail-group">
                <label>Source</label>
                <p>{selectedReview.source}</p>
              </div>
              <div className="detail-group">
                <label>Date</label>
                <p>{selectedReview.date}</p>
              </div>
              <div className="detail-group">
                <label>Sentiment</label>
                <p className={`sentiment-badge badge-${selectedReview.sentiment}`}>
                   {selectedReview.sentiment} ({selectedReview.confidence}%)
                </p>
              </div>
              <div className="detail-group full-width">
                <label>Full Text</label>
                <p className="full-text">{selectedReview.text}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Sentiment;
