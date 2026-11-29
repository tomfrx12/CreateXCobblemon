import { ipcMain } from 'electron'
import { IPC } from '../../shared/ipc-channels'
import { getSettings, setSettings } from './settings-store'
import type { LauncherSettings } from '../../shared/types'

export function registerSettingsHandlers(): void {
  ipcMain.handle(IPC.SETTINGS_GET, () => getSettings())
  ipcMain.handle(IPC.SETTINGS_SET, (_e, patch: Partial<LauncherSettings>) => setSettings(patch))
}
