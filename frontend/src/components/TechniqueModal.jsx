import { useState } from 'react'

export default function TechniqueModal({ open, onClose, technique }) {
  if (!open || !technique) return null
  const [copied, setCopied] = useState(false)
  const copyPath = async () => {
    const raw = technique.sigma_rule_path
    if (!raw) return
    const norm = String(raw).replace(/\\\\/g, '/').replace(/\\/g, '/')
    try {
      await navigator.clipboard.writeText(norm)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {}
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
              <button className="btn" onClick={copyPath} disabled={copied}>
                {copied ? 'Copiado ✓' : 'Copiar ruta SIGMA'}
              </button>
              <span className="badge">
                {String(technique.sigma_rule_path).replace(/\\\\/g, '/').replace(/\\/g, '/')}
              </span>
              {copied && <span className="badge" style={{ background: '#1e2a3f', color: '#9fd6a5' }}>Copiado al portapapeles</span>}
            </>
          ) : (
            <div className="notice">Sin ruta SIGMA disponible</div>
          )}
        </div>
      </div>
    </div>
  )
}
