# Luma Rush 4.8 — Prévalidation de la récupération progressive

Date : 09/12/2026. Branche locale : `recuperation-progressive`.

**Aucune migration distante, aucun push, aucune publication.** Seuls contacts distants, tous en lecture :
- `GET /auth/v1/settings` sur l'ancien projet : réglages publics, sans donnée de joueur ;
- la même requête refusée par le nouveau projet ;
- lecture du `js/config.js` et du `js/online.js` publiés sur GitHub Pages.

Les clés n'ont jamais été affichées : seules leurs empreintes ont été comparées.

## Verdict

| # | Vérification | Résultat |
|---|---|---|
| 1 | La migration ne modifie ni ne supprime aucune donnée existante | **Vérifié** |
| 2 | Retour arrière et conséquences | **Vérifié**, avec une conséquence à connaître (les anciens scores sont à renvoyer) |
| 3 | Les deux clés publiques sont celles des bons projets | Ancienne : **vérifiée**. Nouvelle : **pas encore fournie** ; le script de contrôle est prêt et testé |
| 4 | `js/config.js` restaurable instantanément | **En local oui** (1 commande) ; **chez les joueurs non** : il faut une version publiée et le clic « METTRE À JOUR » |
| 5 | Protocole de test réel avec ta session 4.7, sans jetons | **Prêt et testé en local** (sonde de lecture) |
| 6 | Aucune écriture sur l'ancienne base | **Vérifié** pour les données du jeu ; seule exception, le rafraîchissement de session normal d'Auth |
| 7 | Les joueurs continuent de jouer pendant la récupération | **Vérifié** |
| 8 | Ancienne Supabase inaccessible | **Vérifié** ; **un défaut trouvé et corrigé** |

## 1. La migration ne touche à aucune donnée existante

**Lecture du fichier** `supabase/migrations/20261210000000_recuperation.sql`.
- Il ne contient aucun `drop`, `delete`, `update`, `truncate` ou `alter` sur une table existante.
- Il crée 3 tables neuves, un index sur l'une d'elles, la RLS et `revoke all` sur ces 3 tables, ainsi que la fonction `lr_recover`.
- Il remplace `lr_board`. La seule différence avec l'original (diff vérifié) est le champ `ancien` en plus ; les droits restent les mêmes.
- Les écritures de `lr_recover` n'ont lieu que lorsqu'un joueur l'appelle, et uniquement pour lui. Elle supprime au passage les mauvais codes de plus d'un jour du joueur, exactement comme `lr_join_group` existant.

**Preuve** (`tests/recuperation-local.js`).
- La migration est appliquée sur une base 4.8 déjà **peuplée** : joueurs, groupe, membres, scores validés, classement mondial, mauvais codes.
- L'empreinte ligne à ligne de **chacune des 12 tables existantes** (schémas `luma` et `auth`) est identique avant et après.
- Les définitions et droits de **toutes les autres fonctions** sont identiques.
- Une **relance** de la migration ne change rien.
- Seules 3 tables sont ajoutées. Les visiteurs (`anon`) ne peuvent exécuter ni `lr_board` ni `lr_recover`.

**Sur la vraie nouvelle base**, d'après l'audit du 09/12 : elle est vierge, sans schéma `luma`, sans compte et sans migration. Il n'y a donc aucune donnée existante à protéger. La migration de récupération exige les 6 migrations 4.8 d'abord. Le script refuse sinon : « structure 4.8 absente ».

**Application protégée** : `supabase/transfert/06-appliquer-recuperation.sh`.
- Il refuse l'ancienne base par sa Project Reference.
- Il exige `apres-4.8.sql` → BILAN true.
- Il s'exécute en une transaction, et ne fait rien si la récupération est déjà en place.
- Il contrôle ensuite `apres-recuperation.sql` et `apres-4.8.sql` (les deux BILAN à true).
- Testé en local (`supabase/tests/transfert.sh`, étape 9) : les données importées restent identiques par empreinte.

## 2. Retour arrière

**Script protégé** : `supabase/transfert/07-retirer-recuperation.sh OUI`.
- Il refuse l'ancienne base, et ne fait rien sans « OUI ».
- Il exécute `retour-arriere/6-recuperation.sql` en une transaction.

