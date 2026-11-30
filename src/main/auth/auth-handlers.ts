import { ipcMain } from 'electron'
import { IPC } from '../../shared/ipc-channels'
import { login, logout, getProfile, refreshProfile } from './auth-service'

function safeError(err: unknown): Error {
  if (err instanceof Error) return err
  return new Error(typeof err === 'string' ? err : JSON.stringify(err))
}

export function registerAuthHandlers(): void {
  ipcMain.handle(IPC.AUTH_LOGIN, async () => {
    try { return await login() } catch (err) { throw safeError(err) }
  })
  ipcMain.handle(IPC.AUTH_LOGOUT, () => logout())
  ipcMain.handle(IPC.AUTH_GET_PROFILE, () => getProfile())
  ipcMain.handle(IPC.AUTH_REFRESH, () => refreshProfile())
}
