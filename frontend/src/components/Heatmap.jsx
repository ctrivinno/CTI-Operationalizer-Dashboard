export default function Heatmap({ tacticsCounts }) {
  const entries = Object.entries(tacticsCounts || {})
  const max = entries.length ? Math.max(...entries.map(([, v]) => v)) : 1
  return (
    <div className="card" style={{ padding: 16 }}>
      <div className="section-title">Heatmap tácticas</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 12 }}>
        {entries.map(([name, value]) => {
          const intensity = max > 0 ? value / max : 0
          const bg = `linear-gradient(90deg, rgba(90,179,255,${0.15 + intensity * 0.6}) ${intensity * 100}%, rgba(32,39,58,0.6) ${intensity * 100}%)`
          return (
            <div key={name} className="card" style={{ padding: 12, backgroundImage: bg }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <div className="chip">{name}</div>
                <div style={{ fontWeight: 700 }}>{value}</div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