**Vérifié en local**
- Les données existantes sont identiques avant et après le retour arrière.
- **Toutes les fonctions et tous les droits sont identiques à l'état d'avant la migration**, `lr_board` compris.
- Seules les 3 tables de reprise disparaissent.
- `apres-4.8.sql` donne toujours BILAN true, et le classement fonctionne.
- La réapplication reste possible.

**Conséquences**
- Les **groupes repris et leurs membres restent** : ce sont des groupes ordinaires, et personne ne perd son groupe.
- Les **anciens scores « non vérifiés » et le journal disparaissent.**
- Si la migration est réappliquée, les anciens scores ne reviennent pas tout seuls. Les joueurs qui avaient terminé ne voient plus le bouton : il faudrait une petite évolution du jeu pour leur permettre de renvoyer leur copie locale (`luma-recup`, toujours sur leur appareil).
- Si la configuration est remise en 4.7, le jeu retrouve l'ancienne identité de chaque joueur (testé, voir 4).

## 3. Clés publiques

**Ancienne base**
- Empreinte identique de la clé dans le `js/config.js` local, `main`, `origin/main` et **la version publiée sur GitHub Pages**.
- La version publiée vise bien `https://whnqusvoeplokkhnrihn.supabase.co`.
- `bash publication/verifier-cle.sh whnqusvoeplokkhnrihn js/config.js` répond **HTTP 200, clé acceptée par ce projet**. La même clé est **refusée** par `zfhjrlhabdfbhwmaafjx` (HTTP 401) : elle n'appartient pas au nouveau projet.
- Le format est `sb_publishable_…`. Aucune clé secrète n'est présente dans le fichier (le script le vérifie).

**Nouvelle base**
- La clé n'existe nulle part en local : `publication/config-recuperation.js` porte encore `A_REMPLIR`.
- Une fois remplie : `bash publication/verifier-cle.sh zfhjrlhabdfbhwmaafjx publication/config-recuperation.js 1` (clé 1 = nouvelle), et `… whnqusvoeplokkhnrihn publication/config-recuperation.js 2` (clé 2 = ancienne).
- Le script n'affiche jamais la clé et refuse un fichier contenant une clé secrète.
- Testé sur une copie temporaire (supprimée ensuite) : la clé ancienne est acceptée, une fausse clé nouvelle est refusée.

L'ancien projet a les connexions anonymes activées. Pour le nouveau, l'audit indique qu'**elles sont à activer** : sans elles, aucun joueur ne peut avoir de compte 4.8, ni récupérer quoi que ce soit (voir « Avant la migration »).

## 4. Restauration de `js/config.js`

**En local : instantanée.**
```bash
git show main:js/config.js > js/config.js
```

**Chez les joueurs : pas instantanée.** Le service worker sert le jeu depuis son cache (`sw.js`, cache par `VERSION`).
- Restaurer revient à publier une version corrective : `config.js` d'origine, `VERSION` de `sw.js` et `?v=` d'`index.html` augmentés.
- Chaque joueur la reçoit à sa prochaine ouverture, via le bouton « METTRE À JOUR ».
- Compter le délai de déploiement de GitHub Pages (quelques minutes), puis le passage de chaque joueur.
- Le test Chrome le confirme : sans vider le cache, l'ancienne configuration restait servie.

**Sans perte pour les joueurs** (testé). Un joueur qui a déjà récupéré :
- retrouve, avec la configuration 4.7 remise, son **identité et son groupe d'origine** sur l'ancienne base, même avec un jeton à rafraîchir ;
- retrouve ensuite, avec la 4.8 remise, sa **nouvelle identité**.

La sauvegarde de jeu n'est jamais touchée.

## 5. Protocole de test réel avec ta session 4.7 (sans jamais afficher un jeton)

**Étape A — maintenant possible, sans migration, en lecture seule** : `publication/sonde-lecture-4.7.js`.
1. Sur ton appareil habituel, ouvre le jeu **publié** (4.7.0 : son `online.js` est identique à `origin/main`, vérifié par empreinte).
2. **Ne touche ni à CLASSEMENT, ni à une partie RUN, ni à COOP/Avis** : dans la 4.7, ces gestes écrivent sur l'ancienne base (scores en attente, profil, session). Mode d'emploi complet : `publication/INSTRUCTIONS-SONDE.md`.
3. Depuis le menu, ouvre la console du navigateur sur cette page et colles-y tout le contenu du fichier. Lis-le d'abord, il est court.
4. La sonde affiche un tableau de vérifications (« OK » / « NON CONFORME ») et la liste de tes groupes : nom, membres, créateur, ton RUN, ta vague BATTLE.
5. Envoie-moi ce tableau si tu veux : **il ne contient aucun jeton.**

