// ── Commandes /admin ─────────────────────────────────────────────────────────
// isAdmin() et CFG définis dans island_spawn.js / _config.js (même contexte Rhino)

function hideFromTab(srv, p) {
  try {
    var RemovePacket = Java.loadClass('net.minecraft.network.protocol.game.ClientboundPlayerInfoRemovePacket')
    var ArrayList    = Java.loadClass('java.util.ArrayList')
    var uuidList = new ArrayList()
    uuidList.add(p.getUUID())
    var pkt = new RemovePacket(uuidList)
    var allPlayers = srv.getPlayerList().getPlayers()
    for (var i = 0; i < allPlayers.size(); i++) {
      var other = allPlayers.get(i)
      if (String(other.getStringUUID()) !== String(p.getStringUUID())) other.connection.send(pkt)
    }
  } catch(e) { console.error('[vanish hideFromTab] ' + e) }
}

function showInTab(srv, p) {
  try {
    var UpdatePacket = Java.loadClass('net.minecraft.network.protocol.game.ClientboundPlayerInfoUpdatePacket')
    var Collections  = Java.loadClass('java.util.Collections')
    var pkt = UpdatePacket.createPlayerInitializing(Collections.singletonList(p))
    var allPlayers = srv.getPlayerList().getPlayers()
    for (var i = 0; i < allPlayers.size(); i++) {
      var other = allPlayers.get(i)
      if (String(other.getStringUUID()) !== String(p.getStringUUID())) other.connection.send(pkt)
    }
  } catch(e) { console.error('[vanish showInTab] ' + e) }
}

ServerEvents.commandRegistry(function(event) {
  var C = event.commands
  var StringArgumentType = Java.loadClass('com.mojang.brigadier.arguments.StringArgumentType')

  event.register(
    C.literal('admin')
      .requires(function(src) { return src.hasPermission(4) || (src.player && isAdmin(src.player)) })

      // /admin vanish — spectateur + masquage tab
      .then(C.literal('vanish').executes(function(ctx) {
        var p = ctx.source.player
        if (!p) return 0
        var srv = ctx.source.server
        var vanished = p.persistentData.contains('vanished') && p.persistentData.getByte('vanished') === 1
        if (vanished) {
          p.persistentData.putByte('vanished', 0)
          var prevMode = p.persistentData.contains('preVanishGameMode') ? p.persistentData.getString('preVanishGameMode') : 'survival'
          p.persistentData.remove('preVanishGameMode')
          try { srv.runCommandSilent('gamemode ' + prevMode + ' ' + p.username) } catch(e) {}
          showInTab(srv, p)
          p.tell(Text.gray('[Vanish] Désactivé'))
        } else {
          p.persistentData.putByte('vanished', 1)
          var currentMode = p.isCreative() ? 'creative' : (p.isSpectator() ? 'spectator' : 'survival')
          p.persistentData.putString('preVanishGameMode', currentMode)
          try { srv.runCommandSilent('gamemode spectator ' + p.username) } catch(e) {}
          hideFromTab(srv, p)
          p.tell(Text.gray('[Vanish] Activé'))
        }
        return 1
      }))

      // /admin inv <joueur> — ouvre l'inventaire d'un joueur (36 slots)
      .then(C.literal('inv')
        .then(C.argument('joueur', StringArgumentType.word())
          .suggests(function(ctx, builder) {
            var players = ctx.source.server.getPlayerList().getPlayers()
            for (var i = 0; i < players.size(); i++) builder.suggest('' + players.get(i).username)
            return builder.buildFuture()
          })
          .executes(function(ctx) {
            var p = ctx.source.player
            if (!p) return 0
            var targetName = StringArgumentType.getString(ctx, 'joueur')
            if (targetName === p.username) {
              p.tell(Text.red('Vous ne pouvez pas ouvrir votre propre inventaire.'))
              return 1
            }
            var target = ctx.source.server.getPlayerList().getPlayerByName(targetName)
            if (!target) {
              p.tell(Text.red(targetName + ' n\'est pas connecté.'))
              return 1
            }
            try {
              var SimpleMenuProvider = Java.loadClass('net.minecraft.world.SimpleMenuProvider')
              var Component          = Java.loadClass('net.minecraft.network.chat.Component')
              var targetInv = target.getInventory()
              // Rhino ne résout pas l'upcast Inventory→Container pour fourRows.
              // On passe par reflection avec le bon ClassLoader pour forcer le type.
              var loader        = targetInv.getClass().getClassLoader()
              var chestCls      = java.lang.Class.forName('net.minecraft.world.inventory.ChestMenu', true, loader)
              var containerCls  = java.lang.Class.forName('net.minecraft.world.Container', true, loader)
              var fourRowsMethod = chestCls.getMethod('fourRows', [java.lang.Integer.TYPE, targetInv.getClass(), containerCls])
              var title = Component.literal('Inv : ' + targetName)
              p.openMenu(new SimpleMenuProvider(function(id, inv, pl) {
                return fourRowsMethod.invoke(null, [java.lang.Integer.valueOf(id), inv, targetInv])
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
          .suggests(function(ctx, builder) {
            var players = ctx.source.server.getPlayerList().getPlayers()
            for (var i = 0; i < players.size(); i++) builder.suggest('' + players.get(i).username)
            return builder.buildFuture()
          })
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
          .suggests(function(ctx, builder) {
            var players = ctx.source.server.getPlayerList().getPlayers()
            for (var i = 0; i < players.size(); i++) builder.suggest('' + players.get(i).username)
            return builder.buildFuture()
          })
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
