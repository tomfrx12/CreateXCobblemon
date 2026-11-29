import { Auth } from 'msmc'
import type { Minecraft } from 'msmc'
import type { AuthProfile } from '../../shared/types'
import { getStoredProfile, saveProfile, clearProfile } from './auth-store'

function minecraftToProfile(mc: Minecraft, refreshToken?: string): AuthProfile {
  return {
    uuid: mc.profile!.id,
    name: mc.profile!.name,
    accessToken: mc.mcToken,
    refreshToken,
    expiresAt: mc.exp * 1000 // msmc exp est en secondes
  }
}

export async function login(): Promise<AuthProfile> {
  const auth = new Auth()
  const xbox = await auth.launch('electron')
  const mc = await xbox.getMinecraft()
  const refreshToken = xbox.save()
  const profile = minecraftToProfile(mc, refreshToken)
  saveProfile(profile)
  return profile
}

export async function logout(): Promise<void> {
  clearProfile()
}

export function getProfile(): AuthProfile | null {
  return getStoredProfile()
}

export async function refreshProfile(): Promise<AuthProfile | null> {
  const stored = getStoredProfile()
  if (!stored) return null

  // Token encore valide (marge 5 min)
  if (stored.expiresAt && stored.expiresAt > Date.now() + 5 * 60 * 1000) {
    return stored
  }

  if (!stored.refreshToken) {
    clearProfile()
    return null
  }

  try {
    const auth = new Auth()
    const xbox = await auth.refresh(stored.refreshToken)
    const mc = await xbox.getMinecraft()
    const refreshToken = xbox.save()
    const profile = minecraftToProfile(mc, refreshToken)
    saveProfile(profile)
    return profile
  } catch {
    clearProfile()
    return null
  }
}
