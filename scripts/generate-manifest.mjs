#!/usr/bin/env node
/**
 * Génère server/data/pack/version.json à partir des fichiers du modpack.
 *
 * Usage :
 *   node scripts/generate-manifest.mjs --version 1.2.0 --base-url https://monvps.fr
 *
 * Il scanne server/data/pack/ (hors version.json lui-même),
 * calcule le SHA256 de chaque fichier, et écrit version.json.
 */

import { createHash } from 'crypto'
import { createReadStream, statSync } from 'fs'
import { readdir, writeFile } from 'fs/promises'
import { join, relative } from 'path'

// ── Args ──────────────────────────────────────────────────────────────────────
const args = process.argv.slice(2)
const get = (flag) => { const i = args.indexOf(flag); return i !== -1 ? args[i + 1] : null }

const version   = get('--version')  ?? '1.0.0'
const baseUrl   = get('--base-url') ?? 'http://localhost:8080'
const packDir   = get('--pack-dir') ?? new URL('../server/data/pack', import.meta.url).pathname
const outFile   = join(packDir, 'version.json')

// ── Helpers ───────────────────────────────────────────────────────────────────
function sha256(filePath) {
  return new Promise((resolve, reject) => {
    const hash = createHash('sha256')
    createReadStream(filePath)
      .on('data', d => hash.update(d))
      .on('end',  () => resolve(hash.digest('hex')))
      .on('error', reject)
  })
}

async function walk(dir, base = dir) {
  const entries = await readdir(dir, { withFileTypes: true })
  const files = []
  for (const e of entries) {
    const full = join(dir, e.name)
    if (e.isDirectory()) {
      files.push(...await walk(full, base))
    } else {
      files.push(full)
    }
  }
  return files
}

// ── Main ──────────────────────────────────────────────────────────────────────
const allFiles = (await walk(packDir))
  .filter(f => f !== outFile)           // exclut version.json lui-même
  .filter(f => !f.endsWith('.gitkeep')) // exclut les placeholders git
  .filter(f => !f.endsWith('Zone.Identifier')) // métadonnées Windows (copie depuis l'Explorateur)

console.log(`Scanning ${allFiles.length} files in ${packDir}…`)

const files = await Promise.all(allFiles.map(async (abs) => {
  const rel  = relative(packDir, abs).replace(/\\/g, '/') // normalise Windows paths
  const sha256sum = await sha256(abs)
  const size = statSync(abs).size
  return {
    path: rel,
    sha256: sha256sum,
    size,
    url: `${baseUrl}/pack/${rel}`
  }
}))

const manifest = {
  version,
  mcVersion: '1.21.1',
  neoforgeVersion: '21.1.x', // à ajuster
  files
}

await writeFile(outFile, JSON.stringify(manifest, null, 2))
console.log(`✓ version.json written (v${version}, ${files.length} files)`)
console.log(`  → ${outFile}`)
