import { existsSync } from 'fs'
import { join } from 'path'
import { homedir } from 'os'

const INSTALL_CANDIDATES = [
  (home: string) => join(home, 'curseforge', 'minecraft', 'Install'),
  (home: string) => join(home, 'AppData', 'Roaming', '.minecraft'),
  (home: string) => join(home, 'AppData', 'Roaming', 'PrismLauncher'),
  (home: string) => join(home, 'AppData', 'Roaming', 'MultiMC'),
  (home: string) => join(home, 'AppData', 'Roaming', 'ATLauncher'),
]

// Returns the Minecraft install root that has a proper versions/ + assets/ structure.
// Used as MCLC root so we reuse the already-patched NeoForge jar instead of downloading
// a wrapper-only jar that lacks the Minecraft classes.
export function detectInstallDir(): string | null {
  const home = homedir()
  for (const fn of INSTALL_CANDIDATES) {
    const dir = fn(home)
    if (existsSync(join(dir, 'assets', 'indexes')) && existsSync(join(dir, 'versions'))) {
      console.log('[install-detect] Found install at:', dir)
      return dir
    }
  }
  return null
}

// Finds a Minecraft root containing versions/<version>/<version>.json.
// The launcher's own game dir (filled by the pack sync) wins over third-party installs.
export function findInstallWithVersion(version: string, preferred: string[] = []): string | null {
  const home = homedir()
  const dirs = [...preferred, ...INSTALL_CANDIDATES.map((fn) => fn(home))]
  for (const dir of dirs) {
    if (existsSync(join(dir, 'versions', version, `${version}.json`))) {
      console.log(`[install-detect] Found ${version} at:`, dir)
      return dir
    }
  }
  return null
}

export function detectAssetsDir(): string | null {
  const home = homedir()
  for (const fn of INSTALL_CANDIDATES) {
    const candidate = join(fn(home), 'assets')
    if (existsSync(join(candidate, 'indexes'))) {
      console.log('[assets-detect] Found assets at:', candidate)
      return candidate
    }
  }
  return null
}
