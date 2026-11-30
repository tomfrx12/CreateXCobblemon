# Guide de déploiement — CreateXCobblemon Launcher

## Comment ça marche

Il y a **deux systèmes de mise à jour indépendants** :

| Système | Quoi | Comment |
|---|---|---|
| `electron-updater` | Le launcher lui-même (le `.exe`) | Automatique au démarrage |
| `updater-service.ts` | Le modpack (mods, configs, kubejs…) | Via le bouton dans le launcher |

---

## 1. Mettre à jour le launcher (nouveau style, bug fix, etc.)

### Étape 1 — Bumper la version

Dans `package.json`, incrémenter `"version"` :

```json
"version": "1.0.1"
```

> **Règle** : toujours augmenter la version, sinon les joueurs ne recevront pas la mise à jour.

### Étape 2 — Builder

Depuis la VM Linux :

```bash
# Copier sans node_modules vers C:
robocopy \\wsl$\Debian\home\tomfrx\code\CreateXCobblemon C:\build\CreateXCobblemon /E /XD node_modules .git release out

# Builder depuis Windows (PowerShell)
cd C:\build\CreateXCobblemon
pnpm install
pnpm dist:win
```

Le dossier `release/` contiendra :
```
release/
  CreateXCobblemon Launcher Setup 1.0.1.exe   ← installeur
  latest.yml                                   ← fichier de version (OBLIGATOIRE)
```

### Étape 3 — Uploader sur le VPS

Les deux fichiers doivent être accessibles à l'URL configurée dans `package.json` :

```
https://createxcobblemon-launcher.tom-fourneaux.fr/launcher/updates/
```

Structure attendue sur le serveur :

```
/launcher/updates/
  CreateXCobblemon Launcher Setup 1.0.1.exe
  latest.yml
```

**Le `latest.yml` est indispensable** — c'est lui que le launcher télécharge pour savoir si une nouvelle version existe. Sans lui, aucune mise à jour ne sera détectée.

### Ce qui se passe côté joueur

Au prochain démarrage du launcher, `electron-updater` :
1. Télécharge `latest.yml` depuis ton VPS
2. Compare la version avec celle installée
3. Si nouvelle version → télécharge le `.exe` en arrière-plan
4. Affiche une notification "Redémarrer pour installer la mise à jour"
5. À la fermeture, installe automatiquement

**Les joueurs n'ont rien à faire manuellement.**

---

## 2. Mettre à jour le modpack (mods, configs, kubejs…)

### Étape 1 — Modifier les fichiers du pack

Ajouter/modifier/supprimer des fichiers dans `server/data/pack/`.

### Étape 2 — Regénérer le manifeste

```bash
node scripts/generate-manifest.mjs --version 1.1.0 --base-url https://ton-vps.fr
```

Cela génère `server/data/pack/version.json` avec la liste des fichiers et leurs hashes SHA256.

### Étape 3 — Uploader sur le VPS

```bash
pnpm run server:dev   # ou déployer manuellement
```

### Ce qui se passe côté joueur

Au lancement du launcher, le bouton "Jouer" vérifie d'abord le manifeste :
- Si le hash local d'un fichier diffère → téléchargement automatique
- Mise à jour transparente avant le lancement du jeu

---

## Vérifier que tout est en place

### URL à tester manuellement dans un navigateur

```
https://createxcobblemon-launcher.tom-fourneaux.fr/launcher/updates/latest.yml
```

Doit retourner quelque chose comme :

```yaml
version: 1.0.1
files:
  - url: CreateXCobblemon Launcher Setup 1.0.1.exe
    sha512: ...
    size: ...
path: CreateXCobblemon Launcher Setup 1.0.1.exe
sha512: ...
releaseDate: '2026-11-30T...'
```

### Log de mise à jour (debug)

Les logs electron-updater sont visibles dans la console DevTools du launcher (Ctrl+Shift+I).

---

## Résumé rapide

```
Modif code → bump version dans package.json → pnpm dist:win → upload .exe + latest.yml sur VPS
```

Les joueurs reçoivent la mise à jour automatiquement au prochain démarrage. Aucune action de leur part.
