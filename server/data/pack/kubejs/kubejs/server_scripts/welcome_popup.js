// ── Popup de bienvenue (livre plein écran) ────────────────────────────────────

function showWelcomePopup(p) {
  console.log('[popup] showWelcomePopup pour ' + p.username)
  try {
    var srv  = p.server
    var name = '' + p.username

    var offhand = p.getItemInHand('off_hand')
    console.log('[popup] offhand empty: ' + offhand.isEmpty())
    if (!offhand.isEmpty()) {
      console.log('[popup] offhand occupee, popup annule')
      return
    }

    // Format simplifié : page comme simple string JSON (sans wrapper {raw:...})
    var page = '{"text":"",'
      + '"extra":['
      + '{"text":"CreateXCobblemon\\n","color":"gold","bold":true},'
      + '{"text":"\\nBienvenue !\\nToutes les informations du serveur se trouvent dans le guide.\\n\\nUtilisez ","color":"white"},'
      + '{"text":"/guide","color":"aqua","bold":true},'
      + '{"text":" pour ouvrir le guide.\\n\\n\\n","color":"white"},'
      + '{"text":"[ Ne plus afficher ]","color":"gray","italic":true,"underlined":true,'
      + '"clickEvent":{"action":"run_command","value":"/popup dismiss"}}'
      + ']}'

    var cmd = 'item replace entity ' + name + ' weapon.offhand with '
      + 'minecraft:written_book[written_book_content={title:{raw:"Guide"},author:"Serveur",'
      + 'pages:[\'' + page + '\']}]'

    console.log('[popup] item replace...')
    srv.runCommandSilent(cmd)

    var BookPacket      = Java.loadClass('net.minecraft.network.protocol.game.ClientboundOpenBookPacket')
    var InteractionHand = Java.loadClass('net.minecraft.world.InteractionHand')
    console.log('[popup] envoi packet livre')
    p.connection.send(new BookPacket(InteractionHand.OFF_HAND))

    PENDING.push({ type: 'clear_popup_book', name: name, ticks: 2 })
    console.log('[popup] ok')
  } catch(e) {
    console.error('[popup ERREUR] ' + e)
  }
}

PlayerEvents.loggedIn(function(event) {
  var p = event.player
  console.log('[popup] loggedIn ' + p.username + ' dismissed=' + p.persistentData.contains('popupDismissed'))
  if (!p.persistentData.contains('popupDismissed')) {
    PENDING.push({ type: 'welcome_popup', name: '' + p.username, ticks: 60 })
    console.log('[popup] job pousse pour ' + p.username)
  }
})

ServerEvents.commandRegistry(function(event) {
  var C = event.commands

  event.register(
    C.literal('popup')

      .then(C.literal('dismiss').executes(function(ctx) {
        var p = ctx.source.player
        if (!p) return 0
        p.persistentData.putByte('popupDismissed', 1)
        p.tell(Text.of('§7[Popup] Desactive. Utilisez §b/guide§7 a tout moment.'))
        return 1
      }))

      .then(C.literal('reset')
        .requires(function(src) { return src.hasPermission(4) || (src.player && isAdmin(src.player)) })
        .executes(function(ctx) {
          var p = ctx.source.player
          if (!p) return 0
          p.persistentData.remove('popupDismissed')
          p.tell(Text.of('§a[Popup] Reactive pour la prochaine connexion.'))
          return 1
        })
      )
  )
})
