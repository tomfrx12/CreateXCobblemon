import Store from 'electron-store'
import { app } from 'electron'
import { join } from 'path'
import type { LauncherSettings } from '../../shared/types'
import { getStoredProfile } from '../auth/auth-store'
import { isAdminUuid } from '../admins'

// L'URL VPS n'est PAS stockée dans electron-store — c'est une config de build.
const PROD_BASE_URL = process.env.NODE_ENV === 'development'
  ? 'http://localhost:8080'
  : 'https://createxcobblemon-launcher.tom-fourneaux.fr'

// Mode dev (admins) : pack servi par `pnpm server:dev`, serveur MC local (dev-server/)
const DEV_BASE_URL = 'http://localhost:8080'

export const PROD_SERVER = { host: '88.182.118.246', port: 16001 }
export const DEV_SERVER = { host: 'localhost', port: 25565 }

type StoredSettings = Omit<LauncherSettings, 'vpsBaseUrl' | 'launcherUpdateUrl' | 'isAdmin'>

const DEFAULT_SETTINGS: StoredSettings = {
  maxMemoryMb: 4096,
  gameDir: join(app.getPath('appData'), '.createxcobblemon'),
  windowWidth: 1280,
  windowHeight: 720,
  devMode: false
}

const store = new Store<{ settings: StoredSettings }>({
  name: 'config',
  defaults: { settings: DEFAULT_SETTINGS }
})

export function isAdmin(): boolean {
  return isAdminUuid(getStoredProfile()?.uuid)
}

/** Mode dev effectif : activé ET compte admin connecté. */
export function isDevMode(): boolean {
  return !!store.get('settings').devMode && isAdmin()
}

export function getServerAddress(): { host: string; port: number } {
  return isDevMode() ? DEV_SERVER : PROD_SERVER
}

export function getSettings(): LauncherSettings {
  const stored = store.get('settings')
  const dev = isDevMode()
  const baseGameDir = stored.gameDir || DEFAULT_SETTINGS.gameDir!
  return {
    ...stored,
    devMode: dev,
    isAdmin: isAdmin(),
    // Install séparée en dev : le pack dev ne pollue pas l'install prod
    gameDir: dev ? `${baseGameDir}-dev` : baseGameDir,
    vpsBaseUrl: dev ? DEV_BASE_URL : PROD_BASE_URL,
    launcherUpdateUrl: `${PROD_BASE_URL}/launcher/updates`
  }
}

export function setSettings(patch: Partial<LauncherSettings>): LauncherSettings {
  // On ne stocke jamais les champs calculés (gameDir -dev, URLs, isAdmin)
  const { vpsBaseUrl: _u, launcherUpdateUrl: _l, isAdmin: _a, ...clean } = patch
  if (clean.devMode && !isAdmin()) clean.devMode = false
  // La page paramètres affiche le dossier -dev en mode dev : on stocke le dossier de base
  if (clean.gameDir && isDevMode() && clean.gameDir.endsWith('-dev')) clean.gameDir = clean.gameDir.slice(0, -4)
  store.set('settings', { ...store.get('settings'), ...clean })
  return getSettings()
}
