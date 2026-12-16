// Types partagés entre main et renderer

export interface PackFile {
  path: string
  sha256: string
  url: string
  size?: number
}

export interface VersionManifest {
  version: string
  mcVersion: string
  neoforgeVersion: string
  files: PackFile[]
  changelog?: string
}

export interface LocalMeta {
  version: string
  installedAt: string
}

export interface AuthProfile {
  uuid: string
  name: string
  accessToken: string
  refreshToken?: string
  expiresAt?: number
  mclcAuth?: Record<string, unknown>  // objet auth MCLC complet généré par mc.mclc()
}

export type UpdateStatus =
  | { type: 'idle' }
  | { type: 'checking' }
  | { type: 'up-to-date' }
  | { type: 'downloading'; progress: number; file: string; speed: number }
  | { type: 'ready' }
  | { type: 'error'; message: string }

export type LaunchStatus =
  | { type: 'idle' }
  | { type: 'launching'; message?: string }
  | { type: 'running'; pid: number }
  | { type: 'stopped' }
  | { type: 'error'; message: string }

export interface LauncherSettings {
  javaPath?: string
  maxMemoryMb: number
  gameDir?: string
  vpsBaseUrl: string
  launcherUpdateUrl: string
  windowWidth: number
  windowHeight: number
  /** Mode dev : pack local + serveur MC local (admins uniquement) */
  devMode?: boolean
  /** Calculé : le compte connecté est admin */
  isAdmin?: boolean
}
