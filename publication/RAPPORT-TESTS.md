# Rapport de tests — Luma Rush 4.8 (09/12/2026, branche maj-4.6-rooky, tout en local, sans son)

Campagne lancée d'un bloc, une suite après l'autre (un seul Chrome à la fois, `--mute-audio`). Aucune attente de test assouplie pour
masquer un échec ; les trois tests modifiés pendant les Lots 3 et 6 sont expliqués dans `PALIERS.md` et `MONDES-5-6.md`.

| Suite | Résultat | Heure |
|---|---|---|
| node | ℹ pass 349 ℹ fail 0  | 05:31:48 |
| test.js | ✓ Luma Rush : 37 groupes de tests passent | 05:31:50 |
| sql | code 0 · 89 lignes OK · 0 lignes échec | 05:31:57 |
| transfert | code 0 · Transfert ancienne → nouvelle base : SUCCÈS (local) | 05:32:05 |
| aventure-chrome | code 0 · Aventure dans Chrome : SUCCÈS | 05:34:04 |
| battle-chrome | code 0 · Jeu dans Chrome : SUCCÈS | 05:35:29 |
| coop-chrome | code 0 · Coop à deux Chrome : SUCCÈS | 05:36:00 |
| coop-enligne-chrome | code 0 · Coop en ligne (local, deux Chrome) : SUCCÈS — essai réel entre deux réseaux encore à faire | 05:36:29 |
| coop-installe-chrome | code 0 · Coop app installée dans Chrome : SUCCÈS | 05:36:43 |
| ecrans-chrome | code 0 · Écrans sans compte : SUCCÈS | 05:36:54 |
| extreme-chrome | code 0 ·  | 05:38:17 |
| maj-anciennes-chrome | code 0 · Mise à jour depuis les versions publiées : SUCCÈS (sans son, sans réinstallation) | 05:38:52 |
| mobile-chrome | code 0 · Confort mobile dans Chrome : SUCCÈS | 05:41:05 |
| mondial-chrome | code 0 · Classement mondial dans Chrome : SUCCÈS | 05:41:27 |
| pwa-chrome | code 0 · Mise à jour d’une installation existante : SUCCÈS (Chrome, serveur local) | 05:41:43 |
| results-chrome | code 0 · Écran de fin : SUCCÈS · zones de sécurité simulées | 05:43:37 |
| retours-chrome | code 0 · Avis et signalements : SUCCÈS | 05:43:56 |
| save-chrome | code 0 ·  | 05:44:28 |
| tour-complet-chrome | code 0 · Tour complet dans Chrome : SUCCÈS | 05:48:46 |
| transfert-chrome | code 0 · Transfert entre deux appareils et écran de bienvenue : SUCCÈS | 05:49:50 |
| v41-chrome | code 0 · Nouveautés 4.1 dans Chrome : SUCCÈS | 05:50:06 |
| v44-chrome | code 0 · Nouveautés 4.4 dans Chrome : SUCCÈS | 05:50:26 |
| v441-chrome | code 0 · Correctifs 4.4.1 dans Chrome : SUCCÈS | 05:50:51 |
| v46-chrome | code 0 ·  | 05:51:42 |

Détails : `extreme-chrome` (« aucune erreur JavaScript »), `save-chrome` (« Sauvegarde réelle : tout est passé »), `v46-chrome` (« réussi »).

## Campagne du 09/12/2026 après-midi (après transfert renforcé, bascule client, avatar Luckenson, NOUVEAUTÉS Lots 3 et 6)
| Suite | Résultat | Heure |
|---|---|---|
| node | ℹ pass 353 ℹ fail 0 | après la campagne |
| test.js | ✓ 37 groupes de tests passent | après la campagne |
| sql | code 0 · Tests SQL : SUCCÈS (avec l'avatar Luckenson) | avant la campagne |
| transfert | code 0 · SUCCÈS (garde-fous de projet, préparation, idempotence, relations, vidage + ré-import, ancienne inchangée) | avant la campagne |
| aventure-chrome | code 0 · Aventure dans Chrome : SUCCÈS | 14:57:32 |
| battle-chrome | code 1 · Délai dépassé : saut au toucher (dernier résultat : false) | 14:59:35 |
| coop-chrome | code 0 · Coop à deux Chrome : SUCCÈS | 14:59:44 |
| coop-enligne-chrome | code 0 · Coop en ligne (local, deux Chrome) : SUCCÈS — essai réel entre deux réseaux encore à faire | 15:00:13 |
| coop-installe-chrome | code 0 · Coop app installée dans Chrome : SUCCÈS | 15:00:34 |
| ecrans-chrome | code 0 · Écrans sans compte : SUCCÈS | 15:00:46 |
| extreme-chrome | code 0 · ✓ aucune erreur JavaScript | 15:00:55 |
| maj-anciennes-chrome | code 0 · Mise à jour depuis les versions publiées : SUCCÈS (sans son, sans réinstallation) | 15:02:18 |
| mobile-chrome | code 0 · Confort mobile dans Chrome : SUCCÈS | 15:02:49 |
| mondial-chrome | code 0 · Classement mondial dans Chrome : SUCCÈS | 15:05:01 |
| pwa-chrome | code 0 · Mise à jour d’une installation existante : SUCCÈS (Chrome, serveur local) | 15:05:19 |
| results-chrome | code 0 · Écran de fin : SUCCÈS | 15:05:34 |
| retours-chrome | code 0 · Avis et signalements : SUCCÈS | 15:07:26 |
| save-chrome | code 0 · Sauvegarde réelle : tout est passé. | 15:07:44 |
| tour-complet-chrome | code 0 · Tour complet dans Chrome : SUCCÈS | 15:08:17 |
| transfert-chrome | code 0 · Transfert entre deux appareils et écran de bienvenue : SUCCÈS | 15:12:40 |
| v41-chrome | code 0 · Nouveautés 4.1 dans Chrome : SUCCÈS | 15:13:42 |
| v44-chrome | code 0 · Nouveautés 4.4 dans Chrome : SUCCÈS | 15:13:58 |
| v441-chrome | code 0 · Correctifs 4.4.1 dans Chrome : SUCCÈS | 15:14:17 |
| v46-chrome | code 0 · v46-chrome : réussi | 15:14:41 |

`battle-chrome` : échec unique pendant la campagne (« saut au toucher », attente bornée à 2 s, juste après `aventure-chrome`, Mac chargé),
puis **3 réussites sur 3** relancé seul. Attente non modifiée. Instabilité de charge, aucun défaut de jeu trouvé.

## Sauvegarde Mac
`~/Documents/LumaRush-sauvegardes/2026-12-09_0551_v4.8.0` — **SAUVEGARDE VÉRIFIÉE** : 28 empreintes SHA-256, bundle git restauré
(toutes branches et étiquettes), archives relisibles, branche 4.8 restaurée et `node test.js` passe, aucun `.env`, SQLite intègre,
2 sauvegardes de jeu relues par le jeu 4.8 (5 personnages, 12 867 pièces, record 170 861), schéma SQL 4.8 restauré à l'identique.
Données serveur : **non sauvegardées** (accès propriétaire à `whnqusvoeplokkhnrihn` manquant).

## Non testé
- Rien sur une vraie base Supabase (ni ancienne ni nouvelle) ; jetons Auth importés non prouvés sur un vrai serveur Auth.
- Coop entre deux réseaux réels et sur deux vrais téléphones ; iPhone réel.
