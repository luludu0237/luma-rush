# LUMA RUSH 4.0 — analyse et plan (validé le 30/11/2026)

## 0. Décisions validées (elles priment sur le reste de ce document)
- **Boss :** boss principaux aux vagues 10, 20, 30, 40, monde suivant après chacun. Anciens boss aux vagues 5, 15, 25, 35 en mini-boss **moins puissants**.
- **Mondes :** Forêt 1–10, Volcan 11–20, Glace 21–30, Manoir 31–40. La Forêt est le prototype à valider avant les autres. Abysses et Cité-Horloge **reportés**.
- **Héros :** toujours le personnage du joueur auteur, nom provisoire **Luckenson**. Cigarette électronique retirée, marques fictives, photos originales jamais intégrées.
- **Bureau :** écran, clavier, souris et environnement. *Aucune souris n'apparaît sur les photos (pavé tactile seulement) : à confirmer.*
- **E-mails : supprimés entièrement** (remplace la section 5). Compte = nom d'utilisateur + mot de passe, sans aucun envoi.
- **Classement général :** ajoute le personnage utilisé et l'accès au profil.

### Comptes sans e-mail — à concevoir et vérifier au lot 7
- Le service d'authentification actuel identifie un compte par e-mail ou téléphone. Piste : un identifiant interne dérivé du nom, jamais affiché et jamais utilisé pour un envoi, confirmation désactivée. Autre piste : fonction serveur dédiée. **À vérifier sur le serveur local avant de choisir.**
- Mots de passe hachés par le serveur, jamais enregistrés par le jeu ; limitation des essais répétés.
- Récupération sans e-mail : **codes de secours** affichés une seule fois, hachés côté serveur, à usage unique. Sans mot de passe **ni** code : compte irrécupérable depuis le jeu (la progression locale de l'appareil reste).
- Tout réglage du vrai projet en ligne demandera ton accord.

Base : branche `maj-grande-update`, commit `5728ae3` (corrections 3.6 conservées). **Rien de ce plan n'est codé.**

## 0 bis. Décisions du 30/11 (après essai de la Forêt) — elles priment aussi
- **Héros et bureau validés définitivement** : visage, locks, tenue et bureau ne changent plus (pavé tactile, aucune souris). Un test verrouille chaque pixel (`tests/mobile.test.js`).
- Combats de boss en arène fermée : validés, inchangés. Grande carte libre conservée.
- **Autres mondes : pas commencés** tant que leur lot n'est pas lancé.
- **Boss de l'Aventure indépendants de ceux du Battle** (remplace « boss du monde en version narrative » de la section 3) : boss exclusifs, non réutilisés en Battle.
  - **Le Mac** de la cinématique devient un boss géant (bugs, glitches, fenêtres et code projetés, virus, erreurs système, clavier, écran). Marques fictives, aucun logo réel.
  - **Le chat** du joueur devient un boss à plusieurs phases (griffures, bonds, coups de patte, surprises), avec animations, musique et sons propres. **Aperçu à valider avant intégration.**
  - Ce sont les deux seuls éléments de la cinématique transformés en boss. D'autres boss originaux sont à inventer.

### Le chat — analyse des 4 photos (elles ne sont pas ajoutées au projet)
- Chat **roux tigré**, poil court et dense ; rayures orange foncé sur les pattes, les flancs et la queue ; « M » sur le front.
- **Tête très ronde, joues larges**, cou épais, corps massif et trapu, grosses pattes.
- **Yeux ambre-or** à grandes pupilles ; **regard mi-clos, boudeur** : c'est son trait le plus reconnaissable.
- Truffe rose brique, **longues moustaches blanches**, oreilles à intérieur rose avec une petite pointe de poils.
- Menton et bout des pattes plus clairs, coussinets roses, **queue épaisse et touffue** à anneaux.
- Attitudes à animer : patte tendue vers l'objectif, patte devant la bouche, couché en boule.
- **Nom : ROOKY** (donné le 30/11). Il s'agit du chat ; aucun rapport avec les fichiers du projet ROOKY IA, qui restent intouchables.

## Charte « Encore une partie » — à respecter dans chaque lot (Battle et Aventure)
1. **Toujours un objectif proche :** à chaque écran de fin, montrer ce qui a progressé et ce qui est presque atteint (record, déblocage, succès).
2. **Chaque partie différente :** choix de bonus entre les vagues, événements, ennemis rares, compositions variées ; chaque monde ajoute au moins un événement surprise.
3. **Impact lisible :** chaque coup, élimination, esquive réussie et palier a un retour visuel et sonore, sans gêner la lecture ni provoquer de clignotements agressifs.
4. **Constructions variées :** une nouvelle arme, compétence ou relique doit changer la façon de jouer, pas seulement un chiffre.
5. **Découvertes :** chaque monde et chapitre cache un secret ou une récompense d'exploration ; chaque boss a une récompense propre.
6. **Objectifs à trois horizons :** la partie en cours, la séance, le long terme.
7. **Défaite utile :** les gains sont gardés, la cause de la défaite est compréhensible, relancer prend un seul geste.
8. **Interdits :** achat ou publicité obligatoire, pénalité d'absence (série perdue, récompense qui expire faute de connexion), urgence artificielle, tirage payant, notifications insistantes.
- **Déjà en place, à réutiliser :** personnages, armes, compétences, reliques, succès, missions et défis, bonus entre vagues, séries, vagues parfaites, paliers, ennemis et boss rares, salle cachée.
- **À faire (lot dédié, avant les finitions) :** audit de ces systèmes avec la charte (dont vérifier que les défis quotidiens et hebdomadaires ne pénalisent jamais une absence), écran de fin « presque atteint », événements surprises en Battle, récompenses d'exploration.

## 1. Architecture actuelle et conséquences

| Constat (mesuré) | Conséquence pour la 4.0 |
|---|---|
| JavaScript sans dépendance, environ 8 300 lignes dans `js/` ; `ui.js` 1 264, `data.js` 992, `battle.js` 886 | Ne pas empiler 4 mondes dans ces fichiers : un fichier par monde, avec un registre commun |
| **Aucune caméra** : l'arène fait la largeur de l'écran | « Nouveaux chemins et zones » et l'Aventure demandent une caméra et un format de niveau : à construire une fois pour les deux modes |
| Images : 92 Ko (squelette, chauve-souris, 1 personnage, 2 planches d'objets). Le reste est dessiné par le code | Nouveaux décors, ennemis et boss à dessiner |
| 8 ennemis, 6 boss ; boss toutes les 5 vagues, tirés au sort ; certains débloquent des personnages | Les boss existants doivent rester atteignables |
| Le joueur n'a pas de système d'effets (gel, poison…) ; peu de PV (environ 5) | Nouveau système d'effets, dégâts dans la durée très dosés |
| Sons et musiques générés par le code (WebAudio) | Musiques et bruitages originaux possibles sans fichier ni licence |
| Sauvegarde neuve de 1,6 Ko ; limite serveur 200 Ko | Le champ `adventure` tient largement. Il faut l'inclure dans la synchronisation et la comparaison de progression |
| Classement amis : tickets et bornes de vraisemblance côté serveur | Bonne base pour le classement général, insuffisante seule |
| E-mails : liens expirés déjà signalés (`lien_expire`) | Il manque surtout le fournisseur d'envoi et la configuration en ligne |

**Nouveaux modules :** caméra et niveaux · effets · registre des mondes (`js/worlds/<monde>.js` : terrain, pièges, ennemis, boss, décor, musique) · cinématiques · aventure. Chaque nouveau fichier doit entrer dans le cache hors ligne (`sw.js`) ; un test le vérifiera.

## 2. Mondes du BATTLE

Découpage : **vagues 1–10, 11–20, 21–30, 31–40**, avec le boss du monde en vague 10, 20, 30, 40. La map changera donc à la vague 11, 21… (aujourd'hui : à la vague 10).

| Vagues | Monde | Terrain et pièges | Ennemis propres (4) | Effets | Boss (3 phases) |
|---|---|---|---|---|---|
| 1–10 | Forêt des Murmures | Troncs, branches, champignons rebondissants, ronces, spores | Ronceux, Sporeur, Loup-mousse, Guêpe-épine | Poison, enracinement | **Gardien des racines** : racines au sol · cage et invocations · cœur exposé |
| 11–20 | Caldeira | Rochers, plateformes qui s'effondrent, geysers, coulées | Braisard, Salamandre, Obsidien, Cendre volante | Brûlure | **Colosse de lave** : poings · marée montante · armure brisée |
| 21–30 | Banquise du Titan | Sol glissant, stalactites, ponts fragiles, blizzard | Givrelin, Ours de gel, Éclat flottant, Lancier de glace | Gel, ralentissement | **Titan du givre** : souffle · pluie de stalactites · arène gelée |
| 31–40 | Manoir des Ombres | Étages, chandeliers qui tombent, planchers piégés, fantômes de passage | Spectre-valet, Armure hantée, Gargouille, Chandelier vivant | Malédiction, obscurité, perturbation | **Roi des ombres** : doubles · extinction · trône brisé |
| 41–50 *(proposé)* | Abysses englouties | Eau (gravité réduite), courants, coraux | 4 à concevoir | Étourdissement par courant | Léviathan abyssal |
| 51–60 *(proposé)* | Cité-Horloge | Engrenages, plateformes mobiles, pistons | 4 à concevoir | Temps ralenti | L'Horloger |

**Limite à accepter :** les vagues sont infinies, pas les maps dessinées. Après le dernier monde, je propose de reboucler en mode renforcé, clairement annoncé, jusqu'à l'ajout de nouveaux mondes.

**Contenu existant (rien n'est supprimé) :** les 6 boss actuels passent aux vagues 5, 15, 25, 35… (déblocages et succès conservés). Les ennemis actuels restent en RUN et dans la ville néon de l'Aventure. Les 5 arènes 3.6 deviennent les décors de cette ville.

**Style graphique :** pixel art et dessins écrits dans le code, sans téléchargement ni licence. Je ne promets pas la qualité d'un illustrateur : **la Forêt sert de prototype à valider** avant de produire les autres mondes.

### Équilibrage des effets (valeurs de départ, à régler en jouant)
| Effet | Proposition | Parade du joueur |
|---|---|---|
| Gel | Immobilisation 2 s, attaque annoncée, puis 8 s d'immunité | Les compétences restent utilisables |
| Ralentissement | −35 % pendant 2,5 s | Le dash fonctionne |
| Brûlure | −1 PV après 2 s | Un dash l'éteint |
| Poison | −1 PV après 3 s et −15 % de vitesse | Un soin le retire |
| Enracinement | Marche bloquée 1,2 s | Saut et attaque possibles |
| Malédiction | Pas de soin et dégâts −25 % pendant 5 s | Éliminer le lanceur |
| Obscurité | Champ de vision réduit 4 s, yeux ennemis visibles | Option d'intensité réduite |
| Perturbation | Commandes lourdes et glissantes 3 s, **sans inversion** (trop frustrante au tactile) | — |

Règles : un seul effet de contrôle à la fois ; la brûlure et le poison n'enlèvent jamais le dernier PV ; icône et durée toujours affichées ; aucun clignotement agressif.

## 3. Mode AVENTURE

Remplace l'histoire de `CONCEPTION-AVENTURE.md` (jamais validée).

**Titre de travail : « Le Dernier Commit ».** Tu codes Luma Rush la nuit. En appuyant sur Entrée, tu exécutes une ligne que tu n'as jamais écrite : `ouvrirLaFaille()`. Tu te réveilles dans ta ville néon. Luma, le héros que tu as codé, est vivant, vexé par tes bugs, et devient ton guide.
**Mystère :** qui a écrit la ligne ? **Antagoniste :** Le Néant, né de tout le code supprimé (idées abandonnées, personnages effacés). Il veut sortir par ton ordinateur. Pour rentrer, il faut récupérer 4 fragments du programme, un par monde.
**Alliés :** Luma (humour), Pixel (vieux robot, mémoire du projet), Kael (a déjà essayé de rentrer, et le cache), Nocturne (aide ou piège).
**Fin « À suivre… » :** de retour au bureau, l'écran affiche un commit signé de ton nom, **daté de demain** : « ne le laisse pas rentrer ». Derrière toi, la faille se rouvre.

| Partie | Contenu |
|---|---|
| Prologue | Cinématique du bureau, arrivée, « Mais… je fous quoi ici ? », tutoriel intégré |
| Chapitres 1 à 4 | Forêt, Volcan, Glace, Manoir : 3 niveaux chacun avec missions et rencontres, puis le boss du monde dans sa version narrative |
| Épilogue | Retour au bureau, « À suivre… » |

**Cinématiques :** scènes scriptées dans le moteur (caméra, déplacements, expressions, boîtes de dialogue avec portrait, sous-titres FR/EN, transitions, musique originale), bouton **SKIP**, pause, revoir depuis le menu, respect de « réduire les animations ». **Pas de voix enregistrées.**

**Storyboard du prologue :** ① plan large du bureau, le héros de dos · ② zoom sur l'écran, le code défile · ③ gros plan sur le visage et les lunettes · ④ la touche Entrée · ⑤ bug visuel, l'écran se tord · ⑥ le portail aspire les objets puis le héros · ⑦ noir, réveil dans la ville néon · ⑧ « Mais… je fous quoi ici ? »

**Sauvegarde :** nouveau champ `adventure` (chapitre, niveau, checkpoint, missions, déblocages), sans toucher aux champs existants, synchronisé avec le compte.

## 4. Classements (général et amis)

- Deux onglets ; général paginé (50 par page) avec ta position, pseudo, record et performances, adapté au téléphone.
- Nouvelle migration SQL, développée et testée sur le **serveur local**. L'appliquer au vrai projet demandera ton accord.
- Apparition publique **sur accord explicite du joueur** (désactivée par défaut), filtre de pseudo du serveur, signalement et masquage d'un joueur par toi.
- Anti-triche en couches : tickets et bornes actuels, jalons de progression horodatés par le serveur, limites de fréquence, scores suspects mis en attente, parties reprises exclues.
- **Limite honnête :** le jeu tourne chez le joueur. On bloque les faux records grossiers, pas un tricheur patient et habile.

## 5. Vrais e-mails : ce qu'il faut

| # | Élément | Qui |
|---|---|---|
| 1 | Un **nom de domaine** à toi, avec accès à ses réglages DNS (payant) | Toi |
| 2 | Un compte chez un service d'envoi (par exemple Resend ou Brevo) et la vérification du domaine | Toi |
| 3 | Enregistrements DNS fournis par le service (SPF, DKIM) et DMARC | Toi, guidé |
| 4 | Serveur SMTP, port, identifiant et clé, **saisis par toi dans Supabase**. Jamais dans le chat ni dans le code | Toi |
| 5 | Adresse et nom d'expéditeur sur ce domaine | Toi |
| 6 | Supabase : confirmation activée, adresse du site, adresses de redirection, durée des liens (1 h proposée), limites d'envoi | Toi, guidé |
| 7 | Migration des comptes appliquée au vrai projet | Avec ton accord |
| 8 | Test réel vers 2 adresses extérieures à l'équipe : **seule la réception prouve l'envoi** | Ensemble |

De mon côté : modèles FR/EN prêts à coller, messages d'erreur (lien expiré ou déjà utilisé, trop de demandes, envoi refusé), procédure, contrôle des enregistrements DNS une fois le domaine connu. Le jeu **ne peut pas lire** ta configuration SMTP.

Sans SMTP personnalisé, Supabase n'envoie qu'aux membres de l'équipe, avec une limite très basse. Resend exige un domaine vérifié pour écrire à d'autres destinataires ; une adresse gratuite (Gmail…) ne peut pas être authentifiée chez Brevo. Les limites des offres sont à revérifier au moment de choisir.
Sources : [Supabase SMTP](https://supabase.com/docs/guides/auth/auth-smtp) · [Resend, domaines](https://resend.com/docs/dashboard/domains) · [Brevo, expéditeurs et domaines](https://developers.brevo.com/docs/getting-started-with-senders-and-domains)

## 6. Références visuelles

**Tes photos suffisent pour commencer** (face et profil pour le personnage, 4 vues pour le bureau).
- **Personnage :** locks courtes, lunettes à monture transparente, boucles d'oreilles, veste à capuche noire zippée, col montant noir, ceinture noire à œillets, pantalon blanc.
- **Bureau :** bureau noir, grand tapis, ordinateur portable au clavier gris, câble blanc, boîte-échiquier, gourde noire à bouchon bois, lunettes, chaise, bac gris, radiateur, mur clair, parquet.
- **Vidéo du bureau :** non reçue et non nécessaire. Je ne peux pas visionner une vidéo comme toi ; des photos conviennent mieux.
- **Facultatif :** une photo de toi assis au bureau, vu de dos, pour le premier plan de la cinématique.

Choix proposés :
- **retirer la cigarette électronique** du bureau en jeu (public possiblement jeune) ;
- remplacer les **marques** (tapis, gourde, ordinateur) par des logos inventés ;
- afficher à l'écran un **code stylisé** de Luma Rush, pas tes vrais documents ;
- les **photos originales** ne sont ni ajoutées au projet ni publiées : seul le pixel art le sera. Après publication, tous les joueurs verront ce personnage.

## 7. Plan de réalisation

Chaque lot : version jouable en local, tests automatiques, essai dans Chrome (ordinateur et mobile), FR/EN, non-régression, commit local. Aucun push ni déploiement.

| Lot | Contenu | Ta validation |
|---|---|---|
| 1. Fondations | Caméra, format de niveau, registre des mondes, système d'effets ; le jeu actuel reste identique | — |
| 2. Prototype Forêt | Map complète, 4 ennemis, effets, Gardien des racines, musique ; **croquis pixel art du héros et du bureau** | **Style et difficulté** |
| 3. Volcan, Glace, Manoir | Un monde à la fois | Après chacun |
| 4. Mondes 41–60 | Abysses et Cité-Horloge | Concept d'abord |
| 5. Cinématiques et prologue | Moteur de scènes, SKIP, bureau, héros, dialogues | **Prologue** |
| 6. Aventure | Chapitres 1 à 4, missions, récompenses, épilogue | Après le chapitre 1 |
| 7. Comptes sans e-mail | Nom + mot de passe, codes de secours, suppression de tout parcours e-mail | Avant toute application en ligne |
| 8. Classements | Général et amis, SQL, interface, profil, anti-triche, tests sur serveur local | Avant toute application en ligne |
| 9. Finitions | Équilibrage, performances, traductions, formats, campagne complète | Essai final sur ton téléphone |

**Ampleur :** c'est nettement plus gros que toutes les mises à jour précédentes (environ 16 à 24 ennemis, 6 boss, 6 mondes, 12 niveaux d'aventure). Cela demandera **plusieurs sessions** et ne sera pas fini en une fois. Le classement peut passer avant l'Aventure si c'est ta priorité.
**Repli si c'est trop long :** livrer d'abord les mondes 1 à 4 avec le prologue et le chapitre 1.

**Performances :** objectif 60 images par seconde, décors pré-dessinés, particules limitées. La mesure sur un vrai téléphone dépendra de tes essais.
**Modèle conseillé :** Opus pour les lots 7 et 8 (comptes, migrations, droits, anti-triche) ; Sonnet pour le reste.

## 8. Décisions attendues

| # | Question | Ma recommandation |
|---|---|---|
| 1 | Découpage 1–10 / 11–20…, anciens boss aux vagues 5, 15… | Oui |
| 2 | Dans l'Aventure, le héros est-il toujours ton avatar ? Quel nom dans l'histoire ? | Toujours ton avatar ; donne-moi le nom |
| 3 | Cigarette électronique et marques retirées | Oui |
| 4 | Pixel art écrit dans le code, jugé sur la Forêt | Oui |
| 5 | Mondes 41–60 dans cette version ou plus tard | Plus tard : finir d'abord les 4 premiers et l'Aventure |
| 6 | Classement général : compte confirmé obligatoire, ou invités acceptés ? | Compte confirmé (moins de faux records), mais il dépend des e-mails |
| 7 | As-tu un nom de domaine, ou veux-tu en acheter un ? | Nécessaire seulement au lot 8 (et avant d'ouvrir les comptes) |

## Avancement
- **Lot 1 (fondations) : fait.** `js/camera.js`, `js/status.js`, `js/worlds.js`, format de niveau dans `js/maps.js`, ouverture « metteur en scène » dans `js/battle.js`. Tests : `tests/fondations.test.js` avec le monde fictif `tests/monde-essai.js`.
- **Lot 2 (Forêt) : fait, aperçu à valider.** `js/pixel.js`, `js/worlds/foret.js`, `js/worlds/foret-art.js` ; calendrier des boss appliqué (anciens boss à 5/15/25/35 : PV ×0,55, cadence ×0,8, dégâts réduits). Vagues 20/30/40 : anciens boss complets tant que les mondes n'existent pas.
- Héros et bureau : `js/art/hero.js`, `js/art/bureau.js` (aperçus, non chargés par le jeu). Chaussures inventées (absentes des photos).
- Lot 2 validé le 30/11.
- **Lot 2 bis (retours) : fait.** Caméra orientée vers la menace, visée assistée et joystick flottant (réglables), boutons agrandis et arc en portrait, flèches (`js/battle-hud.js`), icônes d'effets avec jauge et secondes, dard de la Guêpe-épine. Tests : `tests/mobile.test.js`, `tests/mobile-chrome.js`.
- **En cours : essai du joueur sur son téléphone** (partage Wi-Fi temporaire, comptes et classement en ligne désactivés). Le lot 2 bis n'est pas validé avant son retour.
- À examiner avec ses retours : sur 390×844, le bouton de lancement du BATTLE n'est visible qu'après défilement.
- Ensuite, au choix : lot 3 (Volcan, Glace, Manoir), aperçu du chat, ou rejouabilité.
- Pas encore là : sons propres aux mondes, option « réduire l'obscurité » (avec le Manoir), interface du mode Aventure et sa sauvegarde.

## Mission « corrections et simplification » du 30/11 (soir)
- **Connexion : option A validée.** Système de comptes à e-mail 3.6 retiré. Fonctionnement d'origine : ni compte ni mot de passe, transfert par fichier ou code, identité invitée pour le classement entre amis. Le lot « comptes sans e-mail » (nom + mot de passe, codes de secours) est **abandonné**, comme l'envoi d'e-mails : cela remplace les sections 0 (comptes), 4 et 5 sur ces points. Fichiers hors Git archivés dans `backup/comptes-3.6-retires/` ; le code retiré reste dans l'historique Git (avant ce commit).
- **À revoir avant le lot du classement général :** sans comptes, il ne pourrait reposer que sur l'identité invitée (liée à l'appareil, plus facile à multiplier). La décision « compte confirmé » ne tient plus.
- Transfert d'origine simplifié et protégé (`js/transfer.js`) : envoyer / récupérer, comparaison, conflit, copie de secours obligatoire, relecture, annulation.
- Écran de fin en paysage corrigé (`.res-actions`, `.res-extra`).
- Écran de bienvenue : `D.NEWS` + `D.NEWS_ID` (changer NEWS_ID uniquement pour une mise à jour importante ; n'annoncer que ce qui est disponible).
- Tests : `tests/transfert.test.js`, `tests/transfert-chrome.js`, `tests/results-chrome.js`.
- Aventure : non commencée.

## Grande mise à jour (30/11, mission en 22 sections) — état et feuille de route

Règle absolue : tout en local. Aucune publication, aucun push, aucune migration sur la base réelle.

### Fait dans ce premier bloc
- **Quêtes** : 3 bugs reproduits puis corrigés (actions recomptées après reprise d'une partie ; actions comptées après la fin ; calendrier remis au jour 1 après une absence, devenu un cumul de jours de jeu). Les défis du jour et de semaine restent validés après rechargement. Observations non corrigées : le succès « vague 10 » et les records ne tombent qu'à la fin de partie ; objectifs hebdo = quotidiens ×6 ; un changement de jour pendant une partie compte sur l'ancien jeu de défis.
- **Retours et signalements** : écran d'envoi, capture réduite sur l'appareil, confirmation serveur obligatoire, gestion `gestion.html` réservée au propriétaire, notification Telegram facultative. Migration `20261130000000_signalements.sql` **non appliquée** ; étapes dans `supabase/README.md`. Pas encore annoncé dans les Nouveautés (inactif tant que non appliqué).

### Audits
- **Personnages** (calcul théorique, une cible, sans bonus : à confirmer en jeu avant tout réglage) : dégâts/s Kael 115 ; Striker et Ossian 76 ; Nova 68 ; Luma, Pixel 55-56 ; Bastion, Volt, Nocturne, Spectre 50 (le drone de Volt n'est pas compté). Kael a en plus +1 PV : suspect n°1. Nocturne (mythique) n'a que 4 PV. Armes au Blaster = 56 ; Givre 35, Roquettes et Arc 36 (compensés par la zone ou le contrôle), Railgun 70 + perforation.
- **Recommandations** (`js/build.js`) : tiennent déjà compte du personnage, de l'arme, des compétences, des PV et de la vague suivante, sans hasard, gain mesuré (critique compris). Manquent : ennemis réellement rencontrés et cause des dégâts subis, synergies avec les reliques équipées, explication de la faiblesse visée.
- **Reliques** : comparaison, équipement automatique, synergies (7 paires de reliques, 7 personnage-arme) et fiches existent depuis la 3.5. La « refonte » part de là : indication mieux/moins bien dans la liste, synergie d'arme visible, avantages et limites propres à chaque relique (aujourd'hui par type). Ne pas réécrire le calcul.

### Multijoueur coop : ce qu'il faut (rien n'est construit)
- **Existant** : aucun temps réel. Supabase REST + identité invitée (classement entre amis) uniquement. `battle.js` suppose un seul joueur : c'est le gros du travail (plusieurs joueurs, ciblage des ennemis, dégâts, réanimation).
- **Architecture proposée** : liaison directe WebRTC entre les deux appareils, l'hôte simule le combat, l'invité envoie ses commandes et reçoit l'état (~20 fois/s, avec prédiction de son personnage). Supabase ne sert qu'à la salle : code unique, expiration, échange de connexion (quelques requêtes par partie).
- **Pourquoi pas tout par Supabase Realtime** : offre gratuite 200 connexions, 100 messages/s, 2 millions/mois ; à 20 états/s dans chaque sens, le quota mensuel tiendrait en quelques heures de coop.
- **Coûts et limites** : STUN gratuit. Certains réseaux (4G, Wi-Fi d'école) exigent un relais TURN ; Cloudflare annonce 1 000 Go/mois gratuits, puis 0,05 $/Go, avec un compte et une fonction serveur pour des identifiants temporaires. À confirmer avant toute inscription ; aucun compte créé.
- **Testable en local** : deux Chrome indépendants avec un serveur de salle local ; puis deux téléphones sur le même Wi-Fi. Le jeu entre réseaux différents exige la salle en ligne (migration à autoriser).
- **Anti-triche** : l'hôte peut tricher. Les scores coop ne doivent pas entrer dans un classement présenté comme fiable.
- **Reprise** : hôte parti = fin de partie en v1 ; invité déconnecté = spectateur, retour par le même code ; sauvegarde coop non prévue en v1.

### Classements
Le classement mondial sans compte est possible avec l'identité invitée et les mêmes bornes de plausibilité, mais il reste falsifiable : il devra être annoncé comme « non garanti » et modérable. Décision à prendre avant construction.

### Phases suivantes (une par une, testées, commit local)
1. Reliques et recommandations (sur la base existante).
2. Battle jusqu'à 100 : événement vague 50, boss final vague 100 avec cinématique, après 100. Chaque nouveau monde = ennemis + boss + décor réels (la Forêt sert de modèle).
3. Équilibrage mesuré en jeu, puis nouvelles armes.
4. Coop : d'abord un prototype réseau à deux Chrome (salle, code, prêt, positions), puis combat partagé, réanimation, déconnexions.
5. Aventure : aperçu pixel du chat ROOKY à valider, puis premier chapitre complet (bureau, Mac, ROOKY), puis les suivants.
6. Tutoriel, interface, audio, classements, passe mobile sur vrais appareils.

## Mission globale 4.0 (30/11 soir) — plan d'exécution

Référence : bilan du 30/11. Base : `914b5b1` puis le commit des notes. Rien de l'existant n'est refait.
**Constat d'audit :** le jeu a déjà **11 armes** (7 d'origine + 4 de la 3.5 : Givre, Arc voltaïque, Disque, Mortier), 72 reliques sur 5 raretés et 7 effets, 7 synergies de reliques, 7 synergies d'arme, comparaison et équipement automatique. La phase 1 améliore cela, elle ne le réécrit pas.

| Phase | Livrable vérifiable | Dépend de toi |
|---|---|---|
| 1. Reliques et recommandations | Journal de partie réel (dégâts reçus par source, dégâts infligés, temps de combat, esquives, boss) ; conseils de vague qui s'appuient dessus et l'expliquent ; liste des reliques avec mieux / moins bien que l'équipement actuel, synergie déclenchée, rang de valeur | — |
| 2. Nouvelles armes | Armes à mécanique inédite (pas un simple changement de chiffres), sons, apparence, synergies, améliorations | — |
| 3. Équilibrage | Simulateur reproductible (graine fixe) qui mesure DPS, survie, vitesse d'élimination par vague et par build ; corrections seulement sur écart mesuré | — |
| 4. Mondes et boss | Volcan, Glace, Manoir sur le modèle de la Forêt (ennemis, mécaniques, événement, boss), puis la suite jusqu'à 100 ; événements 10 / 25 / 50 / 75 / 100 jouables | — |
| 5. Aventure | Prologue au bureau (héros et bureau validés), chapitre 1 explorable avec missions, dialogues, Mac en boss | **Aperçu de ROOKY à valider avant de l'intégrer** |
| 6. Coop | Prototype réseau réel entre deux Chrome (WebRTC, salle locale), puis combat partagé, réanimation, déconnexions | Coop entre réseaux différents : salle en ligne (migration) et relais TURN (compte) à autoriser |
| 7. Classements | Records par personnage, monde, mode, difficulté, historique ; amis conservés | Classement mondial sans compte : accepter qu'il soit « non garanti » |
| 8. Finitions | Interface, audio des mondes, performances | Essai sur ton iPhone |
| 9. Campagne finale | Toutes les suites, Chrome réel, mobile émulé, coop à deux sessions | — |

**Décisions réservées (rien de définitif sans toi) :** Pack 7 vies (étude seulement) ; deuxième secret (proposition seulement) ; aperçu de ROOKY.
**Honnêteté sur l'ampleur :** ce plan représente plusieurs sessions. Chaque phase est livrée complète et testée avant la suivante ; une phase inachevée est annoncée comme telle.
**Avant toute publication :** les notes, `supabase/` et `gestion.html` sont maintenant dans Git ; ils seraient visibles sur le site public en cas de push. À décider à ce moment-là.

### Avancement de la mission globale
- **Phase 1 (reliques et recommandations) : faite.**
  - Journal de partie (`js/build.js`) : dégâts reçus par source, dégâts infligés, temps de combat, temps en mouvement, esquives, temps réel d'élimination (du premier coup à la mort). Gardé dans le point de reprise.
  - Conseils de vague : défense renforcée après une vague coûteuse (en citant la source réelle), attaque si les ennemis tiennent plus de 2,5 s en moyenne sous les coups (au moins 4 éliminations mesurées), vitesse selon le style mesuré, bonus qui renforce une synergie active. Sans mesure suffisante : conseils du build seul, comme avant.
  - Calibrage corrigé pendant l'essai Chrome : les « dégâts par seconde mesurés » comptaient l'approche des ennemis (11/s mesurés pour 56/s possibles) et auraient toujours conseillé l'attaque. Remplacés par le temps d'élimination.
  - Reliques : repère MIEUX / MOINS BIEN / ÉQUIVALENTE par rapport à l'équipement actuel, rang de valeur dans son type et valeurs par rareté, synergies gagnées ou perdues dans la comparaison.
  - Tests : `tests/conseils.test.js`, `tests/battle-chrome.js` complété (journal réel, reliques comparées, reprise).
- **Phase 2 (armes) : faite.** 11 armes conservées, 4 ajoutées, chacune avec une mécanique absente du jeu :
  - Semeur de mines (rare) : mines au sol qui s'arment en 0,45 s et explosent au passage d'un ennemi ou d'un boss, 4 à la fois (5 avec Bastion).
  - Canon à charge (épique) : maintenir pour charger (la cadence accélère la charge), relâcher pour tirer ; jusqu'à ×4,5 et perforation totale à pleine charge (Luma charge 25 % plus vite).
  - Marteau sismique (épique) : onde au sol qui traverse et étourdit 0,6 s (immobile, sans contact) ; ne touche pas les volants (Volt : +0,3 s).
  - Rayon prisme (légendaire) : chaque coup sur la même cible renforce le suivant jusqu'à ×2 ; autre cible ou pause de 0,6 s = remise à zéro (Pixel : +12 %).
  - Maîtrise des armes en boutique : 3 niveaux (500 / 1 100 / 2 000 éclats), +8 % de dégâts de l'arme par niveau ; champ `wlv` de la sauvegarde, ancien format accepté, niveaux d'armes inconnues conservés.
  - Sons propres (pose de mine, charge pleine, tir chargé, onde, prisme), dessins propres, conseils et calcul de DPS adaptés.
  - Équilibre : valeurs théoriques proches du Blaster (mines 61/s si déclenchées, charge 48/s à pleine charge, onde 43/s, prisme 42→83/s sur une cible tenue). **À mesurer en phase 3.**
  - Tests : `tests/armes40.test.js` (moteur réel), `tests/battle-chrome.js` (les 15 armes blessent dans Chrome, charge maintenue puis relâchée).
- **Phase 3 (équilibrage) : faite.** Détails et tableaux : `EQUILIBRAGE.md`.
  - Banc reproductible `tools/equilibrage.js` : robot identique pour tous dans le vrai moteur, graines fixes, bonus de vague choisis par les conseils du jeu. Mesures : durée de vague, combat de boss, PV perdus, morts, temps d'élimination ; vagues 1-10 et 11-20.
  - Vrais défauts trouvés et corrigés : mines et onde sismique impuissantes contre les volants / tireurs / boss (parties bloquées) ; tirs rapides qui traversaient un ennemi collé au joueur à 60 i/s (collision sur le trajet).
  - Réglages mesurés : Givre 7→9, Roquettes 40→48 dégâts et cadence 1,1→0,95 s, Arc voltaïque 15→17, Nocturne 4→5 PV, Striker 5→6 PV. Kael inchangé : son écart théorique ne se confirme pas en jeu.
  - Limites : le robot n'utilise ni compétences, ni reliques, ni améliorations, ni le vol ; il joue moins bien au contact. À compléter par l'essai réel.
  - Garde-fou : `tests/equilibrage.test.js` (aucun personnage ni arme ne bloque les vagues 1 à 10).
  - **Diagnostic du scénario « fin de partie » (30/11) :** échecs observés (blocage à 360×640, puis « délai dépassé » en RUN à 568×320) **sans régression du jeu**. Preuves : `run.js`, `session.js`, `progress.js` et les commandes sont identiques à `914b5b1` ; en Chrome, la défaite RUN arrive en 4,1-4,5 s sur 6 essais sur 6, avec la méthode du test. Cause liée à l'environnement : un Chrome sans écran orphelin, laissé par une exécution interrompue, tournait encore ; une fois arrêté, le scénario passe en 112 s au lieu de plus de 10 min. La cause du tout premier blocage reste inconnue (seule occurrence). Le jeu n'a pas été modifié pour ce test.
- **Phase 4, monde 2 : la Caldeira (vagues 11-20) — faite.** `js/worlds/volcan.js`, `js/worlds/volcan-art.js`.
  - Carte de 2 400 px en trois zones (Coulée, Geysers, Cratère) : bassins de lave (brûlure au contact) et **geysers** (nouveau piège cyclique, colonne de feu annoncée), corniches de basalte, rochers.
  - Ennemis : Braisard (s'embrase 0,7 s puis brûle autour de lui), Salamandre (charge au ras du sol, brûle en course), Obsidien (carapace : −65 % de dégâts, vulnérable 1,4 s après son coup au sol ; onde courte), Cendre volante (lâche des braises à la verticale, puis redescend à portée d'épée). Mini-boss : Grand Braisier (13), Titan d'obsidienne (18).
  - **Colosse de lave** (vague 20) : poing annoncé, pluie de magma avec passages, puis marée de lave avec Salamandre en renfort (phase 2), éruption de 3 poings (phase 3). Victoires conservées par la sauvegarde ; jamais tiré au sort.
  - Musique « Caldeira » composée pour le jeu ; braises au premier plan (désactivées en mode économie).
  - Défauts trouvés par les tests et le banc, corrigés : Salamandre collée au joueur qui ne chargeait plus jamais ; Cendre hors de portée de la mêlée (Kael et Ossian bloqués) ; onde de l'Obsidien qui traversait tout l'écran (plus de la moitié des dégâts subis). Banc : il compte désormais les boss déjà battus quand il commence en cours de partie.
  - Mesures (robot, 3 graines, vagues 11-20) : Blaster 16 morts (anciennes arènes : 14,7), armes de groupe 6 à 10, aucun blocage. Colosse : 22-27 s, 17-24 PV perdus par un robot qui n'esquive pas les poings annoncés (Gardien : 14-20 s, 7-11 PV). **À vérifier en jeu réel.**
  - Tests : `tests/volcan.test.js` (11 tests), garde-fou du banc étendu aux vagues 11-20 ; rendu vérifié dans Chrome (paysage 844×390), sans erreur de console.
- **Phase 4, monde 3 : la Banquise du Titan (vagues 21-30) — faite.** `js/worlds/glace.js`, `js/worlds/glace-art.js`.
  - Carte : lac gelé (sol glissant), eau glacée (ralentit), **stalactites** (nouveau piège cyclique : tremblent, puis tombent sur une colonne de 300 px), corniches à glaçons.
  - Ennemis : Givrelin (bondit, glacé pendant le bond et la réception), Ours de gel (patte levée 0,7 s puis coup de 2 PV, encaisse), Éclat flottant (éventail de 3 éclats annoncé), Lancier de glace (vise, la ligne se fige, javelot qui gèle). Mini-boss : Roi des Givrelins (23), Grand Ours blanc (28).
  - **Titan du givre** (vague 30) : souffle en éventail, stalactites (une sur le joueur, trous entre les autres), onde de givre et Givrelin en renfort (phase 2), blizzard sur 3 rangées dont une toujours libre (phase 3).
  - Défauts trouvés et corrigés : stalactite posée sur un rocher ; Titan qui n'utilisait jamais ses stalactites (préférence de distance) ; **conflit d'états avec le moteur** (« crouch » sert déjà à monter sur les plateformes) qui rendait la position du Givrelin invalide et bloquait toutes les parties en vague 21.
  - Mesure : aux vagues 21-30, la Banquise donne les mêmes résultats que les anciennes arènes (Blaster 31 morts contre 31,7 ; Railgun 12 contre 16) : la difficulté vient de la montée normale des vagues, pas du monde.
  - Tests : `tests/glace.test.js` (10 tests), garde-fou du banc étendu aux vagues 21-30 ; rendu vérifié dans Chrome, sans erreur de console.
- **Phase 4, monde 4 : le Manoir des Ombres (vagues 31-40) — fait.** `js/worlds/manoir.js`, `js/worlds/manoir-art.js`.
  - Carte : planchers maudits (malédiction : pas de soin, dégâts −25 %), **lustres** qui se balancent puis tombent (piège cyclique), balcons et coffres.
  - Ennemis : Spectre-valet (s'efface, réapparaît derrière le joueur, gifle annoncée qui perturbe les commandes), Armure hantée (bouclier frontal −60 %, se retourne en 0,9 s, dos exposé 1,2 s après sa charge), Gargouille (pierre en hauteur −75 %, piqué annoncé), Chandelier vivant (flamme maudite levée en l'éliminant, puis bouffée d'ombre). Mini-boss : Grand Majordome (33), Chevalier sans tête (38).
  - **Roi des ombres** (vague 40) : lames d'ombre (maudites dès la phase 2), piliers sur le joueur puis là où il fuit, **extinction** de 6 s avec Spectre-valet (phase 2), trône brisé (piliers espacés d'au moins 160 px, phase 3).
  - **Option « Réduire l'obscurité »** (Réglages → Affichage), désactivée par défaut et sauvegardée : on voit plus loin et l'ombre reste transparente (Manoir, Nuée nocturne).
  - Moteur : bouclier frontal générique (`def.front`), regard géré par l'ennemi (`def.ownFacing`), mines lancées sur la plateforme de l'ennemi visé.
  - Défauts trouvés au banc et corrigés : l'Armure se retournait instantanément (le moteur la tournait vers le joueur à chaque image), son bouclier était donc toujours de face (blocages vague 38, la moitié des dégâts subis) ; Spectre-valet qui manquait sa gifle d'un pixel et frôlait le joueur sans effet ; mines impuissantes contre un tireur posté sur un balcon.
  - Mesure (vagues 31-40) : Blaster 68 morts contre 67 sur les anciennes arènes ; vagues plus longues (87 s contre 52 s), ennemis plus résistants. Aucun blocage, 14 armes et 10 personnages.
- **Phase 4, progression jusqu'à la vague 100 et au-delà — faite (avec une limite assumée).**
  - Après la vague 40, les quatre mondes reviennent en **cycles renforcés** annoncés (« CYCLE 2 · RENFORCÉ ») : 41-50 Forêt, 51-60 Caldeira… 91-100 Caldeira (cycle 3). Ennemis et boss plus résistants avec la vague ; mini-boss et boss de chaque monde décalés avec le cycle. Le jeu continue sans fin après 100.
  - Événements réels : vague 10 (Gardien des Racines, déjà là) ; **25 Faille instable** (ancien boss affaibli + deux ennemis du monde) ; **50 Le Néant s'éveille** (combat majeur contre le Néant, PV ×1,2) ; **75 Nuit de la faille** (dès lors ennemis +12 % de vitesse et +6 % d'élites) ; **100 combat final** (cinématique de trois annonces, puis le Néant en forme finale : PV ×2,2, agressivité ×1,3).
  - Récompenses : paliers 25 (800 éclats + épique), 50 (3 000 + légendaire), 75 (5 000 + légendaire), 100 (10 000 + **mythique**), une seule fois par sauvegarde ; succès « Éveil » (vague 50) et « Centurion de la faille » (vague 100) avec leurs titres.
  - Mesure (robot) : Néant de la vague 50 en 29-69 s ; combat final en 57-130 s ; aucun blocage de 41 à 50 et de 91 à 100.
  - **Limite assumée :** les mondes 5 à 10 (Abysses, Cité-Horloge et quatre autres) ne sont pas dessinés. Les cycles réutilisent les quatre mondes existants, ce que prévoyait le plan validé (« reboucler en mode renforcé, clairement annoncé »). Le boss final réutilise le Néant (déjà dessiné, « ton reflet ») au lieu d'un boss inédit.
  - Tests : `tests/evenements.test.js` (6 tests) ; rendu de la cinématique et du combat final vérifié dans Chrome, sans erreur de console.
- **Phase 5 (Aventure) : chapitre 1 fait ; ROOKY en attente de validation.** `js/aventure.js`, `js/aventure-mac.js`, écran AVENTURE dans le menu.
  - « Le Dernier Commit », chapitre 1 : **prologue** au bureau (cinématique de 7 planches avec le bureau et le héros validés : bureau, zoom sur l'écran, visage, ligne `ouvrirLaFaille()`, distorsion, noir, « Mais… je fous quoi ici ? » ; boutons SUITE et PASSER ; revoir à volonté).
  - Trois missions jouables, pilotées par le metteur en scène (pas de vagues) : **la ville qui bugue** (rue néon de 2 100 px, bugs aux carrefours, portail fermé tant qu'il en reste), **les fragments du programme** (salle des serveurs, 3 fragments à ramasser, renforts de la faille, portail), **le Mac possédé** (boss exclusif : fenêtres d'erreur, lignes de code avec une hauteur libre, virus en renfort, touches de clavier qui tombent ; marque inventée, pavé tactile, aucune souris).
  - Dialogues avec portraits (Luckenson, Luma), objectif de mission affiché, nom du niveau dans le HUD. Luckenson est le héros jouable ; il emprunte les capacités du coursier choisi (dessin validé, aucun pixel modifié).
  - Récompenses de première victoire (400 éclats + rare, 600 + épique, 1 500 + légendaire), éclats ramassés gardés même en cas d'échec ; champ `adventure` de la sauvegarde (ancien format accepté) ; une partie de BATTLE en attente n'est pas touchée ; l'Aventure n'est pas envoyée au classement entre amis.
  - Défaut trouvé et corrigé : toucher le portail avant d'avoir les fragments empêchait de sortir (une zone ne se déclenche qu'une fois).
  - **ROOKY : aperçu prêt (`js/art/rooky.js`, 4 poses et 3 expressions), envoyé pour validation, non intégré.** Son intégration (allié ou boss) attend ta réponse.
  - **Pas encore fait :** chapitres 2 à 4 (Forêt, Volcan, Glace, avec leurs boss narratifs), les autres boss originaux de l'Aventure, ROOKY. Les quêtes du jour ne comptent pas encore les parties d'Aventure.
  - Tests : `tests/aventure.test.js` (7 tests, vrai moteur), `tests/aventure-chrome.js` (chapitre entier joué dans Chrome, rechargement compris).
- **Phase 6 (coop) : prototype réseau réel fait ; combat partagé pas encore construit.**
  - `tools/salle.js` : serveur de salle **local** (aucun service en ligne, aucune dépense) : code lisible de 5 caractères, 2 joueurs, clé secrète par joueur, boîtes de messages bornées, salles qui expirent, rien sur disque. Lancer : `node tools/salle.js` (port 8790).
  - `js/coop.js` : salle, salon (profils bornés et nettoyés : pseudo, personnage, arme, nombre de reliques, niveau ; PRÊT / PAS PRÊT ; LANCER réservé à l'hôte quand les deux sont connectés et prêts), **liaison directe WebRTC** (canal de données), positions envoyées 15 fois par seconde.
  - Écran COOP À DEUX : créer, rejoindre par code, salon, compte à rebours commun, **terrain d'essai sans ennemis** où chacun voit l'autre bouger en direct (pseudo au-dessus). Départ ou déconnexion : l'autre est prévenu et revient au salon. Pas de classement, pas de reprise, la partie de BATTLE en attente n'est pas touchée.
  - Le bouton n'apparaît que si une salle est configurée (`?salle=http://127.0.0.1:8790` ou réglage local) : dans le jeu publié tel quel, il resterait caché.
  - Vérifié avec **deux Chrome distincts** (deux processus, deux profils) : salle, code, salon, PRÊT, lancement, positions identiques au pixel des deux côtés, départ signalé.
  - **Pas encore fait (le gros du travail) :** combat partagé (l'hôte simule les ennemis, l'invité envoie ses commandes ; `battle.js` suppose un seul joueur partout), réanimation entre les vagues, défaite commune, reconnexion, récompenses coop, salle en ligne (migration Supabase à autoriser), STUN/TURN pour jouer entre réseaux différents (Cloudflare : 1 000 Go/mois gratuits, compte à créer par toi). Non testé sur deux vrais téléphones.
- **Phase 7 (classements) : records de l'appareil faits ; classement mondial bloqué par une décision.**
  - Conservé tel quel : classement privé entre amis (identité invitée) et tableaux locaux par mode et difficulté (RUN, HARDCORE, BATTLE, EASY ; EASY reste hors du classement normal).
  - Ajouté (Classement → Cet appareil) : **records par personnage** (record RUN et meilleure vague de chacun ; HARDCORE ne remplace pas le RUN normal), **progression dans chaque monde** (vagues atteintes sur 10, boss battu), **historique** des 30 dernières parties (10 affichées). Champs `history` et `charBest` de la sauvegarde, bornés ; ancien format accepté. Aventure et coop n'y entrent pas.
  - **Bloqué :** classement mondial. Sans compte, il ne peut reposer que sur l'identité invitée (falsifiable) : à annoncer « non garanti » et à modérer. Il demande aussi une migration sur la vraie base. Les deux décisions sont les tiennes.
  - Tests : `tests/records.test.js` (3 tests) ; écran vérifié dans Chrome après une vraie partie (390×844, sans débordement ni erreur).
- **Phase 8 (finitions) :** fluidité mesurée dans Chrome (téléphone en paysage, résolution ×3) : 60 images/s dans les 4 mondes et en cycle renforcé (médiane 16,7 ms, 95 % sous 16,8 ms), mémoire stable 5-8 Mo. Menu vérifié en portrait et en paysage. Musique propre à chaque monde, sons des nouvelles armes. Décisions en attente regroupées en tête de `DECISIONS.md`.
- **Phase 9 — campagne finale (30/11) :** 257/257 tests unitaires ; 37 groupes ; SQL sur base jetable : succès ; classement entre amis en local : succès ; banc d'équilibrage vagues 1 à 40 (24 combinaisons × 3 graines) : aucun blocage ; Chrome : 10 scénarios sur 10 (Combat, Écrans, Sauvegarde, Mobile, Hors ligne, Fin de partie, Transfert, Retours, Aventure, Coop à deux Chrome) ; aucun Chrome orphelin, aucune erreur JavaScript.

## Phase finale 4.0 (01/12) — coop, classement général, animations, Aventure
- **Coop réelle : faite et vérifiée dans deux Chrome (même machine).** Commits 6ea0182, 83d69ea, fc00271.
  - Moteur à plusieurs joueurs (`PLS`, `as(p, fn)`) : chaque ennemi et boss vise le joueur vivant le plus proche ; dégâts, butin, pièges et effets par joueur.
  - L'hôte simule seul ; l'ami affiche l'état reçu (20 fois par seconde, canal rapide) et envoie ses commandes (30 fois par seconde). Les sons, textes et bannières sont rejoués chez l'ami.
  - Salle, code, salon, PRÊT / PAS PRÊT, lancement par l'hôte, deux personnages visibles avec pseudo, caméra qui suit son joueur (ou l'allié si on est à terre), ennemis et boss communs, mort « À TERRE », réanimation en restant 1,5 s à côté, retour automatique en fin de vague, défaite quand les deux sont à terre, éclats de l'équipe partagés, départ, **reconnexion** (page rechargée : REVENIR DANS LA SALLE, même partie), fermeture de salle par l'hôte.
  - Bugs trouvés en route : tirs de l'allié effacés hors du champ de l'hôte ; visée assistée de l'allié selon l'appareil de l'hôte ; message de fin effacé par l'écran du salon.
  - **Limites :** pas testé sur deux vrais appareils ; entre réseaux différents, il faut appliquer la migration des salles en ligne et, souvent, un relais TURN (voir `DECISIONS.md`). Pas de multiplicateur de difficulté à deux.
- **Classement général : prêt, non activé** (commit fc3c4f7). Migration additive, onglet MONDIAL (mode, pages de 50, ma position, participation volontaire, actualiser), égalités départagées par l'antériorité, scores protégés par les tickets de partie existants (un score falsifié est refusé, testé). Testé : SQL sur base jetable, vrai client contre les vraies fonctions, Chrome (60 joueurs, joueur masqué, pages, position 31e). Records par personnage, par monde et historique des 30 parties déjà faits (phase 7).
- **Animations : faites** (commit 783a104). Bras procéduraux par personnage, mains attachées à l'arme, quatre prises (une main, deux mains, épaule, lancer), arme toujours devant le buste, visée et recul ; poses idle, course, saut, dégâts, victoire, mort (l'arme tombe) ; glissade réelle (corps abaissé et incliné, poussière, transitions lissées). Identité des personnages conservée ; héros et bureau validés intacts. Test `tests/animations.test.js` (toutes les combinaisons personnage × arme × pose) et planche de contrôle dans Chrome.
- **Aventure : chapitres 2, 3 et 4 faits**, chapitre 1 conservé. 17 étapes, toutes sauvegardées.
  - Chapitre 2 « la forêt qui compile » (décor de la Forêt) : cinématique, **terminal de la clairière** (rester dans la zone jusqu'à 100 %), **graines de code** (4 graines, chacune réveille une embuscade), boss exclusif **l'Élagueuse**.
  - Chapitre 3 « le cœur en fusion » (Caldeira) : cinématique, **la coulée** (course contre un front de lave qui brûle, 75 s), **la Forge du Fork** (3 tourelles à détruire), boss exclusif **le Compilateur**.
  - Chapitre 4 « le dernier commit » (Banquise puis Manoir) : cinématique, **antennes gelées** (3 zones à tenir, ordre libre), **hall du Fork** (3 vagues de serviteurs), boss final exclusif **le Fork** (l'autre version du code), **épilogue** au bureau.
  - Cinématiques avec le décor du monde et la révélation du boss ; dialogues avec le portrait du Fork ; récompenses de première victoire jusqu'à 4 000 éclats + objet mythique ; traductions anglaises complètes.
  - Bugs trouvés : un dialogue ouvert pendant un autre faisait perdre la victoire (file de dialogues corrigée) ; **tuer un boss ou une élite d’un vrai tir en Aventure ou en coop plantait le jeu** (aucune partie comptée : identifiant de récompense absent), y compris le Mac du chapitre 1 et le Gardien en coop (corrigé, test de non-régression).
  - Tests : `tests/aventure-chapitres.test.js` (12 tests, vrai moteur, vrais mondes), `tests/aventure-chrome.js` (les 17 étapes jouées dans Chrome).
  - ROOKY toujours non intégré (aperçu à valider).
- **Campagne (01/12) :** 279/279 tests unitaires ; 37 groupes ; SQL sur base jetable : succès ; vrai client contre les fonctions SQL (amis, classement général, salles coop en ligne) : succès ; Chrome : 11 scénarios sur 11 (Combat, Écrans, Sauvegarde, Mobile, Hors ligne, Fin de partie, Transfert, Retours, Aventure complète, Coop à deux Chrome, Classement général), sans erreur JavaScript. Téléphone : émulation Chrome seulement, **aucun essai sur un vrai iPhone**.

## Mise à jour 4.1 (01/12) — mobile, coop, finitions
Point de sauvegarde avant les changements : étiquette Git `sauvegarde-avant-4.1`.
- **Coop absente depuis l'écran d'accueil — causes trouvées et corrigées :** (1) le bouton n'apparaissait qu'avec `?salle=…` dans l'adresse ou un réglage local ; l'icône installée ouvre `./` sans paramètre et, sur iPhone, avec un stockage séparé de Safari → bouton caché ; (2) le service worker sert le cache en priorité et sa VERSION était restée `3.6` pendant tout le travail 4.0 : une installation existante gardait les anciens fichiers. Correctifs : bouton toujours visible (l'écran dit si aucune salle ne répond) ; `tools/salle.js` sert maintenant le jeu ET la salle sur la même adresse (la salle est trouvée sans paramètre) ; VERSION 4.1 (cache et `?v=`) ; la salle n'est jamais mise en cache.
- **Coop :** bouton « COOP » à la place de « Défier mes amis » (Battle Mode) ; salon avec MON ÉQUIPEMENT (le vrai écran de préparation : personnage, arme, compétences, reliques) et RÉGLAGES ; fiche de l'ami (personnage, arme, reliques, PV, dégâts, vitesse) ; changer d'équipement remet « pas prêt » ; lancement par l'hôte seulement quand tous sont prêts. **Relais WebSocket par la salle** (plus fiable que WebRTC sur un Wi-Fi de téléphones ; reconnexion automatique) ; WebRTC reste pour les salles en ligne. Code tapé en minuscules / avec espaces accepté ; place d'invité libérée 15 s après la perte de l'ancien appareil (corrige « salle pleine » en rejoignant de nouveau). Mort : « [Nom] est mort. Il réapparaîtra à la fin de cette vague. » chez l'autre, panneau « Vous êtes mort. Vous réapparaîtrez à la prochaine vague. » chez le mort (caméra sur le coéquipier) ; plus de réanimation sur place ; retour une seule fois en fin de vague, PV au complet, même équipement ; deux morts quasi simultanées = une seule fin. Les compétences de l'ami sont jouées par l'hôte sur son personnage (laser devenu propre à chaque joueur).
- **Personnages :** bras de la 4.0 retirés, rendu d'origine restauré (commit 783a104 annulé pour le dessin). Aventure : arme dans la main du héros, à hauteur du buste, qui suit course, tir, saut, dégâts et victoire. **Luckenson** jouable (mythique, « Créateur » : dégâts +15 %, recharge −10 %), débloqué en battant le Fork (aussi pour une Aventure déjà finie), notification, sauvegardé.
- **Capacités :** Onde de givre (fige les ennemis proches 2 s puis les ralentit, efface les tirs ennemis, retarde le boss) et Puits gravitationnel (aspire et blesse les ennemis au sol 3 s) ; versions RUN ; améliorées par le cristal de laser.
- **Menu et réglages :** bouton RÉGLAGES en double retiré du menu (l'icône en haut reste). Tutoriel illustré du Battle Mode (7 cartes, PASSER) à la première entrée en BATTLE, une seule fois, à revoir dans Réglages → Aide. Classement : inscrit par défaut, case dans Réglages → Classement pour se retirer (appliqué aussitôt, renvoyé plus tard si le serveur ne répond pas) ; migration toujours non appliquée.
- **RUN :** mode « glisser le doigt » (haut = saut, bas = glissade ; un toucher saute). Le RUN n'a pas de déplacement gauche/droite : ces glissements ne font rien.
- **Sauvegarde :** « Copier mon code de sauvegarde » (code court `LR4.`, compressé, environ 2 à 5 fois plus court), « Restaurer avec un code » (vérification, comparaison, confirmation, annulation possible) ; aucune session en ligne dans le code ; l'ancien code long et le fichier restent acceptés.
- **Portrait :** menu plus compact, signature remise en fin de menu (elle flottait en bas, au-dessus du contenu).
- **Glace :** PV des ennemis −16 à −25 %, mini-boss −14 %, Titan 2 300 → 2 000 (détails dans `EQUILIBRAGE.md`).
- Tests ajoutés : `tests/capacites.test.js`, `tests/coop-installe-chrome.js`, `tests/v41-chrome.js` ; tests mis à jour délibérément : mort en coop (nouvelle règle), classement inscrit par défaut, tutoriel du Battle Mode dans les scénarios Chrome.
- **Non vérifié :** vrai iPhone (installation sur l'écran d'accueil, deux téléphones) ; l'émulation du mode « écran d'accueil » n'est pas disponible dans Chrome sans écran (le scénario ouvre le jeu sans paramètre, avec un stockage neuf, ce qui reproduit la cause).

## Mise à jour 4.2 (01/12) — refonte artistique, sensations, coop
Points de restauration : étiquettes `sauvegarde-avant-refonte` (avant la 4.2) et commit d'étape `a62c9e0`.
- **Coop — bonus de vague (corrigé) :** seul l'hôte choisissait, l'ami ne voyait rien et sa partie restait figée ; les bonus étaient en plus un état unique pour les deux. Maintenant : l'hôte tire 3 propositions une fois et les envoie ; chacun choisit SON bonus (appliqué à lui seul, une fois par vague, doublon refusé) ; la vague suivante attend les deux choix (ou l'ami parti, ou 30 s → premier bonus) ; renvoi des propositions si l'ami se reconnecte pendant le choix ; bonus conservés aux changements de monde ; une seule simulation (l'hôte). Testé : moteur (2 instances, passage vague 10 → 11, changement de monde) et deux Chrome.
- **Menu :** plus de raccourci COOP dans le menu ; le Battle Mode affiche « SOLO · COOP À 2 », et sa préparation propose « COOP À DEUX ».
- **Armes (`js/vfx.js`) :** pour chacune des 15 armes, un modèle dessiné tenu en main, un projectile, une traînée, un éclair de tir et un impact propres ; explosions en couches (éclair, anneau, braises, fumée) ; évolution par la maîtrise existante (niveau 1 arêtes dorées, 2 aura, 3 énergie animée et étincelles sur les tirs). Aucune statistique changée par le visuel.
- **Boss :** mise en scène commune à tous (bandes de cinéma fines, voile à la couleur du boss, carte de nom, la partie continue), onde à l'atterrissage, éclat et court ralenti aux changements de phase, mort en explosions en chaîne puis souffle final ; jouée aussi chez l'ami en coop. Les dessins des boss eux-mêmes ne sont pas refaits.
- **Personnage principal (Luma) :** écharpe de lumière qui flotte (signature), cœur « lumen » cerclé qui pulse et flambe à l'attaque, ceinture de lumière, reflet de visière, yeux expressifs (plissés à l'attaque, croix aux dégâts, sourire en victoire, éteints à terre). Pas de bras.
- **Skins (`js/skins.js`) :** les 22 skins deviennent des tenues (cornes, casques, chapeau, capuche, capes, ailes, katana, faux, couronnes…), avec leurs effets ; auras en jeu pour les plus rares ; identifiants, prix, déblocages et sauvegardes inchangés (seul le libellé « Style » change).
- **Compétences :** éclat de lancement propre à chacune, bouclier à facettes qui clignote avant de lâcher puis éclate, images rémanentes de l'hypervitesse ; Onde de givre et Puits gravitationnel déjà animés (4.1).
- **Réglages :** « Effets visuels » (complets / réduits / minimum) en plus des secousses existantes ; particules et fumée bornées en conséquence.
- **Équilibrage :** Canon à givre 9 → 10 dégâts (le plus faible aux vagues 31-40 : 96 s par vague contre 87 s pour le Blaster ; après : 90 s). Rien d'autre.
- **Tests sans son :** tous les scénarios Chrome tournent avec `--mute-audio` ; le son du jeu n'est pas touché.
- **Non fait :** refonte des dessins des boss un par un, refonte des décors des cartes, vrai iPhone.

## Mise à jour 4.3 (01/12) — finitions artistiques et derniers tests
Point de restauration : étiquette `sauvegarde-avant-4.3` (= commit `9f84f60`, gardé avec `sauvegarde-avant-refonte`). Commits par lot : `18f81d2` (décors), `d5682e2` (boss), `378ef0c` (skins et coop).
- **Décors (`js/decor.js`, points d'accroche dans `js/worlds/*-art.js`) :** Forêt (collines, rayons de lune, champignons lumineux sourds pour ne pas ressembler aux champignons-rebonds, brume, feuilles) ; Caldeira (volcan en éruption au loin, panache, lac de lave, cristaux d'obsidienne, chaleur, cendres) ; Banquise (aurore boréale en rubans animés à la place de la bande pixelisée, citadelle gelée, sapins enneigés, reflets, rafales) ; Manoir (pleine lune et nuages, galerie de portraits aux yeux luisants, candélabres, tapis, toiles, poussière). Sol et collisions inchangés ; parties animées coupées en économie / effets minimum.
- **Boss (`js/boss-art.js`) :** redessinés entièrement (poses d'annonce, de coup, de dégâts, de phase, mort propre) : Sentinelle Oméga, Roi-Os, Nuée nocturne, Colosse magma (devenu un noyau flottant, distinct du Colosse de lave), Prisme éclipse, Le Néant, Roi des ombres. Effets signature et mort propre pour les 7 autres (Gardien des racines, Colosse de lave, Titan du givre, Mac, Élagueuse, Compilateur, Fork), dont le dessin pixel existant est gardé. Tailles, attaques, collisions et statistiques inchangées.
- **Skins :** bouton APERÇU (boutique, collection, personnalisation) : skin porté et animé sur un socle, apparition spéciale des légendaires et mythiques, navigation entre skins.
- **Coop :** nouveau scénario Chrome — déconnexion de l'ami pendant le choix du bonus, retour, mêmes propositions, un bonus chacun.
- **Téléphone :** liste de vérification `TEST-IPHONE.md` (à faire par toi : les tests automatiques n'ont pas de vrai iPhone).
- Le serveur local ne sert plus les fichiers `.md` (notes du projet) sur le Wi-Fi.

## Mise à jour 4.4 (01/12) — glissade, armes, Luckenson
Point de restauration : étiquette `sauvegarde-avant-4.4`.
- **Glissade :** posture couchée de Luma (corps en arrière, pieds en avant, écharpe et antenne tirées par la vitesse, visière plissée), transition d'entrée et de sortie lissée (BATTLE et RUN), poussière et lignes de vitesse ; Luckenson se penche et s'abaisse (dessin validé non retouché, seulement transformé). Zones de collision inchangées.
- **Armes :** les 15 modèles refaits (pièces ombrées, reflets, détails propres : évents, chambres du barillet, bandes de danger, bobines, cristal…), poignées sombres à liseré d'énergie. **Le même dessin sert dans tous les menus** (préparation, boutique, révélation, coop, tutoriel), maîtrise comprise : plus d'icône différente du combat. Statistiques inchangées.
- **Luckenson :** inspiré de la solidité de Bastion sans la copier : 6 PV, vitesse 1,05, dégâts +12 % (au lieu de +15 %), recharge −10 %, PARE-FEU (bloque un coup, se recharge en 15 s, anneau vert visible), ROLLBACK (une seconde vie par partie : temps suspendu, anneaux, code qui jaillit, onde qui repousse et blesse, tirs effacés, 60 % des PV, 3 s d'invulnérabilité ; bannière). Annoncé au départ. Marche en BATTLE, en RUN (Rollback) et en coop (profil borné). Banc : le moins de morts en vagues 1-10, au niveau de Nova en 31-40, derrière Kael.

## Correctifs 4.4.1 (02/12) — après test réel sur Mac
- Tirs : départ au bout du canon (table MUZZLE par arme), l'arme pivote vers la cible ; un tir arrivé au sol vérifie d'abord ce qu'il a traversé. Ennemi collé à la même hauteur : tir droit, trajet parti du corps à sa hauteur (un petit scarabée collé à Luckenson restait intouchable).
- Visée automatique au clavier comme au tactile : cible la plus proche (même derrière), verrouillée tant qu'aucune n'est nettement plus proche (×0,6) ; pénalité ×1,15 pour l'arrière. Une cible restée 1,5 s sous le feu sans être touchée (hors d'atteinte, invulnérable) est laissée de côté 2 s s'il en existe une autre.
- Poses de saut et de chute, glissade accroupie de Luckenson en RUN, jetpack dessiné pour tous les personnages (BATTLE et RUN).
- NOUVEAUTÉS par version (4.4.1, 4.4, 4.3, puis anciennes versions repliées) ; cache `luma-rush-4.4.1` (un correctif change aussi le cache).
- Tests : tests/mobile.test.js (canon, cible stable, jetpack), tests/v441-chrome.js (ordinateur et téléphone émulé, sans son).
- RUN n'a pas de tir visé par le joueur : ses tirs (boss, drone) sont déjà automatiques ; rien à changer.

## Grande mise à jour 4.5 (02/12) — finalisation
- Version 4.5.0, cache `luma-rush-4.5`. NOUVEAUTÉS : un seul bloc « Dernière grande mise à jour — Luma Rush » + « Aussi dans Luma Rush » replié.
- Mise à jour sans réinstallation : les versions publiées 2.7, 3.0, 3.1, 3.2 et 3.3 passent seules à la 4.5 à l'ouverture
  (le service worker recharge leurs pages, sans attendre ce rechargement : sinon interblocage). Test : tests/maj-anciennes-chrome.js.
- Accueil : étiquette SOLO · COOP sous le texte en paysage ; @lulu__ptl → instagram.com/lulu__ptl (nouvel onglet).
- Coop en ligne : parcours complet testé en local (tests/coop-enligne-chrome.js) ; STUN public par défaut. Bloqué pour l'essai réel :
  migration 20261201000100 non appliquée en production, publication et TURN à décider (voir COOP-EN-LIGNE.md).
- Tour complet : tests/tour-complet-chrome.js (11 personnages × 23 skins, chaque personnage en BATTLE et RUN, 17 vagues, 14 boss).
