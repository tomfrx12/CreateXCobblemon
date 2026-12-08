# Commandes CreateXCobblemon

> **Légende** — `[OP2]` = opérateur niveau 2+, `[OP4]` = opérateur niveau 4+, `[admin]` = OP4 ou rôle admin

---

## Île (`/is`)

| Commande | Qui | Description |
|---|---|---|
| `/is` | Tous | Téléporte sur sa propre île. Affiche un message si pas d'île. |
| `/is create` | Tous | Crée une île (niveau 1, 16×16). Interdit si déjà une île. |
| `/is delete` | Tous | Demande une confirmation avant de supprimer définitivement son île. |
| `/is delete confirm` | Tous | Confirme la suppression de son île. |
| `/is delete cancel` | Tous | Annule la suppression. |
| `/is upgrade` / `/is up` | Tous | Ouvre le GUI d'amélioration de l'île (HUD). |
| `/is upgrade confirm` | Tous | Améliore l'île via l'ancien système CLI (non recommandé, préférer le GUI). |
| `/is menu` | Tous | Ouvre le menu île principal. |
| `/is permissions` / `/is perms` | Tous | Ouvre le GUI des permissions de l'île. |
| `/is joueurs` | Tous | Envoie la liste des joueurs connectés au client (pour le GUI). |
| `/is reset` | [admin] | Efface les données île du joueur sans supprimer les blocs (debug). |
| `/is purge` | [admin] | Remet le compteur de slots île à 0 (debug). |
| `/is delete <joueur>` | [admin] | Supprime l'île d'un autre joueur (le joueur doit être en ligne). |
| `/is data <joueur> <level> <size> <owner\|none>` | [OP2] | Écrit `island_level`, `island_size`, `island_owner` dans les données Java et déclenche un sync HUD. Appelé automatiquement par KubeJS — ne pas utiliser manuellement sauf debug. |

### Niveaux d'île

| Niveau | Taille | Prix |
|---|---|---|
| 1 | 16×16 | — (départ) |
| 2 | 32×32 | 1 000 € |
| 3 | 64×64 | 5 000 € |
| 4 | 128×128 | 25 000 € |
| 5 | 256×256 | 100 000 € |

---

## Économie (`/shop`)

| Commande | Qui | Description |
|---|---|---|
| `/shop` | Tous | Ouvre la boutique. |
| `/shop balance` | Tous | Affiche son solde actuel. |
| `/shop give <joueur> <montant>` | [OP2] | Ajoute `montant` € au solde d'un joueur. |
| `/shop set <joueur> <montant>` | [OP2] | Définit le solde exact d'un joueur. |
| `/shop syncbal <joueur>` | [OP2] | Force l'envoi d'un packet de sync HUD au joueur (utile si le HUD est désynchronisé). |

> Solde de départ : **2 500 €**. La monnaie est l'**€ (cinet\_balance)**, jamais des "coins".

---

## Administration (`/admin`)

| Commande | Qui | Description |
|---|---|---|
| `/admin money give <joueur> <montant>` | [admin] | Alias de `/shop give` accessible aux admins sans OP2. |
| `/admin money set <joueur> <montant>` | [admin] | Alias de `/shop set` accessible aux admins sans OP2. |

---

## Rôles (`/role`)

| Commande | Qui | Description |
|---|---|---|
| `/role set <joueur> admin` | [admin] | Donne le rôle admin à un joueur (tag d'équipe `cg_admin`). |
| `/role set <joueur> helper` | [admin] | Donne le rôle helper à un joueur (tag d'équipe `cg_helper`). |
| `/role set <joueur> joueur` | [admin] | Retire le rôle spécial d'un joueur. |
| `/role get <joueur>` | [admin] | Affiche le rôle actuel d'un joueur. |

---

## Navigation

| Commande | Qui | Description |
|---|---|---|
| `/spawn` | Tous | Téléporte au spawn. |
| `/resource` | Tous | Téléporte dans le monde ressource (cooldown 5 min). |
| `/resource reset` | [admin] | Lance le compte à rebours (5 s) et réinitialise le monde ressource. |
| `/rtp` | Tous | TP aléatoire dans la zone ressource (cooldown 5 min, doit déjà y être). |
| `/centre` | Tous | Téléporte au centre de guilde. |
| `/coffre` | Tous | Téléporte à la zone coffre. |

---

## Utilitaires

| Commande | Qui | Description |
|---|---|---|
| `/ec` | Tous | Ouvre son ender chest où que l'on soit. |
| `/pc` | [admin] | Ouvre le PC Cobblemon (restreint aux admins). |

---

## Notes de débogage

- **HUD désynchronisé** → `/shop syncbal <joueur>` force un re-sync.
- **Niveau île incorrect dans le GUI** → `/is data <joueur> <level> <size> <owner>` pour écrire manuellement les valeurs Java.
- **Scripts KubeJS rechargés** → `/reload` (server scripts). Redémarrage requis pour les changements du mod `creatmon_gui`.
- **persistentData KubeJS ≠ Java** : les scripts KubeJS et le mod Java ont des stores séparés. Le mod lit toujours depuis Java. KubeJS doit passer par `/is data` ou `/shop give|set` pour que les changements soient visibles du mod.
