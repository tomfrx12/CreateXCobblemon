import Store from 'electron-store'
import type { AuthProfile } from '../../shared/types'

const store = new Store<{ profile: AuthProfile | null }>({
  name: 'auth',
  encryptionKey: 'cxc-auth-v1',
  defaults: { profile: null }
})

export function getStoredProfile(): AuthProfile | null {
  return store.get('profile')
}

export function saveProfile(profile: AuthProfile): void {
  store.set('profile', profile)
}

export function clearProfile(): void {
  store.set('profile', null)
}
