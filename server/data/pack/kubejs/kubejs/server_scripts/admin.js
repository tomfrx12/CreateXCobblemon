// ── Commandes /admin ─────────────────────────────────────────────────────────
// isAdmin() et CFG définis dans island_spawn.js / _config.js (même contexte Rhino)

ServerEvents.commandRegistry(function(event) {
  var C = event.commands
  var StringArgumentType = Java.loadClass('com.mojang.brigadier.arguments.StringArgumentType')

  event.register(
    C.literal('admin')
      .requires(function(src) { return src.hasPermission(4) || (src.player && isAdmin(src.player)) })

      // /admin vanish — toggle invisibilité
      .then(C.literal('vanish').executes(function(ctx) {
        var p = ctx.source.player
        if (!p) return 0
        var srv = ctx.source.server
        var vanished = p.persistentData.contains('vanished') && p.persistentData.getByte('vanished') === 1
        if (vanished) {
          p.persistentData.putByte('vanished', 0)
          try { srv.runCommandSilent('effect clear ' + p.username + ' minecraft:invisibility') } catch(e) {}
          p.tell(Text.gray('[Vanish] Désactivé'))
        } else {
          p.persistentData.putByte('vanished', 1)
          try { srv.runCommandSilent('effect give ' + p.username + ' minecraft:invisibility infinite 1 true') } catch(e) {}
          p.tell(Text.gray('[Vanish] Activé'))
        }
        return 1
      }))

      // /admin inv <joueur> — ouvre l'inventaire d'un joueur (36 slots)
      .then(C.literal('inv')
        .then(C.argument('joueur', StringArgumentType.word())
          .executes(function(ctx) {
            var p = ctx.source.player
            if (!p) return 0
            var targetName = StringArgumentType.getString(ctx, 'joueur')
            var target = ctx.source.server.getPlayerList().getPlayerByName(targetName)
            if (!target) {
              p.tell(Text.red(targetName + ' n\'est pas connecté.'))
              return 1
            }
            try {
              var ChestMenu          = Java.loadClass('net.minecraft.world.inventory.ChestMenu')
              var SimpleMenuProvider = Java.loadClass('net.minecraft.world.SimpleMenuProvider')
              var Component          = Java.loadClass('net.minecraft.network.chat.Component')
              var ContainerIface     = Java.loadClass('net.minecraft.world.Container')
              var targetInvRef = target.getInventory()
              // Rhino ne peut pas upcast Inventory → Container implicitement : on wrappe
              var wrappedInv = Java.extend(ContainerIface, {
                getContainerSize:    function()           { return 36 },
                isEmpty:             function()           { for (var i=0;i<36;i++){if(!targetInvRef.getItem(i).isEmpty())return false}return true },
                getItem:             function(slot)       { return targetInvRef.getItem(slot) },
                removeItem:          function(slot,amount){ return targetInvRef.removeItem(slot,amount) },
                removeItemNoUpdate:  function(slot)       { return targetInvRef.removeItemNoUpdate(slot) },
                setItem:             function(slot,stack) { targetInvRef.setItem(slot,stack) },
                setChanged:          function()           { targetInvRef.setChanged() },
                stillValid:          function(pl)         { return true },
                clearContent:        function()           { targetInvRef.clearContent() }
              })()
              var title = Component.literal('Inv : ' + targetName)
              p.openMenu(new SimpleMenuProvider(function(id, inv, pl) {
                return ChestMenu.fourRows(id, inv, wrappedInv)
              }, title))
            } catch(e) {
              p.tell(Text.red('Erreur /admin inv : ' + e))
              console.error('[/admin inv] ' + e)
            }
            return 1
          })
        )
      )

      // /admin tp <joueur> — se téléporter vers un joueur
      .then(C.literal('tp')
        .then(C.argument('joueur', StringArgumentType.word())
          .executes(function(ctx) {
            var p = ctx.source.player
            if (!p) return 0
            var targetName = StringArgumentType.getString(ctx, 'joueur')
            var target = ctx.source.server.getPlayerList().getPlayerByName(targetName)
            if (!target) {
              p.tell(Text.red(targetName + ' n\'est pas connecté.'))
              return 1
            }
            try {
              var d = ctx.source.server.getCommands().getDispatcher()
              var s = ctx.source.server.createCommandSourceStack().withPermission(4)
              var dim = String(target.level.dimension)
              d.execute('execute as ' + p.username + ' in ' + dim + ' run tp @s ' + target.x + ' ' + target.y + ' ' + target.z, s)
              p.tell(Text.green('Téléporté vers ' + targetName + '.'))
            } catch(e) {
              p.tell(Text.red('Erreur /admin tp : ' + e))
            }
            return 1
          })
        )
      )

      // /admin tphere <joueur> — ramener un joueur vers soi
      .then(C.literal('tphere')
        .then(C.argument('joueur', StringArgumentType.word())
          .executes(function(ctx) {
            var p = ctx.source.player
            if (!p) return 0
            var targetName = StringArgumentType.getString(ctx, 'joueur')
            var target = ctx.source.server.getPlayerList().getPlayerByName(targetName)
            if (!target) {
              p.tell(Text.red(targetName + ' n\'est pas connecté.'))
              return 1
            }
            try {
              var d = ctx.source.server.getCommands().getDispatcher()
              var s = ctx.source.server.createCommandSourceStack().withPermission(4)
              var dim = String(p.level.dimension)
              d.execute('execute as ' + targetName + ' in ' + dim + ' run tp @s ' + p.x + ' ' + p.y + ' ' + p.z, s)
              target.tell(Text.yellow('Vous avez été téléporté vers ' + p.username + '.'))
              p.tell(Text.green(targetName + ' téléporté vers vous.'))
            } catch(e) {
              p.tell(Text.red('Erreur /admin tphere : ' + e))
            }
            return 1
          })
        )
      )
  )
})
