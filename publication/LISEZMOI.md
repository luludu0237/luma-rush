# Dossier de publication — Luma Rush 4.8 (préparé le 09/12/2026, rien n'est exécuté)

Chaque étape distante demande **ton accord séparé**. Aucune n'a été faite : pas de push, pas de publication, pas de migration,
aucune écriture sur une base Supabase. L'ancienne base n'est jamais modifiée ni supprimée.

## Contenu
| Quoi | Où |
|---|---|
| Fichiers modifiés et nouveaux (joueurs / serveur / outils) | `publication/FICHIERS.md` |
| Migrations 4.8 (ordre, relecture, sécurité) | `supabase/migrations/`, `PRODUCTION-4.8.md` §1 |
| Vérifications avant / après (lecture seule) | `supabase/verifications/avant-4.8.sql`, `apres-4.8.sql`, `export-luma.sql` |
| Retours arrière SQL (testés : schéma et données identiques) | `supabase/retour-arriere/1…4-*.sql` |
| Sauvegarde Mac + vérification avec restauration à l'essai | `tools/sauvegarde-mac.sh`, `tools/verifier-sauvegarde.sh` |
| Transfert ancienne → nouvelle Supabase (export, import, comparaison) | `supabase/transfert/`, `MIGRATION-SUPABASE.md` |
| Masquage des comptes de test du classement mondial (optionnel) | `supabase/production/masquer-comptes-de-test.sql` |
| Coop deux téléphones, relais TURN | `COOP-EN-LIGNE.md`, `PRODUCTION-4.8.md` §7-8 |
| Rapport de tests | `publication/RAPPORT-TESTS.md` |
| Lots 3 et 6 (règles retenues, à valider) | `PALIERS.md`, `MONDES-5-6.md` |

## Procédure de mise en production — 10 étapes
Arrêt immédiat à la première étape qui ne donne pas le résultat attendu.

1. **Sauvegarde Mac** — `bash tools/sauvegarde-mac.sh` → doit finir par `SAUVEGARDE VÉRIFIÉE`
   (dossier `~/Documents/LumaRush-sauvegardes/<date>_v4.8.0/`).
2. **Ancienne Supabase (`whnqusvoeplokkhnrihn`), lecture seule** — te connecter avec le compte **propriétaire** ; SQL Editor :
   `avant-4.8.sql` → BILAN `true`. Puis export serveur : `ANCIENNE_DB_URL=… bash supabase/transfert/01-exporter-ancienne.sh <sauvegarde>/donnees-serveur/export`
   et `bash tools/verifier-sauvegarde.sh <sauvegarde>`.
3. **Nouvelle Supabase, vérification** — projet à me désigner ; connexions anonymes activées ; base vide de joueurs.
4. **Migrations** — sur la nouvelle base : `20261126000000_classement_prive.sql`, puis dans l'ordre de `PRODUCTION-4.8.md` §1 ;
   `apres-4.8.sql` → BILAN `true`. (Sans changement de base : mêmes migrations sur l'ancienne, avec `avant` / `apres`.)
5. **Import des données** — d'abord la preuve que les jetons importés sont acceptés (`MIGRATION-SUPABASE.md` §3), puis
   `ANCIENNE_DB_URL=… NOUVELLE_DB_URL=… bash supabase/transfert/02-importer-nouvelle.sh <export>` → `TRANSFERT VÉRIFIÉ`.
6. **Comptes et sauvegardes** — `03-comparer.sql` identique sur les deux bases ; nombre de joueurs, groupes, scores ;
   les sauvegardes de partie restent sur les appareils (rien à migrer, voir `MIGRATION-SUPABASE.md` §2).
7. **Tests sur la nouvelle Supabase** — copie locale de `js/config.js` pointant sur la nouvelle base ; `node tests/mondial-chrome.js`,
   `coop-enligne-chrome.js`, `retours-chrome.js` ; un joueur existant garde son pseudo et ses groupes (bascule `previousSupabaseUrl`).
8. **Bascule du jeu** — `js/config.js` : `supabaseUrl` + `supabaseKey` (clé *publishable*) de la nouvelle base,
   `previousSupabaseUrl: 'https://whnqusvoeplokkhnrihn.supabase.co'` ; tests complets (`node --test tests/`, `node test.js`, Chrome).
9. **Publication GitHub Pages** — `PRODUCTION-4.8.md` §6 (fusion `maj-4.6-rooky` → `main`, push, vérification de `sw.js` en ligne).
10. **Vérification réelle sur deux appareils** — mise à jour par le bouton METTRE À JOUR, sauvegarde intacte, classement, coop
    (`COOP-EN-LIGNE.md`, 10 points).

## Retour arrière
- Jeu : republier le commit `main` précédent (`3a4bcf3`, 4.7) ; les sauvegardes des joueurs restent compatibles (4.8 ne retire aucun champ).
- Base : ancienne base jamais modifiée → remettre l'ancienne `js/config.js`. Migrations appliquées sur une base : scripts `retour-arriere/` dans l'ordre inverse.
- Import raté : rien n'est écrit (une seule transaction).

## Ce qui bloque aujourd'hui
- **Accès propriétaire** à `whnqusvoeplokkhnrihn` : le compte Supabase connecté ne voit pas ce projet → étapes 2 et suivantes impossibles.
- **Nouvelle Supabase non désignée** : aucun fichier ni document ne l'identifie → étapes 3 à 8.
- **Preuve Auth** (jetons de rafraîchissement importés acceptés par un vrai serveur Supabase) : non faite ; nécessite un projet de test
  ou l'image Docker `supabase/gotrue` (téléchargement à autoriser).
