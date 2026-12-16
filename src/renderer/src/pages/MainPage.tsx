import { useEffect, useState } from 'react'
import { TitleBar } from '../components/TitleBar'
import type { AuthProfile, UpdateStatus, LaunchStatus } from '../../../shared/types'

interface Props {
  profile: AuthProfile
  onLogout: () => void
  onSettings: () => void
}

function formatSpeed(bytesPerSec: number): string {
  if (bytesPerSec > 1024 * 1024) return `${(bytesPerSec / 1024 / 1024).toFixed(1)} Mo/s`
  if (bytesPerSec > 1024) return `${(bytesPerSec / 1024).toFixed(0)} Ko/s`
  return `${bytesPerSec.toFixed(0)} o/s`
}

export function MainPage({ profile, onLogout, onSettings }: Props): JSX.Element {
  const [updateStatus, setUpdateStatus] = useState<UpdateStatus>({ type: 'idle' })
  const [launchStatus, setLaunchStatus] = useState<LaunchStatus>({ type: 'idle' })
  const [needsUpdate, setNeedsUpdate] = useState<boolean | null>(null)
  const [devMode, setDevMode] = useState(false)

  useEffect(() => {
    window.api.settings.get().then((s) => setDevMode(!!s.devMode))
  }, [])

  // Enregistre les listeners IPC et vérifie la mise à jour au montage
  useEffect(() => {
    const unsubUpdate = window.api.update.onStatus(setUpdateStatus)
    const unsubLaunch = window.api.launch.onStatus(setLaunchStatus)

    checkUpdate()

    return () => {
      unsubUpdate()
      unsubLaunch()
    }
  }, [])

  async function checkUpdate(): Promise<void> {
    try {
      const result = await window.api.update.check()
      setNeedsUpdate(result.hasUpdate)
      if (!result.hasUpdate) setUpdateStatus({ type: 'up-to-date' })
    } catch {
      setUpdateStatus({ type: 'error', message: 'Impossible de contacter le serveur.' })
    }
  }

  async function handleUpdate(): Promise<void> {
    await window.api.update.start()
    setNeedsUpdate(false)
  }

  async function handlePlay(): Promise<void> {
    await window.api.launch.start()
  }

  async function handleLogout(): Promise<void> {
    await window.api.auth.logout()
    onLogout()
  }

  const isGameRunning = launchStatus.type === 'running' || launchStatus.type === 'launching'
  const isUpdating = updateStatus.type === 'downloading' || updateStatus.type === 'checking'
  const isReady = needsUpdate === false && !isGameRunning && !isUpdating

  return (
    <div className="flex h-full flex-col bg-gradient-to-b from-slate-900 to-slate-950">
      {/* Barre de titre draggable avec contrôles fenêtre */}
      <TitleBar />

      {/* Header infos joueur */}
      <header className="flex items-center justify-between px-6 py-2 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <h1 className="font-minecraft text-xs text-green-400">CreateXCobblemon</h1>
          {devMode && (
            <span className="rounded bg-amber-600 px-1.5 py-0.5 text-[10px] font-bold text-white">DEV</span>
          )}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-slate-300 text-sm">{profile.name}</span>
          <button
            onClick={handleLogout}
            className="text-slate-500 hover:text-slate-300 text-xs transition-colors"
          >
            Déconnexion
          </button>
        </div>
      </header>

      {/* Contenu principal */}
      <main className="flex flex-1 flex-col items-center justify-center gap-6 p-8">
        {/* Badge de version */}
        <div className="text-center space-y-1">
          <p className="text-slate-400 text-xs">NeoForge 1.21.1</p>
        </div>

        {/* Zone de statut */}
        <StatusDisplay updateStatus={updateStatus} launchStatus={launchStatus} />

        {/* Boutons d'action */}
        <div className="flex flex-col items-center gap-3">
          {updateStatus.type === 'error' && (
            <button
              onClick={checkUpdate}
              className="text-slate-400 hover:text-slate-200 text-sm underline transition-colors"
            >
              Réessayer
            </button>
          )}

          {needsUpdate && updateStatus.type !== 'downloading' && (
            <button
              onClick={handleUpdate}
              disabled={isUpdating}
              className="rounded-lg px-10 py-4 bg-amber-600 hover:bg-amber-500 disabled:bg-slate-700 text-white font-semibold text-base transition-colors"
            >
              Mettre à jour le modpack
            </button>
          )}

          <button
            onClick={handlePlay}
            disabled={!isReady}
            className="rounded-lg px-14 py-5 bg-green-600 hover:bg-green-500 disabled:bg-slate-700 disabled:cursor-not-allowed text-white font-bold text-xl transition-colors shadow-lg shadow-green-900/30"
          >
            {launchStatus.type === 'launching' ? 'Lancement…' : isGameRunning ? 'En jeu' : 'JOUER'}
          </button>

          {isGameRunning && (
            <button
              onClick={() => window.api.launch.stop()}
              className="text-slate-500 hover:text-red-400 text-sm transition-colors"
            >
              Forcer l'arrêt
            </button>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="flex items-center justify-between px-6 py-2 border-t border-slate-800 text-slate-600 text-xs">
        <button onClick={() => window.api.openGameDir()} className="hover:text-slate-400 transition-colors">
          Ouvrir le dossier de jeu
        </button>
        <div className="flex items-center gap-4">
          <button onClick={onSettings} className="hover:text-slate-400 transition-colors">
            ⚙ Paramètres
          </button>
          <AppVersion />
        </div>
      </footer>
    </div>
  )
}

function StatusDisplay({
  updateStatus,
  launchStatus
}: {
  updateStatus: UpdateStatus
  launchStatus: LaunchStatus
}): JSX.Element {
  if (launchStatus.type === 'error') {
    return <StatusBadge color="red">{launchStatus.message}</StatusBadge>
  }
  if (launchStatus.type === 'running') {
    return <StatusBadge color="green">Minecraft est en cours d'exécution</StatusBadge>
  }
  if (launchStatus.type === 'launching') {
    return <StatusBadge color="yellow">{launchStatus.message ?? 'Lancement de Minecraft…'}</StatusBadge>
  }
  if (updateStatus.type === 'error') {
    return <StatusBadge color="red">{updateStatus.message}</StatusBadge>
  }
  if (updateStatus.type === 'checking') {
    return <StatusBadge color="blue">Vérification des mises à jour…</StatusBadge>
  }
  if (updateStatus.type === 'downloading') {
    return (
      <div className="w-full max-w-sm space-y-2">
        <div className="flex justify-between text-xs text-slate-400">
          <span className="truncate max-w-[200px]">{updateStatus.file}</span>
          <span>{formatSpeed(updateStatus.speed)}</span>
        </div>
        <div className="h-2 rounded-full bg-slate-700 overflow-hidden">
          <div
            className="h-full bg-green-500 transition-all duration-300"
            style={{ width: `${updateStatus.progress}%` }}
          />
        </div>
        <p className="text-center text-xs text-slate-400">{updateStatus.progress}%</p>
      </div>
    )
  }
  if (updateStatus.type === 'up-to-date' || updateStatus.type === 'ready') {
    return <StatusBadge color="green">Modpack à jour</StatusBadge>
  }
  return <StatusBadge color="slate">Vérification…</StatusBadge>
}

function StatusBadge({
  children,
  color
}: {
  children: React.ReactNode
  color: 'green' | 'red' | 'yellow' | 'blue' | 'slate'
}): JSX.Element {
  const colors = {
    green: 'bg-green-900/30 border-green-700 text-green-300',
    red: 'bg-red-900/30 border-red-700 text-red-300',
    yellow: 'bg-yellow-900/30 border-yellow-700 text-yellow-300',
    blue: 'bg-blue-900/30 border-blue-700 text-blue-300',
    slate: 'bg-slate-800 border-slate-600 text-slate-400'
  }
  return (
    <span className={`rounded-lg border px-4 py-2 text-sm ${colors[color]}`}>{children}</span>
  )
}

function AppVersion(): JSX.Element {
  const [version, setVersion] = useState('…')
  useEffect(() => {
    window.api.getAppVersion().then(setVersion)
  }, [])
  return <span>v{version}</span>
}
