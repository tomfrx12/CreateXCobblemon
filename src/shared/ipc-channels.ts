// Canaux IPC — toutes les constantes en un seul endroit
export const IPC = {
  // Auth
  AUTH_LOGIN: 'auth:login',
  AUTH_LOGOUT: 'auth:logout',
  AUTH_GET_PROFILE: 'auth:get-profile',
  AUTH_REFRESH: 'auth:refresh',

  // Modpack updater
  UPDATE_CHECK: 'update:check',
  UPDATE_START: 'update:start',
  UPDATE_STATUS: 'update:status', // main → renderer (event)
  UPDATE_PROGRESS: 'update:progress', // main → renderer (event)

  // Launcher
  LAUNCH_START: 'launch:start',
  LAUNCH_STATUS: 'launch:status', // main → renderer (event)
  LAUNCH_STOP: 'launch:stop',

  // Settings
  SETTINGS_GET: 'settings:get',
  SETTINGS_SET: 'settings:set',

  // System
  OPEN_GAME_DIR: 'system:open-game-dir',
  GET_APP_VERSION: 'system:get-app-version',

  // Window controls
  WINDOW_MINIMIZE: 'window:minimize',
  WINDOW_CLOSE: 'window:close'
} as const
