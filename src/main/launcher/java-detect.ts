import { existsSync, readdirSync, statSync } from 'fs'
import { join } from 'path'
import { execSync } from 'child_process'
import { homedir } from 'os'

// Candidates ordered by preference (javaw on Windows avoids black console window)
function getCandidates(): string[] {
  const home = homedir()
  const exe = process.platform === 'win32' ? 'javaw.exe' : 'java'

  // CurseForge bundles Java per-runtime-version; Java 21 is "java-runtime-delta"
  const curseforgeBase = join(home, 'curseforge', 'minecraft', 'Install', 'runtime')
  const runtimes = ['java-runtime-delta', 'java-runtime-gamma', 'java-runtime-beta']
  const curseforgeCandidates = runtimes.flatMap((rt) => [
    join(curseforgeBase, rt, 'windows-x64', rt, 'bin', exe),
    join(curseforgeBase, rt, 'windows-x86', rt, 'bin', exe),
    join(curseforgeBase, rt, 'mac-os', rt, 'jre.bundle', 'Contents', 'Home', 'bin', 'java'),
    join(curseforgeBase, rt, 'linux', rt, 'bin', 'java')
  ])

  // Official Minecraft launcher (MS Store path)
  const minecraftRuntimeBase = join(
    home,
    'AppData',
    'Local',
    'Packages',
    'Microsoft.4297127D64EC6_8wekyb3d8bbwe',
    'LocalCache',
    'Local',
    'runtime'
  )
  const officialCandidates = runtimes.map((rt) =>
    join(minecraftRuntimeBase, rt, 'windows-x64', rt, 'bin', exe)
  )

  // Classic Minecraft launcher
  const classicRuntimeBase = join(home, 'AppData', 'Roaming', '.minecraft', 'runtime')
  const classicCandidates = runtimes.map((rt) =>
    join(classicRuntimeBase, rt, 'windows-x64', rt, 'bin', exe)
  )

  // Common system installs
  const systemCandidates =
    process.platform === 'win32'
      ? [
          // Scan real install folders instead of guessing exact version numbers
          ...['Java', 'Eclipse Adoptium', 'Microsoft', 'Zulu', 'Amazon Corretto'].flatMap((vendor) =>
            listSubdirs(join('C:\\Program Files', vendor)).map((d) => join(d, 'bin', 'javaw.exe'))
          )
        ]
      : [
          '/usr/bin/java',
          '/usr/local/bin/java',
          '/opt/java/21/bin/java'
        ]

  // Launcher-specific runtimes (CurseForge, official launcher) are only a last-resort fallback
  return [...systemCandidates, ...curseforgeCandidates, ...officialCandidates, ...classicCandidates]
}

function listSubdirs(dir: string): string[] {
  try {
    return readdirSync(dir)
      .map((n) => join(dir, n))
      .filter((p) => statSync(p).isDirectory())
      .sort()
      .reverse()
  } catch {
    return []
  }
}

/**
 * Cleans a user-provided Java path: strips surrounding quotes/spaces and accepts
 * a JDK folder or its bin folder. Returns null if no executable is found.
 */
export function normalizeJavaPath(raw: string | undefined | null): string | null {
  if (!raw) return null
  let p = raw.trim().replace(/^["']+|["']+$/g, '').trim()
  if (!p) return null
  if (p === 'java' || p === 'javaw') return p

  if (existsSync(p) && statSync(p).isDirectory()) {
    const exes = process.platform === 'win32' ? ['javaw.exe', 'java.exe'] : ['java']
    const found = [p, join(p, 'bin')]
      .flatMap((d) => exes.map((e) => join(d, e)))
      .find((c) => existsSync(c))
    if (!found) return null
    p = found
  }

  // Prefer javaw.exe next to java.exe (no black console window)
  if (process.platform === 'win32' && /java\.exe$/i.test(p)) {
    const w = p.replace(/java\.exe$/i, 'javaw.exe')
    if (existsSync(w)) p = w
  }

  return existsSync(p) ? p : null
}

function isJava21OrHigher(javaPath: string): boolean {
  try {
    const output = execSync(`"${javaPath}" -version 2>&1`, {
      encoding: 'utf8',
      timeout: 5000,
      windowsHide: true
    })
    const match = output.match(/version "(\d+)/i)
    if (match) {
      const major = parseInt(match[1], 10)
      return major >= 21
    }
    return false
  } catch {
    return false
  }
}

export function detectJava(): string | null {
  for (const candidate of getCandidates()) {
    if (existsSync(candidate) && isJava21OrHigher(candidate)) {
      console.log('[java-detect] Found Java 21+ at:', candidate)
      return candidate
    }
  }

  // Last resort: system PATH
  try {
    const pathJava = process.platform === 'win32' ? 'javaw' : 'java'
    if (isJava21OrHigher(pathJava)) {
      console.log('[java-detect] Found Java 21+ in PATH')
      return pathJava
    }
  } catch {
    // not found
  }

  return null
}
