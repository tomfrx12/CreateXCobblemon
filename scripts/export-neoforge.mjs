#!/usr/bin/env node
/**
 * Exporte les fichiers NeoForge depuis l'install CurseForge
 * vers server/data/pack/ en ne copiant que les librairies vraiment utilisées.
 *
 * Usage :
 *   node scripts/export-neoforge.mjs
 *     --install  /mnt/c/build/neoforge-client  (sortie de l'installeur NeoForge --install-client)
 *     --version  "neoforge-21.1.266"
 *     --mc       "1.21.1"
 */

import {
  readFileSync, existsSync, mkdirSync,
  copyFileSync, statSync, readdirSync
} from 'fs'
import { join, dirname, resolve } from 'path'
import { fileURLToPath } from 'url'

const __dir = dirname(fileURLToPath(import.meta.url))

// ── Args ──────────────────────────────────────────────────────────────────────
const args   = process.argv.slice(2)
const get    = (f) => { const i = args.indexOf(f); return i !== -1 ? args[i + 1] : null }

const installDir = (get('--install') ?? '/mnt/c/build/neoforge-client').replace(/\\/g, '/')
const nfVersion  = get('--version')  ?? 'neoforge-21.1.266'
const mcVersion  = get('--mc')       ?? '1.21.1'
const outDir     = resolve(__dir, '../server/data/pack')

// ── Helpers ───────────────────────────────────────────────────────────────────
const mb = (b) => (b / 1024 / 1024).toFixed(1) + ' MB'

function readJson(p) {
  if (!existsSync(p)) { console.error(`  ✗ Introuvable: ${p}`); return null }
  return JSON.parse(readFileSync(p, 'utf8'))
}

function safeCopy(src, dest) {
  if (!existsSync(src)) return false
  mkdirSync(dirname(dest), { recursive: true })
  copyFileSync(src, dest)
  return true
}

function walkDir(dir) {
  const results = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) results.push(...walkDir(full))
    else results.push(full)
  }
  return results
}

function collectLibraries(versionJson) {
  const libs = []
  for (const lib of (versionJson.libraries ?? [])) {
    // Ignore les natives non-Linux
    if (lib.rules) {
      const allowed = lib.rules.some(r =>
        r.action === 'allow' && (!r.os || r.os.name === 'linux' || r.os.name === 'windows')
      )
      if (!allowed) continue
    }
    if (lib.downloads?.artifact?.path) {
      libs.push(lib.downloads.artifact.path)
    }
  }
  return libs
}

// ── Main ──────────────────────────────────────────────────────────────────────
console.log(`\n📦 Export NeoForge ${nfVersion} (MC ${mcVersion})`)
console.log(`   source : ${installDir}`)
console.log(`   dest   : ${outDir}\n`)

let totalFiles = 0
let totalBytes = 0

// 1. Copie versions/neoforge-21.1.266/ et versions/1.21.1/
for (const v of [nfVersion, mcVersion]) {
  const srcDir = join(installDir, 'versions', v)
  if (!existsSync(srcDir)) { console.error(`✗ Version introuvable: ${srcDir}`); continue }

  const files = walkDir(srcDir)
  for (const src of files) {
    const rel  = src.slice(srcDir.length).replace(/\\/g, '/')
    const dest = join(outDir, 'versions', v, rel)
    if (safeCopy(src, dest)) {
      totalBytes += statSync(src).size
      totalFiles++
    }
  }
  console.log(`✓ versions/${v}/ — ${files.length} fichier(s)`)
}

// 2. Librairies : uniquement celles référencées dans les JSONs
const nfJson = readJson(join(installDir, 'versions', nfVersion, `${nfVersion}.json`))
const mcJson = readJson(join(installDir, 'versions', mcVersion, `${mcVersion}.json`))

const libPaths = [...new Set([
  ...(nfJson ? collectLibraries(nfJson) : []),
  ...(mcJson ? collectLibraries(mcJson) : [])
])]

console.log(`\n📚 Librairies référencées : ${libPaths.length}`)

let copied = 0, missing = 0
for (const relPath of libPaths) {
  const src  = join(installDir, 'libraries', relPath)
  const dest = join(outDir, 'libraries', relPath)
  if (safeCopy(src, dest)) {
    totalBytes += statSync(src).size
    totalFiles++
    copied++
  } else {
    missing++
    // Les librairies manquantes seront téléchargées par MCLC au premier lancement
  }
}

console.log(`✓ ${copied} copiées${missing > 0 ? `, ${missing} absentes (MCLC les téléchargera)` : ''}`)

// ── Jars générés par l'installeur (absents du json, indispensables au runtime) ──
// FML charge le client patché + universal depuis net/neoforged/neoforge/<ver>/
// et le client "extra" (ressources vanilla) depuis net/minecraft/client/<mc>-<neoform>/
const nfVer      = nfVersion.replace(/^neoforge-/, '')
const gameArgs   = nfJson?.arguments?.game ?? []
const neoFormIdx = gameArgs.indexOf('--fml.neoFormVersion')
const neoForm    = neoFormIdx !== -1 ? gameArgs[neoFormIdx + 1] : null

const generatedDirs = [
  join('net', 'neoforged', 'neoforge', nfVer),
  ...(neoForm ? [join('net', 'minecraft', 'client', `${mcVersion}-${neoForm}`)] : [])
]

let generated = 0
for (const rel of generatedDirs) {
  const srcDir = join(installDir, 'libraries', rel)
  if (!existsSync(srcDir)) { console.error(`  ✗ Introuvable: ${srcDir}`); continue }
  for (const name of readdirSync(srcDir)) {
    // slim/mappings/.cache ne servent qu'à l'installeur
    if (!name.endsWith('.jar') || name.endsWith('-slim.jar')) continue
    const src = join(srcDir, name)
    if (safeCopy(src, join(outDir, 'libraries', rel, name))) {
      totalBytes += statSync(src).size
      totalFiles++
      generated++
    }
  }
}
console.log(`✓ ${generated} jar(s) générés par l'installeur copiés`)
if (generated === 0) console.error('  ✗ Aucun jar NeoForge généré trouvé — as-tu lancé l\'installeur avec --install-client ?')
console.log(`\n✅ ${totalFiles} fichiers — ${mb(totalBytes)} total`)
console.log(`\n👉 Lance maintenant :`)
console.log(`   node scripts/generate-manifest.mjs --version 1.0.0 --base-url http://localhost:8080\n`)
