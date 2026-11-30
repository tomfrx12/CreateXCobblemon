import { Client } from 'minecraft-launcher-core'
import { app } from 'electron'
import { join } from 'path'
import { ensureDir, copyFile, pathExists, appendFile } from 'fs-extra'
import type { ChildProcess } from 'child_process'
import type { AuthProfile, LaunchStatus } from '../../shared/types'
import { getSettings } from '../ipc/settings-store'
import { detectJava } from './java-detect'
import { detectAssetsDir } from './assets-detect'

export type StatusCallback = (status: LaunchStatus) => void

let gameProcess: ChildProcess | null = null
let launcher: Client | null = null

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
  const javaPath = settings.javaPath ?? detectJava()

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

  onStatus({ type: 'launching' })

  launcher = new Client()

  const logFile = join(gameDir, '.launcher', 'java-output.log')
  await appendFile(logFile, `\n--- Launch ${new Date().toISOString()} ---\nassetsDir: ${assetsDir}\njavaPath: ${javaPath}\n`)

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
    launcher.on('arguments', (args: string[]) => {
      console.log('[MCLC] Arguments:', args.slice(0, 5).join(' ') + '...')
    })

    const proc = await launcher.launch({
      authorization: {
        access_token: profile.accessToken,
        client_token: profile.uuid,
        uuid: profile.uuid,
        name: profile.name,
        user_properties: {}
      },
      root: gameDir,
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
      overrides: {
        gameDirectory: gameDir,
        assetRoot: assetsDir,
        // NeoForge 21.x requires these JVM flags for internal reflection access
        jvmOptions: [
          '--add-opens', 'java.base/java.lang.invoke=ALL-UNNAMED',
          '--add-opens', 'java.base/java.util.jar=ALL-UNNAMED',
          '--add-opens', 'java.base/jdk.internal.loader=ALL-UNNAMED',
          '--add-opens', 'java.base/java.net=ALL-UNNAMED',
          '--add-opens', 'java.base/sun.security.util=ALL-UNNAMED',
        ]
      }
    })

    if (!proc) {
      gameProcess = null
      launcher = null
      onStatus({ type: 'error', message: 'Minecraft n\'a pas pu démarrer. Vérifie que Java est installé.' })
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
