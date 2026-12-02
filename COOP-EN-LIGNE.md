# Coop en ligne — état réel et ce qu'il reste à décider (4.6, 02/12/2026)

> 4.6 : rien de nouveau n'est nécessaire côté serveur. Les nouveautés (2e arme, Canette de Vody, ROOKY) passent par les
> messages existants : profil borné (`weapon2`, `wlv2`, `rooky`) et commandes de l'ami (`sw`, `vd`, comptés une fois par appui).
> Revérifié le 02/12 : `node tests/online-local.js` et `node tests/coop-enligne-chrome.js` réussis (base locale jetable).
> **Toujours non testé entre deux réseaux différents** : mêmes blocages qu'en 4.5 ci-dessous (migration, publication, TURN).

## Architecture retenue (déjà dans le jeu)
- **Salle et code** : fonctions SQL `lr_coop_create / join / send / poll / close` (migration `supabase/migrations/20261201000100_salles_coop.sql`),
  sur le même projet Supabase que le classement. Elles ne servent qu'à **se trouver** (échange de l'offre de connexion).
- **Partie** : liaison **directe WebRTC** entre les deux appareils (deux canaux : « ordre », fiable ; « flux », rapide).
  L'hôte simule ennemis, boss, tirs et dégâts ; l'ami affiche et envoie ses commandes (déjà utilisé et testé en local).
- **Traversée des box** : STUN public gratuit de Cloudflare (`stun.cloudflare.com`, sans compte), ajouté par défaut en mode en ligne.
- **Réseau local** : inchangé (`node tools/salle.js --wifi`, relais WebSocket du Mac).
- Bonus, récompenses, progression : chacun garde les siens (même code que la coop locale).

## Ce qui est testé (sans son)
- `tests/coop-enligne-chrome.js` : deux Chrome, vraies fonctions SQL (base PostgreSQL jetable), salle créée, rejointe avec le code,
  liaison WebRTC, partie partagée (mêmes ennemis, déplacements et dégâts de l'ami), coupure puis retour dans la même partie,
  fermeture de la salle. **Réussi.**
- `tests/online-local.js` : les fonctions SQL de salle (créer, rejoindre, échanger, revenir, fermer). **Réussi.**
- **Non testé : deux réseaux différents.** Impossible sans mise en ligne (voir ci-dessous). La coop en ligne n'est donc pas annoncée.

## Ce qui bloque (ton accord est nécessaire)
1. **Appliquer la migration `20261201000100_salles_coop.sql`** sur le projet Supabase du jeu (vérifié en lecture seule le 02/12 :
   `lr_coop_poll` n'existe pas en production ; le classement privé, lui, est en place).
2. **Publier le jeu** (GitHub Pages) pour que deux appareils sur des réseaux différents l'ouvrent.
3. **Relais TURN (recommandé)** : sans lui, une partie entre deux réseaux mobiles (4G/5G) échoue souvent (box et opérateurs
   qui bloquent la liaison directe, environ 10 à 20 % des cas). Il faut :
   - un compte Cloudflare (gratuit) avec un « TURN key » ;
   - une petite fonction serveur (Supabase Edge Function) qui donne des **identifiants temporaires** au jeu.
     La clé Cloudflare reste sur le serveur, jamais dans le jeu.

## Coûts
- Supabase : offre gratuite actuelle suffisante (quelques requêtes par partie, uniquement pour se connecter).
- STUN Cloudflare : gratuit et illimité.
- TURN Cloudflare : **1 000 Go gratuits par mois**, puis 0,05 $ par Go (source : developers.cloudflare.com/realtime/turn).
  Estimation non mesurée : une partie relayée consommerait de l'ordre de 50 à 100 Mo par heure ; le gratuit couvrirait alors
  environ 10 000 heures relayées par mois (à vérifier lors de l'essai réel).
- Aucun abonnement souscrit, rien de déployé.

## Sécurité
- La salle n'échange que des messages de connexion ; les profils reçus sont bornés (`Co.cleanProfile`), un appareil modifié ne peut pas se donner 1 000 PV.
- Les fonctions SQL vérifient l'identité invitée de l'appareil (RLS) ; les salles inactives sont supprimées.
- Aucune clé secrète dans le jeu : seule la clé publique « publishable » y figure.

## Pour finir la coop en ligne (après ton accord)
1. Appliquer la migration (tableau de bord Supabase → SQL, ou CLI).
2. (Recommandé) Créer le TURN Cloudflare et la fonction d'identifiants ; renseigner `coopIce` dans `js/config.js` via cette fonction.
3. Publier, puis essai réel : un téléphone en 4G/5G, l'autre sur un Wi-Fi ; créer, rejoindre, jouer 2 vagues, couper le réseau 10 s, revenir.
4. Seulement alors : ajouter « Coop en ligne » dans les NOUVEAUTÉS et le bouton « en ligne » visible par défaut.
