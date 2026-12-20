# Publie le modpack (config, kubejs) du PC serveur Windows vers le VPS Debian.
#
# A lancer SUR LE PC SERVEUR WINDOWS, ce script place dans le dossier du serveur Minecraft :
#   1. Augmenter la version dans pack-version.json   ex: { "version": "1.0.5" }
#   2. Double-clic sur publish-pack.bat
#
# Config dans .env.pack (a cote de ce script) :
#   DEPLOY_SSH=user@ip-du-vps
#   DEPLOY_PATH=/chemin/vers/server        (dossier du VPS qui contient docker-compose.yml)
#   DEPLOY_PORT=22                         (optionnel)
#   SYNC_DIRS=config kubejs                (optionnel ; ne JAMAIS ajouter "mods")
#   PACK_BASE_URL=https://createxcobblemon-launcher.tom-fourneaux.fr   (optionnel)
#
# Outils utilises : ssh, scp et tar, inclus dans Windows 10/11.
$ErrorActionPreference = 'Stop'

function Fail($msg) { Write-Host "X $msg" -ForegroundColor Red; exit 1 }

$ScriptDir = $PSScriptRoot
$EnvFile = Join-Path $ScriptDir '.env.pack'
if (-not (Test-Path $EnvFile)) { Fail ".env.pack manquant dans $ScriptDir (DEPLOY_SSH, DEPLOY_PATH)" }

$cfg = @{}
foreach ($line in Get-Content $EnvFile) {
  if ($line -match '^\s*([A-Z_]+)\s*=\s*"?([^"]*?)"?\s*$') { $cfg[$Matches[1]] = $Matches[2] }
}
if (-not $cfg.DEPLOY_SSH)  { Fail 'DEPLOY_SSH manquant dans .env.pack' }
if (-not $cfg.DEPLOY_PATH) { Fail 'DEPLOY_PATH manquant dans .env.pack' }
$Ssh      = $cfg.DEPLOY_SSH
$Port     = if ($cfg.DEPLOY_PORT) { $cfg.DEPLOY_PORT } else { '22' }
$SyncDirs = if ($cfg.SYNC_DIRS) { $cfg.SYNC_DIRS -split '\s+' } else { @('config', 'kubejs') }
$BaseUrl  = if ($cfg.PACK_BASE_URL) { $cfg.PACK_BASE_URL } else { 'https://createxcobblemon-launcher.tom-fourneaux.fr' }
$McDir    = if ($cfg.MC_DIR) { $cfg.MC_DIR } else { $ScriptDir }
$RemotePack = "$($cfg.DEPLOY_PATH)/data/pack"

function Remote($cmd) {
  & ssh -o BatchMode=yes -p $Port $Ssh $cmd
  if ($LASTEXITCODE -ne 0) { Fail "Commande distante echouee : $cmd" }
}

# 1. Version demandee
$VersionFile = Join-Path $McDir 'pack-version.json'
if (-not (Test-Path $VersionFile)) { Fail "pack-version.json introuvable. Cree-le : { `"version`": `"1.0.0`" }" }
$New = (Get-Content $VersionFile -Raw | ConvertFrom-Json).version
if ($New -notmatch '^\d+\.\d+\.\d+$') { Fail 'Version illisible dans pack-version.json (format attendu : 1.2.3)' }

& ssh -o BatchMode=yes -p $Port $Ssh true
if ($LASTEXITCODE -ne 0) { Fail "Connexion SSH impossible a $Ssh" }

$OldJson = & ssh -o BatchMode=yes -p $Port $Ssh "cat '$RemotePack/version.json' 2>/dev/null"
$Old = '0.0.0'
if ($OldJson) { try { $Old = (($OldJson -join "`n") | ConvertFrom-Json).version } catch {} }
if ([version]$New -le [version]$Old) {
  Fail "La version $New doit etre PLUS GRANDE que celle en ligne ($Old). Modifie pack-version.json puis relance."
}
Write-Host "> Pack $Old -> $New"

# 2. Envoi des dossiers (remplacement complet, comme rsync --delete)
foreach ($d in $SyncDirs) {
  $src = Join-Path $McDir $d
  if (-not (Test-Path $src -PathType Container)) { Write-Host "  (ignore : $d n'existe pas)"; continue }
  Write-Host "> Envoi de $d/"
  $tgz = Join-Path $env:TEMP "pack-$d.tgz"
  & tar -czf $tgz --exclude '.gitkeep' -C $src .
  if ($LASTEXITCODE -ne 0) { Fail "Archivage de $d impossible" }
  & scp -q -P $Port $tgz "${Ssh}:/tmp/pack-$d.tgz"
  if ($LASTEXITCODE -ne 0) { Fail "Envoi de $d impossible" }
  Remove-Item $tgz
  Remote ("cd '$RemotePack' && rm -rf '$d.new' && mkdir '$d.new' && tar -xzf '/tmp/pack-$d.tgz' -C '$d.new' " +
          "&& rm -rf '$d' && mv '$d.new' '$d' && rm -f '/tmp/pack-$d.tgz'")
}

# 3. Manifest regenere sur le VPS (via Docker)
Write-Host '> Generation de version.json sur le VPS'
& scp -q -P $Port (Join-Path $ScriptDir 'generate-manifest.mjs') "${Ssh}:/tmp/generate-manifest.mjs"
if ($LASTEXITCODE -ne 0) { Fail 'Envoi de generate-manifest.mjs impossible' }
Remote ("docker run --rm --user `$(id -u):`$(id -g) -v '$RemotePack':/pack -v /tmp/generate-manifest.mjs:/gen.mjs:ro " +
        "node:20-alpine node /gen.mjs --version '$New' --base-url '$BaseUrl' --pack-dir /pack " +
        "&& rm -f /tmp/generate-manifest.mjs")

Write-Host ''
Write-Host "OK Pack $New publie. Les joueurs auront la mise a jour au prochain lancement du launcher." -ForegroundColor Green
