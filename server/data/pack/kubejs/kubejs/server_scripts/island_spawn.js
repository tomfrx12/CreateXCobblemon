// CFG est défini dans _config.js (chargé en premier)

// Coordonnées de grille (en unités de islandSpacing) pour le slot n en spirale carrée.
// Ordre : +X, +Z, -X, -Z, longueurs 1,1,2,2,3,3,4,4,...
function spiralCoords(slot) {
  var x = 0, z = 0
  if (slot === 0) return [x, z]
  var dx = 1, dz = 0, steps = 1, stepCount = 0, segsDone = 0
  for (var i = 0; i < slot; i++) {
    x += dx; z += dz
    stepCount++
    if (stepCount === steps) {
      stepCount = 0
      segsDone++
      var tmp = dx; dx = -dz; dz = tmp
      if (segsDone % 2 === 0) steps++
    }
  }
  return [x, z]
}

// Renvoie le nom de la dimension d'un joueur (ex: "minecraft:overworld")
// dimension et location sont des propriétés (pas des méthodes) en NeoForge 1.21
function getPlayerDim(pl) {
  try { return String(pl.level.dimension) } catch(e) { return '' }
}

// Coords avec point décimal → jamais parsées comme sélecteur d'entité par Brigadier
function tp(playerName, dim, bx, by, bz, yaw, pitch) {
  var x = (Math.floor(bx) + 0) + '.5'
  var y = (Math.floor(by) + 0) + '.5'
  var z = (Math.floor(bz) + 0) + '.5'
  var rot = (yaw !== undefined) ? ' ' + yaw + ' ' + (pitch !== undefined ? pitch : 0) : ''
  return 'execute as ' + playerName + ' in ' + dim + ' run tp @s ' + x + ' ' + y + ' ' + z + rot
}

function run(ctx, cmd) {
  ctx.source.server.getCommands().getDispatcher().execute(cmd, ctx.source.withPermission(4))
}

function runSafe(ctx, cmd) {
  try { run(ctx, cmd) } catch(e) {}
}

// ── Balance via commandes shop Java (seule voie fiable depuis KubeJS) ──
// shop give/set/syncbal sont enregistrées dans ShopCommands.java (OP2)
// et appellent ShopCommands.setBalance() → BalanceUtils.sendSync() automatiquement.
function setBalance(srv, name, amount) {
  srv.runCommandSilent('balance set ' + name + ' ' + Math.max(0, amount))
}
function addBalance(srv, name, amount) {
  srv.runCommandSilent('balance give ' + name + ' ' + Math.max(1, amount))
}
function getBalance(srv, name) {
  // Lecture best-effort : fiable uniquement si un setBalance/addBalance a été fait avant.
  // Pour la vérification /is upgrade confirm on se base sur cette valeur.
  var pl = srv.getPlayerList().getPlayerByName(name)
  return pl ? pl.persistentData.getInt('cinet_balance') : 0
}

// ── Barrières d'île avec fill découpé (limite 32 768 blocs) ─────────────────
function fillIslandWall(d, s, dim, x1, z1, x2, z2, bBot, bTop, block) {
  var footprint = (Math.abs(x2 - x1) + 1) * (Math.abs(z2 - z1) + 1)
  var chunkH = Math.max(1, Math.floor(32768 / footprint))
  for (var yy = bBot; yy <= bTop; yy += chunkH) {
    var yt = Math.min(yy + chunkH - 1, bTop)
    try { d.execute('execute in ' + dim + ' run fill ' + x1 + ' ' + yy + ' ' + z1 + ' ' + x2 + ' ' + yt + ' ' + z2 + ' ' + block, s) } catch(e) {}
  }
}

function placeIslandBarriers(d, s, dim, ix, iz, sz, bBot, bTop, block) {
  fillIslandWall(d, s, dim, ix-1,   iz-1,   ix+sz, iz-1,   bBot, bTop, block) // N
  fillIslandWall(d, s, dim, ix-1,   iz+sz,  ix+sz, iz+sz,  bBot, bTop, block) // S
  fillIslandWall(d, s, dim, ix-1,   iz,     ix-1,  iz+sz-1, bBot, bTop, block) // W
  fillIslandWall(d, s, dim, ix+sz,  iz,     ix+sz, iz+sz-1, bBot, bTop, block) // E
  try { d.execute('execute in ' + dim + ' run fill ' + (ix-1) + ' ' + bTop + ' ' + (iz-1) + ' ' + (ix+sz) + ' ' + bTop + ' ' + (iz+sz) + ' ' + block, s) } catch(e) {} // top
}

// ── Jobs différés (fill après chargement des chunks) ─────────────────────────
// scheduleInTicks n'existe pas en KubeJS Rhino → on compte les ticks manuellement

var PENDING = []

// ── File de slots libres (îles supprimées réutilisables) ─────────────────────
function popFreeSlot(srv) {
  var data = srv.overworld().persistentData
  var str = data.contains('freeIslandSlots') ? data.getString('freeIslandSlots') : ''
  if (!str || str.length === 0) return -1
  var parts = str.split(',')
  var slot = parseInt(parts[0])
  data.putString('freeIslandSlots', parts.slice(1).join(','))
  return isNaN(slot) ? -1 : slot
}

function pushFreeSlot(srv, slot) {
  if (slot < 0) return
  var data = srv.overworld().persistentData
  var str = data.contains('freeIslandSlots') ? data.getString('freeIslandSlots') : ''
  data.putString('freeIslandSlots', str.length > 0 ? str + ',' + slot : '' + slot)
}

