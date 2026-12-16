#!/usr/bin/env bash
# Build + publication du launcher en une commande (depuis WSL).
#
#   ./scripts/release-launcher.sh            → bump patch (1.0.18 → 1.0.19)
#   ./scripts/release-launcher.sh minor      → bump minor (1.0.18 → 1.1.0)
#   ./scripts/release-launcher.sh 1.2.0      → version explicite
#   ./scripts/release-launcher.sh --no-upload   → build sans envoyer sur le VPS
#
# Config VPS dans .env.deploy (non versionné) :
#   DEPLOY_SSH=user@mon-vps            (ou un alias de ~/.ssh/config)
#   DEPLOY_PATH=/chemin/vers/server    (dossier qui contient docker-compose.yml)
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WIN_BUILD_DIR="/mnt/c/build/CreateXCobblemon"
WIN_BUILD_DIR_PS='C:\build\CreateXCobblemon'

BUMP="patch"; UPLOAD=1
for arg in "$@"; do
  case "$arg" in
    --no-upload) UPLOAD=0 ;;
    *) BUMP="$arg" ;;
  esac
done

cd "$ROOT"

if [[ $UPLOAD == 1 ]]; then
  [[ -f .env.deploy ]] || { echo "✗ .env.deploy manquant (DEPLOY_SSH, DEPLOY_PATH)"; exit 1; }
  # shellcheck disable=SC1091
  source .env.deploy
  : "${DEPLOY_SSH:?DEPLOY_SSH manquant dans .env.deploy}"
  : "${DEPLOY_PATH:?DEPLOY_PATH manquant dans .env.deploy}"
  ssh -o BatchMode=yes "$DEPLOY_SSH" true || { echo "✗ Connexion SSH impossible à $DEPLOY_SSH"; exit 1; }
fi

# ── 1. Version ────────────────────────────────────────────────────────────────
OLD=$(node -p "require('./package.json').version")
NEW=$(node -e '
  const [a,b,c] = process.argv[1].split(".").map(Number), t = process.argv[2]
  if (t === "major") console.log(`${a+1}.0.0`)
  else if (t === "minor") console.log(`${a}.${b+1}.0`)
  else if (t === "patch") console.log(`${a}.${b}.${c+1}`)
  else if (/^\d+\.\d+\.\d+$/.test(t)) console.log(t)
  else { console.error("Version invalide: " + t); process.exit(1) }
' "$OLD" "$BUMP")
echo "▶ Version $OLD → $NEW"
node -e '
  const fs = require("fs"), p = "package.json"
  fs.writeFileSync(p, fs.readFileSync(p, "utf8").replace(/"version": "[^"]+"/, `"version": "${process.argv[1]}"`))
' "$NEW"

# ── 2. Copie vers Windows (node_modules Windows conservés) ────────────────────
echo "▶ Copie vers $WIN_BUILD_DIR"
mkdir -p "$WIN_BUILD_DIR"
rsync -a --delete \
  --exclude node_modules --exclude .git --exclude release --exclude out \
  --exclude server --exclude dev-server --exclude '*Zone.Identifier' \
  "$ROOT/" "$WIN_BUILD_DIR/"

# ── 3. Build Windows ──────────────────────────────────────────────────────────
echo "▶ Build Windows (pnpm install + dist:win)"
powershell.exe -NoProfile -Command "
  \$ErrorActionPreference = 'Stop'
  Set-Location '$WIN_BUILD_DIR_PS'
  pnpm install; if (\$LASTEXITCODE) { exit \$LASTEXITCODE }
  pnpm dist:win; if (\$LASTEXITCODE) { exit \$LASTEXITCODE }
" || { echo "✗ Build échoué — version remise à $OLD"; sed -i "s/\"version\": \"$NEW\"/\"version\": \"$OLD\"/" package.json; exit 1; }

REL="$WIN_BUILD_DIR/release"
EXE="$REL/CreateXCobblemon-Launcher-Setup-$NEW.exe"
for f in "$EXE" "$EXE.blockmap" "$REL/latest.yml"; do
  [[ -f "$f" ]] || { echo "✗ Fichier attendu introuvable : $f"; exit 1; }
done
echo "✓ Build OK : $EXE"

# ── 4. Upload VPS ─────────────────────────────────────────────────────────────
if [[ $UPLOAD == 1 ]]; then
  echo "▶ Upload vers $DEPLOY_SSH:$DEPLOY_PATH/launcher/updates/"
  ssh "$DEPLOY_SSH" "mkdir -p '$DEPLOY_PATH/launcher/updates'"
  # latest.yml en DERNIER : les joueurs ne voient la MAJ qu'une fois le .exe en place
  scp "$EXE" "$EXE.blockmap" "$DEPLOY_SSH:$DEPLOY_PATH/launcher/updates/"
  scp "$REL/latest.yml" "$DEPLOY_SSH:$DEPLOY_PATH/launcher/updates/"
  echo "✓ Publié : https://createxcobblemon-launcher.tom-fourneaux.fr/launcher/updates/latest.yml"
fi

echo
echo "✓ Launcher $NEW prêt. Pense à commiter : git commit -am \"chore: launcher $NEW\""
