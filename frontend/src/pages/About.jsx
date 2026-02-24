export default function About() {
  return (
    <div className="card" style={{ padding: 24 }}>
      <h2 className="section-title">Acerca de</h2>
      <p style={{ marginBottom: 16 }}>
        CTI → Detección. Este proyecto conecta inteligencia de amenazas con detección operativa en SOC, apoyándose en MITRE ATT&CK y reglas SIGMA.
      </p>
      <div className="card" style={{ padding: 16, marginBottom: 16 }}>
        <div style={{ fontWeight: 700, marginBottom: 8 }}>Flujo</div>
        <ol style={{ margin: 0, paddingLeft: 20 }}>
          <li>Actor → Perfil operativo</li>
          <li>ATT&CK → Técnicas y tácticas</li>
          <li>Hypotheses → Hipótesis de caza</li>
          <li>SIGMA → Reglas en YAML</li>
          <li>JSON/YAML → Artefactos consumibles</li>
        </ol>
      </div>
      <div className="notice">
        Es demostrativo y no productivo. No sustituye procesos formales de detección ni validación.
      </div>
    </div>
  )
}
