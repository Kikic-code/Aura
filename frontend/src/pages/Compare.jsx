import { useState } from 'react';
import { 
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer 
} from 'recharts';
import Sidebar from '../components/Sidebar';
import '../styles/compare.css';

function Compare() {
  const brands = ['Apple', 'Samsung', 'Nike', 'Adidas', 'Puma', 'OnePlus'];
  const [brandA, setBrandA] = useState('Apple');
  const [brandB, setBrandB] = useState('Samsung');

  // Mock Data
  const summaryMetrics = {
    Apple: { score: 85, reviews: '12,400', emotion: 'Happy', topAspect: 'Camera' },
    Samsung: { score: 82, reviews: '15,200', emotion: 'Happy', topAspect: 'Display' },
    Nike: { score: 78, reviews: '8,900', emotion: 'Surprise', topAspect: 'Comfort' },
    Adidas: { score: 75, reviews: '9,100', emotion: 'Happy', topAspect: 'Style' },
    Puma: { score: 70, reviews: '4,500', emotion: 'Neutral', topAspect: 'Price' },
    OnePlus: { score: 80, reviews: '6,300', emotion: 'Happy', topAspect: 'Battery' },
  };

  const radarData = [
    { subject: 'Price', A: 40, B: 70, fullMark: 100 },
    { subject: 'Quality', A: 90, B: 85, fullMark: 100 },
    { subject: 'Design', A: 95, B: 80, fullMark: 100 },
    { subject: 'Service', A: 85, B: 75, fullMark: 100 },
    { subject: 'Delivery', A: 80, B: 85, fullMark: 100 },
    { subject: 'Overall', A: 85, B: 82, fullMark: 100 },
  ];

  const timelineData = [
    { date: 'Oct 01', A: 82, B: 80 },
    { date: 'Oct 05', A: 84, B: 81 },
    { date: 'Oct 10', A: 85, B: 79 },
    { date: 'Oct 15', A: 83, B: 82 },
    { date: 'Oct 20', A: 86, B: 84 },
    { date: 'Oct 25', A: 88, B: 83 },
    { date: 'Oct 30', A: 85, B: 82 },
  ];

  const aspectComparison = [
    { aspect: 'Price', scoreA: 4.2, scoreB: 7.5 },
    { aspect: 'Quality', scoreA: 9.1, scoreB: 8.4 },
    { aspect: 'Design', scoreA: 9.6, scoreB: 8.0 },
    { aspect: 'Service', scoreA: 8.7, scoreB: 7.2 },
    { aspect: 'Delivery', scoreA: 8.1, scoreB: 8.6 },
  ];

  const renderWinnerCell = (scoreA, scoreB) => {
     if (scoreA > scoreB) return <span className="winner-arrow brand-a-color">Winner: {brandA}</span>;
     if (scoreB > scoreA) return <span className="winner-arrow brand-b-color">Winner: {brandB}</span>;
     return <span className="tie">Tie</span>;
  };

  return (
    <div className="dashboard-layout">
      <Sidebar />

      <main className="dashboard-main compare-main">
        <div className="dashboard-header">
           <div className="header-left">
             <h1>Compare Brands</h1>
             <p>Head-to-head brand sentiment analysis</p>
           </div>
           
           <div className="brand-selectors">
             <div className="selector-group">
                <div className="swatch brand-a-swatch"></div>
                <select value={brandA} onChange={e => setBrandA(e.target.value)}>
                  {brands.map(b => <option key={`A-${b}`} value={b} disabled={b === brandB}>{b}</option>)}
                </select>
             </div>
             <span className="vs-badge">VS</span>
             <div className="selector-group">
                <div className="swatch brand-b-swatch"></div>
                <select value={brandB} onChange={e => setBrandB(e.target.value)}>
                  {brands.map(b => <option key={`B-${b}`} value={b} disabled={b === brandA}>{b}</option>)}
                </select>
             </div>
           </div>
        </div>

        {/* Row 1: Summary Metrics */}
        <div className="summary-comparison">
           <div className="brand-summary-card brand-a-card">
              <h2>{brandA}</h2>
              <div className="metric-grid">
                <div className="metric-box">
                   <label>Sentiment Score</label>
                   <p className="value">{summaryMetrics[brandA]?.score}</p>
                </div>
                <div className="metric-box">
                   <label>Total Reviews</label>
                   <p className="value">{summaryMetrics[brandA]?.reviews}</p>
                </div>
                <div className="metric-box">
                   <label>Top Emotion</label>
                   <p className="value">{summaryMetrics[brandA]?.emotion}</p>
                </div>
                <div className="metric-box">
                   <label>Top Aspect</label>
                   <p className="value">{summaryMetrics[brandA]?.topAspect}</p>
                </div>
              </div>
           </div>

           <div className="brand-summary-card brand-b-card">
              <h2>{brandB}</h2>
              <div className="metric-grid">
                <div className="metric-box">
                   <label>Sentiment Score</label>
                   <p className="value">{summaryMetrics[brandB]?.score}</p>
                </div>
                <div className="metric-box">
                   <label>Total Reviews</label>
                   <p className="value">{summaryMetrics[brandB]?.reviews}</p>
                </div>
                <div className="metric-box">
                   <label>Top Emotion</label>
                   <p className="value">{summaryMetrics[brandB]?.emotion}</p>
                </div>
                <div className="metric-box">
                   <label>Top Aspect</label>
                   <p className="value">{summaryMetrics[brandB]?.topAspect}</p>
                </div>
              </div>
           </div>
        </div>

        {/* Row 2 & 3: Charts */}
        <div className="charts-row">
           {/* Radar Chart */}
           <div className="compare-chart-card radar-card">
              <h3>Competency Radar</h3>
              <ResponsiveContainer width="100%" height={350}>
                <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                  <PolarGrid stroke="rgba(255,255,255,0.2)" />
                  <PolarAngleAxis dataKey="subject" tick={{ fill: '#b4beca' }} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 10 }} />
                  <Tooltip contentStyle={{ background: '#0e1420', border: '1px solid rgba(255,255,255,0.1)' }} />
                  <Legend />
                  <Radar name={brandA} dataKey="A" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.4} />
                  <Radar name={brandB} dataKey="B" stroke="#14b8a6" fill="#14b8a6" fillOpacity={0.4} />
                </RadarChart>
              </ResponsiveContainer>
           </div>

           {/* Timeline Comparison */}
           <div className="compare-chart-card timeline-card">
              <h3>Sentiment Timeline Comparison</h3>
              <ResponsiveContainer width="100%" height={350}>
                 <LineChart data={timelineData}>
                   <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                   <XAxis dataKey="date" stroke="rgba(255,255,255,0.4)" />
                   <YAxis stroke="rgba(255,255,255,0.4)" domain={['dataMin - 5', 'dataMax + 5']} />
                   <Tooltip contentStyle={{ background: '#0e1420', border: '1px solid rgba(255,255,255,0.1)' }} />
                   <Legend />
                   <Line type="monotone" dataKey="A" name={brandA} stroke="#3b82f6" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                   <Line type="monotone" dataKey="B" name={brandB} stroke="#14b8a6" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                 </LineChart>
              </ResponsiveContainer>
           </div>
        </div>

        {/* Row 4: Aspect Comparison Table */}
        <div className="compare-table-card">
           <h3>Head-to-Head Aspects</h3>
           <div className="table-container">
             <table className="compare-table">
               <thead>
                 <tr>
                    <th>Aspect</th>
                    <th>{brandA} Score</th>
                    <th>{brandB} Score</th>
                    <th>Winner</th>
                 </tr>
               </thead>
               <tbody>
                  {aspectComparison.map((row, idx) => (
                    <tr key={idx}>
                      <td className="aspect-name">{row.aspect}</td>
                      <td>{row.scoreA}</td>
                      <td>{row.scoreB}</td>
                      <td>{renderWinnerCell(row.scoreA, row.scoreB)}</td>
                    </tr>
                  ))}
               </tbody>
             </table>
           </div>
        </div>

      </main>
    </div>
  );
}

export default Compare;
