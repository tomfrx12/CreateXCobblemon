import { app, BrowserWindow, shell, ipcMain } from 'electron'
import { join } from 'path'
import { is } from '@electron-toolkit/utils'
import { autoUpdater } from 'electron-updater'
import { registerAuthHandlers } from './auth/auth-handlers'
import { registerUpdaterHandlers } from './updater/updater-handlers'
import { registerLauncherHandlers } from './launcher/launcher-handlers'
import { registerSettingsHandlers } from './ipc/settings-handlers'
import { getSettings } from './ipc/settings-store'
import { IPC } from '../shared/ipc-channels'

let mainWindow: BrowserWindow | null = null

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 720,
    minWidth: 960,
    minHeight: 600,
    frame: false,
    backgroundColor: '#0f172a',
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true
    }
  })

  mainWindow.on('ready-to-show', () => mainWindow?.show())

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })

  if (is.dev && process.env.ELECTRON_RENDERER_URL) {
    mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  createWindow()

  // Enregistre tous les handlers IPC
  registerAuthHandlers()
  registerUpdaterHandlers(mainWindow!)
  registerLauncherHandlers(mainWindow!)
  registerSettingsHandlers()

  ipcMain.handle(IPC.GET_APP_VERSION, () => app.getVersion())

  ipcMain.on(IPC.WINDOW_MINIMIZE, () => mainWindow?.minimize())
  ipcMain.on(IPC.WINDOW_CLOSE, () => mainWindow?.close())

  ipcMain.handle(IPC.OPEN_GAME_DIR, () => {
    const settings = getSettings()
    const dir = settings.gameDir ?? join(app.getPath('appData'), '.createxcobblemon')
    shell.openPath(dir)
  })

  // Auto-update du launcher (vérif silencieuse au démarrage)
  if (!is.dev) {
    autoUpdater.checkForUpdatesAndNotify()
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
