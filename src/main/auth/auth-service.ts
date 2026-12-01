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
    expiresAt: mc.exp, // mc.exp est déjà en millisecondes
    mclcAuth: mc.mclc() as Record<string, unknown>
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

  // Pas de refresh token → on ne peut pas renouveler, on utilise le token stocké tel quel
  if (!stored.refreshToken) return stored

  try {
    const auth = new Auth()
    const xbox = await auth.refresh(stored.refreshToken)
    const mc = await xbox.getMinecraft()
    const refreshToken = xbox.save()
    const profile = minecraftToProfile(mc, refreshToken)
    saveProfile(profile)
    return profile
  } catch {
    // Refresh token expiré (> 90 jours) ou révoqué → forcer une reconnexion
    clearProfile()
    return null
  }
}
