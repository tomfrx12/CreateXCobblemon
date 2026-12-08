import { existsSync } from 'fs'
import { join } from 'path'
import { execFile } from 'child_process'
import { promisify } from 'util'
import { ensureDir, remove, readdir, writeFile, move } from 'fs-extra'

const execFileAsync = promisify(execFile)

// Java 21 JRE downloaded from Eclipse Adoptium into the launcher's own folder,
// so players need neither CurseForge nor a system Java install.
const JAVA_MAJOR = 21

function adoptiumUrl(): string | null {
  const os = process.platform === 'win32' ? 'windows' : process.platform === 'darwin' ? 'mac' : 'linux'
  const arch = process.arch === 'arm64' ? 'aarch64' : process.arch === 'x64' ? 'x64' : null
  if (!arch) return null
  return `https://api.adoptium.net/v3/binary/latest/${JAVA_MAJOR}/ga/${os}/${arch}/jre/hotspot/normal/eclipse`
}

function javaExe(home: string): string {
  if (process.platform === 'win32') return join(home, 'bin', 'javaw.exe')
  if (process.platform === 'darwin') return join(home, 'Contents', 'Home', 'bin', 'java')
  return join(home, 'bin', 'java')
}

export function getBundledJava(gameDir: string): string | null {
  const exe = javaExe(join(gameDir, 'runtime', `jre-${JAVA_MAJOR}`))
  return existsSync(exe) ? exe : null
}

export async function ensureBundledJava(
  gameDir: string,
  onProgress?: (message: string) => void
): Promise<string> {
  const existing = getBundledJava(gameDir)
  if (existing) return existing

  const url = adoptiumUrl()
  if (!url) throw new Error(`Architecture non supportée pour Java : ${process.arch}`)

  const runtimeDir = join(gameDir, 'runtime')
  const tmpDir = join(runtimeDir, `tmp-${Date.now()}`)
  const target = join(runtimeDir, `jre-${JAVA_MAJOR}`)
  await ensureDir(tmpDir)

  try {
    onProgress?.(`Téléchargement de Java ${JAVA_MAJOR}…`)
    const res = await fetch(url)
    if (!res.ok) throw new Error(`Téléchargement de Java impossible (HTTP ${res.status})`)
    const archive = join(tmpDir, process.platform === 'win32' ? 'jre.zip' : 'jre.tar.gz')
    await writeFile(archive, Buffer.from(await res.arrayBuffer()))

    onProgress?.(`Installation de Java ${JAVA_MAJOR}…`)
    if (process.platform === 'win32') {
      // Try tar first (Windows 10 1803+ ships bsdtar); fall back to PowerShell Expand-Archive
      try {
        await execFileAsync('tar', ['-xf', archive, '-C', tmpDir], { windowsHide: true })
      } catch {
        await execFileAsync(
          'powershell',
          ['-NoProfile', '-NonInteractive', '-Command',
            `Expand-Archive -LiteralPath '${archive}' -DestinationPath '${tmpDir}' -Force`],
          { windowsHide: true }
        )
      }
    } else {
      await execFileAsync('tar', ['-xf', archive, '-C', tmpDir])
    }
    await remove(archive)

    // Archive contains a single top-level folder like jdk-21.0.x+y-jre
    const [top] = (await readdir(tmpDir)).filter((n) => !n.startsWith('.'))
    if (!top) throw new Error('Archive Java vide')
    await remove(target)
    await move(join(tmpDir, top), target)
  } finally {
    await remove(tmpDir).catch(() => {})
  }

  const exe = getBundledJava(gameDir)
  if (!exe) throw new Error('Java installé mais exécutable introuvable')
  return exe
}
