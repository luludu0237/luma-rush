# Lot 3 — Paliers des vagues 10 à 90 (BATTLE)

## Ce que disaient les documents
- `PLAN-4.8.md`, Lot 3 : compléter `WAVE_EVENTS` (10, 20, 30, 40, 60, 70, 80, 90) avec un comportement par palier — « épreuve, mini-boss,
  météo d'arène, élites, survie chronométrée, nouvelles capacités, arène dangereuse, épreuve finale » — synchronisé en coop par l'hôte.
- Ce qui n'était **pas** décidé, et que j'ai choisi (à valider) : l'association palier ↔ comportement (j'ai suivi l'ordre de la liste),
  les chiffres, et la cohabitation avec le boss de monde (ces vagues sont déjà des combats de boss : le boss reste, le palier s'y ajoute).

## Règles retenues
| Vague | Palier | Effet | Récompense / risque |
|---|---|---|---|
| 10 | Épreuve du gardien | rien de plus difficile | sans être touché : bonus de vague parfaite ×2 |
| 20 | Renfort | un mini-boss du monde accompagne le boss | — |
| 30 | Pluie d'étoiles (météo) | colonnes d'énergie annoncées toutes les 4,5 s | — |
| 40 | Garde d'élite | deux élites du monde (au sol, PV ×3) | — |
| 50 | *Le Néant s'éveille* | inchangé | — |
| 60 | Contre la montre (survie chronométrée) | 90 s affichées (30 s, 10 s) | boss vaincu à temps : +600 pièces ; dépassé : **aucune** pénalité |
| 70 | Boss éveillé (nouvelles capacités) | le boss attaque 20 % plus souvent | — |
| 80 | Arène dangereuse | colonnes toutes les 2,5 s | — |
| 90 | Épreuve finale | boss PV ×1,2 et cadence ×1,1, deux élites, colonnes toutes les 4 s | sans être touché : bonus ×2 |
| 100 | *Le Roi du Néant* | inchangé | — |

- **Pas de blocage artificiel** : aucune condition à remplir pour passer ; les chronos ne punissent pas ; les colonnes sont celles de la
  règle « Sol instable » (annoncées, toujours évitables).
- **Personnages et armes** : rien de spécifique à un personnage ; les escortes sont des ennemis au sol (atteignables au corps à corps).
- **Sauvegardes** : aucune donnée nouvelle ; une partie reprise à un palier le rejoue normalement.
- **Coop** : tout est décidé par l'hôte (ennemis, colonnes, annonces passent par l'état déjà envoyé à l'ami).
- **Mondes sans escorte possible** (aucun monde, ou monde sans mini-boss) : l'escorte est simplement omise.

## Tests (`tests/paliers.test.js`, 8 tests)
Annonce et boss de monde conservé aux 8 paliers ; escortes 20 / 40 / 90 ; colonnes 30 < 80, aucune à 10 ; PV et cadence 70 / 90 ;
chrono 60 (bonus seulement à temps, jamais d'enragement) ; bonus parfait ×2 à 10 et 90 ; état coop ; partie robot de 6 à 40 et de 56 à 90
sans vague non finie. `tests/volcan.test.js` : le test du Colosse retire l'escorte du palier 20 (il teste le boss seul).
