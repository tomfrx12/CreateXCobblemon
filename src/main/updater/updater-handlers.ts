import { ipcMain, BrowserWindow } from 'electron'
import { IPC } from '../../shared/ipc-channels'
import { checkForPackUpdate, syncPack } from './updater-service'
import type { UpdateStatus } from '../../shared/types'

export function registerUpdaterHandlers(win: BrowserWindow): void {
  function sendStatus(status: UpdateStatus): void {
    win.webContents.send(IPC.UPDATE_STATUS, status)
  }

  ipcMain.handle(IPC.UPDATE_CHECK, async () => {
    sendStatus({ type: 'checking' })
    try {
      const result = await checkForPackUpdate()
      // Reset l'état dans tous les cas pour débloquer le bouton
      sendStatus(result.hasUpdate ? { type: 'idle' } : { type: 'up-to-date' })
      return result
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err)
      sendStatus({ type: 'error', message: `Serveur inaccessible : ${msg}` })
      return null
    }
  })

  ipcMain.handle(IPC.UPDATE_START, async () => {
    try {
      const { manifest } = await checkForPackUpdate()
      await syncPack(manifest, sendStatus)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err)
      sendStatus({ type: 'error', message: msg })
    }
  })
}
