# Luma Rush 4.9 — plan de migration Supabase (voie B) — 10/12/2026

**Rien n'est exécuté.** Ce plan s'appuie sur la lecture seule du 10/12 et sur les documents existants
(`PRODUCTION-4.8.md`, `MIGRATION-SUPABASE.md`, `publication/PLAN-RECUPERATION-PROGRESSIVE.md`, `COOP-EN-LIGNE.md`).
Chaque ligne ★ est une écriture distante : **ton accord explicite, une par une**.

## 1. Audit de production (état réel au 10/12/2026)

| Base | Accès | Constat |
|---|---|---|
| **Ancienne** `whnqusvoeplokkhnrihn` (celle du jeu 4.7 publié) | **Refusé** : « You do not have access to this project » (403) avec le compte connecté | Contenu **inconnu** : jamais relu depuis le 02/12. Peut-être en pause (offre Free). Jamais modifiée. |
| **Nouvelle** `zfhjrlhabdfbhwmaafjx` « luma-rush-production » | Oui (lecture seule, un `SELECT`) | **Vierge, inchangée depuis le 09/12** : PostgreSQL 17.12, aucun schéma `luma`, 0 table, 0 fonction, 0 politique, 0 compte Auth, 85 migrations Auth, pg_net absent, connexions anonymes désactivées (réglage lu le 09/12, non relu aujourd'hui) |

Conséquence : **audit complet de l'ancienne base impossible** avec ce compte (voir §7, décision n° 1).

## 2. Migrations à appliquer (nouvelle base, dans cet ordre)

| # | Fichier | Rôle | Données existantes touchées |
|---|---|---|---|
| 1 | `20261126000000_classement_prive` | groupes, scores, tickets, profils (le classement privé 4.7) | aucune (base vide) |
| 2 | `20261130000000_signalements` | AVIS / signalements | aucune |
| 3 | `20261201000000_classement_general` | classement mondial, choix « apparaître ou non » | aucune |
| 4 | `20261201000100_salles_coop` | salles de coop en ligne | aucune |
| 5 | `20261201000200_battle_parties_longues` | parties BATTLE jusqu'à 8 h (vagues 101-150) | aucune |
| 6 | `20261209000000_avatar_luckenson` | avatar Luckenson accepté par le serveur | aucune |
| 7 | `20261210000000_recuperation` | récupération progressive des groupes depuis l'ancienne base | aucune |

La 4.9 **n'ajoute aucune migration** : aucun SQL nouveau depuis la 4.8.
Sur l'**ancienne** base : **aucune migration** (jamais).

## 3. Compatibilité avec les anciennes données et les anciens joueurs

- **Sauvegardes de partie** (progression, personnages, reliques, succès…) : dans le navigateur de chaque joueur (`luma-rush-v2`), **jamais sur Supabase**. La migration n'y touche pas. Mise à jour depuis les 14 versions publiées (2.7 → 4.7) : testée sans perte (`maj-anciennes-chrome`).
- **Identité en ligne** : la nouvelle base est vide, donc un joueur reçoit une **nouvelle identité invitée** (pas de transfert possible sans accès propriétaire). Ses scores et groupes d'avant restent sur l'ancienne base.
- **Récupération progressive** (migration 7 + `config-recuperation.js`) : chaque joueur relit ses groupes et ses meilleurs scores avec **sa propre session de l'ancienne base**, puis les renvoie sur la nouvelle. Sans session valide (données du navigateur effacées, autre appareil), rien n'est récupérable.
- **Ce qui ne revient pas** : dates des scores, scores en attente, signalements, groupes quittés, score d'un joueur sans groupe.
- **Anciens scores** : affichés « Ancien : … (non vérifié) », jamais mêlés au classement vérifié.
- **Dépendance critique** : l'ancienne base doit rester **en ligne et non pausée** pendant la période de récupération (3 mois proposés). Si elle est déjà en pause, seul son propriétaire peut la réveiller.

## 4. Sécurité et RLS (vérifiées sur base jetable, pas sur la production)

- Tables dans le schéma `luma`, non exposé ; RLS active, **0 politique**, **0 droit direct** ; accès seulement par 24 fonctions `public.lr_*` en `SECURITY DEFINER`, `search_path` vide, `anon` refusé.
- Tests rejoués aujourd'hui sur PostgreSQL 17 jetable : `supabase/tests/run.sh` (RLS, droits, 7 migrations, trois ordres, retours arrière, schéma identique à l'octet près), `transfert.sh`, `online-local.js`, `coop-enligne-chrome`, `mondial-chrome`, `recuperation-chrome`, `retours-chrome` : **tous réussis**.
- Aucune clé `secret` / `service_role` dans le jeu ; seule la clé *publishable* y figure (refus codé si une clé secrète est détectée).
- À vérifier à l'écran après migration : « Allow anonymous sign-ins » **activé**, et le Security Advisor de Supabase (il signalera les fonctions `SECURITY DEFINER` : voulu).

