# Dossier de publication — Luma Rush 4.8 (préparé le 09/12/2026, rien n'est exécuté)

Chaque étape distante demande **ton accord séparé**. Aucune n'a été faite : pas de push, pas de publication, pas de migration,
aucune écriture sur une base Supabase. L'ancienne base n'est jamais modifiée ni supprimée.

## Contenu
| Quoi | Où |
|---|---|
| Fichiers modifiés et nouveaux (joueurs / serveur / outils) | `publication/FICHIERS.md` |
| Migrations 4.8 (ordre, relecture, sécurité) | `supabase/migrations/`, `PRODUCTION-4.8.md` §1 |
| Vérifications avant / après (lecture seule) | `supabase/verifications/avant-4.8.sql`, `apres-4.8.sql`, `export-luma.sql` |
| Retours arrière SQL (testés : schéma et données identiques) | `supabase/retour-arriere/1…5-*.sql` |
| Sauvegarde Mac + vérification avec restauration à l'essai | `tools/sauvegarde-mac.sh`, `tools/verifier-sauvegarde.sh` |
| Transfert ancienne → nouvelle Supabase (préparation, export, import, comparaison, relations, vidage) | `supabase/transfert/00…05`, `MIGRATION-SUPABASE.md` |
| Configuration de bascule (inactive) | `publication/config-bascule.js` |
| Masquage des comptes de test du classement mondial (optionnel) | `supabase/production/masquer-comptes-de-test.sql` |
| Coop deux téléphones, relais TURN | `COOP-EN-LIGNE.md`, `PRODUCTION-4.8.md` §7-8 |
| Rapport de tests | `publication/RAPPORT-TESTS.md` |
| Lots 3 et 6 (règles retenues, à valider) | `PALIERS.md`, `MONDES-5-6.md` |

## Procédure de mise en production — 14 étapes
Arrêt immédiat à la première étape qui ne donne pas le résultat attendu. ★ = écriture distante : **ton accord explicite** avant.
Adresses de base : « Session pooler » (Supabase → Connect), mot de passe tapé par toi ; les scripts n'affichent que la Project Reference.

1. **Sauvegarde Mac** — `bash tools/sauvegarde-mac.sh` → `SAUVEGARDE VÉRIFIÉE` (dernière : `2026-12-09_*_v4.8.0`, voir rapport).
2. **Ancienne Supabase `whnqusvoeplokkhnrihn` (lecture seule)** — te connecter avec le compte **propriétaire** ; SQL Editor : `avant-4.8.sql` → BILAN `true`.
3. **Nouvelle Supabase `zfhjrlhabdfbhwmaafjx`** — audit déjà fait (`supabase/verifications/AUDIT-NOUVELLE-2026-12-09.md`) ;
   ★ activer « Allow anonymous sign-ins » (Authentication → Sign In / Providers) ; relancer `audit-nouvelle.sql` : 0 compte, pas de schéma `luma`.
4. **★ Migrations** — `NOUVELLE_DB_URL=… bash supabase/transfert/00-preparer-nouvelle.sh` → `NOUVELLE BASE PRÊTE` (6 migrations,
   BILAN `true` ; refuse l'ancienne base ; relance sans effet).
5. **Export des données** — `ANCIENNE_DB_URL=… bash supabase/transfert/01-exporter-ancienne.sh <sauvegarde>/donnees-serveur/export`
   (session forcée en lecture seule) puis `bash tools/verifier-sauvegarde.sh <sauvegarde>`.
6. **★ Import** — d'abord la preuve Auth (étape 7, sur un compte de test), puis
   `ANCIENNE_DB_URL=… NOUVELLE_DB_URL=… bash supabase/transfert/02-importer-nouvelle.sh <export>` → `TRANSFERT VÉRIFIÉ`.
   Relance : `DÉJÀ IMPORTÉ` (rien refait). Rapport : `<export>/RAPPORT-IMPORT.txt`.
7. **Comptes Auth** — UUID, identités, empreintes de mot de passe (jamais en clair) et jetons de rafraîchissement transférés ;
   preuve à faire : un jeton importé accepté par `/auth/v1/token` de la nouvelle base. Sinon : les joueurs repartent avec un nouveau
   compte invité en ligne (leur progression locale reste intacte).
8. **Comparaison** — `03-comparer.sql` identique sur les deux bases ; `04-relations.sql` : 0 partout (fait par l'étape 6).
9. **Tests sur la nouvelle base** — copie locale de `publication/config-bascule.js` en `js/config.js` (clé *publishable*, jamais secret) ;
   `node tests/mondial-chrome.js`, `coop-enligne-chrome.js`, `retours-chrome.js` ; un joueur existant garde pseudo et groupes.
10. **Préparation de la bascule** — `js/config.js` = `publication/config-bascule.js` complété ; `node --test tests/`, `node test.js`,
    campagne Chrome ; commit local.
11. **Retour arrière vérifié** — `git show main:js/config.js` = ancienne configuration ; le jeu y retrouve la session d'origine de chaque
    joueur (`tests/bascule.test.js`) ; nouvelle base vidable par `05-vider-nouvelle.sh` (confirmation exigée, avant bascule seulement).
12. **★ Push GitHub** — fusion `maj-4.6-rooky` → `main` (`PRODUCTION-4.8.md` §6), push.
13. **★ Publication GitHub Pages** — vérifier en ligne `sw.js` (version 4.8) et `js/config.js` (nouvelle URL, clé publishable).
14. **Tests réels sur deux appareils** — bouton METTRE À JOUR, sauvegarde intacte, classement, identité gardée, coop entre deux réseaux
    (`COOP-EN-LIGNE.md`, 10 points ; sans TURN, une liaison 4G ↔ box peut échouer).

**Fenêtre de bascule** : les scores envoyés à l'ancienne base entre l'étape 5 et l'étape 13 ne sont pas transférés : faire 5 → 13 d'affilée.

## Retour arrière
- Jeu : republier le commit `main` précédent (`3a4bcf3`, 4.7) ; les sauvegardes des joueurs restent compatibles (4.8 ne retire aucun champ).
- Base : ancienne base jamais modifiée → remettre l'ancienne `js/config.js`. Migrations appliquées sur une base : scripts `retour-arriere/` dans l'ordre inverse.
- Import raté : rien n'est écrit (une seule transaction).

## Ce qui bloque aujourd'hui
- **Accès propriétaire** à `whnqusvoeplokkhnrihn` : refusé au compte connecté (« You do not have access to this project ») → étapes 2, 5 et suivantes.
- **Connexions anonymes** désactivées sur `zfhjrlhabdfbhwmaafjx` : à activer (ton accord) avant la bascule.
- **Preuve Auth** (jeton importé accepté par le vrai serveur) : non faite ; possible seulement après un import, ou avec l'image Docker
  `supabase/gotrue` (téléchargement à autoriser).
- **TURN** non configuré (`coopIce`) : coop entre deux réseaux non garantie ; essai réel sur deux appareils à faire.
- **pg_net** absent sur la nouvelle base : signalements enregistrés sans notification Telegram (facultatif).
