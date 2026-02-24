export default function TechniqueModal({ open, onClose, technique }) {
  if (!open || !technique) return null
  const copyPath = () => {
    if (technique.sigma_rule_path) navigator.clipboard.writeText(technique.sigma_rule_path)
  }
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <div style={{ fontWeight: 700, fontSize: 20 }}>
            {technique.technique_name} • {technique.technique_id}
          </div>
          <button className="btn" onClick={onClose}>Cerrar</button>
        </div>
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>Tácticas</div>
          <div>
            {(technique.tactics || []).map(t => <span key={t} className="chip">{t}</span>)}
          </div>
        </div>
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>Hunting hypotheses</div>
          <ul style={{ margin: 0, paddingLeft: 18 }}>
            {(technique.hunting_hypotheses || []).map((h, i) => <li key={i}>{h}</li>)}
          </ul>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {technique.sigma_rule_path ? (
            <>
              <a className="btn" href={`/${technique.sigma_rule_path}`} target="_blank" rel="noreferrer">Abrir regla SIGMA</a>
              <button className="btn" onClick={copyPath}>Copiar ruta</button>
            </>
          ) : (
            <div className="notice">Sin ruta SIGMA disponible</div>
          )}
        </div>
      </div>
    </div>
  )
}
