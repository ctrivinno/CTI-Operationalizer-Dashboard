export default function KPICard({ title, value, accent }) {
  return (
    <div className="card kpi-card" style={{ borderTop: `3px solid ${accent || 'var(--color-primary)'}` }}>
      <div style={{ color: 'var(--color-text-muted)', fontSize: 13 }}>{title}</div>
      <div className="kpi-value">{value}</div>
    </div>
  )
}
