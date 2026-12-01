# Équilibrage 4.0 — mesures reproductibles

**Méthode.** `node tools/equilibrage.js --vagues 1-10 --graines 5` fait jouer un robot dans le **vrai moteur** du BATTLE (Forêt comprise), hasard à graine fixe : mêmes graines, mêmes résultats. Le robot est identique pour tous : il vise la menace la plus proche, garde une distance de tir adaptée à l'arme (mêlée : au contact), saute les obstacles et vers les volants, esquive un contact imminent et choisit à chaque vague le bonus conseillé par le jeu. Les « morts » ne terminent pas la partie : le robot repart avec ses PV pour que toutes les vagues soient mesurées.

**Limites à garder en tête :** le robot n'utilise ni compétences actives (bouclier, bombe, laser…), ni reliques, ni améliorations, ni le vol de Nocturne ; il joue moins bien qu'un humain au corps à corps. Les chiffres comparent personnages et armes entre eux ; ils ne prédisent pas la difficulté ressentie par un joueur. Mesures faites le 30/11/2026.

## Corrections appliquées (chacune justifiée par une mesure, puis remesurée)
| Élément | Mesure avant | Changement | Mesure après (vagues 1-10, 5 graines) |
|---|---|---|---|
| Semeur de mines | vague bloquée : ne touchait ni volants, ni tireurs à distance, ni boss | lancée sous l'ennemi (sol, puis volant, puis boss) à 340 px ; bondit vers un volant ou un boss au-dessus | 13,5 s par vague, 5,4 morts ; plus de blocage jusqu'à la vague 20 |
| Marteau sismique | vague bloquée contre les volants | contre un volant, tir direct sans étourdissement | 12,9 s, 3,8 morts |
| Tous les tirs rapides | à 60 i/s, un tir à 2 200 px/s traversait un ennemi collé au joueur (Railgun bloqué vague 17) | collision testée sur tout le trajet de l'image | bug corrigé ; test de non-régression avec contre-épreuve |
| Canon à givre | 18,3 s, 11,3 morts, 4,75 s par élimination | dégâts 7 → 9 | 13,5 s, 5,4 morts |
| Lance-roquettes | 16,8 s, 10,7 morts ; perd face aux volants et au boss (42 dégâts/s sur une cible) | cadence 1,1 → 0,95 s, dégâts 40 → 48 (vitesse du projectile essayée : sans effet, annulée) | 13,8 s, 5,8 morts |
| Arc voltaïque | 14,5 s, 8,3 morts | dégâts 15 → 17 | 12,7 s, 5,8 morts |
| Nocturne | 8 à 8,7 morts (4 PV) | 4 → 5 PV | 6 morts |
| Striker | 9,8 morts, boss en 35 s | 5 → 6 PV | 7,2 morts |

**Non modifié, et pourquoi :**
- **Kael** : l'écart théorique (2 fois les dégâts du Blaster) **ne se confirme pas en jeu** : au contact il encaisse plus, et finit au niveau de Luma (5 morts contre 4,4). Il reste le meilleur personnage de mêlée, sans dépasser les autres.
- **Fusil à dispersion** : plus lent (15,3 s), mais son point fort est la très courte portée, que le robot exploite mal.
- **Vagues 11-20** : les armes de groupe (Railgun, charge, onde, mines, disque) y meurent 2 fois moins que les armes à cible unique (Givre 17 morts, Blaster 14,7). C'est l'effet attendu de vagues plus denses ; à revoir avec les reliques et compétences, que le robot n'utilise pas.
- **Boss en mêlée** : 25 à 33 s contre 13 à 21 s à distance ; limite connue du robot au corps à corps.

## Mesures finales
`vague` : durée moyenne d'une vague sans boss · `boss` : combat de boss · `PV` : PV perdus par vague · `morts` : sur la tranche de vagues · `élim.` : temps moyen sous les coups avant la mort d'un ennemi.

