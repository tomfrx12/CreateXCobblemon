import { existsSync } from 'fs'
import { join } from 'path'
import { homedir } from 'os'

export function detectAssetsDir(): string | null {
  const home = homedir()

  const candidates = [
    // CurseForge
    join(home, 'curseforge', 'minecraft', 'Install', 'assets'),
    // Official Minecraft launcher (AppData/Roaming)
    join(home, 'AppData', 'Roaming', '.minecraft', 'assets'),
    // Prism Launcher
    join(home, 'AppData', 'Roaming', 'PrismLauncher', 'assets'),
    // MultiMC
    join(home, 'AppData', 'Roaming', 'MultiMC', 'assets'),
    // ATLauncher
    join(home, 'AppData', 'Roaming', 'ATLauncher', 'assets'),
  ]

  for (const candidate of candidates) {
    // Un vrai dossier assets contient un sous-dossier indexes/
    if (existsSync(join(candidate, 'indexes'))) {
      console.log('[assets-detect] Found assets at:', candidate)
      return candidate
    }
  }

  return null
}
