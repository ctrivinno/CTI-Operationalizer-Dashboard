import { promises as fs } from 'fs'
import path from 'path'

async function ensureDir(p) {
  try {
    await fs.mkdir(p, { recursive: true })
  } catch {}
}

async function copyFile(src, dest) {
  try {
    await ensureDir(path.dirname(dest))
    await fs.copyFile(src, dest)
    console.log(`Copiado: ${src} -> ${dest}`)
  } catch (e) {
    console.warn(`No se pudo copiar ${src}: ${e.message}`)
  }
}

async function copyDir(src, dest) {
  try {
    await ensureDir(dest)
    const entries = await fs.readdir(src, { withFileTypes: true })
    for (const entry of entries) {
      const s = path.join(src, entry.name)
      const d = path.join(dest, entry.name)
      if (entry.isDirectory()) {
        await copyDir(s, d)
      } else {
        await copyFile(s, d)
      }
    }
  } catch (e) {
    console.warn(`No se pudo copiar directorio ${src}: ${e.message}`)
  }
}

async function main() {
  const projectRoot = process.cwd()
  const outRoot = path.resolve(projectRoot, '..', 'out')
  const publicRoot = path.join(projectRoot, 'public')
  await ensureDir(publicRoot)
  await copyFile(path.join(outRoot, 'bundle.json'), path.join(publicRoot, 'bundle.json'))
  await copyFile(path.join(outRoot, 'heatmap.json'), path.join(publicRoot, 'heatmap.json'))
  await copyDir(path.join(outRoot, 'sigma'), path.join(publicRoot, 'sigma'))
}

main().catch(err => {
  console.error('Error en sync-artifacts:', err)
  process.exit(1)
})
