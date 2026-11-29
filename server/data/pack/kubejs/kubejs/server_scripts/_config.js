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
  spawnY: 2,
  spawnZ: 0,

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
  // doit valoir islandSize + 1 pour englober exactement la plateforme
  islandBorderSize: 49,

}
