import { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import Sidebar from '../components/Sidebar';
import '../styles/aspects.css';

function Aspects() {
  const [selectedAspect, setSelectedAspect] = useState('Camera');

  const aspects = ['Price', 'Quality', 'Camera', 'Battery', 'Service', 'Design'];
  const brands = ['Apple', 'Samsung', 'OnePlus'];

  // Mock Heatmap Data
  const heatmapData = {
    Apple: { Price: -0.5, Quality: 0.8, Camera: 0.9, Battery: 0.2, Service: 0.7, Design: 0.9 },
    Samsung: { Price: -0.2, Quality: 0.7, Camera: 0.8, Battery: 0.6, Service: 0.5, Design: 0.7 },
    OnePlus: { Price: 0.6, Quality: 0.5, Camera: 0.4, Battery: 0.8, Service: 0.4, Design: 0.5 },
  };

  // Function to convert score [-1, 1] to a color
  const getScoreColor = (score) => {
    if (score >= 0.7) return '#166534'; // dark green
    if (score >= 0.3) return '#22c55e'; // light green
    if (score > -0.3 && score < 0.3) return '#ca8a04'; // yellow
    if (score <= -0.7) return '#991b1b'; // dark red
    return '#ef4444'; // light red
  };

  // Mock Bar Chart Data
  const aspectDistribution = [
    { aspect: 'Price', positive: 45, neutral: 20, negative: 65 },
    { aspect: 'Quality', positive: 85, neutral: 30, negative: 15 },
    { aspect: 'Camera', positive: 90, neutral: 15, negative: 10 },
    { aspect: 'Battery', positive: 60, neutral: 25, negative: 40 },
    { aspect: 'Service', positive: 50, neutral: 40, negative: 30 },
    { aspect: 'Design', positive: 80, neutral: 20, negative: 5 },
  ];

  // Mock Reviews
  const allReviews = [
    { id: 1, text: "The camera is incredible, especially in low light conditions.", aspect: "Camera" },
    { id: 2, text: "Battery drains too fast when using 5G.", aspect: "Battery" },
    { id: 3, text: "A bit too expensive for my taste, the price is not justified.", aspect: "Price" },
    { id: 4, text: "Great design and build quality. Feels premium.", aspect: "Quality" },
    { id: 5, text: "Customer service was unhelpful when I tried to return it.", aspect: "Service" },
    { id: 6, text: "Love the sleek design, it fits perfectly in my hand.", aspect: "Design" },
    { id: 7, text: "Camera lenses stick out too much, causing it to wobble on the table.", aspect: "Camera" }
  ];

  const filteredReviews = allReviews.filter(r => r.aspect === selectedAspect);

  // Helper to highlight keyword
  const highlightText = (text, highlight) => {
    const parts = text.split(new RegExp(`(${highlight})`, 'gi'));
    return parts.map((part, index) => 
      part.toLowerCase() === highlight.toLowerCase() ? 
        <mark key={index} className="highlight-mark">{part}</mark> : part
    );
  };

  return (
    <div className="dashboard-layout">
      <Sidebar />

      <main className="dashboard-main">
        <div className="dashboard-content">
          <div className="dashboard-header" style={{ padding: 0, borderBottom: 'none' }}>
            <div className="header-left">
              <h1>Aspect Analysis</h1>
              <p>Drill down into product features driving sentiment</p>
            </div>
          </div>

          {/* Heatmap Row */}
          <div className="aspect-card heatmap-card" style={{ flexShrink: 0 }}>
          <h3>Aspect Sentiment Heatmap</h3>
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
                        const score = heatmapData[brand][aspect];
                        return (
                          <td 
                            key={`${brand}-${aspect}`} 
                            style={{ backgroundColor: getScoreColor(score) }}
                            className="heatmap-cell"
                          >
                            {score > 0 ? `+${score}` : score}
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
          <h3>Aspect Detail Comparison</h3>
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
