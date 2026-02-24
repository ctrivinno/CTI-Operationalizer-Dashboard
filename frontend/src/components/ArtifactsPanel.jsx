export default function ArtifactsPanel({ mode, bundle, heatmap }) {
  const isLive = mode === 'live'
  const downloadJson = (data, name) => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = name
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }
  const sigmaList = (() => {
    const items = (bundle?.items || []).filter(i => !!i.sigma_rule_path)
    const map = new Map()
    for (const i of items) {
      const raw = String(i.sigma_rule_path || '')
      const norm = raw.replace(/\\\\/g, '/').replace(/\\/g, '/')
      if (!map.has(norm)) {
        map.set(norm, { path: norm, examples: [] })
      }
      map.get(norm).examples.push({ id: i.technique_id, name: i.technique_name })
    }
    return Array.from(map.entries()).map(([path, data]) => ({ path, examples: data.examples }))
  })()

  return (
    <div className="card" style={{ padding: 16 }}>
      <div className="section-title">Artefactos</div>
      <div style={{ display: 'grid', gap: 10 }}>
        <div style={{ display: 'flex', gap: 10 }}>
          {isLive ? (
            <>
              <a className="btn" href="/bundle.json" download>Descargar bundle.json</a>
              <a className="btn" href="/heatmap.json" download>Descargar heatmap.json</a>
            </>
          ) : (
            <>
              <button className="btn" onClick={() => downloadJson(bundle, 'bundle.json')}>Descargar bundle.json</button>
              <button className="btn" onClick={() => downloadJson(heatmap, 'heatmap.json')}>Descargar heatmap.json</button>
            </>
          )}
        </div>
        <div className="card" style={{ padding: 12 }}>
          <div style={{ fontWeight: 700, marginBottom: 8 }}>Reglas SIGMA</div>
          <div style={{ display: 'grid', gap: 6 }}>
            {sigmaList.map(r => (
              <div key={r.path} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'grid', gap: 4 }}>
                  <div style={{ fontWeight: 600 }}>{r.path}</div>
                  <div style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>
                    {r.examples.slice(0, 3).map(e => `${e.id}`).join(' • ')}{r.examples.length > 3 ? ` • +${r.examples.length - 3}` : ''}
                  </div>
                </div>
                {isLive ? (
                  r.path ? <a className="btn" href={`/${r.path}`} target="_blank" rel="noreferrer">Abrir</a> : <span>—</span>
                ) : (
                  <span className="notice">Live necesario para links directos</span>
                )}
              </div>
            ))}
            {sigmaList.length === 0 && <div className="notice">No hay reglas SIGMA</div>}
          </div>
        </div>
      </div>
    </div>
  )
}