Ce que fait la sonde :
- 2 sortes d'appels en lecture : `lr_my_groups` et `lr_board`. Ce sont des fonctions STABLE, que PostgreSQL empêche d'écrire.
- Elle **ne rafraîchit pas** la session : si le jeton expire bientôt, elle s'arrête **sans aucun appel** (cas le plus probable si tu n'as pas utilisé le classement dans l'heure).
- Elle ne crée aucun compte et n'écrit rien dans `localStorage` ; elle le vérifie elle-même.

Testée dans Chrome contre la copie locale :
- session périmée → arrêt, **0 appel** ;
- session valide → « forme conforme », 1 groupe, aucun jeton dans le résultat, `localStorage` et ancienne base identiques, appels limités à `lr_my_groups` et `lr_board`.

**But** : lever la dernière inconnue. La forme réelle des données de l'ancienne base n'était pas vérifiable sans accès ; la sonde la vérifie avec ta propre session.

**Étape B — après tes autorisations** (migration, connexions anonymes, publication). Tu es le **premier** joueur à récupérer, sur ton appareil :
1. Ouvre la 4.8, puis **ENTRE AMIS → RÉCUPÉRER MES DONNÉES → VOIR CE QUI EST RÉCUPÉRABLE**. Compare avec le tableau de la sonde.
2. **RÉCUPÉRER**. Attendu : « Récupération terminée et vérifiée ✓ », et tes groupes avec le **même code**.
3. Contrôle en lecture seule : `supabase/verifications/apres-recuperation.sql` (BILAN true), et le journal `luma.recoveries` (1 ligne, sans nom ni code).
4. En cas d'anomalie : arrêt, puis restauration (point 4) ou retrait (point 2). Rien n'est perdu côté joueurs.
5. Ensuite seulement, annonce de la récupération aux autres joueurs.

## 6. Aucune écriture sur l'ancienne base

**Dans le code**, l'ancienne base n'est contactée que par le client de récupération :
- `recoverFrom` sert uniquement à la lecture, avec l'option `noSignup` : jamais de compte créé.
- Ce client n'appelle que `lr_my_groups` et `lr_board` (STABLE, vérifié sur la base : `provolatile = s`).
- Tout le reste du jeu (scores, groupes, mondial, coop, signalements, envoi des scores en attente) vise `supabaseUrl`, c'est-à-dire la nouvelle base.

**Dans les tests**, en local sur deux bases et dans Chrome :
- l'ancienne base n'a reçu **que** `/rest/v1/rpc/lr_my_groups`, `/rest/v1/rpc/lr_board` et `/auth/v1/token` ;
- 0 inscription ;
- 0 jeton ancien envoyé à la nouvelle base ;
- **empreinte ligne à ligne de toutes ses tables identique** du début à la fin.

**Seule exception, côté Auth**
- Quand le jeton d'accès du joueur a expiré, ce qui sera fréquent, le client le rafraîchit (`/auth/v1/token`).
- Supabase Auth enregistre alors un nouveau jeton de rafraîchissement : c'est exactement ce que fait la 4.7 à chaque ouverture du classement.
- Cela ne touche aucune donnée du jeu, mais c'est une écriture dans les tables Auth de l'ancien projet. La sonde de l'étape A l'évite complètement.

## 7. Jouer pendant la récupération

La récupération n'est qu'un écran du classement « ENTRE AMIS ». Elle ne bloque rien : bouton **PLUS TARD**, aucune attente imposée.

Testé dans Chrome. L'ancienne base ne répond plus (aucune réponse avant 15 s) au moment où le joueur lance la lecture. Le joueur quitte l'écran et lance une partie BATTLE :
- la partie se déroule jusqu'au bout ;
- le délai de 12 s du jeu expire pendant la partie, sans erreur JavaScript ;
- **le score de la partie est envoyé et validé par la nouvelle base** ;
- les pièces gagnées sont gardées ;
- la récupération est toujours proposée ensuite, puis réussit.

Testé sur deux bases : pendant que l'ancienne base est en panne, le classement 4.8 du joueur fonctionne (profil, création de groupe, lecture de ses groupes).

