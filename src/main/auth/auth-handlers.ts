import { ipcMain } from 'electron'
import { IPC } from '../../shared/ipc-channels'
import { login, logout, getProfile, refreshProfile } from './auth-service'

export function registerAuthHandlers(): void {
  ipcMain.handle(IPC.AUTH_LOGIN, () => login())
  ipcMain.handle(IPC.AUTH_LOGOUT, () => logout())
  ipcMain.handle(IPC.AUTH_GET_PROFILE, () => getProfile())
  ipcMain.handle(IPC.AUTH_REFRESH, () => refreshProfile())
}
