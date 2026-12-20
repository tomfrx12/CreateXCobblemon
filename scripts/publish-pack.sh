#!/usr/bin/env bash
# Publie le modpack (configs, kubejs…) de la machine serveur vers le VPS.
#
# À lancer SUR LA MACHINE SERVEUR, depuis le dossier du serveur Minecraft :
#   1. Modifier la version dans pack-version.json   ex: { "version": "1.0.5" }
#   2. ./publish-pack.sh
#
# Config dans .env.pack (à côté de ce script, non versionné) :
#   DEPLOY_SSH=user@mon-vps                 (ou alias ~/.ssh/config, clé SSH sans mot de passe)
#   DEPLOY_PATH=/chemin/vers/server         (dossier qui contient docker-compose.yml et data/pack)
#   MC_DIR=/chemin/vers/serveur-minecraft   (optionnel, défaut : dossier courant)
#   SYNC_DIRS="config kubejs"               (optionnel ; ne JAMAIS ajouter "mods" : les mods
#                                            (dont createmon_gui) sont ajoutés à la main sur le VPS)
#   PACK_BASE_URL=https://createxcobblemon-launcher.tom-fourneaux.fr   (optionnel)
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
[[ -f "$SCRIPT_DIR/.env.pack" ]] || { echo "✗ $SCRIPT_DIR/.env.pack manquant (DEPLOY_SSH, DEPLOY_PATH)"; exit 1; }
# shellcheck disable=SC1091
source "$SCRIPT_DIR/.env.pack"
: "${DEPLOY_SSH:?DEPLOY_SSH manquant dans .env.pack}"
: "${DEPLOY_PATH:?DEPLOY_PATH manquant dans .env.pack}"
MC_DIR="${MC_DIR:-$PWD}"
SYNC_DIRS="${SYNC_DIRS:-config kubejs}"
PACK_BASE_URL="${PACK_BASE_URL:-https://createxcobblemon-launcher.tom-fourneaux.fr}"
REMOTE_PACK="$DEPLOY_PATH/data/pack"
VERSION_FILE="$MC_DIR/pack-version.json"

# ── 1. Version demandée ───────────────────────────────────────────────────────
[[ -f "$VERSION_FILE" ]] || { echo "✗ $VERSION_FILE introuvable. Crée-le : { \"version\": \"1.0.0\" }"; exit 1; }
NEW=$(sed -n 's/.*"version"[[:space:]]*:[[:space:]]*"\([0-9]*\.[0-9]*\.[0-9]*\)".*/\1/p' "$VERSION_FILE" | head -1)
[[ -n "$NEW" ]] || { echo "✗ Version illisible dans pack-version.json (format attendu : 1.2.3)"; exit 1; }

ssh -o BatchMode=yes "$DEPLOY_SSH" true || { echo "✗ Connexion SSH impossible à $DEPLOY_SSH"; exit 1; }

OLD=$(ssh "$DEPLOY_SSH" "cat '$REMOTE_PACK/version.json' 2>/dev/null" \
  | sed -n 's/.*"version"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' | head -1)
OLD="${OLD:-0.0.0}"

if [[ "$(printf '%s\n%s\n' "$OLD" "$NEW" | sort -V | tail -1)" != "$NEW" || "$OLD" == "$NEW" ]]; then
  echo "✗ La version $NEW doit être PLUS GRANDE que celle en ligne ($OLD)."
  echo "  → Modifie pack-version.json puis relance."
  exit 1
fi
echo "▶ Pack $OLD → $NEW"

# ── 2. Envoi des dossiers (liste blanche uniquement) ──────────────────────────
for d in $SYNC_DIRS; do
  [[ -d "$MC_DIR/$d" ]] || { echo "  (ignoré : $d n'existe pas)"; continue; }
  echo "▶ Envoi de $d/"
  rsync -az --delete --delay-updates \
    --exclude '*Zone.Identifier' --exclude '.gitkeep' \
    "$MC_DIR/$d/" "$DEPLOY_SSH:$REMOTE_PACK/$d/"
done

# ── 3. Manifest régénéré sur le VPS (via Docker, pas besoin de Node) ──────────
echo "▶ Génération de version.json sur le VPS"
scp -q "$SCRIPT_DIR/generate-manifest.mjs" "$DEPLOY_SSH:/tmp/generate-manifest.mjs"
ssh "$DEPLOY_SSH" "docker run --rm --user \$(id -u):\$(id -g) \
  -v '$REMOTE_PACK':/pack -v /tmp/generate-manifest.mjs:/gen.mjs:ro \
  node:20-alpine node /gen.mjs --version '$NEW' --base-url '$PACK_BASE_URL' --pack-dir /pack \
  && rm -f /tmp/generate-manifest.mjs"

echo
echo "✓ Pack $NEW publié. Les joueurs auront la mise à jour au prochain lancement du launcher."