Sauvegardes : `luma-rush-v2` intacte sur les 9 appareils simulés. La récupération ne la lit ni ne l'écrit jamais.

## 8. Si l'ancienne Supabase devient inaccessible

**Défaut trouvé et corrigé pendant cette vérification.** En cas de refus 401 ou 403 au rafraîchissement, le client effaçait la session stockée. Avec une mauvaise clé de l'ancienne base, ou si l'ancien projet refusait temporairement les requêtes, **chaque joueur aurait perdu définitivement sa session ancienne au premier essai.**

Correction dans `js/online.js`, en mode récupération uniquement :
- seul un jeton déclaré mort par Auth (400) efface la session ;
- un refus 401/403 la garde et affiche « L'ancien serveur refuse la connexion pour le moment. Rien n'est perdu : réessaie plus tard. » (traduit en anglais).

Comportements testés :

| Situation | Message | Session ancienne | Jeu |
|---|---|---|---|
| Réseau coupé ou nom introuvable (projet supprimé) | « Connexion impossible… » | gardée | normal |
| Panne 503 (projet en pause, incident) | « Connexion impossible… » | gardée | normal |
| Aucune réponse (délai de 12 s) | « Connexion impossible… » | gardée | partie jouée pendant ce temps |
| Clé refusée 401 | « L'ancien serveur refuse… réessaie plus tard » | **gardée** (corrigé) | normal |
| Jeton expiré côté serveur (400) | « Ton ancienne connexion n'est plus valable » | retirée (morte) | normal |
| Lecture faite, puis ancienne base disparue | — | — | **l'envoi réussit depuis la copie locale** `luma-recup` |

**Limite irréductible** : si l'ancienne base disparaît **avant** qu'un joueur ait lu ses données, ce joueur ne peut plus rien récupérer. Sa progression locale reste intacte. D'où la durée de récupération à annoncer, et l'ancienne base à garder en ligne.

## Tests de cette prévalidation

Tous locaux, avec Docker et Chrome muet (`--mute-audio`), sans aucun service distant.

| Test | Résultat |
|---|---|
| `tests/recuperation-local.js` (deux bases, 16 étapes) | SUCCÈS |
| `tests/recuperation-chrome.js` (jeu réel, 9 étapes, sonde comprise) | SUCCÈS |
| `supabase/tests/transfert.sh` (étape 9 : scripts 06 et 07) | SUCCÈS |
| SQL (`supabase/tests/run.sh`) | SUCCÈS |
| Campagne complète (après la correction du point 8) | Node 358/358 · test.js 37/37 · SQL · transfert · online-local · recuperation-local · 22/22 scénarios Chrome : tout au vert |

## Fichiers ajoutés ou modifiés depuis le plan

**Modifiés**
- `js/online.js` : correction du point 8.
- `js/lang-en.js`
- `tests/recuperation-local.js`
- `tests/recuperation-chrome.js`
- `supabase/tests/transfert.sh`

**Créés**
- `supabase/verifications/apres-recuperation.sql`
- `supabase/transfert/06-appliquer-recuperation.sh`
- `supabase/transfert/07-retirer-recuperation.sh`
- `publication/verifier-cle.sh`
- `publication/sonde-lecture-4.7.js`
- `publication/PREVALIDATION-RECUPERATION.md`

## Ce qui attend ton autorisation explicite, dans l'ordre

0. **(Facultatif, recommandé, sans risque d'écriture sur les données)** Exécuter toi-même la sonde de l'étape A.
1. Sur la nouvelle base `zfhjrlhabdfbhwmaafjx` : appliquer les 6 migrations 4.8 (`00-preparer-nouvelle.sh`), puis la récupération (`06-appliquer-recuperation.sh`). Ces scripts ont besoin de l'adresse de connexion de la nouvelle base, que tu fournis dans une variable, jamais dans un fichier.
2. Activer les connexions anonymes sur la nouvelle base (Authentication → Sign In / Providers).
3. Remplir `publication/config-recuperation.js` (clé publishable de la nouvelle base, clé publique actuelle de l'ancienne), puis exécuter `verifier-cle.sh` sur les deux clés.
4. Publier la 4.8 avec cette configuration, puis étape B du protocole, avec toi comme premier joueur.
5. Garder l'ancienne base en ligne pendant la durée annoncée, sans jamais la supprimer avant la fin.