ServerEvents.tick(function(event) {
  if (PENDING.length === 0) return
  var keep = []
  for (var i = 0; i < PENDING.length; i++) {
    var job = PENDING[i]
    job.ticks--
    if (job.ticks > 0) { keep.push(job); continue }
    try {
      var srv = event.server
      var d = srv.getCommands().getDispatcher()
      var s = srv.createCommandSourceStack().withPermission(4)
      var ix = job.ix, iz = job.iz, dim = job.dim, y = job.y
      var pl = srv.getPlayerList().getPlayerByName(job.name)
      var ps = pl ? pl.createCommandSourceStack().withPermission(4) : s
      if (job.type === 'build') {
        // fill avec source joueur (déjà dans islands dim, chunks garantis chargés)
        var sz = CFG.islandSize
        // ps = source du joueur déjà dans la dim îles (spectateur) → fill dans la bonne dimension
        // Plateforme 16×16 : fill de ix à ix+sz-1 (sz blocs, inclusif aux deux bouts)
        try { d.execute('fill ' + ix + ' ' + y + ' ' + iz + ' ' + (ix+sz-1) + ' ' + y + ' ' + (iz+sz-1) + ' minecraft:dirt', ps) } catch(e) { console.error('[island build fill] ' + e) }
        // Bordure barrier collée : murs à ix-1 / ix+sz (1 bloc hors de la plateforme)
        var bBot = CFG.barrierBottomY, bTop = CFG.barrierTopY
        try { d.execute('fill ' + (ix-1) + ' ' + bBot + ' ' + (iz-1)  + ' ' + (ix+sz) + ' ' + bTop + ' ' + (iz-1)  + ' minecraft:barrier', ps) } catch(e) { console.error('[barrier N] ' + e) }
        try { d.execute('fill ' + (ix-1) + ' ' + bBot + ' ' + (iz+sz) + ' ' + (ix+sz) + ' ' + bTop + ' ' + (iz+sz) + ' minecraft:barrier', ps) } catch(e) { console.error('[barrier S] ' + e) }
        try { d.execute('fill ' + (ix-1) + ' ' + bBot + ' ' + iz      + ' ' + (ix-1)  + ' ' + bTop + ' ' + (iz+sz-1) + ' minecraft:barrier', ps) } catch(e) { console.error('[barrier O] ' + e) }
        try { d.execute('fill ' + (ix+sz) + ' ' + bBot + ' ' + iz     + ' ' + (ix+sz) + ' ' + bTop + ' ' + (iz+sz-1) + ' minecraft:barrier', ps) } catch(e) { console.error('[barrier E] ' + e) }
        // Plafond au sommet de la dimension
        try { d.execute('fill ' + (ix-1) + ' ' + bTop + ' ' + (iz-1) + ' ' + (ix+sz) + ' ' + bTop + ' ' + (iz+sz) + ' minecraft:barrier', ps) } catch(e) { console.error('[barrier top] ' + e) }
        try { srv.runCommandSilent(tp(job.name, dim, ix + sz/2, y + 1, iz + sz/2)) } catch(e) { console.error('[island build tp] ' + e) }
        try { srv.runCommandSilent('execute in ' + dim + ' run forceload remove ' + ix + ' ' + iz) } catch(e) {}
        srv.overworld().persistentData.putString('island_coords_' + job.name, ix + ':' + iz)
        srv.overworld().persistentData.putInt('island_sz_' + job.name, sz)
        try { srv.runCommandSilent('is setowned ' + job.name) } catch(e) {}
        if (pl) {
          pl.persistentData.putInt('island_level', 1)
          pl.persistentData.putInt('island_size', sz)
          try { srv.runCommandSilent('is data ' + job.name + ' 1 ' + sz + ' ' + job.name) } catch(e) {}
          srv.runCommandSilent('gamemode survival ' + job.name)
          pl.tell(Text.green('Île créée !'))
        }
      } else if (job.type === 'worldborder') {
        // worldborder per-island supprimée — une worldborder globale (max) est utilisée pour toute la dim
        // le check de position par tick empêche les joueurs de quitter leur île
      } else if (job.type === 'respawn') {
        var sz = job.sz || CFG.islandSize
        try { srv.runCommandSilent(tp(job.name, job.dim, job.ix + sz/2, job.y + 1, job.iz + sz/2)) } catch(e) { console.error('[island respawn tp] ' + e) }
        try { srv.runCommandSilent('execute in ' + job.dim + ' run forceload remove ' + job.ix + ' ' + job.iz) } catch(e) {}
      } else if (job.type === 'upgrade') {
        var oldIx = job.oldIx, oldIz = job.oldIz, oldSz = job.oldSz
        var newIx = job.newIx, newIz = job.newIz, newSz = job.newSz
        var bBot = CFG.barrierBottomY, bTop = CFG.barrierTopY
        var udim = job.dim
        placeIslandBarriers(d, s, udim, oldIx, oldIz, oldSz, bBot, bTop, 'minecraft:air')
        placeIslandBarriers(d, s, udim, newIx, newIz, newSz, bBot, bTop, 'minecraft:barrier')
        try { srv.runCommandSilent('execute in ' + udim + ' run forceload remove ' + oldIx + ' ' + oldIz) } catch(e2) {}
        srv.overworld().persistentData.putString('island_coords_' + job.name, newIx + ':' + newIz)
        srv.overworld().persistentData.putInt('island_sz_' + job.name, newSz)
        var upl = srv.getPlayerList().getPlayerByName(job.name)
        if (upl) {
          upl.persistentData.putString('island', newIx + ':' + newIz)
          upl.persistentData.putInt('island_level', job.newLevel)
          upl.persistentData.putInt('island_size', newSz)
          var upgradeOwner = upl.persistentData.contains('island_owner') ? upl.persistentData.getString('island_owner') : 'none'
          try { srv.runCommandSilent('is data ' + job.name + ' ' + job.newLevel + ' ' + newSz + ' ' + (upgradeOwner || 'none')) } catch(e) {}
          upl.tell(Text.green('✦ Île améliorée au niveau ' + job.newLevel + ' (' + newSz + 'x' + newSz + ') !'))
        }
      } else if (job.type === 'resourceborder') {
        try { applyResourceBorder(srv, job.rx, job.rz) } catch(e) { console.error('[resourceborder] ' + e) }
      } else if (job.type === 'resourceland') {
        var BlockPos = Java.loadClass('net.minecraft.core.BlockPos')
        var bx = job.x, bz = job.z
        var lvl = srv.overworld()
        var safeY = CFG.resourceY
        for (var scanY = 300; scanY > 0; scanY--) {
          var bs = lvl.getBlockState(new BlockPos(bx, scanY, bz))
          var bsStr = String(bs)
          if (!bs.isAir() && bsStr.indexOf('water') < 0 && bsStr.indexOf('lava') < 0) {
            safeY = scanY + 1
            break
          }
        }
        try { srv.runCommandSilent(tp(job.name, CFG.resourceDim, bx, safeY, bz)) } catch(e) { console.error('[resourceland tp] ' + e) }
        try { srv.runCommandSilent('execute in ' + CFG.resourceDim + ' run forceload remove ' + bx + ' ' + bz) } catch(e) {}
        // Envoyer la bordure ressource uniquement au joueur qui vient d'arriver
        try {
          var resourcePl = srv.getPlayerList().getPlayerByName(job.name)
          if (resourcePl) sendBorderToPlayer(resourcePl, CFG.resourceX, CFG.resourceZ, CFG.resourceBorderSize)
        } catch(e) { console.error('[resourceland border] ' + e) }
      } else if (job.type === 'countdown') {
        if (job.count > 0) {
          showCountdown(event.server, job.count)
          PENDING.push({ type: 'countdown', count: job.count - 1, ticks: 20 })
        } else {
          doResourceReset(event.server)
        }
      } else if (job.type === 'delete') {
        // Découpage en tranches de Y (limite 32768 blocs par fill).
        // Zone étendue de 1 de chaque côté pour inclure les murs barrier.
        var dsz = job.sz || CFG.islandSize
        // Les murs barrier sont à ix-1 et ix+dsz → la zone à effacer va de ix-1 à ix+dsz
        var footprint = (dsz + 2) * (dsz + 2)
        var chunkH = Math.max(1, Math.floor(32768 / footprint))
        var yMax = CFG.barrierTopY
        if (job.executeIn) {
          // Suppression admin : fill via "execute in <dim>" sans bouger personne
          for (var yy = CFG.barrierBottomY; yy <= yMax; yy += chunkH) {
            var yTop = Math.min(yy + chunkH - 1, yMax)
            try { d.execute('execute in ' + job.executeIn + ' run fill ' + (ix-1) + ' ' + yy + ' ' + (iz-1) + ' ' + (ix+dsz) + ' ' + yTop + ' ' + (iz+dsz) + ' minecraft:air', s) } catch(e) { console.error('[island delete fill y=' + yy + '] ' + e) }
          }
          try { srv.runCommandSilent('execute in ' + job.executeIn + ' run forceload remove ' + ix + ' ' + iz) } catch(e) {}
          pushFreeSlot(srv, job.slot)
          var adminPl = job.adminName ? srv.getPlayerList().getPlayerByName(job.adminName) : null
          if (adminPl) adminPl.tell(Text.green('Île de ' + job.name + ' supprimée avec succès.'))
        } else {
          // S'assurer que le joueur est bien au spawn avant de toucher aux blocs
          try { srv.runCommandSilent(tp(job.name, CFG.spawnDim, CFG.spawnX, CFG.spawnY, CFG.spawnZ, CFG.spawnYaw, CFG.spawnPitch)) } catch(e) { console.error('[island delete tp pre] ' + e) }
          // Fill via source serveur + execute in <dim> (ps n'est plus dans la dim îles)
          for (var yy = CFG.barrierBottomY; yy <= yMax; yy += chunkH) {
            var yTop = Math.min(yy + chunkH - 1, yMax)
            try { d.execute('execute in ' + dim + ' run fill ' + (ix-1) + ' ' + yy + ' ' + (iz-1) + ' ' + (ix+dsz) + ' ' + yTop + ' ' + (iz+dsz) + ' minecraft:air', s) } catch(e) { console.error('[island delete fill y=' + yy + '] ' + e) }
          }
          try { srv.runCommandSilent('execute in ' + dim + ' run forceload remove ' + ix + ' ' + iz) } catch(e) {}
          pushFreeSlot(srv, job.slot)
          if (pl) pl.tell(Text.green('Île supprimée. Faites "/is create" pour en recréer une.'))
        }
      }
    } catch(e) { console.error('[island job] ' + e) }
  }
  PENDING = keep
})

