# Luma Rush 4.8 — préparation de la mise en production (rien n'est exécuté)

Préparé le 07/12/2026 sur la branche `maj-4.6-rooky`. **Aucune** migration, publication ou push n'a été fait. Chaque action en
production se fait par toi, une par une, après ton accord explicite (checklist à la fin).
État constaté en lecture seule : le site publié sert la **4.7** (`sw.js` → `luma-rush-4.7`) ; `main` local = `origin/main` (`3a4bcf3`) ;
la branche 4.8 a 6 commits d'avance et peut être fusionnée en avance rapide.

## 0. Audit 4.7 publiée → 4.8 locale (09/12/2026)
- **Aucun fichier supprimé**, 49 fichiers modifiés ou ajoutés. Les éléments retirés de la 4.7 ont un équivalent en 4.8 (le tableau
  du classement mondial est remplacé par l'écran podium + liste ; la vague 100 « le Néant, forme finale » devient le Roi du Néant, la
  vague 50 est inchangée).
- **Fichiers du jeu qui changent à la publication** (servis aux joueurs) : `index.html`, `gestion.html`, `sw.js`, `css/style.css`,
  `js/battle.js`, `js/bosses.js`, `js/coop.js`, `js/data.js`, `js/gestion.js`, `js/lang-en.js`, `js/online.js`, `js/session.js`,
  `js/ui.js`, `js/worlds/manoir.js` (commentaire), **nouveaux** `js/extreme-data.js`, `js/extreme.js`, `js/worlds/faille-art.js`, `js/worlds/corrompu.js`,
  `js/worlds/neant.js` (Lots 3 et 6 du 09/12, voir `PALIERS.md`, `MONDES-5-6.md`). Liste à jour : `publication/FICHIERS.md`. Inchangés : `manifest.webmanifest`, `assets/`, `icons/`, autres `js/`.
- Hors jeu (aussi en ligne, car GitHub Pages sert tout le dépôt suivi ; rien de secret) : documents, `supabase/` (migrations,
  vérifications, retours arrière, tests), `tests/`, `tools/equilibrage.js`.
