import { useEffect, useState } from 'react'
import { TitleBar } from '../components/TitleBar'
import type { LauncherSettings } from '../../../shared/types'

interface Props {
  onBack: () => void
}

export function SettingsPage({ onBack }: Props): JSX.Element {
  const [settings, setSettings] = useState<LauncherSettings | null>(null)
  const [saved, setSaved] = useState(false)
  const [javaPath, setJavaPath] = useState('')
  const [maxMemory, setMaxMemory] = useState(4096)
  const [gameDir, setGameDir] = useState('')
  const [devMode, setDevMode] = useState(false)

  useEffect(() => {
    window.api.settings.get().then((s) => {
      setSettings(s)
      setJavaPath(s.javaPath ?? '')
      setMaxMemory(s.maxMemoryMb)
      setGameDir(s.gameDir ?? '')
      setDevMode(!!s.devMode)
    })
  }, [])

  async function handleSave(): Promise<void> {
    await window.api.settings.set({
      javaPath: javaPath.trim() || undefined,
      maxMemoryMb: maxMemory,
      gameDir: gameDir.trim() || undefined,
      devMode
    })
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  if (!settings) {
    return (
      <div className="flex h-full items-center justify-center bg-slate-950">
        <span className="text-slate-400 text-sm animate-pulse">Chargement…</span>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col bg-gradient-to-b from-slate-900 to-slate-950">
      <TitleBar />

      <header className="flex items-center gap-3 px-6 py-3 border-b border-slate-800">
        <button
          onClick={onBack}
          className="text-slate-400 hover:text-slate-200 transition-colors text-sm"
        >
          ← Retour
        </button>
        <h1 className="text-slate-200 font-semibold text-sm">Paramètres</h1>
      </header>

      <main className="flex flex-1 flex-col gap-6 p-8 overflow-y-auto max-w-lg mx-auto w-full">
        {/* RAM */}
        <section className="space-y-3">
          <label className="text-slate-300 text-sm font-medium">
            Mémoire allouée à Minecraft
          </label>
          <div className="flex items-center gap-4">
            <input
              type="range"
              min={1024}
              max={16384}
              step={512}
              value={maxMemory}
              onChange={(e) => setMaxMemory(Number(e.target.value))}
              className="flex-1 accent-green-500"
            />
            <span className="text-slate-200 text-sm w-20 text-right">
              {maxMemory >= 1024 ? `${(maxMemory / 1024).toFixed(1)} Go` : `${maxMemory} Mo`}
            </span>
          </div>
          <p className="text-slate-500 text-xs">
            Recommandé : 4 Go minimum pour ce modpack.
          </p>
        </section>

        {/* Chemin Java */}
        <section className="space-y-2">
          <label className="text-slate-300 text-sm font-medium">
            Chemin vers Java 21
          </label>
          <input
            type="text"
            value={javaPath}
            onChange={(e) => setJavaPath(e.target.value)}
            placeholder="Détection automatique"
            className="w-full rounded-lg bg-slate-800 border border-slate-700 px-3 py-2 text-slate-200 text-sm placeholder-slate-500 focus:outline-none focus:border-green-600"
          />
          <p className="text-slate-500 text-xs">
            Laisser vide pour la détection automatique (CurseForge, Minecraft…).
          </p>
        </section>

        {/* Dossier de jeu */}
        <section className="space-y-2">
          <label className="text-slate-300 text-sm font-medium">
            Dossier de jeu
          </label>
          <input
            type="text"
            value={gameDir}
            onChange={(e) => setGameDir(e.target.value)}
            placeholder="Dossier par défaut (AppData)"
            className="w-full rounded-lg bg-slate-800 border border-slate-700 px-3 py-2 text-slate-200 text-sm placeholder-slate-500 focus:outline-none focus:border-green-600"
          />
          <p className="text-slate-500 text-xs">
            Laisser vide pour utiliser le dossier par défaut.
          </p>
        </section>

        {/* Mode dev — admins uniquement */}
        {settings.isAdmin && (
          <section className="space-y-2 rounded-lg border border-amber-700/60 bg-amber-950/30 p-4">
            <label className="flex items-center gap-3 text-amber-300 text-sm font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={devMode}
                onChange={(e) => setDevMode(e.target.checked)}
                className="accent-amber-500"
              />
              Mode dev (admin)
            </label>
            <p className="text-slate-400 text-xs">
              Pack servi par <code>pnpm server:dev</code> (localhost:8080), connexion au serveur de dev
              local (localhost:25565), installation séparée dans un dossier <code>-dev</code>.
            </p>
          </section>
        )}

        {/* Bouton sauvegarde */}
        <button
          onClick={handleSave}
          className="rounded-lg px-6 py-3 bg-green-600 hover:bg-green-500 text-white font-semibold text-sm transition-colors"
        >
          {saved ? '✓ Sauvegardé' : 'Sauvegarder'}
        </button>
      </main>
    </div>
  )
}
