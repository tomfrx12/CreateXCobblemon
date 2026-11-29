import { existsSync } from 'fs'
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
          'C:\\Program Files\\Java\\jdk-21\\bin\\javaw.exe',
          'C:\\Program Files\\Eclipse Adoptium\\jdk-21.0.0.0-hotspot\\bin\\javaw.exe',
          'C:\\Program Files\\Microsoft\\jdk-21.0.0.0\\bin\\javaw.exe'
        ]
      : [
          '/usr/bin/java',
          '/usr/local/bin/java',
          '/opt/java/21/bin/java'
        ]

  return [...curseforgeCandidates, ...officialCandidates, ...classicCandidates, ...systemCandidates]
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
