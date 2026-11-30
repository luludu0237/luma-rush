# Mode AVENTURE — document de conception à valider

**Rien n'est codé.** Les durées, la difficulté et l'analyse du ressenti sont des **prévisions de conception**, pas des tests : le mode n'existe pas.

## 1. Univers et histoire
Les failles qui coupent la ville néon ne sont pas des accidents : chacune est un morceau de mémoire arraché à la ville. Les coursiers de lumière livraient ces souvenirs. Une nuit, les livraisons cessent et les quartiers commencent à oublier leur propre nom. Luma reçoit un colis sans destinataire, marqué à son nom.

**Fil rouge** : qui a envoyé le colis ? Réponse au chapitre 3 : Luma, depuis une course perdue. Le Néant est fait de tout ce que Luma a abandonné.

## 2. Personnages
| Rôle | Nom | Fonction |
|---|---|---|
| Héros | Luma (ou le personnage choisi) | Le dialogue s'adapte au nom du joueur |
| Mentor | Kael | Apprend l'épée ; cache qu'il a déjà échoué à cette mission |
| Alliée | Pixel | Vieux robot, carte et humour, points de sauvegarde |
| Ambigu | Nocturne | Aide ou piège selon les choix d'exploration |
| Antagonistes | Sentinelle Oméga, Roi-Os, Le Néant | Les trois boss principaux (dessins et attaques déjà dans le jeu, à enrichir) |

## 3. Les trois chapitres
| | 1. La piste qui oublie | 2. Les cryptes sous le néon | 3. L'envers de la faille |
|---|---|---|---|
| Décor | Ville néon | Forêt et cryptes | Galaxie inversée |
| Nouveauté | Épée, esquive | Mur à saut, nouvelles armes | Gravité qui bascule |
| Niveaux | 4 + boss | 5 + boss | 5 + boss en 2 formes |
| Boss | Sentinelle Oméga : elle protège la ville contre les souvenirs | Roi-Os : roi qui refuse d'être oublié | Le Néant : reflet qui copie vos habitudes |
| Cliffhanger | Le colis contient la voix de Luma | Kael reconnaît le Néant et part seul | Fin, puis épilogue secret si tout est trouvé |

