# Luma Rush 4.6 — bilan de la grande mise à jour (02/12/2026)

Branche locale `maj-4.6-rooky` (partie de `maj-grande-update`, 4.5.0). Point de restauration : étiquette `restauration-avant-4.6`.
**Rien n'a été poussé, publié ni déployé ; aucune base ni service de production n'a été touché.**

## 1. Fonctionnalités intégrées (toutes vérifiées par des tests)
- **ROOKY, compagnon légendaire** (le chat roux du dessin d'origine). Débloqué en finissant l'Aventure (aussi pour ceux qui l'avaient déjà finie).
  Il suit le joueur en BATTLE, Aventure et coop (et court derrière lui en RUN), s'assoit au calme et, toutes les 8 s, lance une onde de choc
  circulaire autour du joueur dès qu'un ennemi est à portée : dégâts, recul, court étourdissement (le boss subit les dégâts sans recul).
  Boutique, onglet ROOKY : Portée (110 → 198) et Puissance (30 → 66 dégâts), 4 niveaux chacune (600 / 1 200 / 2 000 / 3 200 éclats),
  activation / désactivation.
- **Comète du Créateur**, arme mythique de fin d'Aventure : la comète marque sa cible d'un sceau stellaire ; 0,5 s plus tard, nova
  (50 % des dégâts autour) et 3 éclats à tête chercheuse vers d'autres ennemis (25 % chacun). Seule arme à retardement et chercheuse.
  42 dégâts, 1,6 tir/s (cadence moyenne) ; ≈ 100 dégâts/s sur une cible, au-dessus des légendaires sans les écraser.
- **Canette de Vody** (Luckenson seulement, touche V ou bouton VODY) : 1,3 s à boire (mains prises, marche ralentie), puis vitesse +35 %
  pendant 60 s. Reboire avant 75 s : flou progressif et « Doucement sur la Vody… » ; à la 4e d'affilée : malaise, vomissement,
  90 % des PV max retirés **sans jamais tuer** (minimum 1 PV, pas de seconde vie consommée), fin du boost, vision floue 30 s,
  puis « Je te l'avais dit ! ». Fonctionne aussi pour un ami Luckenson en coop.
- **Niveau 20 : 4e emplacement de compétence** ; **niveau 40 : 2e emplacement d'arme** (préparation : arme 1 / arme 2 ; en partie :
  bouton ⇄ ou touche dédiée — Q en QWERTY, A en AZERTY, affichée sur l'écran de préparation). Changement propre : charge perdue,
  0,22 s avant le tir suivant, cadence, maîtrise et synergies de la nouvelle arme. Coop : l'ami change d'arme une fois par appui.
  Les joueurs déjà au-delà des paliers les ont d'office, avec une annonce unique.

## 2. Améliorations graphiques
- ROOKY de profil en 4 stades : Chaton (petit, boudeur) → Rôdeur (collier rouge et médaille) → Gardien (armure à liseré cyan, yeux et
  pointes d'oreilles lumineux) → Légende (rayures néon, ailes de lumière, auréole) ; il grandit d'un stade à l'autre. Anneau d'onde, halo.
- Comète : modèle propre (anneau tournant, noyau d'étoile, fourche), projectile étoile à chevelure, sceau qui se resserre, nova or/cyan.
- Canette de Vody originale (violet profond, bande vert acide, couvercle argent), bouton à jauge circulaire du boost.
- Bulle de dialogue au-dessus du héros ; flou + teinte + légère oscillation de l'écran (rendu GPU, sans coût de dessin).

## 3. Animations créées (Luckenson)
Poses dessinées avec le même buste, la même tête et les mêmes jambes que le dessin validé (les 7 poses d'origine sont inchangées au pixel près) :
saut en 7 temps (préparation, impulsion, décollage genoux repliés, phase aérienne, chute jambes tendues, atterrissage amorti, retour),
glissade (abaissement, jambe avant allongée au ras du sol, jambe arrière repliée, main d'appui, relevé progressif), Vody en 4 temps
(sortie, vers la bouche, bue tête en arrière, fin), malaise en 3 temps (main sur le ventre et déséquilibre, plié en deux avec spasmes et
vomissement, récupération en s'essuyant la bouche, teint verdâtre). Mêmes poses pour le héros de l'Aventure.

## 4. Modifications techniques
- Sauvegarde : `weapon2`, `rooky {r, d, on}`, `loadout` à 4 cases, drapeaux d'annonce. Tout est borné à la lecture ; les champs inconnus
  d'une version future sont gardés ; une sauvegarde 4.5 se charge telle quelle (test `maj-anciennes-chrome` : mise à jour sans réinstallation).
- Touches : une configuration personnalisée d'une ancienne version est **conservée** et complétée (compétence 4, arme, Vody) avec les
  touches libres (avant, toute action manquante aurait remis les touches par défaut).
- Tactile : 4 compétences ; ⇄ et VODY seulement pour les joueurs qui en ont l'usage (sol et disposition identiques à la 4.5 pour les autres).
- Coop : profil borné (`weapon2`, `wlv2`, `rooky`), commandes comptées (`sw`, `vd`) ; aucune migration serveur nécessaire.
- Correctif trouvé en route : le flou de Vody est retiré dès qu'un menu s'affiche.
- Version 4.6.0 (`js/data.js`, `sw.js`, `?v=4.6`), écran des nouveautés 4.6 (4.5 repliée), anglais complet.

## 5. Tests exécutés (tous sans son) et résultats
- `node --test tests/*.test.js` : **309 / 309** (dont 23 nouveaux dans `tests/v46.test.js`) ; `node test.js` : **37 groupes** réussis.
- Chrome (`--mute-audio`), 19 scénarios : **19 réussis** — Aventure complète, BATTLE, coop à deux Chrome, coop en ligne locale,
  coop installée, écrans, mise à jour depuis les versions publiées, mobile (8 écrans), classement, PWA, écran de fin, avis, sauvegarde
  et reprise, tour complet, transfert, 4.1, 4.4, 4.4.1 et le nouveau `v46-chrome.js` (ancien joueur niveau 45 : annonces, boutique ROOKY,
  portrait 390×844 et paysage 844×390 au toucher, puis clavier).
- `node tests/online-local.js` (base PostgreSQL jetable, Docker) : réussi.
- WebKit macOS (`tools/webkit_selftest.swift`) en paysage 844×390 : RUN et BATTLE sans erreur, ≈ 1 ms par image.
- Deux tests encodaient l'ancienne décision « ROOKY non intégré » et deux autres le nombre d'armes / le titre des nouveautés : mis à jour.

## 6. Problèmes non résolus / limites
- Simulateur iOS : **portrait seulement** (voir 8). Le paysage iOS n'a pas pu être testé dans le simulateur.
- ROOKY en RUN : présence visuelle seulement (pas d'onde : le RUN n'a pas de combat au contact).
- La Vody n'existe qu'en BATTLE (et Aventure, coop) : en RUN la vitesse est celle de la piste.
- Prix et équilibrage (ROOKY, Comète) : estimés, sans mesure sur de vrais joueurs.
- La coop en ligne entre deux réseaux n'est toujours pas annoncée (voir 7).

## 7. Coop en ligne
Inchangée côté serveur et toujours prête localement (`COOP-EN-LIGNE.md`) : salles et codes, liaison WebRTC directe, l'hôte simule,
coupure et retour testés en local. **Jamais testée entre deux réseaux différents.** Il reste, avec ton accord :
appliquer `supabase/migrations/20261201000100_salles_coop.sql` en production, publier, créer un relais TURN (Cloudflare) servi par une
fonction d'identifiants temporaires, puis un essai réel 4G ↔ Wi-Fi.

## 8. Tests iOS
Xcode 27.2 installé, runtimes iOS 27.0 / 27.2 présents. iPhone 18 Pro (iOS 27.0) démarré avec `simctl` (le panneau intégré de Claude
n'arrive pas à charger le framework Simulator). Jeu ouvert dans Safari iOS 27 (vrai WebKit) avec un scénario injecté par un serveur de
test local (audio maintenu coupé) : nouveautés 4.6, 4 annonces, boutique ROOKY (4 stades), préparation 4/4 et 2 armes, commandes
tactiles sans chevauchement et sous l'arène, ⇄ (comet → railgun), onde de ROOKY, Vody ×2 avec flou et bulle, **aucune erreur**.
Fluidité mesurée dans le simulateur : 43 images/s (pire image 422 ms) pendant que la campagne Chrome tournait en parallèle :
non représentatif d'un iPhone ; à vérifier sur un vrai appareil (`TEST-IPHONE.md`).
Non fait : appuis tactiles réels (injection de toucher indisponible) et **orientation paysage** — macOS refuse à l'app Claude les
autorisations Accessibilité et Enregistrement d'écran nécessaires pour piloter l'app Simulator.

## 9. Commits (branche `maj-4.6-rooky`)
`git log --oneline restauration-avant-4.6..maj-4.6-rooky`

## 10. Avant publication (ton accord nécessaire)
1. Essai sur un vrai iPhone, portrait et paysage (Vody, ⇄, ROOKY, Comète, fluidité).
2. Relire les prix et l'équilibrage proposés.
3. Fusionner `maj-4.6-rooky` dans la branche de publication, pousser, publier (GitHub Pages) — rien n'est fait.
4. Facultatif : coop en ligne (section 7).
