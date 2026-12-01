import { join } from 'path'
import { pathExists } from 'fs-extra'
import { readdir } from 'fs/promises'
import { spawn } from 'child_process'

const COBBLEMON_JAR_PATTERN = /^Cobblemon-neoforge-.*\.jar$/i
const SENTINEL = join('showdown', 'lib', 'index.js')

export function isShowdownReady(gameDir: string): Promise<boolean> {
  return pathExists(join(gameDir, SENTINEL))
}

export async function setupShowdown(
  gameDir: string,
  onStatus: (msg: string) => void
): Promise<void> {
  const modsDir = join(gameDir, 'mods')
  const showdownDir = join(gameDir, 'showdown')

  const mods = await readdir(modsDir).catch(() => [] as string[])
  const cobblemonJar = mods.find((f) => COBBLEMON_JAR_PATTERN.test(f))
  if (!cobblemonJar) {
    console.warn('[showdown-setup] Cobblemon JAR not found in mods/')
    return
  }

  const jarPath = join(modsDir, cobblemonJar)
  onStatus('Extraction des fichiers Showdown (Cobblemon)…')

  // Use PowerShell + .NET System.IO.Compression to extract showdown.zip from inside the JAR.
  // No extra npm dependency needed — .NET is always available on Windows.
  const ps = `
Add-Type -Assembly System.IO.Compression.FileSystem
$jar = [System.IO.Compression.ZipFile]::OpenRead('${jarPath.replace(/'/g, "''")}')
try {
  $entry = $jar.Entries | Where-Object { $_.FullName -eq 'data/cobblemon/showdown.zip' }
  if (-not $entry) { Write-Error 'showdown.zip not found in JAR'; exit 1 }
  $ms = New-Object System.IO.MemoryStream
  $es = $entry.Open(); $es.CopyTo($ms); $es.Close(); $ms.Position = 0
  $inner = [System.IO.Compression.ZipArchive]::new($ms)
  try {
    $extracted = 0
    foreach ($e in $inner.Entries) {
      if ($e.Name -eq '') { continue }
      $dest = Join-Path '${showdownDir.replace(/'/g, "''")}' $e.FullName.Replace('/', [System.IO.Path]::DirectorySeparatorChar)
      if (Test-Path $dest) { continue }
      $dir = Split-Path $dest -Parent
      if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir -Force | Out-Null }
      $fs = [System.IO.File]::Create($dest)
      $es2 = $e.Open(); $es2.CopyTo($fs); $es2.Close(); $fs.Close()
      $extracted++
    }
    Write-Output "Extracted $extracted files"
  } finally { $inner.Dispose() }
} finally { $jar.Dispose() }
`

  await new Promise<void>((resolve, reject) => {
    const proc = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps], {
      stdio: ['ignore', 'pipe', 'pipe']
    })
    proc.stdout?.on('data', (d: Buffer) => {
      const line = d.toString().trim()
      if (line) {
        console.log('[showdown-setup]', line)
        onStatus(`Showdown : ${line}`)
      }
    })
    proc.stderr?.on('data', (d: Buffer) => {
      console.error('[showdown-setup]', d.toString().trim())
    })
    proc.on('close', (code) => {
      if (code === 0) resolve()
      else reject(new Error(`Showdown setup failed (code ${code})`))
    })
    proc.on('error', reject)
  })
}
