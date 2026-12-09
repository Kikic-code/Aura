import { useEffect, useMemo, useState } from 'react';
import { 
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer 
} from 'recharts';
import TopNav from '../components/TopNav';
import { ScrollTypewriter } from '../components/ScrollTypewriter';
import '../styles/compare.css';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

function Compare() {
  const [brand, setBrand] = useState(null);
  const [competitors, setCompetitors] = useState([]);
  const [selectedCompetitor, setSelectedCompetitor] = useState('');
  const [compareData, setCompareData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    if (!token) return;

    fetch(`${API_BASE_URL}/brands/me`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        setBrand(data || null);
        const compList = Array.isArray(data?.competitors) ? data.competitors.filter(Boolean) : [];
        setCompetitors(compList);
        if (compList.length > 0) {
          setSelectedCompetitor(compList[0]);
        } else {
          setError('No competitors found. Add competitors in Business Info to enable comparison.');
        }
      })
      .catch((err) => {
        console.error(err);
        setError('Failed to load brand profile');
      });
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    if (!token || !brand?.id || !selectedCompetitor) return;

    setLoading(true);
    setError('');
    fetch(`${API_BASE_URL}/brands/${brand.id}/compare_competitor?competitor=${encodeURIComponent(selectedCompetitor)}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(async (res) => {
        if (!res.ok) {
          const payload = await res.json().catch(() => ({}));
          throw new Error(payload.detail || 'Failed to load comparison metrics');
        }
        return res.json();
      })
      .then((data) => setCompareData(data))
      .catch((err) => {
        console.error(err);
        setError(err.message || 'Failed to load comparison metrics');
      })
      .finally(() => setLoading(false));
  }, [brand?.id, selectedCompetitor]);

  const summaryMetrics = useMemo(() => {
    if (!compareData) {
      return {
        A: { score: 0, reviews: 0, emotion: 'N/A', topAspect: 'N/A' },
        B: { score: 0, reviews: 0, emotion: 'N/A', topAspect: 'N/A' }
      };
    }
    return {
      A: {
        score: compareData.brandA.score,
        reviews: compareData.brandA.reviews.toLocaleString(),
        emotion: compareData.brandA.emotion,
        topAspect: compareData.brandA.topAspect
      },
      B: {
        score: compareData.brandB.score,
        reviews: compareData.brandB.reviews.toLocaleString(),
        emotion: compareData.brandB.emotion,
        topAspect: compareData.brandB.topAspect
      }
    };
  }, [compareData]);

  const radarData = compareData?.radarData || [];
  const timelineData = compareData?.timelineData || [];
  const aspectComparison = compareData?.aspectComparison || [];
  const canCompare = !!brand && !!selectedCompetitor && !!compareData && !loading && !error;

  const brandAName = compareData?.brandA?.name || brand?.name || 'Your Brand';
  const brandBName = compareData?.brandB?.name || selectedCompetitor || 'Competitor';

  const renderWinnerCell = (scoreA, scoreB) => {
     if (scoreA > scoreB) return <span className="winner-arrow brand-a-color">Winner: {brandAName}</span>;
     if (scoreB > scoreA) return <span className="winner-arrow brand-b-color">Winner: {brandBName}</span>;
     return <span className="tie">Tie</span>;
  };

  return (
    <div className="dashboard-layout">
      <TopNav />

      <main className="dashboard-main compare-main">
        <div className="dashboard-header">
           <div className="header-left">
             <h1 style={{minHeight: '36px'}}><ScrollTypewriter text="Compare Against Competitors" speed={40} /></h1>
             <p>Head-to-head sentiment analysis using your saved competitor list</p>
           </div>
           
           <div className="brand-selectors">
             <div className="selector-group">
                <div className="swatch brand-a-swatch"></div>
                <select value={brandAName} disabled>
                  <option value={brandAName}>{brandAName}</option>
                </select>
             </div>
             <span className="vs-badge">VS</span>
             <div className="selector-group">
                <div className="swatch brand-b-swatch"></div>
                <select value={selectedCompetitor} onChange={e => setSelectedCompetitor(e.target.value)}>
                  {competitors.map((name) => (
                    <option key={`comp-${name}`} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
             </div>
           </div>
        </div>

        {loading && <div className="compare-status">Loading comparison...</div>}
        {error && <div className="compare-status error">{error}</div>}
        {!loading && !error && competitors.length === 0 && (
          <div className="compare-status">Add at least one competitor in Business Info to use this page.</div>
        )}

        {canCompare ? (
          <>
        {/* Row 1: Summary Metrics */}
        <div className="summary-comparison">
           <div className="brand-summary-card brand-a-card">
              <h2>{brandAName}</h2>
              <div className="metric-grid">
                <div className="metric-box">
                   <label>Sentiment Score</label>
                   <p className="value">{summaryMetrics.A.score}</p>
                </div>
                <div className="metric-box">
                   <label>Total Reviews</label>
                   <p className="value">{summaryMetrics.A.reviews}</p>
                </div>
                <div className="metric-box">
                   <label>Top Emotion</label>
                   <p className="value">{summaryMetrics.A.emotion}</p>
                </div>
                <div className="metric-box">
                   <label>Top Aspect</label>
                   <p className="value">{summaryMetrics.A.topAspect}</p>
                </div>
              </div>
           </div>

           <div className="brand-summary-card brand-b-card">
              <h2>{brandBName}</h2>
              <div className="metric-grid">
                <div className="metric-box">
                   <label>Sentiment Score</label>
                   <p className="value">{summaryMetrics.B.score}</p>
                </div>
                <div className="metric-box">
                   <label>Total Reviews</label>
                   <p className="value">{summaryMetrics.B.reviews}</p>
                </div>
                <div className="metric-box">
                   <label>Top Emotion</label>
                   <p className="value">{summaryMetrics.B.emotion}</p>
                </div>
                <div className="metric-box">
                   <label>Top Aspect</label>
                   <p className="value">{summaryMetrics.B.topAspect}</p>
                </div>
              </div>
           </div>
        </div>

        {/* Row 2 & 3: Charts */}
        <div className="charts-row">
           {/* Radar Chart */}
           <div className="compare-chart-card radar-card">
              <h3 style={{minHeight: '28px'}}><ScrollTypewriter text="Competency Radar" speed={40} /></h3>
              <ResponsiveContainer width="100%" height={350}>
                <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                  <PolarGrid stroke="rgba(255,255,255,0.2)" />
                  <PolarAngleAxis dataKey="subject" tick={{ fill: '#b4beca' }} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 10 }} />
                  <Tooltip contentStyle={{ background: '#222225', border: '1px solid #333336', borderRadius: '10px' }} />
                  <Legend />
                  <Radar name={brandAName} dataKey="A" stroke="var(--color-primary)" fill="var(--color-primary)" fillOpacity={0.35} />
                  <Radar name={brandBName} dataKey="B" stroke="#f4f4f5" fill="#f4f4f5" fillOpacity={0.18} />
                </RadarChart>
              </ResponsiveContainer>
           </div>

           {/* Timeline Comparison */}
           <div className="compare-chart-card timeline-card">
              <h3 style={{minHeight: '28px'}}><ScrollTypewriter text="Sentiment Timeline Comparison" speed={40} /></h3>
              <ResponsiveContainer width="100%" height={350}>
                 <LineChart data={timelineData}>
                   <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                   <XAxis dataKey="date" stroke="rgba(255,255,255,0.4)" />
                   <YAxis stroke="rgba(255,255,255,0.4)" domain={['dataMin - 5', 'dataMax + 5']} />
                   <Tooltip contentStyle={{ background: '#222225', border: '1px solid #333336', borderRadius: '10px' }} />
                   <Legend />
                   <Line type="monotone" dataKey="A" name={brandAName} stroke="var(--color-primary)" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} connectNulls />
                   <Line type="monotone" dataKey="B" name={brandBName} stroke="#f4f4f5" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} connectNulls />
                 </LineChart>
              </ResponsiveContainer>
           </div>
        </div>

        {/* Row 4: Aspect Comparison Table */}
        <div className="compare-table-card">
           <h3 style={{minHeight: '28px'}}><ScrollTypewriter text="Head-to-Head Aspects" speed={40} /></h3>
           <div className="table-container">
             <table className="compare-table">
               <thead>
                 <tr>
                    <th>Aspect</th>
                    <th>{brandAName} Score</th>
                    <th>{brandBName} Score</th>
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
          </>
        ) : (
          !loading && !error && (
            <div className="compare-status">
              Select a competitor to load live comparison.
            </div>
          )
        )}

      </main>
    </div>
  );
}

export default Compare;
