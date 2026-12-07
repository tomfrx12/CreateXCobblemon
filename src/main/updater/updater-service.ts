import { createHash } from 'crypto'
import { createReadStream, createWriteStream, existsSync } from 'fs'
import { ensureDir, readJson, writeJson, readdir, remove, readFile, writeFile } from 'fs-extra'
import { join, dirname, relative } from 'path'
import { get as httpsGet } from 'https'
import { get as httpGet } from 'http'
import type { IncomingMessage } from 'http'
import type { VersionManifest, PackFile, LocalMeta, UpdateStatus } from '../../shared/types'
import { getSettings } from '../ipc/settings-store'

function httpFetch(url: string): Promise<IncomingMessage> {
  return new Promise((resolve, reject) => {
    const getter = url.startsWith('https') ? httpsGet : httpGet
    getter(url, (res) => {
      if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        resolve(httpFetch(res.headers.location))
      } else {
        resolve(res)
      }
    }).on('error', reject)
  })
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await httpFetch(url)
  return new Promise((resolve, reject) => {
    let raw = ''
    res.setEncoding('utf8')
    res.on('data', (chunk) => (raw += chunk))
    res.on('end', () => {
      try {
        resolve(JSON.parse(raw))
      } catch (e) {
        reject(e)
      }
    })
    res.on('error', reject)
  })
}

async function fetchManifest(): Promise<VersionManifest> {
  const { vpsBaseUrl } = getSettings()
  return fetchJson<VersionManifest>(`${vpsBaseUrl}/pack/version.json`)
}

function getLocalMetaPath(gameDir: string): string {
  return join(gameDir, '.launcher', 'pack-meta.json')
}

async function getLocalMeta(gameDir: string): Promise<LocalMeta | null> {
  const path = getLocalMetaPath(gameDir)
  if (!existsSync(path)) return null
  try {
    return await readJson(path)
  } catch {
    return null
  }
}

async function saveLocalMeta(gameDir: string, meta: LocalMeta): Promise<void> {
  const path = getLocalMetaPath(gameDir)
  await ensureDir(dirname(path))
  await writeJson(path, meta, { spaces: 2 })
}

function sha256File(filePath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const hash = createHash('sha256')
    createReadStream(filePath)
      .on('data', (d) => hash.update(d))
      .on('end', () => resolve(hash.digest('hex')))
      .on('error', reject)
  })
}

function downloadFile(
  url: string,
  destPath: string,
  onProgress?: (transferred: number, total: number) => void
): Promise<void> {
  return new Promise(async (resolve, reject) => {
    await ensureDir(dirname(destPath))
    let res: IncomingMessage
    try {
      res = await httpFetch(url)
    } catch (e) {
      return reject(e)
    }

    if (res.statusCode && res.statusCode >= 400) {
      res.resume()
      return reject(new Error(`HTTP ${res.statusCode} pour ${url}`))
    }

    const total = parseInt(res.headers['content-length'] ?? '0', 10)
    let transferred = 0

    const dest = createWriteStream(destPath)

    // Timeout de 30s sans données reçues
    let timer = setTimeout(() => {
      res.destroy()
      dest.destroy()
      reject(new Error(`Timeout téléchargement : ${url}`))
    }, 30_000)

    res.on('data', (chunk: Buffer) => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        res.destroy()
        dest.destroy()
        reject(new Error(`Timeout téléchargement : ${url}`))
      }, 30_000)
      transferred += chunk.length
      onProgress?.(transferred, total)
    })
    res.pipe(dest)
    dest.on('finish', () => { clearTimeout(timer); resolve() })
    dest.on('error', (e) => { clearTimeout(timer); reject(e) })
    res.on('error', (e) => { clearTimeout(timer); reject(e) })
  })
}

export type ProgressCallback = (status: UpdateStatus) => void

export async function checkForPackUpdate(): Promise<{
  hasUpdate: boolean
  manifest: VersionManifest
}> {
  const { gameDir } = getSettings()
  const manifest = await fetchManifest()
  const local = await getLocalMeta(gameDir!)
  return { hasUpdate: !local || local.version !== manifest.version, manifest }
}

