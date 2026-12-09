# Audit — que perd-on si l'on abandonne l'ancienne Supabase ? (09/12/2026, lecture seule)

Ancienne base : `whnqusvoeplokkhnrihn` (jeu publié 4.7). Nouvelle base : `zfhjrlhabdfbhwmaafjx` (vierge).
Aucune base, aucun réglage, aucun fichier du jeu n'a été modifié pour cet audit. Seules actions réseau : une requête HTTP **sans clé**
vers chaque projet pour savoir s'il répond (aucune donnée lue). Simulations faites sur des copies, dans
`/private/tmp/claude-501/s/191660359323/scratchpad/abandon/`.

## En une phrase
Luma Rush garde **toute la progression des joueurs**, parce qu'elle n'a jamais été sur Supabase : elle est dans le navigateur de chaque
appareil. Abandonner l'ancienne base fait perdre **la partie en ligne seulement** : l'identité invitée de chaque joueur, ses groupes
d'amis, ses scores classés sur le serveur et les signalements reçus. Aucun mot de passe n'existe : il n'y a rien de ce côté-là à perdre.

---

## Mission 1 — Inventaire des données : où elles sont vraiment

| Donnée | Où elle vit | Preuve |
|---|---|---|
| Progression : niveau / XP, éclats, personnages, skins, armes, reliques, compétences, améliorations, thèmes | **navigateur** (`localStorage` `luma-rush-v2` et ses copies `-backup`, `-avant-…`) | `js/progress.js`, `js/data.js` (`L.sanitize`) ; aucun appel réseau dans `progress.js`, `session.js`, `transfer.js` |
| Succès, titres, missions, quotidien et hebdomadaire, Aventure, ROOKY, Comète | navigateur (même sauvegarde) | idem |
| Records de l'appareil (meilleur score RUN, distance, meilleure vague) | navigateur (`best`, `bestDist`, `bestWave`, `board`) | idem |
| Pseudo et avatar | navigateur (`profile`), **copiés** sur le serveur dans `luma.players` quand le joueur va en ligne | `lr_set_profile`, `js/online.js` `profileSync` |
| Réglages (son, commandes, effets, langue) | navigateur | `opts` dans la sauvegarde |
| Point de reprise d'une partie BATTLE | navigateur | `P.checkpoint` |
| Transfert entre appareils (code / fichier) | **local** : le code contient la sauvegarde, sans serveur | `js/transfer.js` (0 appel réseau) |
| Identité en ligne (compte **invité anonyme**, UUID) | **ancienne Supabase** (`auth.users`) + jetons sur l'appareil (`luma-online-session`) | `js/online.js` : `/auth/v1/signup` sans e-mail ni mot de passe |
| Mots de passe | **aucun** : les comptes à mot de passe ont été retirés en 3.6 sans jamais être activés | `backup/comptes-3.6-retires/ACTIVATION-COMPTES.md` (« Rien de ceci n'est fait ») |
| Groupes d'amis (nom, code, créateur, membres) | **ancienne Supabase seulement** (`luma.groups`, `luma.members`). Le jeu ne garde **aucune copie locale** des groupes ni de leurs codes. | `js/online.js` l. 205-355 (`groups` vient toujours de `lr_my_groups`) |
| Scores classés (meilleur RUN et BATTLE par joueur, validés par ticket) | **ancienne Supabase** (`luma.scores`, `luma.tickets`) | migration `20261126000000_classement_prive.sql` |
| Scores pas encore envoyés | navigateur (`luma-online-pending`, 10 au plus) | `js/online.js` |
| Classement mondial, inscription, masquage | ancienne Supabase **si** la migration `classement_general` y a été appliquée (non prouvé, voir Mission 4) | `DECISIONS.md` : « prêt mais non activé » |
| Signalements de bugs et avis | ancienne Supabase **si** `signalements` y a été appliquée (non prouvé) | `DECISIONS.md` : « à appliquer par toi » |
| Salles de coop en ligne | serveur, **éphémères** (supprimées après 10 min sans activité ou 12 h) ; coop locale sans serveur | `20261201000100_salles_coop.sql` l. 30 |
| Rôle de propriétaire (`gestion.html`) | ancienne Supabase si `luma.owners` existe | `PRODUCTION-4.8.md` checklist l. 8 |
| Données PWA | navigateur : service worker et cache `luma-rush-4.x` (fichiers du jeu, aucune donnée joueur) | `sw.js` |
| Dans le code | aucune donnée de joueur ; seulement l'URL du projet et la clé *publishable* | `js/config.js` |
| Nouvelle Supabase | **rien** : 0 compte, pas de schéma `luma` | `supabase/verifications/AUDIT-NOUVELLE-2026-12-09.md` |

## Mission 2 — Sauvegardes trouvées sur le Mac

| Fichier | Contenu réel | Utile pour les autres joueurs ? |
|---|---|---|
| `~/Documents/LumaRush-sauvegardes/` (6 sauvegardes, 0434 → 1632) | dépôt Git complet, fichiers du jeu, schéma SQL 4.8, **ta** sauvegarde de jeu | non (aucune donnée serveur : `donnees-serveur/LISEZMOI.md` = « non sauvegardées ») |
| `…/donnees-locales/sauvegardes-jeu/luma-rush-v2.json` | ta progression de l'app Mac d'avant 2.8 : 5 personnages, 12 867 éclats, record 170 861, pseudo « Coursier » ; relue par la 4.8 (`L.sanitize`) | non, c'est la tienne |
| `…/localstorage-avant-2.8.sqlite3` (aussi `backup/app-mac-sauvegarde/`) | 2 clés : `luma-rush-v2`, `luma-rush-v2-avant-import` | non |
| `~/Downloads/luma-rush-sauvegarde-niveau-14.json` (01/12) | export de sauvegarde du jeu (4 personnages, 16 988 éclats) | non, c'est la tienne |
| `backup/comptes-3.6-retires/` | conception des comptes à mot de passe, **jamais activés** | prouve qu'aucun mot de passe n'existe |
| `supabase/comptes-de-test.sql` | une **requête** (pas de données) listant 8 comptes de test du 26/11 | non |
| `backup/historique-git-avant-nettoyage.bundle`, `backup/v1…v3.2` | anciennes versions du code | non |
| Docker : conteneurs `lumarush-comptes-*` (30/11), `lumarush-retours-*` (07/12), 280 volumes anonymes | bancs de test locaux (données inventées) | non (volumes non ouverts un par un ; aucun fichier sur le Mac ne cite l'ancien projet hors du dépôt) |
| Exports CSV / SQL / JSON de l'ancienne base | **aucun trouvé** (`~/Documents`, `~/Downloads`, `~/Desktop`) | — |

**Conclusion : aucune donnée serveur de l'ancienne base n'a jamais été exportée.** Rien sur le Mac ne permet de reconstruire les comptes,
les groupes ou les scores en ligne des autres joueurs.

## Mission 3 — Authentification

- **Connexion actuelle (4.7 et 4.8)** : compte **invité anonyme** créé par l'appareil (`/auth/v1/signup` sans e-mail). L'appareil garde
  un jeton d'accès (1 h) et un jeton de rafraîchissement dans `luma-online-session`. Pas d'e-mail, pas de mot de passe, pas de lien entre appareils.
- **Dépendance** : l'identité n'existe que dans `auth.users` de l'ancienne base. Le jeton de l'appareil n'est valable que là-bas.
- **Transfert des sessions sans accès propriétaire : impossible.** Il faut copier `auth.users` et `auth.refresh_tokens`, ce que seul un
  accès à la base permet. La clé publique ne donne pas ce droit (et ce serait un contournement).
- **Mots de passe** : rien à conserver, il n'y en a pas.
- **Recréer les identifiants (mêmes UUID)** : impossible sans la liste des UUID, qui n'est que dans l'ancienne base.
- **Ce que le joueur devra faire** : rien, techniquement. À sa première action en ligne, la 4.8 crée seule un **nouveau compte invité** (simulé ci-dessous).
- **Reconnexion automatique à l'ancienne identité sur la nouvelle base** : impossible sans import des comptes.
- **Avec accès propriétaire**, tout est préparé et testé en local (`supabase/transfert/`, mêmes UUID, jetons repris), mais l'acceptation
  des jetons importés par un vrai serveur Auth reste **non prouvée**.

## Mission 4 — Comparaison des deux bases

| | Ancienne `whnqusvoeplokkhnrihn` | Nouvelle `zfhjrlhabdfbhwmaafjx` |
|---|---|---|
| En ligne | oui : HTTP 401 « No API key » le 09/12 (projet actif, **pas en pause**) | oui (HTTP 401) |
| Accès tableau de bord | **refusé** au compte connecté ; quelqu'un y avait accès le 26/11 (projet configuré en 3.0, comptes de test créés « sur le vrai projet ») | accessible ; audit fait |
| Tables `luma` | **probable** : `players`, `groups`, `members`, `scores`, `tickets`, `bad_codes` (classement privé, 3.0). Les tables 4.8 (`world_opt`, `owners`, `reports`, `coop_rooms`, `coop_msgs`) **ne sont probablement pas** créées (`DECISIONS.md`). **Non vérifiable** sans accès. | **aucune** appliquée ; 6 migrations prêtes et testées dans Docker |
| RLS, fonctions, déclencheurs, index, droits | ceux de `classement_prive` (probable, non vérifiable) | rien d'appliqué ; après les 6 migrations : RLS sans politique, 23 fonctions `lr_*` SECURITY DEFINER, aucun droit direct (13 contrôles `apres-4.8.sql`) |
| Connexions anonymes | activées (le jeu 4.7 en dépend) | **désactivées** |
| Extensions | inconnues | pg_net absent (signalements sans Telegram) |
| Sauvegardes du projet | inconnues (offre inconnue) | « No backups » (offre Free) |

La 4.7 publiée appelle déjà `lr_world_board` et `lr_report`. Si ces fonctions manquent dans l'ancienne base (probable), le classement
mondial et les signalements de la 4.7 échouent déjà aujourd'hui : il n'y aurait alors **aucune donnée mondiale ni aucun signalement à perdre**.
**Non vérifiable** sans accès.

## Mission 7 — Simulations (copies isolées, vrai client `js/online.js`, nouvelle base vide simulée)

| Cas | Résultat observé |
|---|---|
| Ancien joueur 4.7 (sauvegarde + session ancienne + 1 score en attente), bascule **avec** `previousSupabaseUrl` | 1er appel en ligne : message « Ta connexion au classement a expiré. Rejoins ton groupe avec son code. » ; le jeton ancien est essayé **une seule fois** et refusé ; **1** nouveau compte ; le jeton d'accès ancien n'est jamais envoyé ; **le score en attente est perdu** (ticket inconnu) ; sauvegarde **intacte** |
| Même joueur, bascule **sans** `previousSupabaseUrl` | ancienne session ignorée, aucun message d'erreur ; nouveau compte **seulement** à la première action en ligne ; sauvegarde intacte |
| Joueur sans compte | aucun compte tant qu'il ne va pas en ligne, puis 1 |
| Joueur avec sauvegarde locale | relue par la 4.8 : 5 personnages, 12 867 éclats, record 170 861, vague 19, 10 skins, 4 armes, pseudo « Coursier » |
| Progression « uniquement en ligne » | **n'existe pas** : tout ce qui est en ligne (pseudo, scores) est d'abord calculé et gardé sur l'appareil ; seuls les **groupes** n'existent qu'en ligne |
| Changement d'appareil | code / fichier de transfert local : inchangé, indépendant de Supabase (scénario Chrome `transfert-chrome`, réussi) |
| Même joueur sur 2 appareils | 2 comptes distincts sur la nouvelle base. C'était déjà le cas en 4.7 : une identité par appareil |
| Doublons de pseudo | possibles et sans conflit (pas d'unicité des pseudos) ; l'ancien score de ce pseudo n'apparaît pas, donc pas de doublon visible |

---

## 1. CE QU'ON CONSERVE
- **Toute la progression de jeu** de chaque joueur, sur chaque appareil : personnages, skins, armes, reliques, compétences, éclats, XP,
  succès, titres, missions, Aventure, ROOKY, Comète, records, réglages, point de reprise. Prouvé : stockage local, simulation, 14 mises à
  jour 2.7 → 4.8 testées.
- **Le pseudo et l'avatar** : gardés localement, renvoyés automatiquement au nouveau serveur à la première action en ligne.
- Le transfert entre appareils (code / fichier), la coop locale, tous les modes de jeu (RUN, BATTLE, Aventure, EASY, HARDCORE, Extrême).
- Le jeu lui-même et ses mises à jour (GitHub Pages, indépendant de Supabase).

## 2. CE QU'ON PERD (sans accès à l'ancienne base)
- **L'identité en ligne** de chaque joueur (UUID invité) : chacun repart avec un nouveau compte invité.
- **Tous les groupes d'amis** : noms, codes, membres. Le jeu n'en garde aucune copie ; à recréer, avec un **nouveau code** à repartager.
- **Les scores classés** : le classement entre amis (et mondial, s'il existait) repart de zéro. Le record **local** reste affiché sur l'appareil.
- **Les scores en attente** au moment de la bascule (au plus 10 par appareil, rares).
- **Les signalements** déjà reçus, s'ils existaient sur l'ancienne base.
- Le rôle de propriétaire et les réglages « visible / masqué » du classement mondial, s'ils existaient (faciles à refaire).
- Les sessions ouvertes (aucun effet visible hors du message ci-dessus).

## 3. CE QU'ON PEUT RÉCUPÉRER
| Quoi | Comment | Preuve |
|---|---|---|
| Progression de tous les joueurs | rien à faire : elle est sur leurs appareils | stockage local, simulation, tests de mise à jour |
| Pseudo et avatar | renvoyés automatiquement depuis l'appareil | `profileSync` (`js/online.js`) |
| Ta propre progression (Mac) | sauvegardes `LumaRush-sauvegardes/*/donnees-locales`, `~/Downloads/luma-rush-sauvegarde-niveau-14.json` | relues par la 4.8 |
| Groupes et scores en ligne | **seulement** tant que l'ancienne base reste en ligne : chaque joueur peut relire **ses propres** groupes (nom, code) et le classement de ses groupes avec **sa propre session**, comme le fait déjà la 4.7 | `lr_my_groups` renvoie `code` ; `lr_board` renvoie les scores des membres (migration `classement_prive`). Nécessite du développement (voir §6) |
| Tout (comptes, UUID, groupes, scores, jetons) | accès propriétaire à l'ancienne base, puis scripts `supabase/transfert/` | testés en local (`supabase/tests/transfert.sh`) |

## 4. CE QUI EST INCERTAIN
- **Le contenu réel de l'ancienne base** : nombre de joueurs, de groupes, de scores ; présence des tables 4.8 (mondial, signalements,
  salles, propriétaire). Aucun export n'existe.
- **Qui détient l'accès propriétaire.** Le projet a été configuré le 26/11 depuis un compte qui y avait accès (comptes de test créés
  « sur le vrai projet »). Ce compte est peut-être une autre connexion Supabase (GitHub plutôt qu'e-mail, ou un autre e-mail) : **non vérifié**.
- **Combien de temps l'ancienne base restera en ligne** : active aujourd'hui, mais une offre gratuite peut être mise en pause après une
  période d'inactivité. Le titulaire du projet pourrait aussi le supprimer.
- L'acceptation par un vrai serveur Auth des jetons importés : non prouvée (sans objet si l'on abandonne).
- Le contenu des 280 volumes Docker anonymes : non ouverts un par un (tous issus de tests locaux d'après leurs conteneurs).

## 5. IMPACT POUR LES JOUEURS (après la bascule, sans transfert)
- Le joueur ouvre le jeu, appuie sur METTRE À JOUR : **il retrouve tout** (personnages, éclats, succès, records, réglages, pseudo).
- En ouvrant **Classement / Amis** : **ses groupes ont disparu**. Avec `previousSupabaseUrl` configuré, il voit une fois « Ta connexion
  au classement a expiré. Rejoins ton groupe avec son code. ». Sans cette option, il voit simplement une liste vide.
- Pour retrouver ses amis : l'un d'eux recrée le groupe et partage le **nouveau** code. Les anciens codes ne marchent plus.
- Ses scores classés repartent de zéro ; son record local reste visible sur l'appareil ; son prochain score entre au classement.
- Coop locale : rien ne change. Coop en ligne : nouvelles salles (de toute façon éphémères).
- Les joueurs qui **ne mettent pas à jour** restent en 4.7 sur l'ancienne base : deux communautés séparées jusqu'à leur mise à jour.

## 6. SOLUTION RECOMMANDÉE
1. **D'abord, retrouver l'accès propriétaire** (la seule voie sans aucune perte) : essayer les autres méthodes de connexion au tableau de
   bord Supabase (GitHub, autre e-mail) ; sinon, demande au support Supabase en tant que titulaire du projet. Coût : aucun. Risque : aucun.
2. **Ne pas basculer tant que ce n'est pas tranché** : la 4.8 peut être publiée **sur l'ancienne base** (le jeu marche ; les nouveautés
   en ligne de la 4.8 attendent les migrations). Aucune donnée n'est perdue en attendant.
3. **Si l'accès est définitivement perdu**, limiter les pertes par une **récupération progressive par chaque joueur** (à développer, rien n'est créé) :
   - la 4.8 garde l'ancienne base comme source **en lecture**, avec la session que le joueur possède déjà ;
   - à la première ouverture, l'appareil relit ses groupes (nom, code) et son meilleur score sur l'ancienne base, puis les envoie à la
     nouvelle par une fonction dédiée ;
   - le premier membre qui migre recrée le groupe **avec le même code** ; les suivants y sont rattachés automatiquement par ce code ;
   - les scores repris sont marqués « importés » : ils ne sont pas validés par ticket, donc on ne peut pas exclure qu'ils soient falsifiés ;
   - limites : ne marche **que tant que l'ancienne base répond** ; les joueurs qui ne reviennent pas ne sont pas migrés ; nécessite une
     migration SQL et du code client (à concevoir, tester et valider avec toi).
4. **À défaut**, bascule simple : tout le monde garde sa progression, et seuls les groupes sont à recréer. Annonce dans les NOUVEAUTÉS :
   « Classement entre amis remis à zéro : recrée ton groupe et partage son nouveau code ». Ne pas configurer `previousSupabaseUrl`, pour
   éviter un message d'erreur inutile.

## 7. PLAN DE BASCULE (seulement après ta décision ; rien n'est commencé)
| Étape | Risque | Retour arrière |
|---|---|---|
| 0. Sauvegarde Mac (`tools/sauvegarde-mac.sh`) | aucun | — |
| 1. Nouvelle base : connexions anonymes activées, 6 migrations (`00-preparer-nouvelle.sh`), `apres-4.8.sql` → BILAN true | faible (base vierge) | `supabase/retour-arriere/`, ou repartir de la base vierge |
| 2. (Option §6.3) développement et tests de la récupération progressive | moyen (sécurité des données importées) | rester sur la bascule simple |
| 3. `js/config.js` → nouvelle base (**sans** `previousSupabaseUrl` si aucun compte n'est importé) ; tous les tests | faible | `git show main:js/config.js` |
| 4. Push + GitHub Pages | moyen : groupes et classements remis à zéro pour tous | republier l'ancienne config : chaque appareil retrouve sa session d'origine (testé), tant que l'ancienne base existe |
| 5. Vérification sur 2 appareils réels | — | — |

**Point de non-retour réel** : il n'y en a pas côté jeu, la progression ne bouge jamais. Côté serveur, les groupes et scores créés sur la
nouvelle base pendant la période ne repartiraient pas vers l'ancienne en cas de retour.

## 8. TABLEAU FINAL

| Élément | Conservé | Récupérable | Perdu | Incertain |
|---|:-:|:-:|:-:|:-:|
| Progression (niveau, XP, vagues atteintes) | ✔ | | | |
| Personnages débloqués (dont Luckenson, ROOKY) | ✔ | | | |
| Éclats et monnaies | ✔ | | | |
| Inventaire : armes, reliques, compétences, améliorations | ✔ | | | |
| Skins, thèmes, cosmétiques | ✔ | | | |
| Succès, titres, récompenses, missions | ✔ | | | |
| Records de l'appareil | ✔ | | | |
| Aventure (chapitres, boss, déblocages) | ✔ | | | |
| Réglages personnels | ✔ | | | |
| Sauvegardes locales et copies de secours | ✔ | | | |
| Transfert entre appareils (code / fichier) | ✔ | | | |
| Données PWA (service worker, cache) | ✔ (remplacées par la 4.8) | | | |
| Pseudo et avatar | ✔ (depuis l'appareil) | | | |
| Mots de passe | sans objet : il n'en existe aucun | | | |
| Identité en ligne (UUID invité, sessions) | | seulement avec l'accès propriétaire | ✔ sans accès | |
| Groupes d'amis (noms, codes, membres) | | ⚠ par §6.3, tant que l'ancienne base répond | ✔ sans accès ni développement | |
| Scores classés entre amis | | ⚠ par §6.3 (non vérifiables) | ✔ sans accès ni développement | |
| Classement mondial | | | | ✔ (existait-il ?) |
| Signalements reçus | | | | ✔ (existaient-ils ?) |
| Scores en attente au moment de la bascule | | | ✔ | |
| Salles de coop en ligne | sans objet (éphémères) | | | |
| Rôle propriétaire / réglages mondiaux | | à refaire (1 ligne SQL) | | ✔ |
| Nombre de joueurs et volume des données de l'ancienne base | | | | ✔ |
