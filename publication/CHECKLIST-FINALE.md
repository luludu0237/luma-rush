# Luma Rush 4.8 — checklist finale de publication

Détail de chaque étape : `publication/LISEZMOI.md` (14 étapes). ★ = action distante ou irréversible : **ton autorisation explicite, une par ligne**.
Aucune case n'est cochée : rien de distant n'a été fait.

## A. Prêt en local (vérifié)
- [x] Branche `maj-4.6-rooky`, arbre propre, commits locaux seulement (aucun push).
- [x] Tests : `node --test tests/`, `node test.js`, `bash supabase/tests/run.sh`, `bash supabase/tests/transfert.sh`, 21 scénarios Chrome sans son
      (résultats : `publication/RAPPORT-TESTS.md`).
- [x] Sauvegarde Mac vérifiée avec restauration à l'essai (`~/Documents/LumaRush-sauvegardes/`).
- [x] Aucun secret dans les fichiers suivis ni dans l'historique Git ; exports de joueurs exclus de Git (`.git/info/exclude`).
- [x] Adresse e-mail retirée de l'historique local de `maj-4.6-rooky` (commits réécrits depuis l'ancien `81c5bba`, contenu identique ;
      ancien historique gardé dans la sauvegarde `2026-12-09_1602_v4.8.0`). **Ne jamais pousser** la branche `ancien-historique-ne-pas-pousser`
      (commits de 2.x signés avec l'adresse Gmail) ni `git push --all`.
- [x] Mise à jour vérifiée depuis les 14 versions publiées (2.7 → 4.7).
- [x] Clé du jeu : *publishable* seulement (le jeu refuse une clé secret / service_role).
- [x] Configuration de bascule prête et inactive : `publication/config-bascule.js`.

## B. Avant toute écriture distante
- [ ] Refaire `bash tools/sauvegarde-mac.sh` → `SAUVEGARDE VÉRIFIÉE`.
- [ ] Te connecter au tableau de bord Supabase avec le compte **propriétaire** de `whnqusvoeplokkhnrihn` (aujourd'hui : accès refusé).
- [ ] Ancienne base, lecture seule : `supabase/verifications/avant-4.8.sql` → BILAN `true` ; noter `select count(*) from auth.schema_migrations`.
- [ ] Nouvelle base, lecture seule : `supabase/verifications/audit-nouvelle.sql` → pas de schéma `luma`, 0 compte ; même nombre de migrations Auth.

## C. Nouvelle Supabase `zfhjrlhabdfbhwmaafjx`
- [ ] ★ Activer « Allow anonymous sign-ins » (Authentication → Sign In / Providers).
- [ ] ★ `NOUVELLE_DB_URL=… bash supabase/transfert/00-preparer-nouvelle.sh` → `NOUVELLE BASE PRÊTE`.
- [ ] ★ (Facultatif) pg_net + secrets Vault `lr_telegram_token`, `lr_telegram_chat` pour les notifications de signalements.

## D. Transfert des joueurs
- [ ] Export (lecture seule) : `01-exporter-ancienne.sh` dans le dossier de sauvegarde, puis `tools/verifier-sauvegarde.sh`.
- [ ] ★ Import : `02-importer-nouvelle.sh` → `TRANSFERT VÉRIFIÉ` ; lire `RAPPORT-IMPORT.txt` (12 tables identiques, relations à 0).
- [ ] Preuve Auth : un jeton de rafraîchissement importé accepté par la nouvelle base (sinon, décider avant la bascule).
- [ ] En cas d'échec avant bascule seulement : ★ `05-vider-nouvelle.sh` (confirmation exigée).

## E. Bascule et publication
- [ ] Compléter la clé publishable dans `publication/config-bascule.js`, le copier en `js/config.js`, relancer tous les tests.
- [ ] ★ Fusion `maj-4.6-rooky` → `main`, tag `sauvegarde-avant-publication`.
- [ ] ★ Push `main` = publication GitHub Pages ; vérifier en ligne `sw.js` (`luma-rush-4.8`) et `js/config.js`.
- [ ] Faire l'export (D) et la publication (E) d'affilée : les scores envoyés à l'ancienne base entre les deux ne seraient pas transférés.

## F. Après publication
- [ ] Deux appareils réels : bouton METTRE À JOUR, sauvegarde intacte, même pseudo et mêmes groupes (pas de nouveau compte), classement.
- [ ] Coop entre deux réseaux (`COOP-EN-LIGNE.md`) ; si échec : ★ relais TURN (compte Cloudflare à créer par toi).
- [ ] Après une coop réussie : annoncer la coop en ligne dans les NOUVEAUTÉS.

## Retour arrière
- Jeu : remettre `js/config.js` de `main` et republier ; chaque appareil reprend sa session d'origine ; l'ancienne base n'a jamais été modifiée.
- Nouvelle base : `05-vider-nouvelle.sh` (avant bascule) ; migrations : `supabase/retour-arriere/` dans l'ordre inverse.
