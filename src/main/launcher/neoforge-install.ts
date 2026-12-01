import { join, dirname } from 'path'
import { pathExists, ensureDir } from 'fs-extra'
import { createWriteStream } from 'fs'
import { get as httpsGet } from 'https'
import { get as httpGet } from 'http'
import type { IncomingMessage } from 'http'
import { spawn } from 'child_process'

const NEOFORGE_VERSION_NUM = '21.1.266'

const INSTALLER_URL = `https://maven.neoforged.net/releases/net/neoforged/neoforge/${NEOFORGE_VERSION_NUM}/neoforge-${NEOFORGE_VERSION_NUM}-installer.jar`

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

function downloadFile(url: string, destPath: string, onProgress?: (pct: number) => void): Promise<void> {
  return new Promise(async (resolve, reject) => {
    await ensureDir(dirname(destPath))
    const res = await httpFetch(url)
    if (res.statusCode && res.statusCode >= 400) {
      reject(new Error(`HTTP ${res.statusCode} downloading ${url}`))
      return
    }
    const total = parseInt(res.headers['content-length'] ?? '0', 10)
    let received = 0
    const dest = createWriteStream(destPath)
    res.on('data', (chunk: Buffer) => {
      received += chunk.length
      if (total > 0) onProgress?.(Math.round((received / total) * 100))
    })
    res.pipe(dest)
    dest.on('finish', resolve)
    dest.on('error', reject)
    res.on('error', reject)
  })
}

export function isNeoForgeInstalled(gameDir: string): Promise<boolean> {
  const universalJar = join(
    gameDir, 'libraries', 'net', 'neoforged', 'neoforge',
    NEOFORGE_VERSION_NUM, `neoforge-${NEOFORGE_VERSION_NUM}-universal.jar`
  )
  return pathExists(universalJar)
}

async function ensureLauncherProfiles(gameDir: string): Promise<void> {
  const profilesPath = join(gameDir, 'launcher_profiles.json')
  if (await pathExists(profilesPath)) return
  const { writeJson } = await import('fs-extra')
  await writeJson(profilesPath, {
    profiles: {},
    selectedProfile: '(Default)',
    clientToken: '00000000-0000-0000-0000-000000000000',
    authenticationDatabase: {},
    launcherVersion: { name: '2.11.17', format: 21 }
  })
}

export async function installNeoForge(
  gameDir: string,
  javaPath: string,
  onStatus: (msg: string) => void
): Promise<void> {
  const installerPath = join(gameDir, '.launcher', `neoforge-${NEOFORGE_VERSION_NUM}-installer.jar`)

  if (!await pathExists(installerPath)) {
    onStatus('Téléchargement de l\'installeur NeoForge…')
    await downloadFile(INSTALLER_URL, installerPath, (pct) => {
      onStatus(`Téléchargement installeur NeoForge : ${pct}%`)
    })
  }

  await ensureLauncherProfiles(gameDir)
  onStatus('Installation de NeoForge (première installation, quelques minutes)…')

  await new Promise<void>((resolve, reject) => {
    const proc = spawn(javaPath, [
      '-jar', installerPath,
      '--installClient', gameDir
    ], { cwd: gameDir, stdio: ['ignore', 'pipe', 'pipe'] })

    proc.stdout?.on('data', (d: Buffer) => {
      const line = d.toString().trim()
      if (line) {
        console.log('[neoforge-installer]', line)
        onStatus(`Installation NeoForge : ${line.slice(0, 80)}`)
      }
    })
    proc.stderr?.on('data', (d: Buffer) => {
      console.error('[neoforge-installer]', d.toString().trim())
    })
    proc.on('close', (code) => {
      if (code === 0) resolve()
      else reject(new Error(`L'installeur NeoForge a échoué (code ${code}). Voir les logs.`))
    })
    proc.on('error', reject)
  })
}