## 5. Sauvegarde et plan de restauration

| Quoi | Avant | Restauration |
|---|---|---|
| Dépôt et jeu | tag `sauvegarde-avant-finition` (+ tags de 4.1 à 4.7) ; refaire `bash tools/sauvegarde-mac.sh` → « SAUVEGARDE VÉRIFIÉE » | `git` : le site publié reste la 4.7 tant qu'on ne pousse pas |
| Nouvelle base (vide) | export du schéma vide : rien à perdre ; noter `select count(*) from auth.schema_migrations` (85) | `supabase/retour-arriere/6 → 1` (testés : schéma identique), ou `05-vider-nouvelle.sh` (avant bascule) |
| Ancienne base | **impossible** sans accès ; jamais modifiée | rien à restaurer : revenir = remettre l'ancien `js/config.js` et republier ; chaque appareil retrouve sa session d'origine |
| Données des joueurs | elles restent sur les appareils ; le jeu garde une copie `luma-rush-v2-avant-<version>` à chaque mise à jour | — |

Limite honnête : un retour arrière du site vers la 4.7 n'a jamais été testé en réel (préférer un correctif 4.9.1).

## 6. Test réel de la coop entre deux réseaux

Deux pages sur un même ordinateur **ne comptent pas**. Il faut : une base avec la migration 4 appliquée, une adresse HTTPS atteignable depuis Internet, deux appareils sur deux réseaux.

**Proposition sans rien publier sur GitHub :**
1. **Base d'essai séparée** (recommandé) : un 2e projet Supabase gratuit `luma-rush-essai` (créé par toi), migrations 1 → 7 + connexions anonymes. Ainsi la production reste vierge pendant les essais.
   Variante : utiliser `zfhjrlhabdfbhwmaafjx` directement (plus rapide, mais des parties d'essai y laissent des lignes à nettoyer).
2. **Adresse HTTPS temporaire** : `cloudflared` est **déjà installé** sur ton Mac (`/opt/homebrew/bin/cloudflared`) → tunnel rapide `https://….trycloudflare.com` vers un serveur local qui sert la 4.9 avec la configuration de la base d'essai. Aucun compte, rien en ligne de façon permanente, fermé en coupant la commande. Aucun push, aucune publication.
3. **Deux réseaux** : iPhone A en Wi-Fi, un 2e appareil (ou ton iPhone) en 4G/5G Wi-Fi coupé. Protocole en 10 étapes : `COOP-EN-LIGNE.md` (« Protocole d'essai réel »).
4. **Si la liaison échoue** (≈ 10-20 % des cas en 4G) : relais TURN Cloudflare (compte et clé créés par toi, ≈ 0,05 $/Go) + une Edge Function Supabase que je préparerai.
5. Seulement après un essai réussi : annoncer la coop en ligne dans les NOUVEAUTÉS (aujourd'hui, elle n'y est pas).

Alternative moins fiable : le lien privé de test (artefact) ; sa configuration serveur est vide et je n'ai pas vérifié qu'il autorise des appels vers Supabase.

## 7. Décisions à prendre (je ne fais rien avant)

1. **Ancienne base** : peux-tu te connecter avec le compte **propriétaire** de `whnqusvoeplokkhnrihn` ? Si oui : audit lecture seule + transfert complet des joueurs (`MIGRATION-SUPABASE.md`), identités conservées. Si non : récupération progressive (§3), plus limitée.
2. **Base d'essai** : 2e projet Supabase gratuit, ou essais directement sur la nouvelle base ?
3. **Anonymous sign-ins** sur le projet choisi : activés par toi ou avec ton accord explicite.

## 8. Séquence proposée (★ = accord séparé)

1. Sauvegarde Mac vérifiée.
2. (Si accès) Ancienne base : `avant-4.8.sql` en lecture seule, export des données.
3. ★ Base d'essai : migrations 1 → 7, connexions anonymes.
4. Essai réel coop + classement entre deux réseaux via tunnel temporaire.
5. ★ Nouvelle base de production : migrations 1 → 7, puis `apres-4.8.sql` (BILAN = true).
6. Configuration de production dans `js/config.js` (clé publishable), campagne complète, **NOUVEAUTÉS** à jour.
7. ★ Fusion en avance rapide dans `main` (+ tag) puis ★ push = publication GitHub Pages.
8. Contrôles après publication sur deux appareils réels (mise à jour depuis la 4.7, sauvegarde intacte, classement, coop).
