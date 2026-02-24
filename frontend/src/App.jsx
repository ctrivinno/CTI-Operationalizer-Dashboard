import { Routes, Route, Link, NavLink } from 'react-router-dom'
import Dashboard from './pages/Dashboard.jsx'
import About from './pages/About.jsx'

export default function App() {
  return (
    <div className="app">
      <div className="layout" style={{ width: '100%' }}>
        <aside className="card" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <div style={{ width: 36, height: 36, borderRadius: 8, background: '#1f2a3f', display: 'grid', placeItems: 'center', color: '#8fbfff', fontWeight: 700 }}>CTI</div>
            <div>
              <div style={{ fontWeight: 700 }}>CTI Operationalizer</div>
              <div style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>Dashboard</div>
            </div>
          </div>
          <nav style={{ display: 'grid', gap: 8 }}>
            <NavLink to="/" end style={({ isActive }) => ({
              padding: '10px 12px',
              borderRadius: '10px',
              color: isActive ? '#08131f' : 'var(--color-text)',
              background: isActive ? 'var(--color-primary)' : 'transparent',
              border: isActive ? 'none' : '1px solid var(--color-border)'
            })}>Panel</NavLink>
            <NavLink to="/about" style={({ isActive }) => ({
              padding: '10px 12px',
              borderRadius: '10px',
              color: isActive ? '#08131f' : 'var(--color-text)',
              background: isActive ? 'var(--color-primary)' : 'transparent',
              border: isActive ? 'none' : '1px solid var(--color-border)'
            })}>Acerca de</NavLink>
          </nav>
          <div style={{ marginTop: 16, fontSize: 12, color: 'var(--color-text-muted)' }}>
            <div>MITRE ATT&CK • SIGMA</div>
            <div>Demostrativo</div>
          </div>
        </aside>
        <main>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/about" element={<About />} />
            <Route path="*" element={<div className="card" style={{ padding: 20 }}>No encontrado. <Link to="/">Volver</Link></div>} />
          </Routes>
        </main>
      </div>
    </div>
  )
}
