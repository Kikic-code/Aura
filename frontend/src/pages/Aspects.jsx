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

  const filteredReviews = allReviews.filter(r => r.aspect === selectedAspect);

  // Helper to highlight keyword
  const highlightText = (text, highlight) => {
    const parts = text.split(new RegExp(`(${highlight})`, 'gi'));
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
                contentStyle={{ background: '#0e1420', border: '1px solid rgba(255,255,255,0.1)' }}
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
             <h3>Showing reviews mentioning: <span>{selectedAspect}</span></h3>
          </div>
          <div className="reviews-list">
            {filteredReviews.length > 0 ? (
              filteredReviews.map(review => (
                <div key={review.id} className="review-snippet">
                  {highlightText(review.text, selectedAspect)}
                </div>
              ))
            ) : (
               <div className="no-reviews">No sample reviews available.</div>
            )}
          </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default Aspects;
