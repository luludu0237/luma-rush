# Luma Rush — migration vers une nouvelle Supabase (préparée, rien n'est exécuté)

Préparé le 09/12/2026. **Aucune** opération distante n'a été faite. L'ancienne base n'est jamais modifiée ni supprimée.

## 1. Les deux projets
| | Projet | Source | État constaté |
|---|---|---|---|
| **Ancienne** | `whnqusvoeplokkhnrihn` | `js/config.js` (seule base citée dans le projet) | utilisée par le jeu publié 4.7 ; **inaccessible** avec le compte Supabase connecté le 09/12 (seulement une organisation vide et un projet en pause `uodlkbbw…`, d'un autre nom) |
| **Nouvelle** | **inconnue** | aucune configuration ni document ne la désigne | à me donner (identifiant du projet) ; je ne suppose pas que le projet en pause est la nouvelle base |

Les scripts refusent d'importer si les deux adresses désignent le même hôte.

## 2. Ce qui est transféré (et ce qui ne l'est pas)
- **Base du jeu** (`luma.*`) : players, groups, members, scores, tickets, bad_codes, world_opt, owners, reports, coop_rooms, coop_msgs — avec
  leurs UUID, donc toutes les relations (membres ↔ groupes ↔ joueurs ↔ scores) sont conservées.
- **Comptes Auth** : `auth.users` (mêmes UUID), `auth.identities`, `auth.sessions`, `auth.refresh_tokens`. Les joueurs du jeu sont des
  **invités sans mot de passe** ; un éventuel compte à mot de passe n'a qu'une empreinte bcrypt (jamais de mot de passe en clair).
  Ce fichier est **sensible** (jetons de session) : droits 600, jamais affiché, jamais commité, rangé avec la sauvegarde du Mac.
- **Pas sur le serveur** : les sauvegardes de partie (progression, personnages, armes, skins, succès…) vivent dans le navigateur de
  chaque joueur (`luma-rush-v2` et ses copies). Elles ne dépendent pas de Supabase et ne sont pas touchées par la migration.

## 3. Le point délicat : garder l'identité des joueurs
Le jeu range la session d'un joueur avec l'adresse de la base. En changeant d'adresse, il créerait **un nouveau joueur invité** : scores et
groupes resteraient sur l'ancien UUID. Préparé pour l'éviter :
- les comptes Auth et leurs jetons de rafraîchissement sont transférés avec les mêmes valeurs ;
- le jeu accepte une option de bascule `previousSupabaseUrl` dans `js/config.js` : la session de l'ancienne adresse est alors rafraîchie
  **sur la nouvelle base** (le jeton d'accès de l'ancienne base n'y est jamais envoyé). Testé (`tests/bascule.test.js`, 4 cas) : même
  joueur, aucun nouveau compte ; jeton refusé → comportement actuel ; sans option → rien ne change.
- **Non vérifié** : qu'un vrai serveur Supabase Auth accepte un jeton de rafraîchissement importé (la nouvelle base a d'autres clés de
  signature, ce qui invalide les jetons d'accès mais pas, a priori, les jetons de rafraîchissement stockés en base). À prouver **avant**
  la vraie bascule, sur un projet de test ou un serveur Auth local (image Docker officielle `supabase/gotrue`, à télécharger avec ton
  accord). Si ce n'est pas accepté : les joueurs gardent leur progression (locale), mais repartent avec une nouvelle identité en ligne
  (il faudrait alors une procédure de rattachement, à concevoir).

## 4. Scripts (dans `supabase/transfert/`)
| Script | Rôle | Effet distant |
|---|---|---|
| `pg.sh` | outils PostgreSQL via Docker, adresse passée par variable (jamais affichée) | — |
| `01-exporter-ancienne.sh` | schéma, données `luma`, comptes Auth, comptages ; session forcée en lecture seule | **lecture seule** |
| `02-importer-nouvelle.sh` | contrôles (hôtes différents, SHA-256, structure 4.8, base vide), import en **une** transaction, notifications Telegram coupées, comparaison finale | **écriture** (nouvelle base seulement) |
| `03-comparer.sql` | nombre de lignes + empreinte MD5 de chaque table, à lancer sur les deux bases | lecture seule |

**Testé en local** (`bash supabase/tests/transfert.sh`, deux PostgreSQL Docker) : 41 comptes dont 1 à mot de passe, 40 joueurs, groupe,
scores RUN/BATTLE, tickets, classement mondial, propriétaire, 3 signalements, salle coop → import vérifié (mêmes lignes et mêmes empreintes
pour les 12 tables), UUID et 41 jetons conservés, aucune notification renvoyée, `auth.sql` en droits 600 ; refus vérifiés : même hôte,
export altéré, second import. Le jeu fonctionne sur la base importée (un joueur retrouve sa vague au classement).
Limite : le schéma Auth y est une imitation (colonnes utiles) ; le vrai a plus de colonnes, `pg_dump` les exporte toutes.

## 5. Procédure (chaque étape avec ton accord séparé)
1. **Sauvegarde Mac** : `bash tools/sauvegarde-mac.sh` (déjà faite le 09/12, vérifiée) — la refaire juste avant.
2. **Ancienne base, lecture seule** : te connecter avec le compte propriétaire ; `supabase/verifications/avant-4.8.sql` (SQL Editor) ;
   puis `ANCIENNE_DB_URL=… bash supabase/transfert/01-exporter-ancienne.sh ~/Documents/LumaRush-sauvegardes/<date>/donnees-serveur/export`
   (adresse « Session pooler » de Supabase → Connect ; mot de passe tapé par toi). Relancer `tools/verifier-sauvegarde.sh` sur le dossier.
3. **Nouvelle base, vérification** : anonymous sign-ins activés ; migrations dans l'ordre : `20261126000000_classement_prive.sql`, puis les 4
   de la 4.8 (`PRODUCTION-4.8.md`) ; `apres-4.8.sql` → BILAN true.
4. **Preuve Auth** : essai du jeton de rafraîchissement importé (projet de test ou serveur Auth local) — sinon s'arrêter ici.
5. **Import** : `ANCIENNE_DB_URL=… NOUVELLE_DB_URL=… bash supabase/transfert/02-importer-nouvelle.sh <export>` → « TRANSFERT VÉRIFIÉ ».
6. **Contrôles** : `03-comparer.sql` sur les deux bases (identiques), `apres-4.8.sql`, masquage des comptes de test si voulu.
7. **Bascule du jeu** : `js/config.js` → `supabaseUrl` et `supabaseKey` de la nouvelle base, `previousSupabaseUrl: 'https://whnqusvoeplokkhnrihn.supabase.co'`.
   Tests locaux complets, puis publication (étapes GitHub Pages de `PRODUCTION-4.8.md`).
8. **Vérification réelle sur deux appareils** : un joueur existant retrouve son pseudo, ses groupes et son meilleur score sans nouveau compte.

**Fenêtre de bascule** : entre l'export (5) et la publication (7), les scores envoyés à l'ancienne base ne seraient pas transférés.
Faire 5 → 7 dans la même heure, ou refaire un export juste avant la bascule (la nouvelle base doit alors être vidée : à ne faire qu'avec toi).

## 6. Retour arrière
- L'ancienne base n'est **jamais** modifiée : revenir en arrière = remettre l'ancienne `js/config.js` et republier.
- Les scores faits sur la nouvelle base pendant la période seraient perdus côté ancienne base (à exporter avant si besoin).
- Nouvelle base : un import raté n'écrit rien (une seule transaction) ; pour recommencer, vider la nouvelle base avec toi.