```
                      ---------- vagues 1-10 (5 graines) ----------   ------- vagues 11-20 (3 graines) -------
perso     arme        vague  boss   PV     morts  élim.               vague  boss   PV     morts  élim.
luma      blaster     12.4   15.2   5.16    4.4   1.19                 26.2    8.9   21.3  14.67   5.96
pixel     blaster     13.7     16   6.16    5.6   1.94                 25.4    8.5  19.33  11.67   5.25
bastion   blaster     14.4   16.6   7.04      4   2.78                 25.1    8.9  20.93  13.33   6.24
volt      blaster       13     15   5.72    4.8   1.81                 27.6      9  23.63  16.67   6.74
nova      blaster     12.2     14   5.02    3.8   1.48                 24.2    8.5   20.6  13.67   6.03
nocturne  blaster     13.8     17   6.34      6   2.18                 28.3      9   25.5     19   7.29
spectre   blaster     13.7   16.8   6.26    5.2      2                 28.1    9.2  22.63  15.33   7.06
striker   blaster     13.3   32.9  10.42    7.2   1.08                 19.9     21  19.47  14.33   1.62
kael      blaster     12.9   25.5   8.04      5   0.72                 16.7   17.1   18.9   8.33   1.21
ossian    blaster     13.4   31.2   9.62    7.2   0.87                 19.3   23.4  21.67     14   2.06
luma      smg         14.1   15.8   6.24    5.4   2.57                 24.6    8.1  19.87     14   4.75
luma      revolver    13.5     17   7.14    5.8   1.57                 26.4    8.1   21.8  15.67   5.31
luma      shotgun     15.3     16   7.36      6   1.79                 29.4    8.5  24.37  15.67   4.89
luma      laser       11.2   14.2   4.42      3   1.18                 19.5    9.2  15.07   7.33   3.49
luma      railgun     11.8   14.2    5.3    3.8   0.53                 18.4    7.6  13.83   6.67      2
luma      rocket      13.8   19.6   7.58    5.8   1.29                 23.2    9.4  18.23  10.67   3.41
luma      frost       13.5   17.3    5.5    5.4   1.86                 28.2    8.6  20.83     17      6
luma      voltarc     12.7   21.4   6.44    5.8   1.88                 22.2     11     17  11.67   5.59
luma      disc        13.3     16   6.68    5.6   1.34                 19.9    7.9  16.27   8.33   3.49
luma      mines       13.5   15.2   6.58    5.4   1.16                 20.5    8.3  14.23   8.33   1.76
luma      charge      12.3   14.1   5.38    4.4   0.39                 18.7    8.7   13.6      7   2.35
luma      quake       12.9   18.6   4.56    3.8   1.14                 20.4   10.1  12.63      9   3.09
luma      prism       13.5   13.1   5.28    4.6   1.94                 23.8    7.5  18.47  11.67   5.36
luma      mortar      14.8   18.6    7.4    6.6   1.26                 22.1    8.8  16.93      9   2.46
```

Garde-fou permanent : `tests/equilibrage.test.js` (chaque personnage et chaque arme finit les vagues 1 à 10, banc reproductible).

## Phase finale (01/12/2026)
- **Aucun réglage validé n'a été modifié** (personnages, armes, mondes) : aucun problème nouveau n'a été démontré.
- Boss exclusifs de l'Aventure (hors BATTLE, jamais tirés au sort) : Élagueuse 1 500 PV, Compilateur 1 900 PV, Fork 2 600 PV (Mac : 1 100). Progression voulue d'un chapitre à l'autre ; chaque attaque est annoncée (onde à sauter, bande haute ou basse libre, colonnes avec trous). **Non mesurés au banc** (le robot ne joue pas l'Aventure) : à vérifier en jeu réel.
- Missions : terminal 20 s dans la zone, antennes 4 s chacune, coulée 75 s (le front de lave avance à environ 35 unités/s, un joueur court à plus de 200), renforts plafonnés (4 à 6 ennemis à la fois).
- Coop : l'allié a ses propres statistiques (personnage, améliorations) ; les ennemis visent le joueur vivant le plus proche ; aucun multiplicateur de difficulté à deux pour l'instant (à régler après un essai réel à deux).

## 4.1 — Banquise rééquilibrée (01/12/2026)
Constat (banc, 2 graines, vagues 21-30) : vagues de 52 s en moyenne au Blaster contre 40 s au Volcan, 30 à 40 morts du robot contre 17-20.
Réglages : Givrelin 30 → 25 PV, Ours de gel 140 → 105, Éclat flottant 26 → 22, Lancier 50 → 40 ; Roi des Givrelins 760 → 650, Grand Ours blanc 1 250 → 1 050 ; Titan du givre 2 300 → 2 000.
Résultat : vagues de 37-45 s au Blaster (comme le Volcan), morts −20 à −45 % selon le personnage ; armes de groupe −5 à −20 % de durée. Le défi reste (les vagues 21-30 restent plus longues que 11-20 pour la plupart des armes lentes). Nouveaux : Onde de givre et Puits gravitationnel (compétences, non mesurées au banc : le robot n'en utilise pas).

## 4.2 — vérification des 15 armes (01/12/2026)
Banc, 2 graines, Luma. Vagues 1-10 : toutes entre 10,9 et 15 s par vague, 3,5 à 7,5 morts du robot : équilibré.
Vagues 31-40 : Railgun et Semeur de mines les plus efficaces (42-44 s), Blaster 87 s, Rayon prisme lent sur les vagues (82 s) mais le meilleur contre les boss (28 s, arme mono-cible voulue). Seul écart non justifié par la conception : Canon à givre (96 s, 79 morts).
Réglage : Canon à givre 9 → 10 dégâts. Après : 39 s en 21-30 (Blaster 40 s) et 90 s en 31-40 (Blaster 87 s). Aucune autre arme modifiée.
