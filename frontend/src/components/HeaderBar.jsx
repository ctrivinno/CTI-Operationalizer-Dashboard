export default function HeaderBar({
  actor,
  lastUpdated,
  mode,
  dataSourceLabel,
  stixMeta,
  onToggleMode,
  onUpdateClick,
  updating,
  notice
}) {
  return (
    <div className="card" style={{ padding: 20, marginBottom: 20 }}>
      <div className="header">
        <div className="header-left">
          <h1 className="header-title">CTI Operationalizer Dashboard</h1>
          <span className="badge">Actor: {actor || 'Desconocido'}</span>
          <span className="header-meta">Última actualización: {lastUpdated}</span>
        </div>
        <div className="header-actions">
          <div className="toggle">
            <span>Modo</span>
            <button className="btn" onClick={onToggleMode}>
              {mode === 'demo' ? 'DEMO' : 'LIVE'}
            </button>
          </div>
          {mode === 'live' && (
            <button
              className="btn btn-primary"
              onClick={onUpdateClick}
              disabled={updating}
              style={{
                background: 'var(--color-success)',
                borderColor: 'transparent',
                color: '#08131f'
              }}
            >
              {updating ? 'Actualizando…' : 'Actualizar'}
            </button>
          )}
        </div>
      </div>
      <div style={{ marginTop: 8, display: 'flex', gap: 12, alignItems: 'center', color: 'var(--color-text-muted)', fontSize: 13 }}>
        <span>Fuente de datos: {dataSourceLabel}</span>
        <span>STIX SHA256: {stixMeta?.sha256 ? `${stixMeta.sha256.slice(0, 12)}…` : 'N/A'}</span>
        <span>STIX fecha: {stixMeta?.downloaded_at ? stixMeta.downloaded_at : 'N/A'}</span>
      </div>
      {notice && <div style={{ marginTop: 12 }} className="notice">{notice}</div>}
    </div>
  )
}
