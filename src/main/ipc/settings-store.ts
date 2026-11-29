import Store from 'electron-store'
import { app } from 'electron'
import { join } from 'path'
import type { LauncherSettings } from '../../shared/types'

// L'URL VPS n'est PAS stockée dans electron-store — c'est une config de build.
// En dev : localhost:8080 (pnpm run server:dev)
// En prod : remplace par ton vrai domaine
const VPS_BASE_URL = process.env.NODE_ENV === 'development'
  ? 'http://localhost:8080'
  : 'https://createxcobblemon-launcher.tom-fourneaux.fr'

const DEFAULT_SETTINGS: LauncherSettings = {
  maxMemoryMb: 4096,
  gameDir: join(app.getPath('appData'), '.createxcobblemon'),
  windowWidth: 1280,
  windowHeight: 720
}

const store = new Store<{ settings: Omit<LauncherSettings, 'vpsBaseUrl' | 'launcherUpdateUrl'> }>({
  name: 'config',
  defaults: { settings: DEFAULT_SETTINGS }
})

export function getSettings(): LauncherSettings {
  const stored = store.get('settings')
  return {
    ...stored,
    vpsBaseUrl: VPS_BASE_URL,
    launcherUpdateUrl: `${VPS_BASE_URL}/launcher/updates`
  }
}

export function setSettings(patch: Partial<LauncherSettings>): LauncherSettings {
  const current = getSettings()
  const updated = { ...current, ...patch }
  store.set('settings', updated)
  return updated
}