// ── Respawn sur l'île après la mort ──────────────────────────────────────────

PlayerEvents.respawned(function(event) {
  var p = event.player
  try { p.server.runCommandSilent(tp(p.username, CFG.spawnDim, CFG.spawnX, CFG.spawnY, CFG.spawnZ, CFG.spawnYaw, CFG.spawnPitch)) } catch(e) { console.error('[respawn tp spawn] ' + e) }
  applyProtections(p.server, '' + p.username)
})

// ── Init ─────────────────────────────────────────────────────────────────────

ServerEvents.loaded(function(event) {
  event.server.runCommandSilent('gamerule announceAdvancements false')
  event.server.runCommandSilent('gamerule keepInventory true')
  try {
    event.server.runCommandSilent('execute in ' + CFG.spawnDim + ' run worldborder center ' + CFG.spawnX + ' ' + CFG.spawnZ)
    event.server.runCommandSilent('execute in ' + CFG.spawnDim + ' run worldborder set ' + CFG.spawnBorderSize)
  } catch(e) {}
  try { event.server.runCommandSilent('execute in ' + CFG.islandDim   + ' run worldborder set 59999968') } catch(e) {}
  try { event.server.runCommandSilent('execute in ' + CFG.resourceDim + ' run worldborder set 59999968') } catch(e) {}
})

function applyProtections(srv, name) {
  try { srv.runCommandSilent('attribute ' + name + ' minecraft:generic.fall_damage_multiplier base set 0') } catch(e) {}
}

// ── Confinement par position ──────────────────────────────────────────────────
// Suivi de la dimension précédente pour détecter les changements de dimension.
var PREV_DIM = {}  // username → dernière dimension connue

ServerEvents.tick(function(event) {
  if (event.server.tickCount % 20 !== 0) return
  var srv = event.server
  var players = srv.getPlayerList().getPlayers()
  for (var i = 0; i < players.size(); i++) {
    var pl = players.get(i)
    try {
      var name = '' + pl.username
      var dim  = String(pl.level.dimension)
      var prev = PREV_DIM[name] || ''

      // Détection changement de dimension
      if (dim !== prev) {
        if (prev.indexOf('overworld') >= 0 && dim.indexOf('overworld') < 0) {
          // Vient de quitter l'overworld → reset la bordure pour ce joueur
          resetBorderForPlayer(pl)
        }
        if (dim.indexOf('overworld') >= 0 && prev.indexOf('overworld') < 0) {
          // Vient d'entrer dans l'overworld → envoyer la bordure ressource
          sendBorderToPlayer(pl, CFG.resourceX, CFG.resourceZ, CFG.resourceBorderSize)
        }
        if (prev.indexOf('islands') >= 0 && dim.indexOf('islands') < 0) {
          // Vient de quitter une île → effacer island_owner et syncer le HUD
          pl.persistentData.remove('island_owner')
          var lvlLeave = pl.persistentData.contains('island_level') ? pl.persistentData.getInt('island_level') : 1
          var szLeave  = pl.persistentData.contains('island_size')  ? pl.persistentData.getInt('island_size')  : CFG.islandSize
          try { srv.runCommandSilent('is data ' + name + ' ' + lvlLeave + ' ' + szLeave + ' none') } catch(e) {}
        }
        PREV_DIM[name] = dim
      }

      if (dim.indexOf('islands') >= 0) {
        // ── Confinement îles ───────────────────────────────────────────────
        var str = pl.persistentData.contains('island') ? pl.persistentData.getString('island') : ''
        if (!str) continue
        var parts = str.split(':')
        if (parts.length !== 2) continue
        var ix = parseInt(parts[0]), iz = parseInt(parts[1])
        if (isNaN(ix) || isNaN(iz)) continue
        var sz = pl.persistentData.contains('island_size') ? pl.persistentData.getInt('island_size') : CFG.islandSize
        // Garantir island_owner pour le HUD et la protection (effacé à la sortie de la dim)
        if (!pl.persistentData.contains('island_owner')) {
          if (pl.persistentData.contains('island_member_of')) {
            // Membre sur une île étrangère
            var memberOwner = pl.persistentData.getString('island_member_of')
            pl.persistentData.putString('island_owner', memberOwner)
            try { srv.runCommandSilent('is data ' + pl.username + ' 0 0 ' + memberOwner) } catch(e) {}
          } else {
            // Propriétaire
            pl.persistentData.putString('island_owner', '' + pl.username)
            var lvlEnter = pl.persistentData.contains('island_level') ? pl.persistentData.getInt('island_level') : 1
            var szEnter  = pl.persistentData.contains('island_size')  ? pl.persistentData.getInt('island_size')  : CFG.islandSize
            try { srv.runCommandSilent('is data ' + pl.username + ' ' + lvlEnter + ' ' + szEnter + ' ' + pl.username) } catch(e) {}
          }
        }
        var margin = 3
        var px = pl.x, pz = pl.z
        if (px < ix - margin || px > ix + sz + margin || pz < iz - margin || pz > iz + sz + margin) {
          try { srv.runCommandSilent(tp(pl.username, CFG.islandDim, ix + sz/2, CFG.islandFloorY + 1, iz + sz/2)) } catch(e) {}
          pl.tell(Text.red('Vous ne pouvez pas quitter votre île !'))
        }

      } else if (dim.indexOf('overworld') >= 0 && !isAdmin(pl)) {
        // ── Confinement zone ressource ─────────────────────────────────────
        var half = CFG.resourceBorderSize / 2
        var rx = CFG.resourceX, rz = CFG.resourceZ
        if (pl.x < rx - half || pl.x > rx + half || pl.z < rz - half || pl.z > rz + half) {
          try { srv.runCommandSilent(tp(pl.username, CFG.spawnDim, CFG.spawnX, CFG.spawnY, CFG.spawnZ, CFG.spawnYaw, CFG.spawnPitch)) } catch(e) {}
          pl.tell(Text.red('Vous avez quitté la zone ressource !'))
        }
      }

    } catch(e) {}
  }
})

