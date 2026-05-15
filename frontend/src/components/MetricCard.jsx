import '../styles/sidebar.css';

function MetricCard({ title, value, unit, change, icon, color }) {
  return (
    <div className={`metric-card metric-${color}`}>
      <div className="metric-icon">{icon}</div>
      <div className="metric-content">
        <p className="metric-title">{title}</p>
        <div className="metric-value">
          <span className="value">{value}</span>
          {unit && <span className="unit">{unit}</span>}
        </div>
        {change !== undefined && change !== null && change !== 0 && (
          <p className={`metric-change ${change > 0 ? 'positive' : 'negative'}`}>
            {change > 0 ? '📈' : '📉'} {Math.abs(change)}% vs last week
          </p>
        )}
      </div>
    </div>
  );
}

export default MetricCard;
