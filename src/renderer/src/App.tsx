import { useEffect, useState } from 'react'
import { LoginPage } from './pages/LoginPage'
import { MainPage } from './pages/MainPage'
import { SettingsPage } from './pages/SettingsPage'
import type { AuthProfile } from '../../shared/types'

type Page = 'main' | 'settings'

export default function App(): JSX.Element {
  const [profile, setProfile] = useState<AuthProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState<Page>('main')

  useEffect(() => {
    window.api.auth.getProfile().then((p) => {
      setProfile(p)
      setLoading(false)
    })
  }, [])

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <span className="text-slate-400 text-sm animate-pulse">Chargement…</span>
      </div>
    )
  }

  if (!profile) {
    return <LoginPage onLogin={setProfile} />
  }

  if (page === 'settings') {
    return <SettingsPage onBack={() => setPage('main')} />
  }

  return (
    <MainPage
      profile={profile}
      onLogout={() => setProfile(null)}
      onSettings={() => setPage('settings')}
    />
  )
}
