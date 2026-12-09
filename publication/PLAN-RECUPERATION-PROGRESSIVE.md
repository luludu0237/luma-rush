# Luma Rush 4.8 — Plan de récupération progressive des données

Branche de travail locale : `recuperation-progressive`. Aucune opération distante : rien n'a été poussé, publié, migré ni lu sur les deux projets Supabase.
Ancienne base : `whnqusvoeplokkhnrihn` (sans accès propriétaire). Nouvelle base : `zfhjrlhabdfbhwmaafjx`.

Principe : chaque joueur relit sa part de l'ancienne base avec **sa propre session invitée**, déjà présente sur son appareil. Il utilise pour cela les deux fonctions que la 4.7 appelait déjà. Il renvoie ensuite cette part à la nouvelle base, avec son identité 4.8.

---

## 1. Ce qui est possible

Vérifié dans le code (`js/online.js`) et dans le SQL (`supabase/migrations/20261126000000_classement_prive.sql`).

**Retrouver la session**
- La 4.7 garde sa session dans `localStorage['luma-online-session']`, sous la forme `{url, access_token, refresh_token, expires_at}`.
- `url` indique la base de la session : le jeu sait si elle appartient à l'ancienne base.
- La session est rafraîchie normalement par `/auth/v1/token` (rotation standard de Supabase Auth, déjà faite par la 4.7 à chaque partie).

**Lire ses groupes**
- `lr_my_groups()` renvoie l'id, le nom, le **code** d'invitation, `owner` (créateur ou non) et le nombre de membres.
- Elle est réservée aux joueurs connectés et ne renvoie que les groupes du joueur.

**Lire son score**
- `lr_board(groupe)` est réservée aux membres du groupe.
- Le joueur y lit sa propre ligne (`me: true`) : son id invité, son meilleur RUN `{score, dist}` et son meilleur BATTLE `{score, wave, kills}`.

**Recréer les groupes sur la nouvelle base**
- Avec le **même code**, s'il est libre. Le code a le format serveur et il est unique : il n'a jamais servi sur la nouvelle base, sauf collision.
- Les membres suivants rejoignent ce groupe avec le même code, sans doublon.
- Le créateur d'origine reprend la main en revenant, même après un simple membre.

**Garder l'ancien score**
- Il est affiché **à part**, marqué « non vérifié ».

## 2. Ce qui est impossible sans accès propriétaire

- **Garder l'identité invitée.** La nouvelle base crée une nouvelle identité ; l'ancienne y est seulement notée, jamais affichée.
- **Les dates.** Ni date de score ni date d'adhésion : `lr_board` n'en renvoie pas.
- **Les données d'un joueur qui ne revient pas**, ou dont la session est perdue : appareil changé, données du navigateur effacées, jeton expiré côté serveur.
  - Personne d'autre ne peut récupérer à sa place, et c'est voulu.
  - Ses amis voient le groupe recréé, sans lui, tant qu'il ne revient pas.
- **Les groupes quittés**, les scores en attente non envoyés à l'ancienne base, et les signalements.
- **Le score d'un joueur sans groupe.** Aucune fonction ne lui renvoie son propre score serveur. Son record local, lui, est intact.
- **Prouver un ancien score.** Le nouveau serveur ne peut pas interroger l'ancien. Le score est donc rangé dans une table séparée, jamais mêlé au classement vérifié.
- **Supprimer quoi que ce soit dans l'ancienne base.** Le joueur n'a aucun droit d'écriture utile, et le système n'en demande aucun.

## 3. Données récupérables par joueur