PlayerEvents.loggedIn(function(event) {
  var p = event.player
  // Restaurer le rôle depuis le stockage serveur (persistentData ne survit pas aux restarts)
  var role = loadRole(p.server, '' + p.username)
  // Les OPs sont toujours admin, même sans /role set explicite
  if (!role) {
    try {
      if (p.server.getPlayerList().isOp(p.getGameProfile())) {
        role = 'admin'
        saveRole(p.server, '' + p.username, 'admin')
      }
    } catch(e) {}
  }
  if (role) {
    p.persistentData.putString('role', role)
    try { p.server.runCommandSilent('team leave ' + p.username) } catch(e) {}
    if (role === 'admin')  try { p.server.runCommandSilent('team join cg_admin '  + p.username) } catch(e) {}
    if (role === 'helper') try { p.server.runCommandSilent('team join cg_helper ' + p.username) } catch(e) {}
  } else {
    p.persistentData.remove('role')
    try { p.server.runCommandSilent('team leave ' + p.username) } catch(e) {}
  }
  applyProtections(p.server, '' + p.username)
  // S'assurer que le joueur voit une bordure infinie à la connexion (il arrive au spawn)
  resetBorderForPlayer(p)
  PREV_DIM['' + p.username] = CFG.spawnDim
  try { p.server.runCommandSilent(tp(p.username, CFG.spawnDim, CFG.spawnX, CFG.spawnY, CFG.spawnZ, CFG.spawnYaw, CFG.spawnPitch)) } catch(e) { console.error('[loggedIn tp spawn] ' + e) }
  // Donner les items de départ au premier login
  if (!p.persistentData.contains('starterItemsGiven')) {
    p.persistentData.putByte('starterItemsGiven', 1)
    try { p.give(Item.of('cobblemon:pokedex_red')) }   catch(e) { console.error('[starter pokedex] ' + e) }
    try { p.give(Item.of('cobblenav:pokenav_item_base')) } catch(e) { console.error('[starter pokenav] ' + e) }
  }
})

// ── Commandes ─────────────────────────────────────────────────────────────────

// ── Fonctions reset ressource (appelées depuis resource_reset.js aussi) ───────

function broadcast(srv, msg) {
  var players = srv.getPlayerList().getPlayers()
  for (var i = 0; i < players.size(); i++) players.get(i).tell(msg)
}

// ── Worldborder par joueur (paquets directs) ──────────────────────────────────
// Les commandes /worldborder envoient des paquets à TOUS les clients connectés.
// On envoie à la place ClientboundInitializeBorderPacket directement au joueur
// concerné, pour que seuls les joueurs dans l'overworld voient la bordure ressource.

var WorldBorder              = Java.loadClass('net.minecraft.world.level.border.WorldBorder')
var InitBorderPacket         = Java.loadClass('net.minecraft.network.protocol.game.ClientboundInitializeBorderPacket')

function sendBorderToPlayer(pl, cx, cz, size) {
  try {
    var wb = new WorldBorder()
    wb.setCenter(cx, cz)
    wb.setSize(size)
    pl.connection.send(new InitBorderPacket(wb))
  } catch(e) { console.error('[sendBorderToPlayer] ' + e) }
}

function applyResourceBorder(srv, rx, rz) {
  var players = srv.getPlayerList().getPlayers()
  for (var i = 0; i < players.size(); i++) {
    var pl = players.get(i)
    if (String(pl.level.dimension).indexOf('overworld') >= 0) {
      sendBorderToPlayer(pl, rx, rz, CFG.resourceBorderSize)
    }
  }
}

// Envoie une bordure "infinie" (reset) à un joueur quittant l'overworld
function resetBorderForPlayer(pl) {
  sendBorderToPlayer(pl, 0, 0, 59999968)
}

function doResourceReset(srv) {
  try {
    var range = CFG.resourceRandomRange
    var rx = Math.floor((Math.random() * 2 - 1) * range)
    var rz = Math.floor((Math.random() * 2 - 1) * range)
    console.info('[resource reset] nouvelles coords : ' + rx + ', ' + rz)
    CFG.resourceX = rx
    CFG.resourceZ = rz
    try {
      var data = srv.overworld().persistentData
      data.putInt('resourceX', rx)
      data.putInt('resourceZ', rz)
    } catch(e) { console.error('[resource reset] persistentData : ' + e) }
    try {
      var d2 = srv.getCommands().getDispatcher()
      var s2 = srv.createCommandSourceStack().withPermission(4)
      var players = srv.getPlayerList().getPlayers()
      for (var i = 0; i < players.size(); i++) {
        var pl = players.get(i)
        try {
          if (getPlayerDim(pl).indexOf('overworld') >= 0) {
            srv.runCommandSilent(tp(pl.username, CFG.spawnDim, CFG.spawnX, CFG.spawnY, CFG.spawnZ, CFG.spawnYaw, CFG.spawnPitch))
            // Renvoyé au spawn → reset la bordure pour ce joueur
            resetBorderForPlayer(pl)
            pl.tell(Text.yellow('Le monde ressource se réinitialise, retour au spawn !'))
          }
        } catch(e2) { console.error('[resource reset] tp : ' + e2) }
      }
    } catch(e) { console.error('[resource reset] tp loop : ' + e) }
    try { broadcast(srv, Text.yellow('[Ressource] Monde réinitialisé ! Coords : ' + rx + ', ' + rz)) } catch(e) { console.error('[resource reset] broadcast : ' + e) }
  } catch(e) { console.error('[resource reset] FATAL : ' + e) }
}

function showCountdown(srv, n) {
  var color = n <= 2 ? 'red' : (n === 3 ? 'gold' : 'yellow')
  var titleJson = '{"text":"' + n + '","bold":true,"color":"' + color + '"}'
  var subJson   = '{"text":"Reset du monde ressource !","color":"yellow"}'
  try { srv.runCommandSilent('execute as @a[dimension=' + CFG.resourceDim + '] run title @s times 0 25 5') } catch(e) {}
  try { srv.runCommandSilent('execute as @a[dimension=' + CFG.resourceDim + '] run title @s subtitle ' + subJson) } catch(e) {}
  try { srv.runCommandSilent('execute as @a[dimension=' + CFG.resourceDim + '] run title @s title '    + titleJson) } catch(e) {}
}

function startResourceCountdown(srv) {
  showCountdown(srv, 5)
  PENDING.push({ type: 'countdown', count: 4, ticks: 20 })
}

// ─────────────────────────────────────────────────────────────────────────────