const MANAGED_DIRS = ['mods', 'config', 'kubejs', 'resourcepacks']

async function walkDir(dir: string): Promise<string[]> {
  if (!existsSync(dir)) return []
  const entries = await readdir(dir, { withFileTypes: true })
  const files: string[] = []
  for (const e of entries) {
    const full = join(dir, e.name)
    if (e.isDirectory()) files.push(...await walkDir(full))
    else files.push(full)
  }
  return files
}

export async function syncPack(
  manifest: VersionManifest,
  onProgress: ProgressCallback
): Promise<void> {
  const { gameDir } = getSettings()

  // Delete local files in managed dirs that are no longer in the manifest
  const manifestPaths = new Set(manifest.files.map(f => f.path.replace(/\//g, '\\')))
  for (const dir of MANAGED_DIRS) {
    const localFiles = await walkDir(join(gameDir!, dir))
    for (const abs of localFiles) {
      const rel = relative(gameDir!, abs)
      if (!manifestPaths.has(rel)) {
        await remove(abs)
      }
    }
  }

  const filesToSync: PackFile[] = []

  for (const file of manifest.files) {
    const localPath = join(gameDir!, file.path)
    if (!existsSync(localPath)) {
      filesToSync.push(file)
      continue
    }
    const hash = await sha256File(localPath)
    if (hash !== file.sha256) filesToSync.push(file)
  }

  if (filesToSync.length === 0) {
    await saveLocalMeta(gameDir!, { version: manifest.version, installedAt: new Date().toISOString() })
    await ensureResourcePackEnabled(gameDir!, ['CreateXCobblemon.zip', 'cobblemon_model_fix.zip'])
    onProgress({ type: 'ready' })
    return
  }

  for (let i = 0; i < filesToSync.length; i++) {
    const file = filesToSync[i]
    const localPath = join(gameDir!, file.path)
    let lastSpeed = 0
    let lastBytes = 0
    let lastTime = Date.now()

    onProgress({ type: 'downloading', progress: Math.round((i / filesToSync.length) * 100), file: file.path, speed: 0 })

    try {
    await downloadFile(file.url, localPath, (transferred, total) => {
      const now = Date.now()
      const elapsed = (now - lastTime) / 1000
      if (elapsed > 0.5) {
        lastSpeed = (transferred - lastBytes) / elapsed
        lastBytes = transferred
        lastTime = now
      }
      const fileProgress = total > 0 ? transferred / total : 0
      onProgress({
        type: 'downloading',
        progress: Math.round(((i + fileProgress) / filesToSync.length) * 100),
        file: file.path,
        speed: lastSpeed
      })
    })
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err)
      onProgress({ type: 'error', message: `Erreur téléchargement ${file.path} : ${msg}` })
      return
    }
  }

  await saveLocalMeta(gameDir!, { version: manifest.version, installedAt: new Date().toISOString() })
  await ensureResourcePackEnabled(gameDir!, ['CreateXCobblemon.zip', 'cobblemon_model_fix.zip'])
  onProgress({ type: 'ready' })
}

async function ensureResourcePackEnabled(gameDir: string, packNames: string[]): Promise<void> {
  const optionsPath = join(gameDir, 'options.txt')
  let content = existsSync(optionsPath) ? await readFile(optionsPath, 'utf8') : ''

  const match = content.match(/^resourcePacks:\[(.*)\]$/m)
  const current: string[] = match
    ? match[1].split(',').map(s => s.trim()).filter(Boolean)
    : []

  let changed = false
  for (const packName of packNames) {
    const entry = `"file/${packName}"`
    if (!current.includes(entry)) {
      current.push(entry)
      changed = true
    }
  }
  if (!changed) return

  const newLine = `resourcePacks:[${current.join(',')}]`
  if (match) {
    content = content.replace(/^resourcePacks:\[.*\]$/m, newLine)
  } else {
    content += (content.endsWith('\n') ? '' : '\n') + newLine + '\n'
  }

  await writeFile(optionsPath, content, 'utf8')
}
