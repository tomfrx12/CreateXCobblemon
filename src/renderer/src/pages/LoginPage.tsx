import { useState } from 'react'
import { TitleBar } from '../components/TitleBar'
import type { AuthProfile } from '../../../shared/types'

interface Props {
  onLogin: (profile: AuthProfile) => void
}

export function LoginPage({ onLogin }: Props): JSX.Element {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleLogin(): Promise<void> {
    setLoading(true)
    setError(null)
    try {
      const profile = await window.api.auth.login()
      onLogin(profile)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erreur de connexion'
      if (msg.includes('error.auth.minecraft.profile')) {
        setError('Ce compte Microsoft ne possède pas Minecraft Java Edition, ou le profil Minecraft n\'a pas encore été créé.')
      } else if (msg.includes('closed') || msg.includes('cancel') || msg.includes('abort')) {
        setError('Connexion annulée.')
      } else {
        setError(msg)
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex h-full flex-col bg-gradient-to-b from-slate-900 to-slate-950">
      <TitleBar />
      <div className="flex flex-1 flex-col items-center justify-center gap-8">
      {/* Logo / Titre */}
      <div className="text-center">
        <h1 className="font-minecraft text-2xl text-green-400 leading-relaxed mb-2">
          CreateX
          <br />
          Cobblemon
        </h1>
        <p className="text-slate-400 text-sm">NeoForge 1.21.1</p>
      </div>

      {/* Bouton login */}
      <button
        onClick={handleLogin}
        disabled={loading}
        className="
          flex items-center gap-3 rounded-lg px-8 py-4
          bg-green-600 hover:bg-green-500 disabled:bg-slate-700
          text-white font-semibold text-lg
          transition-colors duration-150
          shadow-lg shadow-green-900/30
        "
      >
        {loading ? (
          <>
            <span className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            Connexion en cours…
          </>
        ) : (
          <>
            <MicrosoftIcon />
            Se connecter avec Microsoft
          </>
        )}
      </button>

      {error && (
        <p className="rounded-lg bg-red-900/40 border border-red-700 px-4 py-2 text-red-300 text-sm max-w-sm text-center">
          {error}
        </p>
      )}

      <p className="text-slate-600 text-xs">
        Un compte Microsoft avec Minecraft Java Edition est requis
      </p>
      </div>
    </div>
  )
}

function MicrosoftIcon(): JSX.Element {
  return (
    <svg width="20" height="20" viewBox="0 0 21 21" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="1" y="1" width="9" height="9" fill="#F25022" />
      <rect x="11" y="1" width="9" height="9" fill="#7FBA00" />
      <rect x="1" y="11" width="9" height="9" fill="#00A4EF" />
      <rect x="11" y="11" width="9" height="9" fill="#FFB900" />
    </svg>
  )
}