ServerEvents.commandRegistry(function(event) {
  var C = event.commands

  // /spawn
  event.register(C.literal('spawn').executes(function(ctx) {
    var p = ctx.source.player
    if (!p) return 0
    try {
      var d = ctx.source.server.getCommands().getDispatcher()
      var s = ctx.source.server.createCommandSourceStack().withPermission(4)
      d.execute(tp(p.username, CFG.spawnDim, CFG.spawnX, CFG.spawnY, CFG.spawnZ, CFG.spawnYaw, CFG.spawnPitch), s)
      p.tell(Text.green('Téléporté au spawn !'))
    } catch(e) { p.tell(Text.red('Erreur spawn : ' + e)) }
    return 1
  }))

  // /resource
  event.register(
    C.literal('resource')
      .executes(function(ctx) {
        var p = ctx.source.player
        if (!p) return 0
        var RTP_CD = 5 * 60 * 20
        var lastRtp = p.persistentData.getInt('lastRtpTick')
        var now = ctx.source.server.tickCount
        var elapsed = now - lastRtp
        if (elapsed >= 0 && elapsed < RTP_CD) {
          var secsLeft = Math.ceil((RTP_CD - elapsed) / 20)
          var m = Math.floor(secsLeft / 60), sec = secsLeft % 60
          p.tell(Text.red('Cooldown /resource : encore ' + m + 'm ' + (sec < 10 ? '0' : '') + sec + 's'))
          return 1
        }
        p.persistentData.putInt('lastRtpTick', now)
        var half = CFG.resourceBorderSize / 2
        var rx = CFG.resourceX + Math.floor((Math.random() * 2 - 1) * half)
        var rz = CFG.resourceZ + Math.floor((Math.random() * 2 - 1) * half)
        try {
          ctx.source.server.runCommandSilent('execute in ' + CFG.resourceDim + ' run forceload add ' + rx + ' ' + rz)
          PENDING.push({ type: 'resourceland', name: '' + p.username, x: rx, z: rz, ticks: 20 })
          p.tell(Text.yellow('Chargement de la zone ressource...'))
        } catch(e) { p.tell(Text.red('Erreur resource : ' + e)) }
        return 1
      })
      .then(
        C.literal('reset')
          .requires(function(src) { return src.hasPermission(4) || (src.player && isAdmin(src.player)) })
          .executes(function(ctx) {
            startResourceCountdown(ctx.source.server)
            return 1
          })
      )
  )

  // /rtp — tp aléatoire dans la zone ressource (uniquement si déjà dans le monde ressource)
  event.register(C.literal('rtp').executes(function(ctx) {
    var p = ctx.source.player
    if (!p) return 0
    if (getPlayerDim(p).indexOf('overworld') < 0) {
      p.tell(Text.red('Vous devez être dans le monde ressource pour utiliser /rtp.'))
      return 1
    }
    var RTP_CD = 5 * 60 * 20
    var lastRtp = p.persistentData.getInt('lastRtpTick')
    var now = ctx.source.server.tickCount
    var elapsed = now - lastRtp
    if (elapsed >= 0 && elapsed < RTP_CD) {
      var secsLeft = Math.ceil((RTP_CD - elapsed) / 20)
      var m = Math.floor(secsLeft / 60), sec = secsLeft % 60
      p.tell(Text.red('Cooldown /rtp : encore ' + m + 'm ' + (sec < 10 ? '0' : '') + sec + 's'))
      return 1
    }
    p.persistentData.putInt('lastRtpTick', now)
    var half = CFG.resourceBorderSize / 2
    var rx = CFG.resourceX + Math.floor((Math.random() * 2 - 1) * half)
    var rz = CFG.resourceZ + Math.floor((Math.random() * 2 - 1) * half)
    try {
      ctx.source.server.runCommandSilent('execute in ' + CFG.resourceDim + ' run forceload add ' + rx + ' ' + rz)
      PENDING.push({ type: 'resourceland', name: '' + p.username, x: rx, z: rz, ticks: 20 })
      p.tell(Text.yellow('Chargement de la zone...'))
    } catch(e) { p.tell(Text.red('Erreur /rtp : ' + e)) }
    return 1
  }))

  // /is  |  /is create  |  /is delete
  event.register(
    C.literal('is')
      .executes(function(ctx) {
        var p = ctx.source.player
        if (!p) return 0
        var str = p.persistentData.contains('island') ? p.persistentData.getString('island') : ''
        var parts = str ? str.split(':') : []
        var ix = parts.length === 2 ? parseInt(parts[0]) : NaN
        var iz = parts.length === 2 ? parseInt(parts[1]) : NaN
        if (!isNaN(ix) && !isNaN(iz)) {
          try {
            var isSz = p.persistentData.contains('island_size') ? p.persistentData.getInt('island_size') : CFG.islandSize
            ctx.source.server.getCommands().getDispatcher().execute(tp(p.username, CFG.islandDim, ix + isSz/2, CFG.islandFloorY + 1, iz + isSz/2), ctx.source.server.createCommandSourceStack().withPermission(4))
            p.persistentData.putString('island_owner', '' + p.username)
            var iLvl = p.persistentData.contains('island_level') ? p.persistentData.getInt('island_level') : 1
            var iSz  = p.persistentData.contains('island_size')  ? p.persistentData.getInt('island_size')  : CFG.islandSize
            try { p.server.runCommandSilent('is data ' + p.username + ' ' + iLvl + ' ' + iSz + ' ' + p.username) } catch(e) {}
            p.tell(Text.green('Bienvenue sur votre île !'))
          } catch(e) { p.tell(Text.red('Erreur /is : ' + e)) }
        } else {
          var memberOf = p.persistentData.contains('island_member_of') ? p.persistentData.getString('island_member_of') : ''
          if (memberOf) {
            var ownerCoords = ctx.source.server.overworld().persistentData.getString('island_coords_' + memberOf)
            if (ownerCoords) {
              var cparts = ownerCoords.split(':')
              var oix = parseInt(cparts[0]), oiz = parseInt(cparts[1])
              var osz = ctx.source.server.overworld().persistentData.getInt('island_sz_' + memberOf)
              if (!osz || osz <= 0) osz = CFG.islandSize
              try {
                ctx.source.server.getCommands().getDispatcher().execute(
                  tp(p.username, CFG.islandDim, oix + osz/2, CFG.islandFloorY + 1, oiz + osz/2),
                  ctx.source.server.createCommandSourceStack().withPermission(4)
                )
                p.persistentData.putString('island_owner', memberOf)
                try { p.server.runCommandSilent('is data ' + p.username + ' 0 0 ' + memberOf) } catch(e) {}
                p.tell(Text.green("Bienvenue sur l'île de " + memberOf + " !"))
              } catch(e) { p.tell(Text.red('Erreur /is membre : ' + e)) }
            } else {
              p.tell(Text.red("L'île de " + memberOf + " n'existe plus."))
              p.persistentData.remove('island_member_of')
            }
          } else {
            p.tell(Text.yellow("Vous n'avez pas encore d'île."))
            p.tell(Text.aqua('Faites "/is create" pour en créer une !'))
          }
        }
        return 1
      })
      .then(C.literal('delete')
        .executes(function(ctx) {
          var p = ctx.source.player
          if (!p) return 0
          var str = p.persistentData.contains('island') ? p.persistentData.getString('island') : ''
          if (!str || str.split(':').length !== 2) {
            p.tell(Text.red("Vous n'avez pas d'île à supprimer."))
            return 1
          }
          var Component  = Java.loadClass('net.minecraft.network.chat.Component')
          var Style      = Java.loadClass('net.minecraft.network.chat.Style')
          var ClickEvent = Java.loadClass('net.minecraft.network.chat.ClickEvent')
          var ChatFmt    = Java.loadClass('net.minecraft.ChatFormatting')
          p.tell(Component.literal('⚠ Supprimer votre île définitivement ?').setStyle(
            Style.EMPTY.applyFormat(ChatFmt.RED).applyFormat(ChatFmt.BOLD)
          ))
          p.tell(
            Component.literal('[Confirmer]').setStyle(
              Style.EMPTY.applyFormat(ChatFmt.GREEN).applyFormat(ChatFmt.BOLD)
                .withClickEvent(new ClickEvent(ClickEvent.Action.RUN_COMMAND, '/is delete confirm'))
            )
            .append(Component.literal('  '))
            .append(Component.literal('[Annuler]').setStyle(
              Style.EMPTY.applyFormat(ChatFmt.GRAY).applyFormat(ChatFmt.BOLD)
                .withClickEvent(new ClickEvent(ClickEvent.Action.RUN_COMMAND, '/is delete cancel'))
            ))
          )
          return 1
        })
        .then(C.literal('confirm').requires(function(src) { return !!src.player }).executes(function(ctx) {
          var p = ctx.source.player
          if (!p) return 0
          var str = p.persistentData.contains('island') ? p.persistentData.getString('island') : ''
          var parts = str ? str.split(':') : []
          var ix = parts.length === 2 ? parseInt(parts[0]) : NaN
          var iz = parts.length === 2 ? parseInt(parts[1]) : NaN
          if (isNaN(ix) || isNaN(iz)) {
            p.tell(Text.red("Vous n'avez pas d'île à supprimer."))
            return 1
          }
          try {
            var dim = CFG.islandDim
            var slotToDel = p.persistentData.contains('islandSlot') ? p.persistentData.getInt('islandSlot') : -1
            var currentSz = p.persistentData.contains('island_size') ? p.persistentData.getInt('island_size') : CFG.islandSize
            // Ramener au spawn d'abord, puis forceload les chunks depuis le serveur
            p.server.runCommandSilent(tp(p.username, CFG.spawnDim, CFG.spawnX, CFG.spawnY, CFG.spawnZ, CFG.spawnYaw, CFG.spawnPitch))
            p.persistentData.remove('island')
            p.persistentData.remove('islandSlot')
            p.persistentData.remove('island_level')
            p.persistentData.remove('island_size')
            p.server.overworld().persistentData.remove('island_coords_' + p.username)
            p.server.overworld().persistentData.remove('island_sz_' + p.username)
            try { p.server.runCommandSilent('is clearowned ' + p.username) } catch(e2) {}
            try { p.server.runCommandSilent('execute in ' + dim + ' run forceload add ' + ix + ' ' + iz) } catch(e2) {}
            PENDING.push({ type: 'delete', ix: ix, iz: iz, dim: dim, name: '' + p.username, y: CFG.islandFloorY, ticks: 40, slot: slotToDel, sz: currentSz })
            p.tell(Text.yellow('Suppression de l\'île en cours...'))
          } catch(e) {
            console.error('[/is delete confirm] ' + e)
            p.tell(Text.red('Erreur /is delete : ' + e))
          }
          return 1
        }))
        .then(C.literal('cancel').requires(function(src) { return !!src.player }).executes(function(ctx) {
          var p = ctx.source.player
          if (!p) return 0
          p.tell(Text.gray('Suppression annulée.'))
          return 1
        }))
      )
      .then(C.literal('create').executes(function(ctx) {
        var p = ctx.source.player
        if (!p) return 0
        var str = p.persistentData.contains('island') ? p.persistentData.getString('island') : ''
        var parts = str ? str.split(':') : []
        if (parts.length === 2 && !isNaN(parseInt(parts[0]))) {
          p.tell(Text.red('Vous avez déjà une île. Faites "/is" pour y aller.'))
          return 1
        }
        try {
          var overworld = ctx.source.server.overworld()
          var slot = popFreeSlot(ctx.source.server)
          if (slot < 0) {
            slot = overworld.persistentData.getInt('islandCounter')
            overworld.persistentData.putInt('islandCounter', slot + 1)
          }
          var sc = spiralCoords(slot)
          var ix2 = CFG.islandStartX + sc[0] * CFG.islandSpacing
          var iz2 = CFG.islandStartZ + sc[1] * CFG.islandSpacing
          p.persistentData.putString('island', ix2 + ':' + iz2)
          p.persistentData.putInt('islandSlot', slot)
          p.tell(Text.yellow('Génération de votre île...'))

          var dim = CFG.islandDim
          var src = ctx.source.withPermission(4)
          var disp = ctx.source.server.getCommands().getDispatcher()

          // Spectateur = immunité totale + présence dans la dim pour charger les chunks
          ctx.source.server.runCommandSilent('gamemode spectator ' + p.username)
          disp.execute(tp(p.username, dim, ix2 + CFG.islandSize/2, CFG.islandFloorY + 50, iz2 + CFG.islandSize/2), src)

          // Construire la plateforme 2s plus tard (chunks chargés), puis remettre en survie
          PENDING.push({ type: 'build', ix: ix2, iz: iz2, dim: dim, name: '' + p.username, y: CFG.islandFloorY, ticks: 40 })
        } catch(e) {
          console.error('[/is create] ' + e)
          p.tell(Text.red('Erreur /is create : ' + e))
        }
        return 1
      }))
      .then(C.literal('upgrade')
        .then(C.literal('execute')
          .requires(function(src) { return src.hasPermission(4) })
          .executes(function(ctx) {
            var p = ctx.source.player
            if (!p) return 0
            var str = p.persistentData.contains('island') ? p.persistentData.getString('island') : ''
            var parts = str ? str.split(':') : []
            var oldIx = parts.length === 2 ? parseInt(parts[0]) : NaN
            var oldIz = parts.length === 2 ? parseInt(parts[1]) : NaN
            if (isNaN(oldIx) || isNaN(oldIz)) return 1
            var curLevel = p.persistentData.contains('island_level') ? p.persistentData.getInt('island_level') : 1
            var oldSz = p.persistentData.contains('island_size') ? p.persistentData.getInt('island_size') : CFG.islandSize
            var levels = CFG.islandLevels
            if (curLevel >= levels.length) return 1
            var nextLvl = levels[curLevel]
            var newSz = nextLvl.size
            var newIx = oldIx + Math.floor(oldSz / 2) - Math.floor(newSz / 2)
            var newIz = oldIz + Math.floor(oldSz / 2) - Math.floor(newSz / 2)
            try { p.server.runCommandSilent('execute in ' + CFG.islandDim + ' run forceload add ' + newIx + ' ' + newIz) } catch(e2) {}
            PENDING.push({
              type: 'upgrade', name: '' + p.username, dim: CFG.islandDim,
              oldIx: oldIx, oldIz: oldIz, oldSz: oldSz,
              newIx: newIx, newIz: newIz, newSz: newSz,
              newLevel: curLevel + 1, ticks: 40
            })
            return 1
          }))
      )
      .then(C.literal('reset')
        .requires(function(src) { return src.hasPermission(4) || (src.player && isAdmin(src.player)) })
        .executes(function(ctx) {
          var p = ctx.source.player
          if (!p) return 0
          p.persistentData.remove('island')
          p.tell(Text.red('[DEBUG] Données île supprimées.'))
          return 1
        }))
      .then(C.literal('purge')
        .requires(function(src) { return src.hasPermission(4) || (src.player && isAdmin(src.player)) })
        .executes(function(ctx) {
          var p = ctx.source.player
          if (!p) return 0
          ctx.source.server.overworld().persistentData.putInt('islandCounter', 0)
          p.tell(Text.red('[DEBUG] Compteur îles remis à 0.'))
          return 1
        }))
  )
})

