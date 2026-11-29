import { contextBridge, ipcRenderer } from 'electron'
import { IPC } from '../shared/ipc-channels'
import type { LauncherSettings, UpdateStatus, LaunchStatus } from '../shared/types'

// API exposée au renderer via window.api
const api = {
  // Auth
  auth: {
    login: () => ipcRenderer.invoke(IPC.AUTH_LOGIN),
    logout: () => ipcRenderer.invoke(IPC.AUTH_LOGOUT),
    getProfile: () => ipcRenderer.invoke(IPC.AUTH_GET_PROFILE),
    refresh: () => ipcRenderer.invoke(IPC.AUTH_REFRESH)
  },

  // Modpack update
  update: {
    check: () => ipcRenderer.invoke(IPC.UPDATE_CHECK),
    start: () => ipcRenderer.invoke(IPC.UPDATE_START),
    onStatus: (cb: (status: UpdateStatus) => void) => {
      const handler = (_: Electron.IpcRendererEvent, status: UpdateStatus) => cb(status)
      ipcRenderer.on(IPC.UPDATE_STATUS, handler)
      return () => ipcRenderer.off(IPC.UPDATE_STATUS, handler)
    }
  },

  // Launch
  launch: {
    start: () => ipcRenderer.invoke(IPC.LAUNCH_START),
    stop: () => ipcRenderer.invoke(IPC.LAUNCH_STOP),
    onStatus: (cb: (status: LaunchStatus) => void) => {
      const handler = (_: Electron.IpcRendererEvent, status: LaunchStatus) => cb(status)
      ipcRenderer.on(IPC.LAUNCH_STATUS, handler)
      return () => ipcRenderer.off(IPC.LAUNCH_STATUS, handler)
    }
  },

  // Settings
  settings: {
    get: (): Promise<LauncherSettings> => ipcRenderer.invoke(IPC.SETTINGS_GET),
    set: (patch: Partial<LauncherSettings>) => ipcRenderer.invoke(IPC.SETTINGS_SET, patch)
  },

  // System
  openGameDir: () => ipcRenderer.invoke(IPC.OPEN_GAME_DIR),
  getAppVersion: (): Promise<string> => ipcRenderer.invoke(IPC.GET_APP_VERSION),

  // Window controls
  window: {
    minimize: () => ipcRenderer.send(IPC.WINDOW_MINIMIZE),
    close: () => ipcRenderer.send(IPC.WINDOW_CLOSE)
  }
}

contextBridge.exposeInMainWorld('api', api)

export type ElectronAPI = typeof api
