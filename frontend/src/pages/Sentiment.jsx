import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { AreaChart, Area, PieChart, Pie, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid, Legend } from 'recharts';
import TopNav from '../components/TopNav';
import { ScrollTypewriter } from '../components/ScrollTypewriter';
import '../styles/sentiment.css';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

function Sentiment() {
  const [selectedBrand, setSelectedBrand] = useState('Loading...');
  const [activeBrandId, setActiveBrandId] = useState(null);
  const [sourceFilter, setSourceFilter] = useState('All');
  const [selectedReview, setSelectedReview] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, pageSize: 10, totalItems: 0, totalPages: 1 });

  // Dynamic Hooks for API
  const [sentimentDistribution, setSentimentDistribution] = useState([]);
  const [polarityData, setPolarityData] = useState([]);
  const [allReviews, setAllReviews] = useState([]);
  const [sources, setSources] = useState(['All']);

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
    .catch(err => console.error(err));
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    if (!activeBrandId || !token) return;

    const sourceParam = encodeURIComponent(sourceFilter || 'All');
    fetch(
      `${API_BASE_URL}/brands/${activeBrandId}/sentiment?source=${sourceParam}&page=${currentPage}&page_size=10`,
      {
      headers: { 'Authorization': `Bearer ${token}` }
      }
    )
    .then(res => res.json())
    .then(data => {
      setSentimentDistribution(
        (data.sentimentDistribution || []).map((item) => ({
          ...item,
          fill: item.color,
        }))
      );
      setPolarityData(data.polarityData || []);
      const reviews = (data.reviews || []).filter(
        (review, index, arr) => arr.findIndex((r) => r.id === review.id) === index
      );
      setAllReviews(reviews);
      setPagination(data.pagination || { page: 1, pageSize: 10, totalItems: 0, totalPages: 1 });

      if (Array.isArray(data.sources) && data.sources.length > 0) {
        setSources(data.sources);
      } else {
        const uniqueObj = { 'All': true };
        reviews.forEach(r => uniqueObj[r.source] = true);
        setSources(Object.keys(uniqueObj));
      }
    })
    .catch(err => console.error(err));
  }, [activeBrandId, sourceFilter, currentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [sourceFilter]);

  // Filtering
  const filteredReviews = allReviews.filter(review => {
    const matchesSource = sourceFilter === 'All' || review.source === sourceFilter;
    const matchesSearch = review.text.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSource && matchesSearch;
  });

  return (
    <div className="dashboard-layout">
      <TopNav />

      <main className="dashboard-main sentiment-main">
        {/* Compact Segmented Source Filter */}
        <div className="filters-bar">
          <div className="source-toggles" role="tablist" aria-label="Filter by source">
            {sources.map(source => {
              const isActive = sourceFilter === source;
              return (
                <button
                  key={source}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`toggle-btn ${isActive ? 'active' : ''}`}
                  onClick={() => setSourceFilter(source)}
                >
                  {isActive && (
                    <motion.span
                      layoutId="analyticsSourcePill"
                      className="toggle-pill-active"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    />
                  )}
                  <span className="toggle-btn-label">{source}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Charts Row */}
        <div className="charts-row">
          <div className="chart-card pie-chart-card">
            <h3 style={{minHeight: '28px'}}><ScrollTypewriter text="Sentiment Distribution" speed={40} /></h3>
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
                  />
                  <Tooltip contentStyle={{ background: '#222225', border: '1px solid #333336', borderRadius: '10px' }}/>
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
          </div>

          <div className="chart-card area-chart-card">
            <h3 style={{minHeight: '28px'}}><ScrollTypewriter text="Polarity Score Timeline" speed={40} /></h3>
            <ResponsiveContainer width="100%" height={250}>
              <AreaChart data={polarityData}>
                <defs>
                  <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-primary)" stopOpacity={0.65}/>
                    <stop offset="95%" stopColor="var(--color-primary)" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="date" stroke="rgba(255,255,255,0.4)" />
                <YAxis stroke="rgba(255,255,255,0.4)" domain={[-1, 1]} />
                <Tooltip contentStyle={{ background: '#222225', border: '1px solid #333336', borderRadius: '10px' }} />
                {/* Zero line */}
                <Area type="monotone" dataKey="score" stroke="var(--color-primary)" fillOpacity={1} fill="url(#colorScore)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Reviews Table Row */}
        <div className="reviews-section">
          <div className="reviews-header">
            <h3 style={{minHeight: '28px'}}><ScrollTypewriter text="Recent Reviews" speed={40} /></h3>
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
              <button
                className="page-btn"
                disabled={pagination.page <= 1}
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
              >
                Previous
              </button>
              <span className="page-info">
                Page {pagination.page} of {pagination.totalPages} ({pagination.totalItems} reviews)
              </span>
              <button
                className="page-btn"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setCurrentPage((prev) => Math.min(pagination.totalPages, prev + 1))}
              >
                Next
              </button>
            </div>
          </div>
        </div>

      </main>

      {/* Slide-over Panel for Review Details */}
      {selectedReview && (
        <div className="slide-over-overlay" onClick={() => setSelectedReview(null)}>
          <div className="slide-over-panel" onClick={e => e.stopPropagation()}>
            <div className="panel-header">
              <h3 style={{minHeight: '28px'}}><ScrollTypewriter text="Review Details" speed={40} /></h3>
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
