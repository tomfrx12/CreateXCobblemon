#!/usr/bin/env bash
# Récupère le modpack depuis le VPS vers server/data/pack/ (inverse de publish-pack.sh).
#
# À lancer depuis la racine du repo :
#   ./scripts/pull-pack.sh
#
# Config dans scripts/.env.pack (non versionné) :
#   DEPLOY_SSH=user@mon-vps
#   DEPLOY_PATH=/chemin/vers/server
#   DEPLOY_PORT=2222   (optionnel, défaut : 22)
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
[[ -f "$SCRIPT_DIR/.env.pack" ]] || { echo "✗ $SCRIPT_DIR/.env.pack manquant (DEPLOY_SSH, DEPLOY_PATH)"; exit 1; }
# shellcheck disable=SC1091
source "$SCRIPT_DIR/.env.pack"
: "${DEPLOY_SSH:?DEPLOY_SSH manquant dans .env.pack}"
: "${DEPLOY_PATH:?DEPLOY_PATH manquant dans .env.pack}"
MC_DIR="${MC_DIR:-$SCRIPT_DIR/../server/data/pack}"
SYNC_DIRS="${SYNC_DIRS:-config kubejs mods}"
REMOTE_PACK="$DEPLOY_PATH/data/pack"
DEPLOY_PORT="${DEPLOY_PORT:-22}"
SSH_OPTS="-p $DEPLOY_PORT"

# ── Versions ──────────────────────────────────────────────────────────────────
LOCAL_V=$(sed -n 's/.*"version"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' "$MC_DIR/version.json" 2>/dev/null | head -1)
LOCAL_V="${LOCAL_V:-inconnue}"
REMOTE_V=$(ssh $SSH_OPTS "$DEPLOY_SSH" "cat '$REMOTE_PACK/version.json'" 2>/dev/null \
  | sed -n 's/.*"version"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' | head -1)
if [[ -z "$REMOTE_V" ]]; then
  echo "✗ Impossible de lire la version sur le VPS (SSH KO ou fichier absent)."
  exit 1
fi

echo "▶ Local : $LOCAL_V  →  VPS : $REMOTE_V"

if [[ "$LOCAL_V" == "$REMOTE_V" ]]; then
  echo "✓ Déjà à jour ($LOCAL_V), rien à faire."
  exit 0
fi

read -rp "  Continuer ? [o/N] " confirm
[[ "$confirm" =~ ^[oOyY]$ ]] || { echo "Annulé."; exit 0; }

# ── Dossiers ─────────────────────────────────────────────────────────────────
for d in $SYNC_DIRS; do
  echo "▶ Pull $d/"
  mkdir -p "$MC_DIR/$d"
  rsync -az -e "ssh -p $DEPLOY_PORT" --delete --delay-updates \
    --exclude '*Zone.Identifier' --exclude '.gitkeep' \
    "$DEPLOY_SSH:$REMOTE_PACK/$d/" "$MC_DIR/$d/"
done

# ── version.json (manifest complet) ──────────────────────────────────────────
echo "▶ Pull version.json"
rsync -az -e "ssh -p $DEPLOY_PORT" "$DEPLOY_SSH:$REMOTE_PACK/version.json" "$MC_DIR/version.json"

echo
echo "✓ Pack $REMOTE_V récupéré. Ton repo local est à jour."
