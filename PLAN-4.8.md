# Luma Rush 4.8 — plan d'intégration (grande mise à jour)

Branche `maj-4.6-rooky`. Points de restauration : `restauration-avant-4.8` (avant le classement mondial), commits `472d198`
(classement mondial) et `ee10357` (coop réparée). Rien n'est publié ni poussé ; aucune migration n'est appliquée en production.

## Ce qui existe déjà (à réutiliser, pas à recréer)
- **Vagues** : 4 mondes de 10 vagues (Forêt, Volcan, Banquise, Manoir), puis cycles renforcés (`LR.Worlds.forWave`, `W.loop`).
  Boss de monde toutes les 10 vagues, boss mineurs aux vagues 5-35 (`isLesserBossWave`), mini-boss par monde.
- **Grands événements** `D.WAVE_EVENTS` : 25 (faille), 50 (le Néant s'éveille, reflet), 75 (nuit : ennemis plus rapides), **100 (le Néant,
  forme finale, petite cinématique)**. Paliers de récompenses `D.MILESTONES` (10 à 100).
- **Bonus entre les vagues** (`D.applyBoost`, `W.picks`), choisis par chaque joueur en coop. **Reliques**, synergies d'armes et de reliques.
- **Reprise de partie** : `Bt.snapshot` / `D.checkpointSummary` (une partie BATTLE se reprend à la vague atteinte).
- **Coop** : salon PRÊT / PAS PRÊT, équipement de chacun, l'hôte simule, retour après coupure ; un joueur mort revient à la vague suivante.
- **Classement** entre amis et mondial (scores validés par ticket, durée et bornes côté serveur).

## Lot 1 — Coop en ligne (fait, testé en local)
Cause : sur le site publié, le jeu cherchait un serveur de salle à côté du site (404 sur GitHub Pages) ; la coop ne marchait qu'avec
`node tools/salle.js` sur un même Wi-Fi. Les salles en ligne existaient mais n'étaient ni choisies par défaut ni installées en production.
Corrigé : salles en ligne par défaut, salles gardées pendant les longues parties (avant : supprimées à 30 min), candidats réseau
conservés s'ils arrivent avant l'offre, message clair si la liaison directe échoue, relevés de salle allégés en partie (3 s).
**Reste** : migration `20261201000100_salles_coop.sql` en production (ton accord), essai réel 2 appareils / 2 réseaux,
relais TURN pour les réseaux difficiles (4G, Wi-Fi d'école) — service à choisir avec toi (ex. Cloudflare Realtime TURN, offre gratuite).

## Lot 2 — Vague 100 : LE ROI DU NÉANT (remplace « le Néant, forme finale » à la vague 100, la vague 50 reste inchangée)
Boss dédié (`D.BOSSES` + art pixel propre, silhouette armurée, énergie violette et rouge), arène unique, cinématique et dialogue
réutilisant le système de `WAVE_EVENTS.cine`, 3 phases à attaques télégraphiées (projections, invocations ; sol dangereux ; attaques
combinées), PV adaptés au nombre de joueurs. Récompenses : succès « LÉGENDE DE LUMA », skin légendaire, titre de profil, statistique.
Sécurité : impossible à garantir pour une sauvegarde locale ; la preuve vérifiable est le score BATTLE vague ≥ 100 validé par le
serveur (badge affiché au classement). À dire honnêtement dans le jeu.

## Lot 3 — Paliers toutes les 10 vagues
Compléter `WAVE_EVENTS` (10, 20, 30, 40, 60, 70, 80, 90) avec un comportement par palier (épreuve, mini-boss, météo d'arène, élites,
survie chronométrée, nouvelles capacités, arène dangereuse, épreuve finale), chacun déjà synchronisé en coop par l'hôte.

## Lot 4 — Atouts (évolution des bonus entre les vagues, pas un second système)
Rareté (commun → mythique), niveaux, synergies (électrique + critique, esquive + vitesse, bouclier + explosion), 3 choix, mention
CONSEILLÉ calculée (PV, dégâts, boss, coop), écran de préparation avec CONTINUER après validation ; en coop chacun son choix, vu par l'autre.

## Lot 5 — Vagues 101 à 150 (mode EXTRÊME)
Écran de victoire après le Roi du Néant, puis continuation sans repartir de la vague 1. Règles annoncées avant chaque vague.
Boss toutes les deux vagues (102 → 150) : 25 combats, construits sur **un moteur de boss commun** (patrons d'attaque télégraphiés
combinables : aspiration, gel de zones, explosions, téléportation et leurres, ralentissement…) et une identité visuelle par boss.
Récompenses aux vagues 110, 120, 130, 140, 150 ; succès vague 150 ; récompense coop.

## Lot 6 — Ennemis, mondes Corrompu et Néant, ROOKY / Luckenson / Vody (préservés), easter eggs réels, optimisation mobile.

## Lot 7 — Signalements en ligne (migration `20261130000000_signalements.sql`, prête et testée) et NOUVEAUTÉS 4.8.

## Migrations à appliquer en production (chacune seulement avec ton accord)
1. `20261201000000_classement_general.sql` — classement mondial (autonome).
2. `20261201000100_salles_coop.sql` — salles de coop en ligne.
3. `20261130000000_signalements.sql` — réception des avis et bugs.
