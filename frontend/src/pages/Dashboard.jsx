import { useEffect, useMemo, useState } from 'react'
import HeaderBar from '../components/HeaderBar.jsx'
import KPICard from '../components/KPICard.jsx'
import Heatmap from '../components/Heatmap.jsx'
import TacticsBars from '../components/TacticsBars.jsx'
import TechniqueTable from '../components/TechniqueTable.jsx'
import TechniqueModal from '../components/TechniqueModal.jsx'
import ArtifactsPanel from '../components/ArtifactsPanel.jsx'
import { mockBundle, mockHeatmap } from '../data/mock.js'
import { fetchBundle, fetchHeatmap, triggerUpdate, postUpdate } from '../utils/fetchers.js'

export default function Dashboard() {
  const [mode, setMode] = useState('demo')
  const [bundle, setBundle] = useState(mockBundle)
  const [heatmap, setHeatmap] = useState(mockHeatmap)
  const [lastUpdated, setLastUpdated] = useState(mockBundle.meta.created)
  const [loading, setLoading] = useState(false)
  const [updating, setUpdating] = useState(false)
  const [notice, setNotice] = useState('')
  const [openTechnique, setOpenTechnique] = useState(null)
  console.log("DEBUG mock source:", mockHeatmap.__debug_source, mockBundle.__debug_source)
  console.log("DEBUG mock tactics:", mockHeatmap.tactics)

  const actor = bundle?.meta?.actor || heatmap?.actor || 'Desconocido'
  const stixMeta = bundle?.meta?.attack_data?.stix_meta || null
  const dataSourceLabel = mode === 'live' ? 'LIVE (ATT&CK STIX)' : 'DEMO'

  const kpis = useMemo(() => {
    const techniquesCount = (bundle?.items || []).length
    const sigmaCount = (bundle?.items || []).filter(i => !!i.sigma_rule_path).length
    const tacticsSet = new Set()
    Object.keys(heatmap?.tactics || {}).forEach(t => tacticsSet.add(t))
    ;(bundle?.items || []).forEach(i => (i.tactics || []).forEach(t => tacticsSet.add(t)))
    const uniqueTactics = tacticsSet.size
    return { techniquesCount, sigmaCount, uniqueTactics }
  }, [bundle, heatmap])

  const switchToLive = async () => {
    setLoading(true)
    setNotice('')
    try {
      const [b, h] = await Promise.all([fetchBundle(), fetchHeatmap()])
      setBundle(b)
      setHeatmap(h)
      setMode('live')
      setLastUpdated(new Date().toISOString().slice(0, 10))
    } catch (e) {
      setMode('demo')
      setBundle(mockBundle)
      setHeatmap(mockHeatmap)
      setNotice('No se pudieron cargar datos LIVE. Se vuelve a DEMO.')
    } finally {
      setLoading(false)
    }
  }

  const handleToggleMode = () => {
    if (mode === 'demo') switchToLive()
    else {
      setMode('demo')
      setBundle(mockBundle)
      setHeatmap(mockHeatmap)
      setNotice('Modo DEMO activo')
    }
  }

  const handleUpdate = async () => {
    setUpdating(true)
    setNotice('')
    await triggerUpdate(mode === 'live')
    setLastUpdated(new Date().toISOString().slice(0, 10))
    if (mode === 'live') {
      try {
        await postUpdate()
        const [b, h] = await Promise.all([fetchBundle(), fetchHeatmap()])
        setBundle(b)
        setHeatmap(h)
      } catch {
        setNotice('No se pudo actualizar (backend no disponible). Mostrando datos LIVE actuales.')
      }
    } else {
      setBundle(mockBundle)
      setHeatmap(mockHeatmap)
    }
    setUpdating(false)
  }

  useEffect(() => {
    setBundle(mockBundle)
    setHeatmap(mockHeatmap)
  }, [])

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <HeaderBar
        actor={actor}
        lastUpdated={lastUpdated}
        mode={mode}
        dataSourceLabel={dataSourceLabel}
        stixMeta={stixMeta}
        onToggleMode={handleToggleMode}
        onUpdateClick={handleUpdate}
        updating={updating}
        notice={notice}
      />
      {loading && <div className="notice">Cargando datos LIVE…</div>}
      <div className="kpi-grid">
        <KPICard title="Nº técnicas" value={kpis.techniquesCount} />
        <KPICard title="Nº tácticas únicas" value={kpis.uniqueTactics} />
        <KPICard title="Nº reglas SIGMA generadas" value={kpis.sigmaCount} />
        <KPICard title="Nivel de madurez" value="Determinista + Human-in-the-loop" accent="var(--color-success)" />
      </div>
      <div className="grid-2">
        <Heatmap tacticsCounts={heatmap?.tactics || {}} />
        <TacticsBars tacticsCounts={heatmap?.tactics || {}} />
      </div>
      <TechniqueTable
        items={bundle?.items || []}
        onViewHypotheses={row => setOpenTechnique(row)}
      />
      <TechniqueModal
        open={!!openTechnique}
        onClose={() => setOpenTechnique(null)}
        technique={openTechnique}
      />
      <ArtifactsPanel
        mode={mode}
        bundle={bundle}
        heatmap={heatmap}
      />
    </div>
  )
}
