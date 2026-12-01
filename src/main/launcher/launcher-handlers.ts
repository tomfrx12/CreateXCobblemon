import { ipcMain, BrowserWindow } from 'electron'
import { IPC } from '../../shared/ipc-channels'
import { launchGame, stopGame } from './launcher-service'
import { refreshProfile } from '../auth/auth-service'
import type { LaunchStatus } from '../../shared/types'

export function registerLauncherHandlers(win: BrowserWindow): void {
  function sendStatus(status: LaunchStatus): void {
    win.webContents.send(IPC.LAUNCH_STATUS, status)
  }

  ipcMain.handle(IPC.LAUNCH_START, async () => {
    const profile = await refreshProfile()
    if (!profile) {
      sendStatus({ type: 'error', message: 'Non connecté. Veuillez vous authentifier.' })
      return
    }
    await launchGame(profile, sendStatus)
  })

  ipcMain.handle(IPC.LAUNCH_STOP, () => {
    stopGame()
  })
}
