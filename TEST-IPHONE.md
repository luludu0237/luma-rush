# Luma Rush 4.5 — vérifications sur un vrai iPhone (15 minutes environ)

Ce que les tests automatiques ne peuvent pas faire : un vrai écran tactile, Safari iOS, l'icône de l'écran d'accueil,
deux vrais appareils. Coche chaque ligne et note ce qui ne va pas (une capture d'écran aide beaucoup).

## 0. Préparer
- Sur le Mac : `node tools/salle.js --wifi` (dans le dossier du jeu). Il affiche l'adresse Wi-Fi, par exemple `http://192.168.1.50:8790/`.
- L'iPhone et le Mac sont sur le même Wi-Fi.

## 1. Dans Safari
- [ ] Le jeu s'ouvre à l'adresse affichée, sans écran noir ni message d'erreur.
- [ ] Menu en portrait : rien n'est coupé sur les bords, pas de bande étrange en bas, le menu défile bien.
- [ ] Menu en paysage : même chose.
- [ ] BATTLE MODE : la première fois, le tutoriel s'affiche ; PASSER fonctionne.
- [ ] En jeu : joystick, SAUT, ESQUIVE, ⚔ répondent tout de suite ; aucune touche « collée ».
- [ ] Les tirs de chaque arme se distinguent (essaie au moins 3 armes) ; le jeu reste fluide pendant une explosion.
- [ ] Un boss (vague 5 ou 10) : bandes de cinéma et nom du boss, sans bloquer le jeu ; sa mort en explosions.
- [ ] Réglages → Effets visuels « Minimum » : le jeu est plus léger ; remets « Complets » ensuite.
- [ ] RUN avec « Glisser le doigt » (Réglages) : haut = saut, bas = glissade, d'une main.
- [ ] Boutique → SKINS → ▶ APERÇU : le personnage s'anime ; ‹ › change de skin ; FERMER revient.

## 2. Installé sur l'écran d'accueil
- [ ] Safari → Partager → « Sur l'écran d'accueil ». Ouvre le jeu depuis l'icône.
- [ ] Plein écran, pas de barre de Safari ; l'encoche et la barre du bas ne cachent aucun bouton.
- [ ] BATTLE MODE → « COOP À DEUX » est présent et trouve la salle (« Crée une salle, ou entre le code de ton ami »).
- [ ] Ta progression est la même que dans Safari ? Sur iPhone, l'icône a SA propre sauvegarde : si besoin,
      Réglages → « Copier mon code de sauvegarde » dans Safari, puis « Restaurer avec un code » dans l'icône.

## 3. Coop sur deux appareils (iPhone + un autre téléphone ou le Mac)
- [ ] Appareil A : BATTLE MODE → COOP À DEUX → CRÉER UNE SALLE. Appareil B : entre le code → REJOINDRE.
- [ ] Chacun change son personnage dans MON ÉQUIPEMENT ; l'autre voit le changement.
- [ ] LANCER reste grisé tant que les deux ne sont pas PRÊT.
- [ ] En partie : les deux personnages bougent sans à-coups, les ennemis sont les mêmes.
- [ ] Fin de vague : les deux voient les 3 mêmes bonus, chacun choisit le sien.
- [ ] Un joueur meurt : message chez les deux, il revient à la vague suivante.
- [ ] Verrouille l'écran de B pendant 10 s puis rouvre : B revient dans la partie (REVENIR DANS LA SALLE si besoin).

## 4. Nouveautés 4.4
- [ ] BATTLE MODE → Arme : chaque arme du menu a exactement le même dessin que dans la main du personnage en combat.
- [ ] ESQUIVE en BATTLE et glissade en RUN : le personnage se couche vraiment, sans saccade ; la poussière ne ralentit pas le jeu.
- [ ] Luckenson (débloqué en finissant l'Aventure, ou avec ton code de test) : message « PARE-FEU et ROLLBACK prêts » au départ.
- [ ] Prendre un coup : « PARE-FEU », pas de PV perdu ; l'anneau vert se recharge en 15 s.
- [ ] Tomber à 0 PV : écran « ROLLBACK ! », Luckenson revient ; la mort suivante termine vraiment la partie.
- [ ] Même chose en RUN : la première chute déclenche le ROLLBACK.
- [ ] En coop avec Luckenson chez l'ami : son pare-feu et son Rollback marchent aussi.

## 5. Correctifs 4.4.1 (sur Mac et sur iPhone)
- [ ] Luckenson, en tirant : chaque projectile sort du bout de l'arme, qui pivote vers la cible (essaie 3 armes).
- [ ] Un ennemi derrière toi : en tirant (J au clavier, ⚔ au tactile), le héros se retourne et le touche ; avec deux ennemis proches, il ne change pas de cible sans arrêt.
- [ ] Depuis une plateforme haute, un ennemi juste en dessous est touché.
- [ ] Saut : jambes repliées en montant, tendues en tombant ; atterrissage sans à-coup.
- [ ] Bonus jetpack (BATTLE et RUN) : le jetpack se voit dans le dos du personnage, avec sa flamme, pour plusieurs personnages.
- [ ] RUN avec Luckenson : la glissade le montre accroupi et penché en avant.
- [ ] Réglages → « Visée automatique » décoché : le héros ne se retourne plus seul.
- [ ] Écran NOUVEAUTÉS : « Correctifs 4.4.1 », « Version 4.4 », « Version 4.3 », puis « Versions précédentes » repliées.

## 6. Grande mise à jour 4.5 (sur ton iPhone)
- [ ] **Mise à jour sans réinstallation** : ton icône a déjà une version 4.x installée depuis le Mac. Lance `node tools/salle.js --wifi`,
      ouvre l'icône : la barre « Mettre à jour » apparaît (sinon ferme l'app et rouvre-la) ; appuie : le jeu revient en 4.5,
      avec tes éclats, personnages, skins et armes.
- [ ] Écran NOUVEAUTÉS : un seul bloc « Dernière grande mise à jour — Luma Rush », puis « Aussi dans Luma Rush » replié ; aucune sous-version.
- [ ] Accueil en **paysage** : l'étiquette « SOLO · COOP À 2 » est sous le texte de la carte BATTLE MODE, plus sur le titre. Portrait inchangé.
- [ ] Accueil, tout en bas : appuie sur **@lulu__ptl** : ton profil Instagram s'ouvre (application Instagram ou Safari).
- [ ] Coop sur le même Wi-Fi : toujours comme avant (section 3).
- La mise à jour **depuis les versions publiques 3.x** ne pourra être essayée sur iPhone qu'après publication : en Chrome, les
  versions 2.7, 3.0, 3.1, 3.2 et 3.3 passent seules en 4.5 (test `tests/maj-anciennes-chrome.js`).

## Si quelque chose ne va pas
Note : l'appareil, Safari ou l'icône, portrait ou paysage, ce que tu as touché et ce qui s'est passé.
