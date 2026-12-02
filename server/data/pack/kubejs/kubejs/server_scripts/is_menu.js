// ── Sous-commandes /is ────────────────────────────────────────────────────────
// Brigadier fusionne ces .then() avec le nœud /is défini dans island_spawn.js

function getIslandCoords(p) {
  var str = p.persistentData.contains('island') ? p.persistentData.getString('island') : ''
  if (!str) return null
  var parts = str.split(':')
  if (parts.length !== 2) return null
  var ix = parseInt(parts[0]), iz = parseInt(parts[1])
  if (isNaN(ix) || isNaN(iz)) return null
  return [ix, iz]
}

ServerEvents.commandRegistry(function(event) {
  var C = event.commands

  event.register(
    C.literal('is')

      // /is go
      .then(C.literal('go').executes(function(ctx) {
        var p = ctx.source.player
        if (!p) return 0
        var coords = getIslandCoords(p)
        if (coords) {
          try {
            ctx.source.server.runCommandSilent(
              'execute as ' + p.username + ' in ' + CFG.islandDim +
              ' run tp ' + (coords[0] + CFG.islandSize/2 + '.5') +
              ' ' + (CFG.islandFloorY + 1 + '.5') +
              ' ' + (coords[1] + CFG.islandSize/2 + '.5')
            )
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
