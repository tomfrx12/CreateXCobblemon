# Commandes CreateXCobblemon

---

## Mod — Joueurs

| Commande | Description |
|---|---|
| `/shop` | Ouvre le shop |
| `/ah` | Ouvre l'hôtel des ventes |
| `/menu` | Ouvre le menu principal |
| `/stats` | Ouvre les stats |
| `/pass` / `/rangs` | Ouvre le pass de progression |
| `/pass cobblemon` | Ouvre la voie Cobblemon |
| `/pass create` | Ouvre la voie Create |
| `/atelier` | Ouvre l'atelier Create |
| `/chasse` | Ouvre la chasse |
| `/is menu` | Ouvre le menu île |
| `/is up` / `/is upgrade` | Ouvre les améliorations île |
| `/is perm` / `/is permissions` | Ouvre les permissions île (PAR RÔLE / PAR JOUEUR) |
| `/is invite <joueur>` | Invite un joueur sur son île (propriétaire ou membre avec perm Inviter) |
| `/is accept` | Accepter une invitation en attente |
| `/is decline` | Refuser une invitation en attente |
| `/is quitter` | Quitter l'île dont on est membre |
| `/is kick <joueur>` | Expulse un membre de son île |
| `/is role <joueur> <role>` | Change le rôle d'un membre (visiteur \| membre \| contributeur \| co_fondateur) |
| `/warps` | Ouvre la liste des warps |
| `/setwarp` | Crée un warp |
| `/delwarp` | Supprime un warp |
| `/solde` | Affiche son solde |

---

## Mod — Admin (OP 2+)

| Commande | Description |
|---|---|
| `/balance give <joueur> <montant>` | Donner de l'argent |
| `/balance set <joueur> <montant>` | Définir un solde |
| `/is data <joueur> <level> <size> <owner\|none>` | Écrire les données île et déclencher le sync HUD — appelé automatiquement par KubeJS |
| `/pass xp <joueur> <voie> <montant>` | Donner de l'XP de voie |
| `/atelier reload` | Recharger la config atelier |
| `/chasse reload` | Recharger la config chasse |
| `/admin vanish` | Active/désactive le mode invisible |
| `/admin tp <joueur>` | Se téléporter vers un joueur (cross-dimension) |
| `/admin tphere <joueur>` | Ramener un joueur vers soi |
| `/admin invsee <joueur>` | Voir l'inventaire d'un joueur |
| `/admin stats reset <joueur\|@a>` | Reset les stats — **triple confirmation** |
| `/admin pass reset <joueur\|@a> <voie>` | Reset la progression d'une voie (cobblemon \| create) |
| `/admin ec reset <joueur\|@a>` | Vider l'ender chest d'un joueur |

---

## KubeJS — Joueurs

| Commande | Description |
|---|---|
| `/spawn` | Téléporte au spawn |
| `/resource` | Téléporte dans le monde ressource (cooldown 5 min) |
| `/rtp` | TP aléatoire dans la zone ressource (cooldown 5 min, doit déjà y être) |
| `/centre` | Téléporte au centre de guilde |
| `/coffre` | Téléporte à la zone coffre |
| `/ec` | Ouvre son ender chest où que l'on soit |
| `/is` | Téléporte sur son île |
| `/is create` | Crée une île (niveau I, 16×16) |
| `/is delete` | Demande une confirmation avant de supprimer son île |

---

## KubeJS — Admin

| Commande | Description |
|---|---|
| `/is delete <joueur>` | Supprime l'île d'un autre joueur (doit être en ligne) |
| `/is reset` | Efface les données île du joueur sans toucher aux blocs (debug) |
| `/is purge` | Remet le compteur de slots à 0 (debug) |
| `/admin money give <joueur> <montant>` | Donner de l'argent |
| `/admin money set <joueur> <montant>` | Définir un solde |
| `/role set <joueur> admin\|helper\|joueur` | Définir le rôle d'un joueur |
| `/role get <joueur>` | Voir le rôle d'un joueur |
| `/resource reset` | Lance le compte à rebours et réinitialise le monde ressource |
| `/pc` | Ouvre le PC Cobblemon (OP 4+ uniquement) |

---

## Niveaux d'île

| Niveau | Taille | Prix |
|---|---|---|
| I | 16×16 | — (départ) |
| II | 32×32 | 1 000 € |
| III | 64×64 | 5 000 € |
| IV | 128×128 | 25 000 € |
| V | 256×256 | 100 000 € |

---

## Notes

- **HUD désynchronisé** → `/balance set <joueur> <solde_actuel>` pour forcer un re-sync
- **Données île incorrectes dans le GUI** → `/is data <joueur> <level> <size> <owner|none>`
- **Rechargement scripts KubeJS** → `/reload` (pas besoin de redémarrer)
- **Mod creatmon_gui modifié** → redémarrage serveur obligatoire pour prendre en compte le nouveau JAR
