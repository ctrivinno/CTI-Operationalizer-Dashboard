export async function fetchBundle() {
  const res = await fetch('/bundle.json', { cache: 'no-store' })
  if (!res.ok) throw new Error('No se pudo cargar bundle.json')
  return res.json()
}

export async function fetchHeatmap() {
  const res = await fetch('/heatmap.json', { cache: 'no-store' })
  if (!res.ok) throw new Error('No se pudo cargar heatmap.json')
  return res.json()
}

export async function triggerUpdate(isLive = false) {
  await new Promise(r => setTimeout(r, 1500))
  return { ok: true }
}

export async function postUpdate() {
  const token = import.meta.env.VITE_API_TOKEN || 'change-me'
  const res = await fetch('/api/update', {
    method: 'POST',
    headers: {
      'X-API-Token': token
    }
  })
  if (!res.ok) throw new Error('Backend no disponible')
  return res.json()
}
