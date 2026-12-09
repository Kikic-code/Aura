import { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import TopNav from '../components/TopNav';
import { ScrollTypewriter } from '../components/ScrollTypewriter';
import '../styles/aspects.css';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

function Aspects() {
  const [selectedAspect, setSelectedAspect] = useState('Loading...');
  const [activeBrandId, setActiveBrandId] = useState(null);

  const [heatmapData, setHeatmapData] = useState({});
  const [aspects, setAspects] = useState([]);
  const [brands, setBrands] = useState([]);
  const [aspectDistribution, setAspectDistribution] = useState([]);
  const [allReviews, setAllReviews] = useState([]);
  const [showAllSnippets, setShowAllSnippets] = useState(false);

  const INITIAL_SNIPPET_LIMIT = 5;

  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    if (!token) return;

    fetch(`${API_BASE_URL}/brands/me`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
    .then(res => res.json())
    .then(data => {
      setActiveBrandId(data.id);
    })
    .catch(err => console.error(err));
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    if (!activeBrandId || !token) return;

    fetch(`${API_BASE_URL}/brands/${activeBrandId}/aspects`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
    .then(res => res.json())
    .then(data => {
      const hData = data.heatmapData || {};
      setHeatmapData(hData);
      setAspectDistribution(data.aspectDistribution || []);
      setAllReviews(data.reviews || []);
      
      const parsedBrands = Object.keys(hData);
      setBrands(parsedBrands);
      
      const parsedAspects = new Set();
      Object.values(hData).forEach(bDict => Object.keys(bDict).forEach(a => parsedAspects.add(a)));
      const arr = Array.from(parsedAspects);
      setAspects(arr);
      if(arr.length > 0) setSelectedAspect(arr[0]);
    })
    .catch(err => console.error(err));
  }, [activeBrandId]);

  useEffect(() => {
    setShowAllSnippets(false);
  }, [selectedAspect]);

  const filteredReviews = allReviews.filter(r => r.aspect === selectedAspect);
  const visibleReviews = showAllSnippets
    ? filteredReviews
    : filteredReviews.slice(0, INITIAL_SNIPPET_LIMIT);

  const escapeRegExp = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  // Extract only the sentence(s) mentioning the aspect (max 2) instead of full review walls
  const extractRelevantSentences = (text, aspect) => {
    if (!text) return '';
    if (!aspect || aspect === 'Loading...') return text;
    const sentences = text.match(/[^.!?]+[.!?]*/g) || [text];
    const needle = aspect.toLowerCase();
    const matches = sentences
      .map(s => s.trim())
      .filter(s => s && s.toLowerCase().includes(needle));
    if (matches.length > 0) {
      const selected = matches.slice(0, 2).join(' ');
      return selected.length > 260 ? `${selected.slice(0, 257).trimEnd()}...` : selected;
    }
    return text.length > 220 ? `${text.slice(0, 217).trimEnd()}...` : text;
  };

  // Helper to highlight keyword safely
  const highlightText = (text, highlight) => {
    const snippet = extractRelevantSentences(text, highlight);
    if (!highlight || highlight === 'Loading...') return snippet;
    const safePattern = escapeRegExp(highlight);
    const parts = snippet.split(new RegExp(`(${safePattern})`, 'gi'));
    return parts.map((part, index) => 
      part.toLowerCase() === highlight.toLowerCase() ? 
        <mark key={index} className="highlight-mark">{part}</mark> : part
    );
  };
  
  // Function to convert score [-1, 1] to a color
  const getScoreColor = (score) => {
    if (score >= 0.7) return '#166534'; // dark green
    if (score >= 0.3) return '#22c55e'; // light green
    if (score > -0.3 && score < 0.3) return '#ca8a04'; // yellow
    if (score <= -0.7) return '#991b1b'; // dark red
    return '#ef4444'; // light red
  };

  return (
    <div className="dashboard-layout">
      <TopNav />

      <main className="dashboard-main">
        <div className="dashboard-content">
          <div className="dashboard-header" style={{ padding: 0, borderBottom: 'none' }}>
            <div className="header-left">
              <h1 style={{minHeight: '36px'}}><ScrollTypewriter text="Aspect Analysis" speed={40} /></h1>
              <p>Drill down into product features driving sentiment</p>
            </div>
          </div>

          {/* Heatmap Row */}
          <div className="aspect-card heatmap-card" style={{ flexShrink: 0 }}>
          <h3 style={{minHeight: '28px'}}><ScrollTypewriter text="Aspect Sentiment Heatmap" speed={40} /></h3>
          <div className="table-container">
            <table className="heatmap-table">
              <thead>
                <tr>
                  <th>Brand</th>
                  {aspects.map(aspect => <th key={aspect}>{aspect}</th>)}
                </tr>
              </thead>
              <tbody>
                {brands.map(brand => (
                  <tr key={brand}>
                     <td className="brand-name">{brand}</td>
                     {aspects.map(aspect => {
                        const score = heatmapData?.[brand]?.[aspect];
                        return (
                          <td 
                            key={`${brand}-${aspect}`} 
                            style={{ backgroundColor: getScoreColor(score ?? 0) }}
                            className="heatmap-cell"
                          >
                            {score === undefined ? '-' : (score > 0 ? `+${score}` : score)}
                          </td>
                        )
                     })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

          {/* Bar Chart Row */}
          <div className="aspect-card bar-chart-card" style={{ flexShrink: 0 }}>
          <h3 style={{minHeight: '28px'}}><ScrollTypewriter text="Aspect Detail Comparison" speed={40} /></h3>
          <p className="chart-subtitle">Click a bar to filter reviews below</p>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={aspectDistribution} onClick={(data) => {
               if(data && data.activePayload) {
                 setSelectedAspect(data.activePayload[0].payload.aspect);
               }
            }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
              <XAxis dataKey="aspect" stroke="rgba(255,255,255,0.4)" />
              <YAxis stroke="rgba(255,255,255,0.4)" />
              <Tooltip 
                contentStyle={{ background: '#222225', border: '1px solid #333336', borderRadius: '10px' }}
                cursor={{ fill: 'rgba(255,255,255,0.05)' }} 
              />
              <Legend />
              <Bar dataKey="positive" fill="#22c55e" name="Positive" radius={[4, 4, 0, 0]} />
              <Bar dataKey="neutral" fill="#6b7280" name="Neutral" radius={[4, 4, 0, 0]} />
              <Bar dataKey="negative" fill="#ef4444" name="Negative" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

          {/* Reviews Row */}
          <div className="aspect-card reviews-list-card" style={{ flexShrink: 0 }}>
          <div className="selected-aspect-header">
             <h3>
               Sample mentions for: <span>{selectedAspect}</span>
               {filteredReviews.length > 0 && (
                 <small className="snippet-count">
                   Showing {visibleReviews.length} of {filteredReviews.length}
                 </small>
               )}
             </h3>
          </div>
          <div className="reviews-list">
            {visibleReviews.length > 0 ? (
              visibleReviews.map(review => (
                <div key={review.id} className="review-snippet">
                  {highlightText(review.text, selectedAspect)}
                </div>
              ))
            ) : (
               <div className="no-reviews">No sample reviews available.</div>
            )}
          </div>
          {filteredReviews.length > INITIAL_SNIPPET_LIMIT && (
            <div className="snippet-toggle-row">
              <button
                type="button"
                className="snippet-toggle-btn"
                onClick={() => setShowAllSnippets((prev) => !prev)}
              >
                {showAllSnippets
                  ? 'Show fewer'
                  : `Show all ${filteredReviews.length} mentions`}
              </button>
            </div>
          )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default Aspects;
