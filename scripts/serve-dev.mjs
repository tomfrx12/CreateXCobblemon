#!/usr/bin/env node
/**
 * Serveur HTTP de dev pour server/data/ — remplace Docker en local.
 * Lance avec : node scripts/serve-dev.mjs  (port 8080 par défaut)
 */

import { createServer } from 'http'
import { createReadStream, statSync, existsSync } from 'fs'
import { join, extname, dirname } from 'path'
import { fileURLToPath } from 'url'

const PORT    = process.env.PORT ?? 8080
const dataDir = join(dirname(fileURLToPath(import.meta.url)), '../server/data')

const MIME = {
  '.jar':  'application/java-archive',
  '.json': 'application/json',
  '.yml':  'text/yaml',
  '.yaml': 'text/yaml',
  '.toml': 'text/plain',
  '.txt':  'text/plain',
  '.png':  'image/png',
  '.zip':  'application/zip',
}

const server = createServer((req, res) => {
  let urlPath
  try { urlPath = decodeURIComponent(req.url.split('?')[0]) } catch { urlPath = '' }
  const filePath = join(dataDir, urlPath)
  if (!filePath.startsWith(dataDir)) { res.writeHead(403); res.end(); return }

  res.setHeader('Access-Control-Allow-Origin', '*')

  if (!existsSync(filePath) || !statSync(filePath).isFile()) {
    res.writeHead(404)
    res.end('Not found')
    console.log(`  404  ${req.url}`)
    return
  }

  const ext  = extname(filePath).toLowerCase()
  const mime = MIME[ext] ?? 'application/octet-stream'
  const size = statSync(filePath).size

  res.writeHead(200, { 'Content-Type': mime, 'Content-Length': size })
  createReadStream(filePath).pipe(res)
  console.log(`  200  ${req.url} (${(size / 1024).toFixed(0)} KB)`)
})

server.listen(PORT, () => {
  console.log(`\n🟢 Dev server → http://localhost:${PORT}`)
  console.log(`   serving ${dataDir}\n`)
})
