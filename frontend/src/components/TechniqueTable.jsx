import { useMemo, useState } from 'react'

export default function TechniqueTable({ items, onViewHypotheses }) {
  const [search, setSearch] = useState('')
  const [sortKey, setSortKey] = useState('technique_id')
  const [sortDir, setSortDir] = useState('asc')
  const allTactics = useMemo(() => {
    const s = new Set()
    const list = Array.isArray(items) ? items : []
    for (const i of list) {
      const ts = Array.isArray(i.tactics) ? i.tactics : []
      for (const t of ts) s.add(t)
    }
    return Array.from(s).sort()
  }, [items])
  const [selectedTactics, setSelectedTactics] = useState([])

  const filtered = useMemo(() => {
    let list = (items || [])
    if (search.trim()) {
      const q = search.trim().toLowerCase()
      list = list.filter(i =>
        i.technique_id.toLowerCase().includes(q) ||
        i.technique_name.toLowerCase().includes(q)
      )
    }
    if (selectedTactics.length > 0) {
      list = list.filter(i => {
        const ts = Array.isArray(i.tactics) ? i.tactics : []
        for (const t of selectedTactics) {
          if (!ts.includes(t)) return false
        }
        return true
      })
    }
    list = list.slice().sort((a, b) => {
      const av = (a[sortKey] ?? '').toString().toLowerCase()
      const bv = (b[sortKey] ?? '').toString().toLowerCase()
      if (av < bv) return sortDir === 'asc' ? -1 : 1
      if (av > bv) return sortDir === 'asc' ? 1 : -1
      return 0
    })
    return list
  }, [items, search, selectedTactics, sortKey, sortDir])

  const toggleTactic = t => {
    setSelectedTactics(prev => prev.includes(t) ? prev.filter(x => x !== t) : [...prev, t])
  }

  const toggleSort = key => {
    if (sortKey === key) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    } else {
      setSortKey(key)
      setSortDir('asc')
    }
  }

  return (
    <div className="card" style={{ padding: 16 }}>
      <div className="section-title">Técnicas</div>
      <div style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
        <input className="input" placeholder="Buscar por ID o nombre" value={search} onChange={e => setSearch(e.target.value)} style={{ flex: 1 }} />
        <div className="card" style={{ padding: 10, minWidth: 220 }}>
          <div style={{ fontSize: 12, color: 'var(--color-text-muted)', marginBottom: 8 }}>Filtrar por táctica</div>
          <div style={{ display: 'grid', gap: 6, maxHeight: 140, overflow: 'auto' }}>
            {allTactics.map(t => (
              <label key={t} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input type="checkbox" checked={selectedTactics.includes(t)} onChange={() => toggleTactic(t)} />
                <span>{t}</span>
              </label>
            ))}
          </div>
          {selectedTactics.length > 0 && (
            <button className="btn" style={{ marginTop: 8 }} onClick={() => setSelectedTactics([])}>Limpiar</button>
          )}
        </div>
      </div>
      <table className="table">
        <thead>
          <tr>
            <th>
              <button className="btn" onClick={() => toggleSort('technique_id')}>
                Technique ID {sortKey === 'technique_id' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
              </button>
            </th>
            <th>
              <button className="btn" onClick={() => toggleSort('technique_name')}>
                Name {sortKey === 'technique_name' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
              </button>
            </th>
            <th>Tactics</th>
            <th>SIGMA</th>
            <th>Hypotheses</th>
          </tr>
        </thead>
        <tbody>
          {filtered.map(row => (
            <tr key={row.technique_id} className="table-row">
              <td>{row.technique_id}</td>
              <td>{row.technique_name}</td>
              <td>
                {(row.tactics || []).map(t => <span key={t} className="chip">{t}</span>)}
              </td>
              <td>
                {row.sigma_rule_path ? (
                  (() => {
                    const norm = String(row.sigma_rule_path).replace(/\\\\/g, '/').replace(/\\/g, '/')
                    return <a href={`/${norm}`} target="_blank" rel="noreferrer">Link</a>
                  })()
                ) : (
                  <span style={{ color: 'var(--color-text-muted)' }}>—</span>
                )}
              </td>
              <td>
                <button className="btn" onClick={() => onViewHypotheses(row)}>Ver</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {filtered.length === 0 && (
        <div className="notice" style={{ marginTop: 10 }}>Sin resultados</div>
      )}
    </div>
  )
}
