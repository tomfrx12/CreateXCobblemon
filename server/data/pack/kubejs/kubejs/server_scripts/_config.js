// ═══════════════════════════════════════════════════════
//  CONFIG GLOBALE — modifie ici, ça s'applique partout
// ═══════════════════════════════════════════════════════

var CFG = {

  // ── Dimensions ──────────────────────────────────────
  spawnDim:    'kubejs:spawn',
  islandDim:   'kubejs:islands',
  resourceDim: 'minecraft:overworld',

  // ── Spawn ────────────────────────────────────────────
  spawnX: 0,
  spawnY: 102,
  spawnZ: 0,
  spawnBorderSize: 100000,  // diamètre de la zone spawn

  // ── Monde ressource ──────────────────────────────────
  resourceX: 0,         // mis à jour dynamiquement au reset (ne pas changer à la main)
  resourceY: 65,
  resourceZ: 0,         // mis à jour dynamiquement au reset (ne pas changer à la main)
  resourceBorderSize:  15000,   // diamètre de la zone ressource (worldborder)
  resourceResetHours:  6,       // reset toutes les X heures
  resourceRandomRange: 500000,  // les coords aléatoires sont tirées dans [-range, +range]

  // ── Îles ─────────────────────────────────────────────
  islandSize:    48,    // taille de la plateforme (blocs)
  islandFloorY:  64,    // hauteur du sol de l'île
  islandSpacing: 5000,  // distance entre chaque île (pas de la spirale)
  islandStartX:  0,     // centre de la spirale (X de la première île)
  islandStartZ:  0,     // centre de la spirale (Z de la première île)

  // ── Worldborder ───────────────────────────────────────
  // islandBorderSize conservé pour référence mais plus utilisé (remplacé par des blocs barrier)
  islandBorderSize: 49,

}
