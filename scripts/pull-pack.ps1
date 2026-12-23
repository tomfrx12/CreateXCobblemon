# Recupere le modpack depuis le VPS vers server/data/pack/ (inverse de publish-pack.ps1).
#
# A lancer depuis le repo, double-clic sur pull-pack.bat
#
# Config dans scripts/.env.pack (non versionne) :
#   DEPLOY_SSH=user@mon-vps
#   DEPLOY_PATH=/chemin/vers/server
#   DEPLOY_PORT=2222   (optionnel, defaut : 22)
$ErrorActionPreference = 'Stop'

function Fail($msg) { Write-Host "X $msg" -ForegroundColor Red; exit 1 }

$ScriptDir  = $PSScriptRoot
$EnvFile    = Join-Path $ScriptDir '.env.pack'
if (-not (Test-Path $EnvFile)) { Fail ".env.pack manquant dans $ScriptDir (DEPLOY_SSH, DEPLOY_PATH)" }

$cfg = @{}
foreach ($line in Get-Content $EnvFile) {
  if ($line -match '^\s*([A-Z_]+)\s*=\s*"?([^"]*?)"?\s*$') { $cfg[$Matches[1]] = $Matches[2] }
}
if (-not $cfg.DEPLOY_SSH)  { Fail 'DEPLOY_SSH manquant dans .env.pack' }
if (-not $cfg.DEPLOY_PATH) { Fail 'DEPLOY_PATH manquant dans .env.pack' }

$Ssh        = $cfg.DEPLOY_SSH
$Port       = if ($cfg.DEPLOY_PORT) { $cfg.DEPLOY_PORT } else { '22' }
$SyncDirs   = if ($cfg.SYNC_DIRS) { $cfg.SYNC_DIRS -split '\s+' } else { @('config', 'kubejs', 'mods') }
$McDir      = if ($cfg.MC_DIR) { $cfg.MC_DIR } else { Join-Path $ScriptDir '..\server\data\pack' }
$RemotePack = "$($cfg.DEPLOY_PATH)/data/pack"

& ssh -o BatchMode=yes -p $Port $Ssh true
if ($LASTEXITCODE -ne 0) { Fail "Connexion SSH impossible a $Ssh" }

# ── Versions ──────────────────────────────────────────────────────────────────
$LocalVersionFile = Join-Path $McDir 'version.json'
$LocalV = 'inconnue'
if (Test-Path $LocalVersionFile) {
  try { $LocalV = (Get-Content $LocalVersionFile -Raw | ConvertFrom-Json).version } catch {}
}

$RemoteJson = & ssh -o BatchMode=yes -p $Port $Ssh "cat '$RemotePack/version.json' 2>/dev/null"
if (-not $RemoteJson) { Fail "Impossible de lire la version sur le VPS (SSH KO ou fichier absent)." }
$RemoteV = (($RemoteJson -join "`n") | ConvertFrom-Json).version

Write-Host "> Local : $LocalV  ->  VPS : $RemoteV"

if ($LocalV -eq $RemoteV) {
  Write-Host "OK Deja a jour ($LocalV), rien a faire." -ForegroundColor Green
  exit 0
}

$confirm = Read-Host "  Continuer ? [o/N]"
if ($confirm -notmatch '^[oOyY]$') { Write-Host "Annule."; exit 0 }

# ── Dossiers ──────────────────────────────────────────────────────────────────
foreach ($d in $SyncDirs) {
  Write-Host "> Pull $d/"
  $localDir = Join-Path $McDir $d
  New-Item -ItemType Directory -Force $localDir | Out-Null
  $tgz = Join-Path $env:TEMP "pack-$d.tgz"
  & ssh -o BatchMode=yes -p $Port $Ssh "tar -czf '/tmp/pack-$d.tgz' -C '$RemotePack/$d' ."
  if ($LASTEXITCODE -ne 0) { Fail "Archivage de $d impossible sur le VPS" }
  & scp -q -P $Port "${Ssh}:/tmp/pack-$d.tgz" $tgz
  if ($LASTEXITCODE -ne 0) { Fail "Telechargement de $d impossible" }
  Remove-Item -Recurse -Force $localDir
  New-Item -ItemType Directory -Force $localDir | Out-Null
  & tar -xzf $tgz -C $localDir
  if ($LASTEXITCODE -ne 0) { Fail "Extraction de $d impossible" }
  Remove-Item $tgz
  & ssh -o BatchMode=yes -p $Port $Ssh "rm -f '/tmp/pack-$d.tgz'"
}

# ── version.json ──────────────────────────────────────────────────────────────
Write-Host '> Pull version.json'
& scp -q -P $Port "${Ssh}:$RemotePack/version.json" (Join-Path $McDir 'version.json')
if ($LASTEXITCODE -ne 0) { Fail 'Telechargement de version.json impossible' }

Write-Host ''
Write-Host "OK Pack $RemoteV recupere. Ton repo local est a jour." -ForegroundColor Green
