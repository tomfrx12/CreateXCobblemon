// ── Menu /is ──────────────────────────────────────────────────────────────────
// CFG défini dans _config.js (chargé en premier grâce au préfixe _)

var IS_MENU_OPEN = {}  // username → true quand le menu IS est ouvert

// Dupliqué depuis island_spawn.js pour éviter une dépendance d'ordre de chargement
function islandTp(playerName, dim, bx, by, bz) {
  var x = (Math.floor(bx) + 0) + '.5'
  var y = (Math.floor(by) + 0) + '.5'
  var z = (Math.floor(bz) + 0) + '.5'
  return 'execute as ' + playerName + ' in ' + dim + ' run tp ' + x + ' ' + y + ' ' + z
}

function getIslandCoords(p) {
  var str = p.persistentData.contains('island') ? p.persistentData.getString('island') : ''
  if (!str) return null
  var parts = str.split(':')
  if (parts.length !== 2) return null
  var ix = parseInt(parts[0]), iz = parseInt(parts[1])
  if (isNaN(ix) || isNaN(iz)) return null
  return [ix, iz]
}

function openIsMenu(p) {
  var SimpleContainer    = Java.loadClass('net.minecraft.world.SimpleContainer')
  var ChestMenu          = Java.loadClass('net.minecraft.world.inventory.ChestMenu')
  var SimpleMenuProvider = Java.loadClass('net.minecraft.world.SimpleMenuProvider')
  var Component          = Java.loadClass('net.minecraft.network.chat.Component')
  var ItemStack          = Java.loadClass('net.minecraft.world.item.ItemStack')
  var Items              = Java.loadClass('net.minecraft.world.item.Items')
  var DataComponents     = Java.loadClass('net.minecraft.core.component.DataComponents')

  function icon(item, label) {
    var stack = new ItemStack(item)
    try { stack.set(DataComponents.CUSTOM_NAME, Component.literal(label)) } catch(e) {
      console.error('[is menu icon] ' + e)
    }
    return stack
  }

  var container = new SimpleContainer(27)
  var pane = Items.GRAY_STAINED_GLASS_PANE

  // Remplir tous les slots avec un panneau gris (fond de menu)
  for (var i = 0; i < 27; i++) {
    container.setItem(i, icon(pane, ' '))
  }

  // ── Boutons ───────────────────────────────────────────────────────────────
  // Slot 11 — Aller sur l'île
  container.setItem(11, icon(Items.ENDER_PEARL,       '§aAller sur mon île'))
  // Slot 13 — Améliorations
  container.setItem(13, icon(Items.EXPERIENCE_BOTTLE, '§bAméliorations'))
  // Slot 15 — Joueurs
  container.setItem(15, icon(Items.EMERALD,           '§eJoueurs de l\'île'))

  IS_MENU_OPEN['' + p.username] = true
  p.openMenu(new SimpleMenuProvider(function(id, inv, pl) {
    return ChestMenu.threeRows(id, inv, container)
  }, Component.literal('§6Menu de l\'île')))
}

// ── Gestionnaire de clics ─────────────────────────────────────────────────────

InventoryEvents.beforeContainerClick(function(event) {
  var p = event.entity
  if (!p) return
  var name = '' + p.username
  if (!IS_MENU_OPEN[name]) return
  event.cancel()

  var slot = event.slot
  if (slot < 0 || slot > 26) return  // slots inventaire joueur → ignorer

  var srv   = p.server
  var coords = getIslandCoords(p)

  if (slot === 11) {
    // ── /is go ───────────────────────────────────────────────────────────────
    p.closeContainer()
    delete IS_MENU_OPEN[name]
    if (coords) {
      try {
        srv.runCommandSilent(islandTp(name, CFG.islandDim, coords[0] + CFG.islandSize/2, CFG.islandFloorY + 1, coords[1] + CFG.islandSize/2))
        p.tell(Text.green('Bienvenue sur votre île !'))
      } catch(e) { p.tell(Text.red('Erreur : ' + e)) }
    } else {
      p.tell(Text.yellow("Vous n'avez pas encore d'île. Faites §a/is create§e !"))
    }

  } else if (slot === 13) {
    // ── /is upgrade ──────────────────────────────────────────────────────────
    p.closeContainer()
    delete IS_MENU_OPEN[name]
    srv.runCommandSilent('is upgrade ' + name)

  } else if (slot === 15) {
    // ── /is joueurs ──────────────────────────────────────────────────────────
    p.closeContainer()
    delete IS_MENU_OPEN[name]
    srv.runCommandSilent('is joueurs ' + name)
  }
})

// ── Nettoyage du flag à la fermeture du conteneur ────────────────────────────

ServerEvents.tick(function(event) {
  if (event.server.tickCount % 20 !== 0) return
  for (var uname in IS_MENU_OPEN) {
    var pl = event.server.getPlayerList().getPlayerByName(uname)
    if (!pl) { delete IS_MENU_OPEN[uname]; continue }
    // Si le joueur n'a plus un ChestMenu ouvert, retirer du suivi
    var menu = pl.containerMenu
    if (!menu || !menu.getClass().getSimpleName().contains('Chest')) {
      delete IS_MENU_OPEN[uname]
    }
  }
})

// ── Enregistrement des sous-commandes /is ─────────────────────────────────────
// Brigadier fusionne automatiquement ces .then() avec le nœud /is existant
// défini dans island_spawn.js

ServerEvents.commandRegistry(function(event) {
  var C = event.commands

  event.register(
    C.literal('is')

      // /is menu — ouvrir le menu graphique
      .then(C.literal('menu').executes(function(ctx) {
        var p = ctx.source.player
        if (!p) return 0
        try { openIsMenu(p) } catch(e) {
          console.error('[/is menu] ' + e)
          p.tell(Text.red('Erreur /is menu : ' + e))
        }
        return 1
      }))

      // /is go — aller sur son île (alias du /is racine)
      .then(C.literal('go').executes(function(ctx) {
        var p = ctx.source.player
        if (!p) return 0
        var coords = getIslandCoords(p)
        if (coords) {
          try {
            ctx.source.server.runCommandSilent(islandTp('' + p.username, CFG.islandDim, coords[0] + CFG.islandSize/2, CFG.islandFloorY + 1, coords[1] + CFG.islandSize/2))
            p.tell(Text.green('Bienvenue sur votre île !'))
          } catch(e) { p.tell(Text.red('Erreur /is go : ' + e)) }
        } else {
          p.tell(Text.yellow("Vous n'avez pas encore d'île. Faites §a/is create§e !"))
        }
        return 1
      }))

      // /is up — alias de /is upgrade
      .then(C.literal('up').executes(function(ctx) {
        var p = ctx.source.player
        if (!p) return 0
        p.tell(Text.aqua('§bAméliorations — disponible prochainement !'))
        return 1
      }))

      // /is upgrade — menu des catégories d'amélioration
      .then(C.literal('upgrade').executes(function(ctx) {
        var p = ctx.source.player
        if (!p) return 0
        p.tell(Text.aqua('§bAméliorations — disponible prochainement !'))
        return 1
      }))

      // /is joueurs — liste des joueurs de l'île
      .then(C.literal('joueurs').executes(function(ctx) {
        var p = ctx.source.player
        if (!p) return 0
        var coords = getIslandCoords(p)
        if (coords) {
          p.tell(Text.yellow('§eJoueurs de l\'île :'))
          p.tell(Text.white('  §f' + p.username + ' §7(propriétaire)'))
        } else {
          p.tell(Text.yellow("Vous n'avez pas encore d'île."))
        }
        return 1
      }))
  )
})
