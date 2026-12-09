# Lot 6 — Mondes 5 et 6 : Faille corrompue et Abîme du Néant

## Décisions trouvées / proposées
- `PLAN-4.8.md` ne donne que le titre (« mondes Corrompu et Néant ») ; aucune règle de placement ni de contenu. **Proposition retenue (à valider)** :
  les deux mondes s'insèrent **après le Manoir** : 41-50 Faille corrompue, 51-60 Abîme du Néant ; les cycles renforcés commencent donc à 61
  (avant : 41). Les événements 50 (Le Néant s'éveille), 75 (Nuit de la faille) et 100 (Roi du Néant) sont inchangés.
- Le boss de la vague 50 reste le Néant (événement existant), désormais dans l'arène du Seuil (Faille corrompue).
- Style : pixel art écrit dans le code, mêmes gabarits que les quatre mondes ; **aucun bras ajouté aux personnages** (le Reflet, qui
  imite le joueur, n'en a pas non plus). Musiques composées pour le jeu (notes écrites dans le code).

## Contenu
| | Faille corrompue (41-50) | Abîme du Néant (51-60) |
|---|---|---|
| Carte | Ruines glitchées, flaques corrompues (poison) | Îlots suspendus, fissures du vide (obscurité) |
| Ennemis | Glitchling (téléportation annoncée 0,6 s, derrière le joueur), Rongeur de code (flaque de poison annoncée), Œil corrompu (rayon horizontal annoncé 0,8 s) | Fragment d'ombre (goutte d'obscurité), Marcheur du vide (charge annoncée 0,7 s), Reflet (se place en miroir, vise puis tire) |
| Mini-boss | 43 Glitch primordial, 48 Rongeur-roi | 53 Reflet parfait, 58 Colosse du vide |
| Boss | 50 : le Néant (événement) | 60 : **La Trame du vide** (nouveau, 3 phases : éventail, rangées de fils espacés, aspiration + renfort, deux rayons successifs) |
| Ambiance | pixels arrachés qui montent, musique « Signal perdu » | poussière de vide, musique « Fil du vide » |

Progression : PV supérieurs au Manoir (Marcheur 150 > Rongeur 130 > Armure 110), plus la montée normale de `enemyScale`.
Sauvegardes : rien de nouveau à stocker ; les victoires sur la Trame sont gardées (`bosses.trame`, fiche dans `D.BOSSES`).
Une partie reprise en vague 41-60 depuis une 4.7 continue simplement dans le nouveau monde.

## Fichiers
`js/worlds/faille-art.js` (dessins, deux palettes), `js/worlds/corrompu.js`, `js/worlds/neant.js` ; `index.html`, `sw.js` (liste hors ligne),
`js/data.js` (fiche de la Trame), `js/lang-en.js` (traductions).

## Tests
- `tests/mondes-5-6.test.js` (9) : cartes valides sur 4 tailles d'écran, ennemis et mini-boss par vague, boss 50/60, chaque ennemi atteint
  le joueur (sol et plateformes, 4 écrans), traversée de toute la carte, attaques annoncées, pièges, les 3 phases de la Trame
  (fils toujours espacés de 160 px, rayons jamais simultanés), traductions, pixel art (aucun pixel rogné, poses distinctes).
- `tests/evenements.test.js` : le test des cycles est **réécrit** pour la nouvelle carte des mondes (cycles à partir de 61) —
  changement voulu de conception, pas une attente assouplie.
- `tests/paliers.test.js` : tolérance d'**un PV** sur le rapport de PV (les PV sont arrondis à l'entier ; à 90 le monde a changé).
- Chrome (`tests/tour-complet-chrome.js`, sans son) : vagues 41, 44, 51, 54, 60 lancées et affichées, 41 boss dessinés et touchés.
