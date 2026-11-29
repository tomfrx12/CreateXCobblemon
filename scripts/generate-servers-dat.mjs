import { writeFileSync, mkdirSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))

const SERVER_NAME = 'CreateXCobblemon'
const SERVER_IP = '88.182.118.246:16001'

function tagString(name, value) {
  const nameBytes = Buffer.from(name, 'utf8')
  const valueBytes = Buffer.from(value, 'utf8')
  const buf = Buffer.alloc(1 + 2 + nameBytes.length + 2 + valueBytes.length)
  let o = 0
  buf[o++] = 8
  buf.writeUInt16BE(nameBytes.length, o); o += 2
  nameBytes.copy(buf, o); o += nameBytes.length
  buf.writeUInt16BE(valueBytes.length, o); o += 2
  valueBytes.copy(buf, o)
  return buf
}

function tagByte(name, value) {
  const nameBytes = Buffer.from(name, 'utf8')
  const buf = Buffer.alloc(1 + 2 + nameBytes.length + 1)
  let o = 0
  buf[o++] = 1
  buf.writeUInt16BE(nameBytes.length, o); o += 2
  nameBytes.copy(buf, o); o += nameBytes.length
  buf[o] = value
  return buf
}

// Entrée serveur (compound dans une liste — pas de header)
const serverEntry = Buffer.concat([
  tagString('ip', SERVER_IP),
  tagString('name', SERVER_NAME),
  tagByte('acceptTextures', 1),
  Buffer.from([0x00]) // TAG_End
])

// Header TAG_List "servers"
const listName = Buffer.from('servers', 'utf8')
const listHeader = Buffer.alloc(1 + 2 + listName.length + 1 + 4)
let o = 0
listHeader[o++] = 9 // TAG_List
listHeader.writeUInt16BE(listName.length, o); o += 2
listName.copy(listHeader, o); o += listName.length
listHeader[o++] = 10 // élément de type TAG_Compound
listHeader.writeUInt32BE(1, o) // 1 serveur

// Compound racine
const root = Buffer.from([0x0a, 0x00, 0x00]) // TAG_Compound, nom vide
const rootEnd = Buffer.from([0x00])

const result = Buffer.concat([root, listHeader, serverEntry, rootEnd])

const outPath = join(__dirname, '..', 'resources', 'servers.dat')
mkdirSync(join(__dirname, '..', 'resources'), { recursive: true })
writeFileSync(outPath, result)
console.log(`✓ servers.dat généré (${result.length} bytes) → resources/servers.dat`)
console.log(`  Serveur : ${SERVER_NAME} (${SERVER_IP})`)
