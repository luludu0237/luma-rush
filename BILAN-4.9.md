# Bilan — mission maître autonome (version 4.9 locale, non publiée)

Branche `recuperation-progressive`. Sauvegarde vérifiable avant la mission : tag `sauvegarde-avant-mission-maitre` (commit 8a07866).
Rien n'a été publié, poussé ni migré à distance. La version publiée reste la 4.7 (`origin/main`, 3a4bcf3).

## Ajouté
- **Mondes 7 à 11** (`js/worlds/confins-art.js`, `enfer.js`, `abysses.js`, `maudite.js`, `cieux.js`, `oubliee.js`)
  - Enfer ardent 61-70 (boss 70 : le Seigneur des cendres), Abysses 71-80 (le Léviathan), Forêt maudite 81-90 (l'Arbre-mère corrompu), Cieux brisés 91-100 (l'Archonte, vague 95 ; la 100 reste le Roi du Néant), Dimension oubliée 101-150 (l'Oublié, vague 125 ; les boss EXTRÊME des vagues paires et la finale 150 sont inchangés).
  - Par monde : décor, 3 ennemis à attaques annoncées, 2 mini-boss, un boss en 3 phases (attaques propres aux phases 2 et 3, renforts), piège à effet (brûlure, ralenti, poison, gel, obscurité), skin exclusif garanti à la première victoire.
  - Musique propre pour les mondes 7 à 10 ; l'Oublié a la sienne pendant son combat. Le reste des vagues 101-150 garde la musique EXTRÊME de la 4.8.
  - Les cycles renforcés reprennent après la vague 150. Succès « Conquérant des confins » (et son titre).
- **BATTLE** : primes des boss 110 à 150, récompense de boss plafonnée à ×4. RUN inchangé. (La collecte automatique a été remplacée par le retour des pièces au sol lors de la passe de finition, voir plus bas.)
- **ACCÉLÉRER LES VAGUES**
  - Seulement vers une vague déjà atteinte, prix exact et solde affichés, paiement unique au lancement réel.
  - Pas de récompense pour les vagues sautées ; les bonus des vagues sautées sont choisis automatiquement.
  - Record assisté à part, hors classements.
- **Skins sur Luckenson** : la tenue prend les couleurs du skin (même silhouette, aucun membre ajouté), en RUN, BATTLE, AVENTURE et coop. 4 tenues de Luckenson en boutique.
- **Réglages AFFICHAGE** : taille et marges du HUD, aperçu, réinitialisation. Les valeurs sont bornées ; sur écran étroit, le HUD se réduit pour ne jamais se chevaucher.
- **Profil** : compteurs réellement enregistrés (parties RUN et BATTLE, vagues terminées, élites, distance, compétences, sauts, secrets), record HARDCORE, vague en partie accélérée, avancée de l'Aventure.
- **Coop** : vie du partenaire sous son pseudo, rouge et clignotante en danger. Skin de l'ami transmis et filtré.

## Amélioré
- Écran de préparation plus court : compétences équipées, puis MODIFIER pour ouvrir toute la liste. Rien n'est retiré.
- Difficulté après la vague 46 (multiplicateur de vague plafonné) : PV de base croissants du monde 6 au monde 11, et boss de plus en plus forts et mieux payés.
- Version locale 4.9.0, rubrique NOUVEAUTÉS exacte, traductions anglaises de tous les nouveaux textes.
- Banc Chrome hors ligne par défaut : configuration vide, aucune base réelle joignable par un test.

## Corrigé
- Existant : en très petit paysage, un score à 6 chiffres passait sous la barre de boss. Elle se place désormais sous les éclats.
- Défauts introduits pendant la mission et corrigés avant les commits suivants (trouvés par les tests) :
  - Sylvain maudit qui bondissait vers une cible vide (position NaN, vague bloquée, trouvé par le banc robot) ;
  - trois ennemis qui n'attaquaient plus une fois collés au joueur ;
  - avancée des mondes du profil calculée sur 10 vagues (faux pour le monde 11, qui en compte 50).

## Non fait (réserves)
- AVENTURE : pas de chapitre 5 pour les mondes 7 à 11. L'histoire se termine par un épilogue ; un nouveau chapitre demande des choix d'histoire.
- Coop : animation de réanimation et historique coop non retravaillés. Pas de statistiques coop au profil : le jeu ne les enregistre pas.
- Taux de victoire : non affiché, une partie se termine toujours par une défaite.
- Classement mondial : vérifié côté serveur (SQL), interface non retravaillée.
- Passe de performance dédiée non faite (aucune erreur ni ralentissement vu dans les tests Chrome).
- Contraste : l'Archonte (blanc) ressort peu sur le ciel pâle des Cieux brisés.
- Test Chrome de la récupération non rejoué en fin de mission : le démon Docker local ne répondait plus. Les tests SQL étaient passés plus tôt.

## Tests (fin de mission)
- `node --test tests/*.test.js` : 384/384. `node test.js` : 37 groupes passent.
- SQL (PostgreSQL jetable dans Docker, local) : SUCCÈS, passé plus tôt dans la mission.
- Chrome, sans son, configuration vide : 23 scénarios OK, dont mondes 7-11, affichage (15 combinaisons), profil, coop, PWA (mise à jour 4.7 → 4.9), anciennes versions 4.1 à 4.6, tour complet.
- Non rejoués : `retours-chrome` et `recuperation-chrome` (besoin de Docker, qui ne répondait plus en fin de mission).

## Passe de finition (Battle, Run, interface)
- **Menus** : accueil réduit à une entrée par fonction (CLASSEMENTS = mondial + amis + appareil ; thèmes dans COLLECTION ; difficulté du RUN à la préparation ; Nouveautés et Avis dans Réglages > Aide). Doublons retirés du profil, des réglages et de la préparation. La case « Apparaître dans le classement » reste sous le classement mondial.
- **Vague 100 « Équipement »** renommé MES ATOUTS (la liste des atouts gagnés), avec explication ; en solo, VALIDER relance la vague.
- **Reliques** : jusqu'à 5 emplacements (niveaux 12/25/35/45 ou achat 2 000/6 000/15 000/30 000 ◆), grille compacte ; anciennes sauvegardes gardées.
- **Compétences** : 5e emplacement au niveau 30 (touche 5, bouton tactile) ; un toucher équipe ou retire (plus de MODIFIER/TERMINÉ).
- **Pièces au sol** de retour en BATTLE : montant partagé exactement, elles volent vers le joueur, le reste est crédité en fin de vague ou à la mort (jamais perdu, jamais compté deux fois).
- **Vagues** : nombre d'ennemis qui continue de monter après la vague 20 ; volants plafonnés à ~40 % de la vague et à la moitié de l'écran.
- **Boss** : résistance calculée sur la vague atteinte (plus sur le nombre de boss battus, qui restait à 0 en accélérant les vagues ou en ADMIN) ; plus forte après la vague 50 ; un coup ne saute plus une phase. Cinématiques d'entrée (boss de monde, Roi du Néant, Œil), passables d'un toucher, notifications masquées pendant.
- **Tirs** : éclat blanc, étincelles, petite secousse des armes lourdes (coupés avec les effets réduits).
- **Taille des menus** (85-130 %, bornée sur petit écran), distincte de la taille du HUD.
- **RUN tactile en paysage** : héros à 24 % de la largeur (il était sous le bouton GLISSE).
- Tests : 395 tests Node, 37 groupes `test.js`, 22 scénarios Chrome sur 26 passent (son coupé) dont le nouveau `finition-chrome.js` ; 4 non exécutés faute de Docker (coop en ligne, retours, récupération, mondial).

## Sécurité
Aucun push, aucune publication, aucun déploiement, aucune migration distante, aucune écriture sur les bases Supabase (ancienne ou nouvelle). Aucun `.env` lu. Tests isolés.

## Avant une publication (à faire par toi, non fait)
1. Relancer Docker, puis `bash supabase/tests/run.sh`, `node tests/retours-chrome.js` et `node tests/recuperation-chrome.js`.
2. Jouer un monde 7 à 11 sur iPhone (contraste de l'Archonte, lisibilité du HUD).
3. Relire la rubrique NOUVEAUTÉS 4.9.
4. Fusionner la branche dans `main` puis pousser : seulement avec ton accord.
