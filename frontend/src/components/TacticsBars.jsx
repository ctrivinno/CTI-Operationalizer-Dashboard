export default function TacticsBars({ tacticsCounts }) {
  const entries = Object.entries(tacticsCounts || {}).sort((a, b) => b[1] - a[1])
  const max = entries.length ? Math.max(...entries.map(([, v]) => v)) : 1
  return (
    <div className="card" style={{ padding: 16 }}>
      <div className="section-title">Tácticas vs conteo</div>
      <div style={{ display: 'grid', gap: 10 }}>
        {entries.map(([name, value]) => {
          const pct = max > 0 ? Math.round((value / max) * 100) : 0
          return (
            <div key={name} style={{ display: 'grid', gap: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--color-text-muted)' }}>
                <span>{name}</span>
                <span>{value}</span>
              </div>
              <div style={{ height: 10, background: '#182131', borderRadius: 999, border: '1px solid var(--color-border)' }}>
                <div style={{ width: `${pct}%`, height: '100%', background: 'var(--color-primary)', borderRadius: 999 }} />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
