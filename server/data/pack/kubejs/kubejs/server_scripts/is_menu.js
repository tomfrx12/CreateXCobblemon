// ── Menu /is ──────────────────────────────────────────────────────────────────
// CFG défini dans _config.js (chargé en premier grâce au préfixe _)
// InventoryEvents n'existe pas dans KubeJS 6 → menu en texte JSON cliquable.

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

// ── Menu texte cliquable ──────────────────────────────────────────────────────

function sendIsMenu(p) {
  var Component  = Java.loadClass('net.minecraft.network.chat.Component')
  var Style      = Java.loadClass('net.minecraft.network.chat.Style')
  var TextColor  = Java.loadClass('net.minecraft.network.chat.TextColor')
  var ClickEvent = Java.loadClass('net.minecraft.network.chat.ClickEvent')
  var HoverEvent = Java.loadClass('net.minecraft.network.chat.HoverEvent')
  var ChatFmt    = Java.loadClass('net.minecraft.ChatFormatting')

  // Conversion explicite ChatFormatting → TextColor pour éviter l'ambiguïté Rhino
  function tc(chatFormatting) { return TextColor.fromLegacyFormat(chatFormatting) }

  function btn(label, color, cmd, hint) {
    var ce    = new ClickEvent(ClickEvent.Action.RUN_COMMAND, cmd)
    var he    = new HoverEvent(HoverEvent.Action.SHOW_TEXT, Component.literal(hint))
    var style = Style.EMPTY.withColor(tc(color)).withBold(true).withClickEvent(ce).withHoverEvent(he)
    return Component.literal(label).withStyle(style)
  }

  p.tell(Component.literal('▬▬▬▬▬ Menu Île ▬▬▬▬▬').withStyle(
    Style.EMPTY.withColor(tc(ChatFmt.GOLD)).withBold(true)
  ))
  p.tell(btn('  ► Aller sur mon île', ChatFmt.GREEN,  '/is go',      'Téléportation sur votre île'))
  p.tell(btn('  ► Améliorations',     ChatFmt.AQUA,   '/is upgrade', 'Voir les catégories d\'amélioration'))
  p.tell(btn('  ► Joueurs',           ChatFmt.YELLOW, '/is joueurs', 'Joueurs de votre île'))
  p.tell(Component.literal('▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬').withStyle(
    Style.EMPTY.withColor(tc(ChatFmt.GOLD))
  ))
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
        try { sendIsMenu(p) } catch(e) {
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