// ── Commande /role ────────────────────────────────────────────────────────────

ServerEvents.commandRegistry(function(event) {
  var C = event.commands
  var StringArgumentType = Java.loadClass('com.mojang.brigadier.arguments.StringArgumentType')

  event.register(
    C.literal('role')
      .requires(function(src) { return src.hasPermission(4) || (src.player && isAdmin(src.player)) })
      .then(
        C.literal('set')
          .then(
            C.argument('joueur', StringArgumentType.word())
              .then(
                C.literal('admin').executes(function(ctx) {
                  var src = ctx.source
                  var name = StringArgumentType.getString(ctx, 'joueur')
                  var pl = src.server.getPlayerList().getPlayerByName(name)
                  if (pl) {
                    pl.persistentData.putString('role', 'admin')
                    saveRole(src.server, name, 'admin')
                    try { src.server.runCommandSilent('save-all') } catch(e) {}
                    try { src.server.runCommandSilent('team leave ' + name) } catch(e) {}
                    try { src.server.runCommandSilent('team join cg_admin ' + name) } catch(e) {}
                    pl.tell(Text.green('Vous êtes maintenant admin.'))
                    src.sendSuccess(Text.green(name + ' → admin'), true)
                  } else {
                    src.sendFailure(Text.red(name + ' n\'est pas connecté.'))
                  }
                  return 1
                })
              )
              .then(
                C.literal('helper').executes(function(ctx) {
                  var src = ctx.source
                  var name = StringArgumentType.getString(ctx, 'joueur')
                  var pl = src.server.getPlayerList().getPlayerByName(name)
                  if (pl) {
                    pl.persistentData.putString('role', 'helper')
                    saveRole(src.server, name, 'helper')
                    try { src.server.runCommandSilent('save-all') } catch(e) {}
                    try { src.server.runCommandSilent('team leave ' + name) } catch(e) {}
                    try { src.server.runCommandSilent('team join cg_helper ' + name) } catch(e) {}
                    pl.tell(Text.aqua('Vous êtes maintenant helper.'))
                    src.sendSuccess(Text.aqua(name + ' → helper'), true)
                  } else {
                    src.sendFailure(Text.red(name + ' n\'est pas connecté.'))
                  }
                  return 1
                })
              )
              .then(
                C.literal('joueur').executes(function(ctx) {
                  var src = ctx.source
                  var name = StringArgumentType.getString(ctx, 'joueur')
                  var pl = src.server.getPlayerList().getPlayerByName(name)
                  if (pl) {
                    pl.persistentData.remove('role')
                    saveRole(src.server, name, null)
                    try { src.server.runCommandSilent('save-all') } catch(e) {}
                    try { src.server.runCommandSilent('team leave ' + name) } catch(e) {}
                    pl.tell(Text.yellow('Votre rôle a été réinitialisé.'))
                    src.sendSuccess(Text.yellow(name + ' → joueur'), true)
                  } else {
                    src.sendFailure(Text.red(name + ' n\'est pas connecté.'))
                  }
                  return 1
                })
              )
          )
      )
      .then(
        C.literal('get')
          .then(
            C.argument('joueur', StringArgumentType.word())
              .executes(function(ctx) {
                var src = ctx.source
                var name = StringArgumentType.getString(ctx, 'joueur')
                var pl = src.server.getPlayerList().getPlayerByName(name)
                if (pl) {
                  var role = pl.persistentData.contains('role') ? pl.persistentData.getString('role') : 'joueur'
                  src.sendSuccess(Text.aqua(name + ' : ' + role), false)
                } else {
                  src.sendFailure(Text.red(name + ' n\'est pas connecté.'))
                }
                return 1
              })
          )
      )
  )
})

