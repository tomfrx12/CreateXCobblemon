// ── Menu /is ──────────────────────────────────────────────────────────────────
// CFG défini dans _config.js (chargé en premier grâce au préfixe _)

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

// ── GUI inventaire /is menu ───────────────────────────────────────────────────
// ChestMenu a un constructeur private → on étend AbstractContainerMenu directement.
// Slots 0-26 = chest 3 lignes, 27-62 = inventaire joueur.

function openIsMenu(p) {
  var AbstractContainerMenu = Java.loadClass('net.minecraft.world.inventory.AbstractContainerMenu')
  var Slot             = Java.loadClass('net.minecraft.world.inventory.Slot')
  var SimpleContainer  = Java.loadClass('net.minecraft.world.SimpleContainer')
  var SimpleMenuProvider = Java.loadClass('net.minecraft.world.SimpleMenuProvider')
  var MenuType         = Java.loadClass('net.minecraft.world.inventory.MenuType')
  var ItemStack        = Java.loadClass('net.minecraft.world.item.ItemStack')
  var Items            = Java.loadClass('net.minecraft.world.item.Items')
  var DataComponents   = Java.loadClass('net.minecraft.core.component.DataComponents')
  var Component        = Java.loadClass('net.minecraft.network.chat.Component')
  var Style            = Java.loadClass('net.minecraft.network.chat.Style')
  var ChatFmt          = Java.loadClass('net.minecraft.ChatFormatting')

  var srv   = p.server
  var uname = '' + p.username

  function icon(item, label, fmt) {
    var stack = new ItemStack(item)
    stack.set(DataComponents.CUSTOM_NAME,
      Component.literal(label).setStyle(Style.EMPTY.applyFormat(fmt).applyFormat(ChatFmt.BOLD))
    )
    return stack
  }

  function filler() {
    var stack = new ItemStack(Items.GRAY_STAINED_GLASS_PANE)
    stack.set(DataComponents.CUSTOM_NAME, Component.literal(' '))
    return stack
  }

  // SimpleContainer(int) est ambigu avec SimpleContainer(ItemStack...) pour Rhino :
  // il passe 27 comme double (27.0) → KubeJS essaie de le parser comme ItemStack.
  // Fix : forcer le constructeur int via reflection.
  var Int = Java.loadClass('java.lang.Integer')
  var cntCtor = SimpleContainer.class.getDeclaredConstructor([Int.TYPE])
  var cnt = cntCtor.newInstance([Int.valueOf(27)])
  for (var i = 0; i < 27; i++) cnt.setItem(i, filler())
  cnt.setItem(11, icon(Items.GRASS_BLOCK, '► Aller sur mon île', ChatFmt.GREEN))
  cnt.setItem(13, icon(Items.ANVIL,       '► Améliorations',     ChatFmt.AQUA))
  cnt.setItem(15, icon(Items.PLAYER_HEAD, '► Joueurs',           ChatFmt.YELLOW))

  // Extension d'AbstractContainerMenu : clicked() intercepte les clics sans déplacer d'items
  var IslandMenu = Java.extend(AbstractContainerMenu, {
    quickMoveStack: function(pl, idx) { return ItemStack.EMPTY },
    stillValid:     function(pl)      { return true },
    clicked: function(slotId, button, clickType, pl) {
      if (slotId === 11) {
        pl.closeContainer()
        srv.runCommandSilent('execute as ' + uname + ' run is go')
      } else if (slotId === 13) {
        pl.closeContainer()
        srv.runCommandSilent('execute as ' + uname + ' run is upgrade')
      } else if (slotId === 15) {
        pl.closeContainer()
        srv.runCommandSilent('execute as ' + uname + ' run is joueurs')
      }
      // Pas de super.clicked() → aucun déplacement d'items possible
    }
  })

  var title = Component.literal('Menu Île').setStyle(Style.EMPTY.applyFormat(ChatFmt.GOLD))

  p.openMenu(new SimpleMenuProvider(function(id, inv, pl) {
    var menu = new IslandMenu(MenuType.GENERIC_9x3, id)

    // Slots chest (GUI)
    for (var row = 0; row < 3; row++) {
      for (var col = 0; col < 9; col++) {
        menu.addSlot(new Slot(cnt, row * 9 + col, 8 + col * 18, 18 + row * 18))
      }
    }
    // Inventaire joueur (3 lignes)
    for (var row2 = 0; row2 < 3; row2++) {
      for (var col2 = 0; col2 < 9; col2++) {
        menu.addSlot(new Slot(inv, col2 + row2 * 9 + 9, 8 + col2 * 18, 103 + row2 * 18))
      }
    }
    // Barre rapide
    for (var i = 0; i < 9; i++) {
      menu.addSlot(new Slot(inv, i, 8 + i * 18, 161))
    }

    return menu
  }, title))
}

// ── Sous-commandes /is ────────────────────────────────────────────────────────
// Brigadier fusionne ces .then() avec le nœud /is défini dans island_spawn.js

ServerEvents.commandRegistry(function(event) {
  var C = event.commands

  event.register(
    C.literal('is')

      // /is menu
      .then(C.literal('menu').executes(function(ctx) {
        var p = ctx.source.player
        if (!p) return 0
        try { openIsMenu(p) } catch(e) {
          console.error('[/is menu] ' + e)
          p.tell(Text.red('Erreur /is menu : ' + e))
        }
        return 1
      }))

      // /is go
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
          p.tell(Text.yellow("Vous n'avez pas encore d'île. Faites /is create !"))
        }
        return 1
      }))

      // /is up (alias upgrade)
      .then(C.literal('up').executes(function(ctx) {
        var p = ctx.source.player
        if (!p) return 0
        p.tell(Text.aqua('Améliorations — disponible prochainement !'))
        return 1
      }))

      // /is upgrade
      .then(C.literal('upgrade').executes(function(ctx) {
        var p = ctx.source.player
        if (!p) return 0
        p.tell(Text.aqua('Améliorations — disponible prochainement !'))
        return 1
      }))

      // /is joueurs
      .then(C.literal('joueurs').executes(function(ctx) {
        var p = ctx.source.player
        if (!p) return 0
        var coords = getIslandCoords(p)
        if (coords) {
          p.tell(Text.yellow('Joueurs de l\'île :'))
          p.tell(Text.white('  ' + p.username + ' (propriétaire)'))
        } else {
          p.tell(Text.yellow("Vous n'avez pas encore d'île."))
        }
        return 1
      }))
  )
})