**Boss en phases** (chacun à 3 phases, annonce d'au moins 0,65 s, triangle rouge) :
- Oméga : tirs en rafale ; rayon à sauter ou glisser ; drones à renvoyer d'un coup d'épée.
- Roi-Os : os en cloche à parer ; coup au sol ; invocations, qu'il faut abattre pour briser son bouclier.
- Néant : reprend vos deux actions les plus utilisées ; forme 2 : arène qui rétrécit, la parade devient la clé.

## 4. Dialogues (exemples FR / EN)
| Qui | Français | English |
|---|---|---|
| Pixel | « Un colis sans adresse ? Mauvais signe. J’adore. » | "A parcel with no address? Bad sign. I love it." |
| Kael | « L’épée ne sert pas à frapper fort. Elle sert à choisir le moment. » | "The blade isn't about hitting hard. It's about choosing when." |
| Oméga | « Souvenir non autorisé. Effacement. » | "Unauthorized memory. Erasing." |
| Roi-Os | « Vous avez bâti vos lumières sur mon nom. » | "You built your lights on top of my name." |
| Néant | « Je suis chaque fois où tu as arrêté de courir. » | "I am every time you stopped running." |
| Luma | « Alors cette fois, je finis la course. » | "Then this time, I finish the run." |

Règles : 3 répliques maximum d'affilée, texte passable d'un toucher, jamais de dialogue répété après un échec. Toutes les chaînes dans un fichier par langue. **Le reste du jeu n'est pas encore traduit** : le réglage FR/EN pour tout le jeu est un chantier à part, à faire avant l'aventure.

## 5. Combat à l'épée
- **Combo** de 3 coups (le 3e plus large) ; réutilise la mêlée actuelle.
- **Parade** : appuyer juste avant l'impact (fenêtre de 0,18 s, 0,25 s en Histoire) renvoie les projectiles violets. Les dangers rouges ne se parent pas, ils s'esquivent.
- **Coup chargé** : maintenir 0,6 s ; brise les boucliers et les murs fissurés.
- **Attaque plongeante** : **non incluse** (votre décision) ; à rediscuter.
- Commandes tactiles : aucune nouvelle touche. Parade = bouton d'attaque au bon moment ; charge = maintien.

## 6. Armes et équipement
| Arme | Obtention | Particularité |
|---|---|---|
| Lame de lumière | Départ | Équilibrée |
| Sabre de braise | Chapitre 1 | Brûlure sur le 3e coup |
| Glaive de givre | Secret du chapitre 2 | Ralentit, portée longue |
| Dagues jumelles | Chapitre 2 | Rapides, parade plus généreuse |
| Éclat du Néant | Fin, 100 % | Cosmétique et style, pas plus de dégâts |

**Inventaire** : 1 arme, 2 reliques (celles du jeu), 1 charme d'aventure. Choisi avant chaque niveau et à chaque checkpoint. Les armes d'aventure ne s'utilisent pas dans les modes classés.

## 7. Progression, checkpoints et sauvegarde
- Carte du monde en nœuds, pourcentage par chapitre.
- Checkpoint toutes les 60 à 90 s et juste avant chaque boss ; reprise en moins de 3 s ; phases de boss acquises conservées en mode Histoire.
- Sauvegarde dans un champ neuf `adventure`, sans toucher aux champs existants ; le coffre actuel le préserve.

## 8. Récompenses
| Moment | Récompense |
|---|---|
| Niveau terminé | Éclats (doublés par rapport à un temps équivalent en BATTLE, **à la première réussite seulement**, pour éviter la répétition abusive) |
| Boss | Arme ou skin exclusif, titre |
| Secrets | Reliques, pages d'histoire, skins |
| 100 % | Éclat du Néant, épilogue |

Aucun paiement réel. Aucun objet obligatoire pour avancer.

## 9. Secrets et zones cachées
3 par chapitre : un mur fissuré (coup chargé), un chemin en hauteur (maîtrise du saut), un secret d'observation (indice dans un dialogue). La carte indique le **nombre** trouvé, pas l'emplacement ; après le chapitre terminé, un indice s'affiche.

## 10. Difficulté
| Mode | Dégâts reçus | Parade | Aide |
|---|---|---|---|
| Histoire | −40 % | 0,25 s | Après 3 échecs, proposition d'un bouclier |
| Normal | 100 % | 0,18 s | Conseil après 3 échecs |
| Expert (débloqué après la fin) | +30 % | 0,14 s | Aucune |

## 11. Durée visée
Première partie : 25 à 35 min par chapitre, soit 1 h 15 à 1 h 45. 100 % : 2 h 30 à 3 h. À mesurer avec de vrais joueurs.

## 12. Analyse de l'expérience (simulation de conception)
| Risque | Pourquoi | Amélioration prévue |
|---|---|---|
| Ennui au chapitre 1 | Tutoriel trop long | Apprendre en combattant ; jamais 2 panneaux d'affilée |
| Temps morts | Dialogues et marches | Dialogues pendant la course ; trajets de 15 s maximum |
| Mur de difficulté au Roi-Os | Nouveau : parade obligatoire | Salle d'entraînement juste avant, première phase tolérante |
| Incompréhension parable / non parable | Deux types de danger | Violet = parable, rouge = esquive, plus une forme différente et un son propre |
| Frustration après un échec | Reprise lointaine | Checkpoint avant boss, reprise immédiate |
| Abandon après le chapitre 2 | Même boucle | Gravité inversée et départ de Kael au début du chapitre 3 |
| Secrets introuvables | Aucun repère | Compteur par chapitre et indices après la fin |

**Ce qui donne envie de continuer** : un mystère court et personnel, une nouveauté jouable par chapitre, une récompense visible après chaque boss.

## 13. Réalisation proposée, une fois validé
1. Socle : réglage FR/EN, carte, checkpoints, épée et parade, **1 niveau témoin** à essayer.
2. Chapitre 1 complet, puis retours de joueurs.
3. Chapitres 2 et 3.

**Taille** : c'est le plus gros chantier de la mise à jour, supérieur à tout ce qui précède. Graphismes dessinés par le code, comme le reste du jeu.

## Décisions à prendre
1. Valider ou modifier l'histoire.
2. Valider la parade sans nouveau bouton.
3. Valider le périmètre de l'étape 1.