// ── Commande /ec ─────────────────────────────────────────────────────────────

ServerEvents.commandRegistry(function(event) {
  var C = event.commands
  var ChestMenu          = Java.loadClass('net.minecraft.world.inventory.ChestMenu')
  var SimpleMenuProvider = Java.loadClass('net.minecraft.world.SimpleMenuProvider')
  var Component          = Java.loadClass('net.minecraft.network.chat.Component')

  event.register(
    C.literal('ec')
      .executes(function(ctx) {
        var p = ctx.source.player
        if (!p) return 0
        var title = Component.literal('Ender Chest')
        p.openMenu(new SimpleMenuProvider(function(id, inv, pl) {
          return ChestMenu.threeRows(id, inv, pl.getEnderChestInventory())
        }, title))
        return 1
      })
  )
})

// ── Commande /pc (Cobblemon) — restriction admin ──────────────────────────────
// On enregistre le même literal sans .executes() : Brigadier merge les deux nœuds
// et garde l'implémentation Cobblemon, mais applique notre .requires().

ServerEvents.commandRegistry(function(event) {
  var C = event.commands
  event.register(
    C.literal('pc')
      .requires(function(src) { return src.hasPermission(4) })
  )
})

// ── Commande /centre ─────────────────────────────────────────────────────────

ServerEvents.commandRegistry(function(event) {
  var C = event.commands
  event.register(
    C.literal('centre')
      .executes(function(ctx) {
        var p = ctx.source.player
        if (!p) return 0
        try {
          var d = ctx.source.server.getCommands().getDispatcher()
          var s = ctx.source.server.createCommandSourceStack().withPermission(4)
          d.execute(tp(p.username, CFG.centreDim, CFG.centreX, CFG.centreY, CFG.centreZ, CFG.centreYaw, CFG.centrePitch), s)
        } catch(e) { p.tell(Text.red('Erreur /centre : ' + e)) }
        return 1
      })
  )
})

// ── Commande /coffre ─────────────────────────────────────────────────────────

ServerEvents.commandRegistry(function(event) {
  var C = event.commands
  event.register(
    C.literal('coffre')
      .executes(function(ctx) {
        var p = ctx.source.player
        if (!p) return 0
        try {
          var d = ctx.source.server.getCommands().getDispatcher()
          var s = ctx.source.server.createCommandSourceStack().withPermission(4)
          d.execute(tp(p.username, CFG.coffreDim, CFG.coffreX, CFG.coffreY, CFG.coffreZ, CFG.coffreYaw, CFG.cofrePitch), s)
        } catch(e) { p.tell(Text.red('Erreur /coffre : ' + e)) }
        return 1
      })
  )
})

// ── Protection spawn ──────────────────────────────────────────────────────────

// ── Stockage des rôles côté serveur (survit aux redémarrages) ────────────────
// overworld().persistentData est sauvegardé dans level.dat → persiste toujours.
// player.persistentData peut ne pas survivre à un restart en NeoForge 1.21.

function saveRole(srv, name, role) {
  var data = srv.overworld().persistentData
  if (role) { data.putString('role_' + name, role) }
  else       { data.remove('role_' + name) }
}

function loadRole(srv, name) {
  var data = srv.overworld().persistentData
  return data.contains('role_' + name) ? data.getString('role_' + name) : null
}

