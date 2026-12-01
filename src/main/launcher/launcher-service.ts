import { Client } from 'minecraft-launcher-core'
import { app } from 'electron'
import { join } from 'path'
import { ensureDir, copyFile, pathExists, appendFile, readFile } from 'fs-extra'
import type { ChildProcess } from 'child_process'
import type { AuthProfile, LaunchStatus } from '../../shared/types'
import { getSettings } from '../ipc/settings-store'
import { detectJava, normalizeJavaPath } from './java-detect'
import { detectAssetsDir, detectInstallDir } from './assets-detect'

export type StatusCallback = (status: LaunchStatus) => void

let gameProcess: ChildProcess | null = null
let launcher: Client | null = null

// MCLC 3.x ignores arguments.jvm from version.json — NeoForge 21.x needs those args
// (module path -p, --add-modules, -DlibraryDirectory, etc.) to bootstrap correctly.
async function getNeoForgeJvmArgs(gameDir: string, neoforgeVersion: string): Promise<string[]> {
  const versionJsonPath = join(gameDir, 'versions', neoforgeVersion, `${neoforgeVersion}.json`)
  if (!await pathExists(versionJsonPath)) return []

  const versionJson = JSON.parse(await readFile(versionJsonPath, 'utf8'))
  const libraryDir = join(gameDir, 'libraries')
  const result: string[] = []

  for (const arg of (versionJson.arguments?.jvm ?? [])) {
    const values: unknown[] = typeof arg === 'string'
      ? [arg]
      : Array.isArray(arg?.value) ? arg.value : arg?.value ? [arg.value] : []

    for (const v of values) {
      if (typeof v !== 'string') continue
      // Skip args MCLC already handles — keep ${classpath} ones, resolved later in 'arguments' event
      if (v.includes('${natives_directory}') || v.includes('${launcher_') ||
          v.startsWith('-Xmx') || v.startsWith('-Xms') ||
          v.startsWith('-Xss') || v === '-cp') continue
      result.push(
        v
          .replace(/\$\{library_directory\}/g, libraryDir)
          .replace(/\$\{classpath_separator\}/g, process.platform === 'win32' ? ';' : ':')
      )
    }
  }

  return result
}

async function ensureServersdat(gameDir: string): Promise<void> {
  const dest = join(gameDir, 'servers.dat')
  if (await pathExists(dest)) return
  const src = join(app.getAppPath(), 'resources', 'servers.dat')
  if (await pathExists(src)) {
    await ensureDir(gameDir)
    await copyFile(src, dest)
  }
}

export async function launchGame(profile: AuthProfile, onStatus: StatusCallback): Promise<void> {
  if (gameProcess) {
    onStatus({ type: 'error', message: 'Une instance est déjà en cours.' })
    return
  }

  const settings = getSettings()
  const gameDir = settings.gameDir ?? join(app.getPath('appData'), '.createxcobblemon')
  const maxMem = settings.maxMemoryMb ?? 4096
  const customJava = settings.javaPath?.trim() ? settings.javaPath : null
  const javaPath = customJava ? normalizeJavaPath(customJava) : detectJava()

  if (customJava && !javaPath) {
    onStatus({
      type: 'error',
      message: `Chemin Java invalide : ${customJava}. Indique le fichier java.exe/javaw.exe (sans guillemets) ou laisse vide pour la détection automatique.`
    })
    return
  }

  if (!javaPath) {
    onStatus({
      type: 'error',
      message: 'Java 21 introuvable. Installe Java 21 ou configure le chemin dans les paramètres.'
    })
    return
  }

  await ensureDir(gameDir)
  await ensureServersdat(gameDir)

  const assetsDir = detectAssetsDir()
  if (!assetsDir) {
    onStatus({
      type: 'error',
      message: 'Assets Minecraft introuvables. Lance Minecraft au moins une fois depuis CurseForge ou le launcher officiel.'
    })
    return
  }

  // Use the existing launcher install as MCLC root so we reuse the patched NeoForge jar
  // (the jar MCLC would download lacks Minecraft classes — only the installed one is complete)
  const installDir = detectInstallDir() ?? gameDir

  onStatus({ type: 'launching' })

  launcher = new Client()

  const logFile = join(gameDir, '.launcher', 'java-output.log')
  await ensureDir(join(gameDir, '.launcher'))
  await appendFile(logFile, `\n--- Launch ${new Date().toISOString()} ---\nassetsDir: ${assetsDir}\njavaPath: ${javaPath}\n`)

  // MCLC reports *why* launch() returned null only through 'debug' events
  let lastDebug = ''
  launcher.on('debug', (msg: string) => {
    console.log('[MCLC]', msg)
    if (/couldn't start|failed to start|error/i.test(msg)) lastDebug = msg
    appendFile(logFile, `[DEBUG] ${msg}\n`).catch(() => {})
  })

  launcher.on('data', (data: string) => {
    console.log('[MC]', data)
    appendFile(logFile, data + '\n').catch(() => {})
  })

  launcher.on('close', (code: number) => {
    gameProcess = null
    launcher = null
    if (code === 0) {
      onStatus({ type: 'stopped' })
    } else {
      onStatus({ type: 'error', message: `Minecraft s'est arrêté avec le code ${code}` })
    }
  })

  try {
    const neoforgeJvmArgs = await getNeoForgeJvmArgs(installDir, 'neoforge-21.1.266')

    launcher.on('arguments', (args: string[]) => {
      // Resolve variables MCLC leaves unsubstituted in NeoForge JVM args
      const cpIndex = args.indexOf('-cp')
      const classpath = cpIndex !== -1 ? (args[cpIndex + 1] ?? '') : ''
      for (let i = 0; i < args.length; i++) {
        if (typeof args[i] !== 'string') continue
        let v = args[i] as string
        if (classpath) v = v.replace(/\$\{classpath\}/g, classpath)
        v = v.replace(/\$\{version_name\}/g, 'neoforge-21.1.266')
        args[i] = v
      }
      appendFile(logFile, `[ARGS] ${args.join(' ')}\n`).catch(() => {})
    })

    const proc = await launcher.launch({
      authorization: profile.mclcAuth ?? {
        access_token: profile.accessToken,
        client_token: profile.uuid,
        uuid: profile.uuid,
        name: profile.name,
        meta: { type: 'msa' },
        user_properties: {}
      },
      root: installDir,
      javaPath: javaPath !== 'java' && javaPath !== 'javaw' ? javaPath : undefined,
      version: {
        number: '1.21.1',
        type: 'release',
        custom: 'neoforge-21.1.266'
      },
      memory: {
        max: maxMem,
        min: Math.min(1024, maxMem)
      },
      customArgs: neoforgeJvmArgs,
      overrides: {
        gameDirectory: gameDir,
        assetRoot: assetsDir,
      }
    })

    if (!proc) {
      gameProcess = null
      launcher = null
      onStatus({
        type: 'error',
        message: `Minecraft n'a pas pu démarrer. ${lastDebug || 'Voir .launcher/java-output.log pour le détail.'}`
      })
      return
    }

    gameProcess = proc as unknown as ChildProcess
    onStatus({ type: 'running', pid: proc.pid ?? 0 })
  } catch (err: unknown) {
    gameProcess = null
    launcher = null
    const msg = err instanceof Error ? err.message : String(err)
    onStatus({ type: 'error', message: msg })
    throw err
  }
}

export function stopGame(): void {
  if (gameProcess) {
    gameProcess.kill()
    gameProcess = null
    launcher = null
  }
}

export function isRunning(): boolean {
  return gameProcess !== null
}