- **Jamais publiés** (exclusions locales `.git/info/exclude`) : `.env*`, `supabase/comptes-de-test.sql`, `/backup/`, `/dist/`, `.claude/`.
- Contrôle des secrets sur tous les fichiers suivis : aucune clé secrète, aucun jeton, aucune clé privée (seule `js/config.js` contient
  l'URL du projet et la clé **publishable**, publiques par nature).
- **Comptes de test en production** : 9 comptes invités « Test … » créés le 26/11 apparaîtraient au classement mondial (visible par
  défaut). Script prêt, non exécuté : `supabase/production/masquer-comptes-de-test.sql` (masque sans rien supprimer, réversible ;
  testé en local : seuls les comptes de test d'avant le 1er décembre sont masqués).
- **Prévu au plan 4.8 mais non développé** : Lot 3 (épreuves aux paliers 10 à 90) et Lot 6 (mondes Corrompu / Néant, nouveaux
  ennemis). Ils changeraient le début de partie de tous les joueurs : décision de contenu à prendre avant de les construire.

## 1. Relecture des 4 migrations

| Ordre | Fichier | Ajoute | Données touchées |
|---|---|---|---|
| 1 | `supabase/migrations/20261201000000_classement_general.sql` | `luma.world_opt`, index `luma.scores_world`, `luma.owners`/`luma.owner()` (si absents), `lr_world_optin/board/admin/hide` | aucune (lecture des scores existants) |
| 2 | `supabase/migrations/20261201000200_battle_parties_longues.sql` | remplace `lr_submit_score` : BATTLE 8 h au lieu de 2 h, tout le reste identique | aucune |
| 3 | `supabase/migrations/20261201000100_salles_coop.sql` | `luma.coop_rooms`, `luma.coop_msgs`, `luma.coop_sweep/coop_room`, `lr_coop_create/join/send/poll/close` | aucune |
| 4 | `supabase/migrations/20261130000000_signalements.sql` | `luma.reports`, `luma.owners` (si absente), `luma.clean`, `luma.notify_report` + déclencheur, `lr_report*` | aucune |
| 5 | `supabase/migrations/20261209000000_avatar_luckenson.sql` | règle d'avatar de `luma.players` : accepte `luckenson` (le jeu le propose, le serveur le refusait) | aucune (retour : `retour-arriere/5-avatar-luckenson.sql`) |

**Conforme au modèle de sécurité déjà en production** (classement privé) :
- tables dans le schéma `luma`, non exposé : RLS activé, **aucune politique**, aucun droit direct ; le schéma reste fermé à `anon` et `authenticated` ;
- seule porte d'entrée : fonctions `public.lr_*` en `SECURITY DEFINER` avec `search_path = ''`, identité lue par `auth.uid()` ;
- chaque migration retire les droits ouverts par défaut par Supabase (`anon`), ne donne l'exécution qu'à `authenticated` (joueurs
  invités compris) et ferme toutes les fonctions internes `luma.*` ;
- entrées bornées : codes de salle validés, messages ≤ 16 Ko et ≤ 200 en attente, 500 salles au plus, signalements limités
  (3 / 10 min, 10 / jour, 200 / jour au total), e-mails et numéros masqués ; le badge LÉGENDE n'est jamais envoyé par le jeu.

**Dépendances** : uniquement le classement privé (`luma.uid()`, `luma.player()`, `luma.players`, `luma.scores`, `luma.tickets`,
`lr_start_game`, `lr_submit_score`) et `auth.users`. `luma.owners` et `luma.owner()` sont partagés par 1 et 4 (créés « si absents »,
définition identique) : ordre indifférent. Le jeu 4.7 publié n'appelle aucune nouvelle fonction et `lr_submit_score` garde la même
signature : **appliquer les migrations avant de publier la 4.8 ne gêne pas les joueurs actuels.**

**Points d'attention (pas bloquants)** :
- **Captures d'écran des signalements** : jusqu'à 40 par jour (≈ 12 Mo), sans effacement automatique ; la base gratuite fait 500 Mo.
  Penser à marquer « écarté / corrigé » et, plus tard, à prévoir un nettoyage (non fait).
- Le **conseiller de sécurité** de Supabase peut signaler les fonctions `SECURITY DEFINER` du schéma `public` : c'est voulu (seule
  porte d'entrée), elles sont toutes protégées comme décrit ci-dessus.
- Les **connexions invitées** (Authentication → Sign In / Providers → *Allow anonymous sign-ins*) doivent rester activées : ce réglage
  ne se lit pas en SQL, à vérifier à l'écran.
- Le code d'une salle coop (5 caractères) suffit pour rejoindre une salle vide : voulu (on le partage à son ami), la salle est fermée à 2.

## 2. Vérification préalable (lecture seule)
`supabase/verifications/avant-4.8.sql` : une seule requête `SELECT` (catalogue PostgreSQL et 4 compteurs). SQL Editor → coller → Run.
- **A** prérequis (classement privé en place, `lr_submit_score` d'origine), **B** sécurité actuelle (RLS, 0 politique, schéma fermé,
  droits), **C** absence de conflit (aucun objet 4.8 déjà présent), **D** informations à noter (compteurs, vague max, pg_net / vault).
- Attendu : toutes les lignes `ok = true` et **BILAN = true**. Une seule ligne à `false` → ne rien appliquer, me transmettre le résultat
  (il ne contient que des compteurs, aucun pseudo).

## 3. Sauvegarde avant migration
La documentation Supabase (relue le 07/12/2026) : les sauvegardes quotidiennes automatiques concernent les offres **Pro et
supérieures** ; pour l'offre gratuite, elle recommande d'exporter soi-même avec `supabase db dump`. **Il n'y a donc probablement
aucune sauvegarde automatique de ton projet** : la faire avant toute migration.
- **A. CLI (recommandé, fait par toi)** — dans un terminal, hors du dépôt, avec ta propre connexion (mot de passe de la base tapé par toi,
  jamais copié ici) : vérifier d'abord les options avec `supabase db dump --help`, puis un fichier pour le schéma et un pour les données
  (options `-f <fichier>` et `--data-only`). Garder les fichiers hors du dépôt (ils contiennent pseudos et identifiants).
- **B. Sans CLI** : `supabase/verifications/export-luma.sql` (lecture seule) → Run → exporter le résultat en CSV. Contient les 4 tables
  du classement privé (joueurs, groupes, membres, scores) en JSON.
- Noter la ligne **D2** de la vérification préalable (nombres de joueurs, scores, tickets, groupes).

## 4. Application (par toi, une migration à la fois)
1. Vérification préalable : BILAN = true.
2. Migrations 1 → 4, chacune collée entière dans SQL Editor → Run, puis sa requête de contrôle (`supabase/README.md`, tableau 4.8).
3. `supabase/verifications/apres-4.8.sql` : tables, 14 fonctions, limite 8 h, déclencheur, RLS, 0 politique, aucun droit direct,
   `anon` refusé partout, fonctions internes fermées, `SECURITY DEFINER` + `search_path` vide → **BILAN = true** ; D2 ≥ valeurs d'avant.
4. `gestion.html` : devenir propriétaire (ligne `insert into luma.owners …` affichée par la page) pour la modération et les signalements.
5. Telegram (facultatif) : seulement si tu le décides (pg_net + 2 secrets dans Vault, voir `supabase/README.md`).

## 5. Retour arrière (seulement en cas de problème, avec ton accord)
Scripts dans `supabase/retour-arriere/`, à lancer **dans l'ordre inverse** (4 → 1), chacun en une transaction :

| Script | Défait | Perte |
|---|---|---|
| `4-signalements.sql` | migration 4 | avis et signalements reçus (exporter avant) |
| `3-salles-coop.sql` | migration 3 | salles temporaires (parties coop en ligne en cours coupées) |
| `2-battle-parties-longues.sql` | migration 2 (remet la fonction d'origine, droits conservés) | aucune |
| `1-classement-general.sql` | migration 1 | choix « apparaître ou non » et masquages de modération ; scores intacts |

**Testé** (`bash supabase/tests/run.sh`, Docker local) : base « comme la prod » avec 30 joueurs et leurs scores → vérification préalable
BILAN true → 4 migrations → préalable BILAN false (détecte bien une migration déjà faite) → contrôle après BILAN true → données
identiques → 4 retours arrière → préalable de nouveau BILAN true, **schéma `luma` + `public` identique à l'octet près au départ**,
données identiques. Également : les 4 migrations dans trois ordres différents, avec tous les tests SQL rejoués.
Limite : base PostgreSQL 17 locale qui imite Supabase ; la production n'a pas été lue (la vérification préalable sert à cela).

## 6. Publication GitHub Pages (après les migrations, avec ton accord)
Le site publié sert la branche `main` (constaté : contenu publié = 4.7 = `origin/main`). Réglage Pages non relu (outil `gh` absent) :
vérifier dans GitHub → Settings → Pages que la source est bien `main` / racine.
1. Point de restauration : tag local `sauvegarde-avant-publication-4.8` sur `main`.
2. Tests locaux une dernière fois : `node --test tests/*.test.js`, `node test.js`, `bash supabase/tests/run.sh`, puis les scénarios
   Chrome un par un (sans son).
3. `git checkout main && git merge --ff-only maj-4.6-rooky` (avance rapide, aucun conflit possible).
4. **Push de `main`** (ton accord) → GitHub Pages republie en 1 à 5 minutes.

**Contrôles après publication** (lecture seule) :
- `https://luludu0237.github.io/luma-rush/sw.js` contient `luma-rush-4.8` ; Réglages du jeu : « version 4.8.0 ».
- Sur un téléphone où la 4.7 est installée : barre « Une nouvelle version de Luma Rush est prête » → METTRE À JOUR → nouveautés 4.8,
  progression intacte (pièces, personnages, meilleure vague), aucune réinstallation. Couper le réseau : le jeu se relance hors ligne.
- CLASSEMENT MONDIAL s'affiche (RUN et BATTLE) ; une partie BATTLE terminée y apparaît.
- AVIS → envoyer un message d'essai → visible dans `gestion.html`.
- COOP → CRÉER UNE SALLE affiche un code (salles en ligne actives).

**Si la 4.8 publiée pose problème** : préférer un correctif rapide (4.8.1) à un retour en 4.7 — les sauvegardes déjà passées en 4.8
gardent leur copie `luma-rush-v2-avant-4.8.0` sur l'appareil, mais un retour en arrière du site n'a jamais été testé.

## 7. Test réel de la coop entre deux téléphones
Protocole en 10 étapes dans `COOP-EN-LIGNE.md` (section « Protocole d'essai réel »). Préparation :
- prérequis : migration 3 appliquée et 4.8 publiée ; deux **vrais téléphones** (idéalement un iPhone et un Android) ;
- téléphone A sur le Wi-Fi de la maison ; téléphone B **Wi-Fi coupé**, en 4G/5G ; luminosité et verrouillage automatique désactivés ;
- les deux : ouvrir le site (ou l'icône installée), vérifier « version 4.8.0 », même pseudo différent de chaque côté ;
- noter : modèles, opérateur, étape, message exact, capture ; un échec à l'étape « liaison » sans TURN est un résultat utile.
Deux pages sur un même ordinateur ne valident **pas** ce cas.

## 8. Relais TURN (paramètres seulement — aucun compte créé, aucun frais)
D'après la documentation Cloudflare Realtime TURN (relue le 07/12/2026) :
- **Création** (par toi) : tableau de bord Cloudflare → Realtime → TURN Server → créer une clé. On obtient un **identifiant de clé**
  et un **secret affiché une seule fois** (à ranger dans les secrets du serveur, jamais dans le jeu ni dans le dépôt).
- **Identifiants temporaires** : `POST https://rtc.live.cloudflare.com/v1/turn/keys/<ID>/credentials/generate-ice-servers`,
  en-tête `Authorization: Bearer <secret>`, corps `{"ttl": 14400}` (4 h, durée d'une longue partie ; à ajuster) → réponse 201 avec
  `iceServers` (STUN + TURN, `username`, `credential`), à passer tel quel à `RTCPeerConnection`. Révocation possible par nom d'utilisateur.
- **Ports** : 3478 UDP/TCP, 443 UDP/TCP (TLS), 80 TCP, 5349 TLS — passe la plupart des Wi-Fi d'école.
- **Prix** : 0,05 $ par Go relayé ; la page n'indique plus de quota gratuit ni si une carte est demandée → à vérifier à la création.
  Estimation : moins d'un centime par heure de partie relayée.
- **À construire après ton choix** (non fait) : une Edge Function Supabase qui vérifie que l'appelant est un joueur connecté puis
  renvoie ces `iceServers` ; dans le jeu, la demander à la création / l'entrée d'une salle en ligne (aujourd'hui `Co.iceFor` lit une liste
  fixe `LR.CONFIG.coopIce`, vide → STUN Cloudflare seul). Sans TURN, l'essai réel dira dans quelle proportion la liaison échoue.

## Checklist — chaque ligne demande ton autorisation séparée
- [ ] 1. Lancer `supabase/verifications/avant-4.8.sql` (lecture seule) sur la production et me donner le résultat.
- [ ] 2. Faire la sauvegarde (CLI `supabase db dump` par toi, ou `export-luma.sql`), rangée hors du dépôt.
- [ ] 3. Appliquer `20261201000000_classement_general.sql`.
- [ ] 4. Appliquer `20261201000200_battle_parties_longues.sql`.
- [ ] 5. Appliquer `20261201000100_salles_coop.sql`.
- [ ] 6. Appliquer `20261130000000_signalements.sql`.
- [ ] 7. Lancer `supabase/verifications/apres-4.8.sql` (lecture seule) : BILAN = true.
- [ ] 8. Devenir propriétaire dans `gestion.html` (une ligne `insert into luma.owners`).
- [ ] 8 bis. Masquer les comptes de test : `supabase/production/masquer-comptes-de-test.sql` (écriture, réversible).
- [ ] 9. (Facultatif) Notifications Telegram : pg_net + 2 secrets Vault.
- [ ] 10. Fusionner `maj-4.6-rooky` dans `main` en local (avance rapide) et poser le tag `sauvegarde-avant-publication-4.8`.
- [ ] 11. **Push de `main` sur GitHub** = publication GitHub Pages.
- [ ] 12. Contrôles après publication (section 6) ; essai réel de mise à jour depuis la 4.7 sur ton téléphone.
- [ ] 13. Essai réel de la coop sur deux téléphones / deux réseaux (section 7).
- [ ] 14. (Selon l'essai) Créer le compte et la clé Cloudflare TURN, puis me laisser construire l'Edge Function et l'appel dans le jeu.
- [ ] 15. (Après un essai coop réussi) Annoncer la coop en ligne dans les NOUVEAUTÉS.
- [ ] En cas de problème : scripts de `supabase/retour-arriere/` (4 → 1), chacun avec ton accord.