function isAdmin(player) {
  if (!player) return false
  // 1. persistentData session (rapide, déjà restauré à la connexion)
  if (player.persistentData.contains('role') && player.persistentData.getString('role') === 'admin') return true
  // 2. stockage serveur (fallback si persistentData pas encore restauré)
  try { if (loadRole(player.server, '' + player.username) === 'admin') return true } catch(e) {}
  // 3. ops list vanilla
  try { return player.server.getPlayerList().isOp(player.getGameProfile()) } catch(e) { return false }
}

// ── Commande /is delete <joueur> (admin) ─────────────────────────────────────
// Brigadier fusionne ce nœud avec le /is existant.

ServerEvents.commandRegistry(function(event) {
  var C = event.commands
  var StringArgumentType = Java.loadClass('com.mojang.brigadier.arguments.StringArgumentType')

  event.register(
    C.literal('is')
      .then(
        C.literal('delete')
          .then(
            C.argument('joueur', StringArgumentType.word())
              .requires(function(src) { return src.hasPermission(4) || (src.player && isAdmin(src.player)) })
              .executes(function(ctx) {
                var src = ctx.source
                var srv = src.server
                var targetName = StringArgumentType.getString(ctx, 'joueur')

                var target = srv.getPlayerList().getPlayerByName(targetName)
                if (!target) {
                  src.sendFailure(Text.red(targetName + ' n\'est pas connecté. Le joueur doit être en ligne pour la suppression forcée.'))
                  return 1
                }

                var str = target.persistentData.contains('island') ? target.persistentData.getString('island') : ''
                var parts = str ? str.split(':') : []
                var ix = parts.length === 2 ? parseInt(parts[0]) : NaN
                var iz = parts.length === 2 ? parseInt(parts[1]) : NaN

                if (isNaN(ix) || isNaN(iz)) {
                  src.sendFailure(Text.red(targetName + ' n\'a pas d\'île.'))
                  return 1
                }

                // Sortir la cible de son île si elle y est
                if (String(target.level.dimension).indexOf('islands') >= 0) {
                  try { srv.runCommandSilent(tp(targetName, CFG.spawnDim, CFG.spawnX, CFG.spawnY, CFG.spawnZ, CFG.spawnYaw, CFG.spawnPitch)) } catch(e) {}
                }

                var targetSlot = target.persistentData.contains('islandSlot') ? target.persistentData.getInt('islandSlot') : -1
                var targetSz = target.persistentData.contains('island_size') ? target.persistentData.getInt('island_size') : CFG.islandSize
                target.persistentData.remove('island')
                target.persistentData.remove('islandSlot')
                target.persistentData.remove('island_level')
                target.persistentData.remove('island_size')
                target.tell(Text.red('Votre île a été supprimée par un administrateur.'))

                // Forceload pour que le fill puisse s'exécuter dans 2 secondes
                try { srv.runCommandSilent('execute in ' + CFG.islandDim + ' run forceload add ' + ix + ' ' + iz) } catch(e) {}

                var adminName = src.player ? '' + src.player.username : 'console'
                PENDING.push({
                  type:      'delete',
                  ix:        ix,
                  iz:        iz,
                  dim:       CFG.islandDim,
                  name:      targetName,
                  y:         CFG.islandFloorY,
                  ticks:     40,
                  slot:      targetSlot,
                  sz:        targetSz,
                  executeIn: CFG.islandDim,
                  adminName: adminName
                })

                src.sendSuccess(Text.yellow('Suppression de l\'île de §b' + targetName + '§e en cours...'), true)
                return 1
              })
          )
      )
  )
})

BlockEvents.broken(function(event) {
  if (String(event.block.level.dimension).indexOf('kubejs:spawn') >= 0) {
    if (!isAdmin(event.player)) {
      event.cancel()
      if (event.player) event.player.tell(Text.red('Zone protégée.'))
    }
  }
})

BlockEvents.placed(function(event) {
  if (String(event.block.level.dimension).indexOf('kubejs:spawn') >= 0) {
    if (!isAdmin(event.player)) {
      event.cancel()
      if (event.player) event.player.tell(Text.red('Zone protégée.'))
    }
  }
})

// ── Commande /admin money give|set ───────────────────────────────────────────

ServerEvents.commandRegistry(function(event) {
  var C = event.commands
  var StringArgumentType = Java.loadClass('com.mojang.brigadier.arguments.StringArgumentType')
  var IntegerArgumentType = Java.loadClass('com.mojang.brigadier.arguments.IntegerArgumentType')

  event.register(
    C.literal('admin')
      .requires(function(src) { return src.hasPermission(4) || (src.player && isAdmin(src.player)) })
      .then(C.literal('money')
        .then(C.literal('give')
          .then(C.argument('joueur', StringArgumentType.word())
            .then(C.argument('montant', IntegerArgumentType.integer(1))
              .executes(function(ctx) {
                var src = ctx.source
                var name = StringArgumentType.getString(ctx, 'joueur')
                var amount = IntegerArgumentType.getInteger(ctx, 'montant')
                var target = src.server.getPlayerList().getPlayerByName(name)
                if (!target) { src.sendFailure(Text.red('Joueur introuvable ou hors ligne : ' + name)); return 0 }
                addBalance(src.server, name, amount)
                src.sendSuccess(Text.green('+' + amount + '€ → ' + name), true)
                return 1
              })
            )
          )
        )
        .then(C.literal('set')
          .then(C.argument('joueur', StringArgumentType.word())
            .then(C.argument('montant', IntegerArgumentType.integer(0))
              .executes(function(ctx) {
                var src = ctx.source
                var name = StringArgumentType.getString(ctx, 'joueur')
                var amount = IntegerArgumentType.getInteger(ctx, 'montant')
                var target = src.server.getPlayerList().getPlayerByName(name)
                if (!target) { src.sendFailure(Text.red('Joueur introuvable ou hors ligne : ' + name)); return 0 }
                setBalance(src.server, name, amount)
                src.sendSuccess(Text.yellow('Balance de ' + name + ' définie à ' + amount + '€'), true)
                return 1
              })
            )
          )
        )
      )
  )
})

// ── Commandes internes île (appelées par le mod Java) ─────────────────────────
ServerEvents.commandRegistry(function(event) {
  var C = event.commands
  var StringArgumentType = Java.loadClass('com.mojang.brigadier.arguments.StringArgumentType')

  event.register(C.literal('is')
    .then(C.literal('setmember')
      .requires(function(src) { return src.hasPermission(4) })
      .then(C.argument('target', StringArgumentType.word())
        .then(C.argument('owner', StringArgumentType.word())
          .executes(function(ctx) {
            var targetName = StringArgumentType.getString(ctx, 'target')
            var ownerName  = StringArgumentType.getString(ctx, 'owner')
            var target = ctx.source.server.getPlayerList().getPlayerByName(targetName)
            if (target) target.persistentData.putString('island_member_of', ownerName)
            return 1
          }))))
    .then(C.literal('clearmember')
      .requires(function(src) { return src.hasPermission(4) })
      .then(C.argument('target', StringArgumentType.word())
        .executes(function(ctx) {
          var targetName = StringArgumentType.getString(ctx, 'target')
          var target = ctx.source.server.getPlayerList().getPlayerByName(targetName)
          if (target) {
            target.persistentData.remove('island_member_of')
            target.persistentData.remove('island_owner')
          }
          return 1
        })))
  )
})