| Donnée | Récupérable | Origine | Statut sur la nouvelle base |
|---|---|---|---|
| Progression du jeu (personnages, éclats, succès, records, Aventure) | toujours, déjà locale | appareil | inchangée, jamais touchée |
| Groupes dont il est membre (nom, code, créateur, nombre de membres) | oui, si session valide | `lr_my_groups` | groupe recréé (même code ou nouveau) ou rejoint |
| Rôle de créateur | oui | `owner` | rendu au créateur déclaré qui revient (une seule fois par groupe) |
| Son meilleur RUN et BATTLE | oui, s'il a au moins un groupe | `lr_board` (sa ligne) | `luma.legacy_scores`, « Ancien : … (non vérifié) » |
| Pseudo et avatar | oui | jeu local | renvoyés par `profileSync` (comme en 4.8) |
| Scores et identité des **autres** joueurs | **non** (lus pour l'affichage seulement, jamais gardés ni envoyés) | — | chacun récupère les siens |
| Dates, scores en attente, signalements, ancienne identité | non | — | — |

## 4. Limites imposées par la RLS (vérifiées)

**Ancienne base** (`classement_prive`)
- La RLS est active, sans aucune politique, et `revoke all` s'applique aux tables `luma.*`.
- Tout passe par les fonctions `public.lr_*` en SECURITY DEFINER, avec un `search_path` vide, accordées à `authenticated` seulement.
- Un joueur voit ses groupes, et le classement d'un groupe dont il est membre (sinon `pas_membre`).
- Aucune fonction ne liste tous les joueurs ni tous les groupes : la récupération est forcément **individuelle**.

**Nouvelle base**
- Les 3 nouvelles tables (`legacy_groups`, `legacy_scores`, `recoveries`) ont la RLS active, sans politique, avec `revoke all`.
- Seules `lr_recover` (nouvelle) et `lr_board` (étendue) y touchent.
- `lr_recover` n'agit que pour `auth.uid()` et exige un profil (`luma.player()`).

**Aucun contournement**
- Pas de clé `service_role` ni de jeton demandé au joueur.
- Aucune lecture des données privées d'un autre joueur.
- Le jeton de l'ancienne base n'est jamais envoyé à la nouvelle (vérifié par les tests).

## 5. Fonctionnement

1. **Configuration** (`publication/config-recuperation.js`, inactive) : `supabaseUrl` = nouvelle base, `recoverFrom` = ancienne base et sa clé publique déjà publiée. **Pas** de `previousSupabaseUrl`.
2. **Proposition.** Au classement « ENTRE AMIS », une ligne discrète « Tes groupes d'amis étaient sur l'ancien serveur » avec un bouton **RÉCUPÉRER MES DONNÉES**.
   - Elle n'apparaît que si une session de l'ancienne base existe sur l'appareil, ou si une récupération est commencée et pas finie.
   - Elle disparaît une fois la récupération terminée.
   - Elle ne bloque jamais le jeu : le bouton **PLUS TARD** est toujours présent.
3. **Rangement de la session.** La session de l'ancienne base est rangée sous `luma-online-session@<ancienne url>`. Elle n'est donc jamais présentée à la nouvelle base, et jamais écrasée.
4. **« Voir ce qui est récupérable »** (lecture seule).
   - Client dédié avec `noSignup` : sans session valable, aucun compte n'est créé sur l'ancienne base ; le message est « ancienne connexion plus valable ».
   - Le jeu lit `lr_my_groups`, puis `lr_board` pour chaque groupe, et ne garde que la ligne du joueur.
5. **Copie locale** `luma-recup`.
   - Contenu : groupes (ancien id, nom, code, créateur, nombre de membres), ses scores, horodatage, résultats.
   - **Aucun jeton.** `luma-rush-v2` n'est jamais touché.
6. **RÉCUPÉRER.** `profileSync`, puis `lr_recover(ancien id joueur, groupes, scores)`, en une transaction idempotente.
   - Verrous par joueur et par ancien groupe : deux membres simultanés ne créent qu'un seul groupe.
   - Règles par groupe :

     | Cas | Statut |
     |---|---|
     | Ancien groupe déjà repris, même code | `rejoint` ou `deja` (`rejoint_createur` si le créateur déclaré revient) |
     | Ancien groupe déjà repris, code différent | `refuse`, compté comme mauvais code |
     | Groupe inconnu, code libre | `recree` (même code) |
     | Groupe inconnu, code pris | `nouveau_code`, jamais de rattachement à un groupe étranger |

   - Les limites du jeu restent appliquées : 3 groupes créés, 10 groupes, 30 membres, 8 mauvais codes par 15 minutes.
   - Scores : on garde le meilleur par mode dans `legacy_scores`.
   - Une ancienne identité ne nourrit qu'un seul compte : si un autre compte l'a déjà reprise, `scores_refuses` est renvoyé.
7. **Vérification.** Le client relit `lr_my_groups` et contrôle que chaque groupe repris y figure. Il affiche alors « Récupération terminée et vérifiée ✓ ».
   - En cas d'échec réseau ou de résultat incomplet, il affiche **RÉESSAYER**.
   - La reprise se fait depuis la copie locale, même si l'ancienne base est devenue injoignable.
8. **Classement.** `lr_board` renvoie en plus `ancien` pour chaque membre, affiché « Ancien : … (non vérifié) ». Le rang reste calculé sur les seuls scores vérifiés.
9. **Journal.** `luma.recoveries` enregistre qui, quand, combien de groupes et de scores, et le nombre d'essais. Il ne contient ni nom, ni code, ni jeton.

## 6. Modifications de code (faites sur la branche, non publiées)

- `js/online.js`
  - Option `noSignup` dans `makeClient`.
  - Message `ancienne_session`.
  - Module `recovery` (`source`, `keyFor`, `prepare`, `available`, `collect`, `send`, `read`, `write`), exporté pour les tests.
  - Écran « Récupérer mes données » (`recoverEntry`, `recoverView`).
  - Affichage « Ancien : … (non vérifié) » dans le classement.
- `js/lang-en.js` : 28 textes et 4 modèles en anglais.
- `css/style.css` : une règle de mise en forme (`.ol-recup`, `.ol-recup-list`, `.ol-old`).
- `publication/config-recuperation.js` : configuration inactive.

## 7. Migrations nécessaires

- `supabase/migrations/20261210000000_recuperation.sql` (nouvelle base uniquement), additive :
  - 3 tables ;
  - `public.lr_recover(uuid, json, json)` ;
  - `public.lr_board` étendu avec le champ `ancien`, rétrocompatible : la 4.7 ignore les champs inconnus.
- Retour arrière : `supabase/retour-arriere/6-recuperation.sql`.
  - Il supprime la fonction et les 3 tables, et restaure `lr_board`.
  - **Les groupes repris et leurs membres restent.**
- **Rien sur l'ancienne base.**
- `supabase/transfert/00-preparer-nouvelle.sh` applique toujours les 6 migrations du transfert. La migration de récupération s'applique à part, seulement si on choisit ce scénario, et avec ton accord.

## 8. Risques de sécurité et mesures

| Risque | Mesure |
|---|---|
| Un tiers connaît l'ancien id d'un groupe et tente de s'y rattacher | Il doit aussi en avoir le **code**, comme `lr_join_group` dans l'ancienne base. Sinon : `refuse`, compté comme mauvais code, bloqué après 8 essais. |
| Un tiers se déclare créateur pour voler un groupe | Une seule reprise de rôle par groupe, réservée au **premier** créateur déclaré, et seulement si le code est connu. Risque résiduel : un membre qui connaît le code peut se déclarer créateur **avant** le vrai créateur. C'est le même niveau de confiance que le code d'invitation de l'ancienne base ; le vrai créateur peut changer le code (`lr_new_code`). Le système ne peut pas prouver le rôle `owner` sans l'ancienne base. |
| Code d'un groupe de la nouvelle base réutilisé | Jamais de rattachement : un nouveau groupe est créé avec un nouveau code (testé). |
| Faux score envoyé | Bornes SQL ; rangé **à part**, « non vérifié », jamais classé. Impossible à prouver : c'est affiché comme tel. |
| Ancienne identité d'un autre joueur réutilisée | Possible seulement avec sa session ; `unique(old_user)` : une seule reprise de scores par ancienne identité (testé). |
| Fuite de jetons | Copie locale sans jeton ; jeton ancien jamais envoyé à la nouvelle base ; journal sans donnée personnelle (testé). |
| Écriture sur l'ancienne base | `noSignup` : aucun compte créé (testé). Seule écriture côté Auth : la rotation normale du jeton de rafraîchissement, identique à la 4.7. |
| Perte de progression | `luma-rush-v2` n'est jamais lu ni écrit par la récupération (testé sur 8 appareils simulés et dans Chrome). |
| Écrasement de session | La session ancienne est rangée sous sa propre clé ; la plus récente gagne. |

## 9. Tests et résultats

Tous les tests sont locaux, sur des PostgreSQL Docker jetables, avec le vrai SQL et le vrai client. Chrome tourne avec `--mute-audio`. Aucun service distant n'est contacté.

**`supabase/tests/recuperation_test.sql` : 23 assertions (17 vérifications, 6 refus attendus), toutes vraies.** Elles portent sur :
- recréation avec le même code ;
- relance sans doublon ;
- reprise par le créateur ;
- mauvais code refusé ;
- code déjà pris → nouveau groupe ;
- pas d'accès au groupe neuf ;
- fausse déclaration de créateur sans effet ;
- ancienne identité réutilisée → scores refusés ;
- ancien score visible à part ;
- tables fermées ;
- non-membre refusé ;
- visiteur refusé ;
- plus de 10 groupes refusés ;
- 8 essais maximum.

La suite SQL complète est en **SUCCÈS**. `rls_test.sql` accepte 11 ou 14 tables et 23 ou 24 fonctions : c'est le même test, valable avec et sans la migration.

**`tests/recuperation-local.js` (deux bases) : SUCCÈS, 12 étapes.** Scénarios simulés :
- ancien joueur avec session valide (Bo) ;
- joueur sans session (Gus : rien de proposé) ;
- membre de plusieurs groupes (Ana) ;
- créateurs (Ana, Cyrielle) ;
- simple membre (Bo) ;
- plusieurs appareils (Fay) ;
- interruption après la lecture, puis reprise sans l'ancienne base et relance (Fay) ;
- compte déjà présent sur la nouvelle base (Ana, réutilisé) ;
- session expirée (Eve, Fay appareil 2) ;
- ancien joueur sans groupe (Dee).

Vérifications :
- 0 doublon : 2 groupes, mêmes codes, mêmes créateurs ;
- RLS respectée ;
- aucune donnée des autres gardée ;
- 0 jeton ancien envoyé à la nouvelle base ;
- 0 compte créé sur l'ancienne base ;
- empreinte de l'ancienne base identique avant et après ;
- 8 sauvegardes de jeu intactes ;
- retour arrière : groupes gardés, classement fonctionnel.

**`tests/recuperation-chrome.js` (vrai jeu, Chrome muet, 390×844) : SUCCÈS, 7 étapes.**
- entrée discrète ;
- ancienne base injoignable → message, jeu utilisable ;
- liste (groupe, records « non vérifiés », rien de l'amie) ;
- RÉCUPÉRER → « terminée et vérifiée » ;
- classement avec « Ancien : … (non vérifié) » ;
- anglais ;
- progression intacte ;
- 0 erreur JavaScript.

**Non-régression complète :** voir le tableau en fin de document, après la campagne.

Ce qui n'est **pas** prouvé : le comportement sur la vraie ancienne base.
- Son schéma n'est pas vérifiable sans accès. Il est très probablement `classement_prive` seul (fichier daté du 30/11, base configurée le 26/11).
- Si `lr_my_groups` ou `lr_board` y avaient une autre forme, la lecture échouerait proprement (message d'erreur, rien d'écrit).
- La seule vérification possible est un essai réel par un joueur, sur son propre appareil, après ton accord.

## 10. Conditions avant production

1. Ton accord sur le scénario : **transfert** (si l'accès propriétaire revient : `MIGRATION-SUPABASE.md`, rien à récupérer) **ou** **récupération progressive** (ce plan).
2. Appliquer `20261210000000_recuperation.sql` sur la **nouvelle** base, puis `supabase/verifications/apres-4.8.sql` (adapter : 14 tables, 24 fonctions).
3. Remplir `publication/config-recuperation.js` avec la clé publishable de la nouvelle base et la clé publique déjà publiée de l'ancienne. Le copier dans `js/config.js`.
4. L'ancienne base doit rester **en ligne et non pausée** pendant la période de récupération.
   - Un projet gratuit inactif peut être mis en pause par Supabase. Les lectures des joueurs le maintiennent peut-être actif, mais ce n'est pas garanti.
   - Fixer une durée, par exemple 3 mois, et l'annoncer dans les NOUVEAUTÉS.
5. Essai réel par toi-même avec une session 4.7, sur un appareil, avant d'annoncer la récupération.
6. Publier (procédure `publication/LISEZMOI.md`), avec la campagne complète au vert.
7. Ne jamais supprimer l'ancienne base tant que la période de récupération n'est pas close.

## Liste exacte des fichiers

**Modifiés**
- `js/online.js`
- `js/lang-en.js`
- `css/style.css`
- `supabase/tests/rls_test.sql`
- `supabase/tests/run.sh`

**Créés**
- `supabase/migrations/20261210000000_recuperation.sql`
- `supabase/retour-arriere/6-recuperation.sql`
- `supabase/tests/recuperation_test.sql`
- `tests/recuperation-local.js`
- `tests/recuperation-chrome.js`
- `publication/config-recuperation.js`
- `publication/PLAN-RECUPERATION-PROGRESSIVE.md`

**Inchangés**
- `js/config.js` (production)
- `supabase/transfert/*`
- l'ancienne base et la nouvelle base distantes

## Campagne de non-régression (09/12/2026, branche `recuperation-progressive`)

| Suite | Résultat |
|---|---|
| Node (`node --test tests/`) | 358/358 |
| `test.js` | 37/37 |
| SQL (toutes les migrations + récupération) | SUCCÈS |
| Transfert ancienne → nouvelle (local) | SUCCÈS |
| `online-local.js` | SUCCÈS |
| `recuperation-local.js` (deux bases) | SUCCÈS |
| Scénarios Chrome (sans son) : 22, dont `recuperation-chrome.js` | 22/22 (code de sortie 0 pour tous) |
| Mise à jour depuis les 14 versions publiées | SUCCÈS |
