// ═══════════════════════════════════════════════════════
//  CONFIG GLOBALE — modifie ici, ça s'applique partout
// ═══════════════════════════════════════════════════════

var CFG = {

  // ── Dimensions ──────────────────────────────────────
  spawnDim:    'kubejs:spawn',
  islandDim:   'kubejs:islands',
  resourceDim: 'minecraft:overworld',

  // ── Spawn ────────────────────────────────────────────
  spawnX: 1,
  spawnY: 115,
  spawnZ: -1,
  spawnYaw:   -90,  // direction au spawn : -90 = Est, 0 = Sud, 90 = Ouest, 180 = Nord
  spawnPitch:   0,
  spawnBorderSize: 100000,  // diamètre de la zone spawn

  // ── Monde ressource ──────────────────────────────────
  resourceX: 0,         // mis à jour dynamiquement au reset (ne pas changer à la main)
  resourceY: 65,
  resourceZ: 0,         // mis à jour dynamiquement au reset (ne pas changer à la main)
  resourceBorderSize:  15000,   // diamètre de la zone ressource (worldborder)
  resourceResetHours:  6,       // reset toutes les X heures
  resourceRandomRange: 500000,  // les coords aléatoires sont tirées dans [-range, +range]

  // ── Îles ─────────────────────────────────────────────
  islandSize:    16,    // taille de la plateforme (blocs)
  islandFloorY:  64,    // hauteur du sol de l'île
  islandSpacing: 5000,  // distance entre chaque île (pas de la spirale)
  islandStartX:  0,     // centre de la spirale (X de la première île)
  islandStartZ:  0,     // centre de la spirale (Z de la première île)

  // ── Bordures barrier des îles ─────────────────────────
  // La dimension void va de y=0 à y=255 (min_y=0, height=256)
  barrierBottomY: 0,    // y de départ des murs (plancher du monde)
  barrierTopY:    255,  // y du plafond barrier (sommet du monde)

  // ── Centre ───────────────────────────────────────────
  centreDim: 'kubejs:spawn',
  centreX:   60,
  centreY:   113,
  centreZ:   -31,
  centreYaw: 180,   // 180 = Nord
  centrePitch: 0,

  // ── Coffre ───────────────────────────────────────────
  coffreDim: 'kubejs:spawn',
  coffreX:   3,
  coffreY:   117,
  coffreZ:   -29,
  coffreYaw: -180,
  cofrePitch: 0,

}
