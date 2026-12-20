// ── Reset monde ressource — events seulement ─────────────────────────────────
// Les fonctions broadcast / applyResourceBorder / doResourceReset
// sont définies dans island_spawn.js (chargé en premier).

var RESET_TICKS = CFG.resourceResetHours * 60 * 60 * 20

// ── Init au démarrage ─────────────────────────────────────────────────────────

ServerEvents.loaded(function(event) {
  var srv = event.server
  var data = srv.overworld().persistentData

  if (data.contains('resourceX')) {
    CFG.resourceX = data.getInt('resourceX')
    CFG.resourceZ = data.getInt('resourceZ')
  }

  if (!data.contains('resourceTicksLeft')) {
    data.putInt('resourceTicksLeft', RESET_TICKS)
  }

  // La bordure reste à max au démarrage — elle passe à 15000 seulement quand un joueur fait /resource
})

// ── Tick ──────────────────────────────────────────────────────────────────────

ServerEvents.tick(function(event) {
  if (event.server.tickCount % 100 !== 0) return

  var srv = event.server
  var data = srv.overworld().persistentData
  var left = data.getInt('resourceTicksLeft') - 100

  if (left <= 6000 && left > 5900)
    broadcast(srv, Text.yellow('[Ressource] Reset dans 5 minutes !'))
  if (left <= 1200 && left > 1100)
    broadcast(srv, Text.yellow('[Ressource] Reset dans 1 minute !'))

  if (left <= 0) {
    data.putInt('resourceTicksLeft', RESET_TICKS)
    startResourceCountdown(srv)
  } else {
    data.putInt('resourceTicksLeft', left)
  }
})
