/* Luma Rush — dictionnaire anglais. Clé = texte français exact affiché par le jeu.
   PAIRS : « français|english », une paire par ligne. PATTERNS : textes avec des valeurs variables. */
'use strict';
(function (root) {
const PAIRS = `⏩ ACCÉLÉRER LES VAGUES|⏩ SPEED UP WAVES
ACCÉLÉRER LES VAGUES|SPEED UP WAVES
CHOISIS UNE VAGUE|PICK A WAVE
Disponible|Available
Accélération impossible : vague non atteinte ou éclats insuffisants|Can’t speed up: wave not reached yet or not enough shards
Partie accélérée|Sped-up game
record assisté, hors classement|assisted record, not ranked
Dernière grande mise à jour — Luma Rush|Latest big update — Luma Rush
Aussi dans Luma Rush|Also in Luma Rush
Les 4 mondes refaits|The 4 worlds remade
Forêt, Volcan, Banquise et Manoir gagnent des plans de décor animés : volcan en éruption, aurore boréale, galerie hantée…|Forest, Volcano, Ice Field and Manor gain animated scenery layers: erupting volcano, northern lights, haunted gallery…
Boss améliorés|Improved bosses
Sept boss redessinés avec leurs poses et leur propre mort ; tous entrent en scène et ont leurs effets signature.|Seven redrawn bosses with their own poses and death; every boss makes an entrance and has signature effects.
Un modèle détaillé pour chaque arme, identique dans les menus et en combat ; chaque tir part du canon, avec ses impacts et la maîtrise visible.|A detailed model for each weapon, identical in menus and in combat; every shot leaves the barrel, with its impacts and visible mastery.

Course, glissade, saut, chute et atterrissage : le personnage se couche vraiment en glissant, replie les jambes en sautant et amortit sa chute.|Running, sliding, jumping, falling and landing: your character really drops low when sliding, tucks the legs when jumping and cushions the landing.
Jetpacks visibles|Visible jetpacks
Le jetpack se voit dans le dos de chaque personnage, avec sa flamme, en BATTLE comme en RUN.|The jetpack shows on every character’s back, with its flame, in BATTLE and RUN.
Débloqué en finissant l’Aventure, jouable partout : plus de dégâts et des compétences qui reviennent plus vite.|Unlocked by finishing the Adventure, playable everywhere: more damage and skills that recharge faster.
PARE-FEU et ROLLBACK|FIREWALL and ROLLBACK
Au clavier comme au tactile : le héros vise l’ennemi le plus proche, même derrière lui, garde sa cible et ne tire plus dans le vide.|With keyboard or touch: your hero aims at the nearest enemy, even behind, keeps the target and no longer shoots at nothing.
Skins animés|Animated skins
Les skins deviennent de vraies tenues ; ▶ APERÇU les montre animés, avec une apparition spéciale pour les légendaires et mythiques.|Skins become real outfits; ▶ PREVIEW shows them animated, with a special entrance for legendary and mythic ones.
Coop à deux améliorée|Improved two-player co-op
Salon de préparation avec PRÊT, chacun son équipement et son bonus entre les vagues, retour dans la salle après une coupure.|A prep lobby with READY, your own gear and your own bonus between waves, and a way back into the room after a dropout.
Corrections et mobile|Fixes and mobile
Boutons et menus revus en portrait et en paysage, commandes plus sûres, et de nombreux bugs corrigés.|Buttons and menus reworked in portrait and landscape, more reliable controls, and many bugs fixed.
Visée automatique|Automatic aim
15 armes redessinées|15 redesigned weapons
PARE-FEU : un coup bloqué toutes les 15 s. ROLLBACK : une seconde vie, une fois par partie, en BATTLE comme en RUN.|FIREWALL: one hit blocked every 15 s. ROLLBACK: a second life, once per game, in BATTLE and RUN.

Armes redessinées|Weapons redrawn
Les 15 armes ont un dessin plus détaillé, identique dans les menus et au combat. Esquive et glissade : le personnage se couche vraiment.|All 15 weapons have more detailed art, identical in menus and in combat. Dodge and slide: the character really drops low.
Luckenson, le créateur|Luckenson, the creator
Pare-feu qui bloque un coup toutes les 15 s et ROLLBACK : une seconde vie spectaculaire, une fois par partie.|A firewall that blocks one hit every 15 s and ROLLBACK: a spectacular second life, once per game.
Le créateur de Luma Rush, revenu de la faille avec tous ses fragments. Il connaît le code du jeu : il en profite.|The creator of Luma Rush, back from the rift with all his fragments. He knows the game's code, and he uses it.
Créateur : dégâts +12 %, recharge −10 % · PARE-FEU : bloque un coup toutes les 15 s · ROLLBACK : revient une fois par partie|Creator: damage +12%, cooldowns −10% · FIREWALL: blocks one hit every 15 s · ROLLBACK: comes back once per game
PARE-FEU|FIREWALL
ROLLBACK !|ROLLBACK!
ROLLBACK prêt : tu reviendras une fois|ROLLBACK ready: you will come back once
PARE-FEU et ROLLBACK prêts : un coup bloqué toutes les 15 s, une seconde vie|FIREWALL and ROLLBACK ready: one hit blocked every 15 s, a second life
Luckenson restaure sa dernière sauvegarde|Luckenson restores his last save
Boss et mondes redessinés|Bosses and worlds redrawn
Sept boss entièrement redessinés, chacun avec ses poses et sa propre mort ; les autres reçoivent leurs effets signature. Les quatre mondes gagnent des plans de décor : volcan en éruption, aurore boréale, galerie hantée…|Seven bosses fully redrawn, each with its own poses and its own death; the others get their signature effects. The four worlds gain new scenery layers: an erupting volcano, northern lights, a haunted gallery…
Aperçu des skins|Skin preview
En boutique et en collection, ▶ APERÇU montre le skin porté et animé ; les légendaires et mythiques ont une apparition spéciale.|In the shop and collection, ▶ PREVIEW shows the skin worn and animated; legendary and mythic skins get a special entrance.
FERMER|CLOSE
Aperçu du skin|Skin preview
▶ APERÇU|▶ PREVIEW
Démon de braise|Ember demon
Druide|Druid
Chevalier de givre|Frost knight
Guerrier futuriste|Future warrior
Assassin de l’ombre|Shadow assassin
Paladin doré|Golden paladin
Mage cosmique|Cosmic mage
Couronne prisme|Prism crown
Spectre enchaîné|Chained specter
Héros 8-bit|8-bit hero
Combattant|Fighter
Samouraï d’acier|Steel samurai
Chevalier maudit|Cursed knight
Roi squelette|Skeleton king
Nécromancien|Necromancer
Démon de la nuit|Night demon
Prêtresse lunaire|Moon priestess
Golem de lave|Lava golem
Seigneur d’obsidienne|Obsidian lord
Gardien de l’éclipse|Eclipse guardian
Ange de l’aurore|Dawn angel
Démon des abysses|Abyss demon
Graphismes : armes, boss et skins|Visuals: weapons, bosses and skins
Chaque arme a son modèle, ses tirs, ses impacts et évolue avec la maîtrise. Les boss entrent en scène et meurent en explosions. Les skins deviennent de vraies tenues (démon, samouraï, mage, chevalier maudit…).|Every weapon has its own model, shots and impacts, and evolves with mastery. Bosses make an entrance and die in explosions. Skins become real outfits (demon, samurai, mage, cursed knight…).
Dans le BATTLE MODE, bouton COOP À DEUX : crée une salle, donne le code, préparez chacun votre équipement, PRÊT, puis l’hôte lance. Chacun choisit son bonus entre les vagues.|In BATTLE MODE, TWO-PLAYER CO-OP button: create a room, share the code, each of you prepares your gear, READY, then the host starts. Each player picks their own bonus between waves.
SOLO · COOP À 2|SOLO · 2-PLAYER CO-OP
Effets visuels|Visual effects
Complets (particules, fumée, traînées)|Full (particles, smoke, trails)
Réduits (moitié des particules, sans fumée)|Reduced (half the particles, no smoke)
Minimum (téléphones lents)|Minimum (slow phones)
Bonus attribué automatiquement|Bonus assigned automatically
Le créateur de Luma Rush, revenu de la faille avec tous ses fragments.|The creator of Luma Rush, back from the rift with all his fragments.
Créateur : dégâts +15 %, recharge des compétences −10 %|Creator: damage +15%, skill cooldowns −10%
Créateur|Creator
Onde de givre|Frost wave
Fige les ennemis proches 2 s, puis les ralentit ; efface les tirs ennemis autour de toi. Un boss retarde son attaque.|Freezes nearby enemies for 2 s, then slows them; wipes enemy shots around you. A boss delays its attack.
Puits gravitationnel|Gravity well
Un tourbillon devant toi aspire les ennemis au sol et les blesse pendant 3 s : idéal avec les armes à explosion.|A vortex in front of you pulls in ground enemies and hurts them for 3 s: ideal with explosive weapons.
COOP à deux|Two-player CO-OP
Bouton COOP (menu et Battle Mode) : crée une salle, donne le code, préparez chacun votre équipement, PRÊT, puis l’hôte lance. Un joueur mort revient à la vague suivante. Marche aussi depuis l’icône installée.|COOP button (menu and Battle Mode): create a room, share the code, each of you prepares your gear, READY, then the host starts. A dead player comes back at the next wave. Also works from the installed icon.
Aventure : chapitres 2 à 4|Adventure: chapters 2 to 4
La Forêt, le Volcan, la Banquise et le Manoir, trois boss inédits et un épilogue. En la finissant, tu débloques Luckenson, jouable partout.|The Forest, the Volcano, the Ice Floe and the Manor, three brand-new bosses and an epilogue. Finish it to unlock Luckenson, playable everywhere.
2 nouvelles compétences|2 new skills
Onde de givre (fige les ennemis proches) et Puits gravitationnel (aspire les ennemis au sol), en boutique.|Frost wave (freezes nearby enemies) and Gravity well (pulls in ground enemies), in the shop.
Contrôles et tutoriel|Controls and tutorial
RUN : nouveau mode « glisser le doigt » (Réglages). Un tutoriel du Battle Mode, à revoir dans Réglages → Aide. La Banquise est rééquilibrée.|RUN: new "swipe" mode (Settings). A Battle Mode tutorial, available again in Settings → Help. The Ice Floe has been rebalanced.
Sauvegarde en un code|Save in one code
Réglages : « Copier mon code de sauvegarde », puis « Restaurer avec un code » sur n’importe quel appareil.|Settings: "Copy my save code", then "Restore with a code" on any device.
Vous êtes mort.|You died.
Vous réapparaîtrez à la prochaine vague.|You will respawn at the next wave.
Suis ton coéquipier : la caméra reste sur lui.|Follow your teammate: the camera stays on them.
Glisser le doigt : haut sauter · bas glisser (une main)|Swipe: up to jump · down to slide (one hand)
Activé par défaut. Décoche pour ne plus apparaître : ton choix s’applique aussitôt. Le classement entre amis n’est pas concerné.|On by default. Untick to stop appearing: your choice applies immediately. The friends leaderboard is not affected.
TUTORIEL DU BATTLE MODE|BATTLE MODE TUTORIAL
TUTORIEL DU RUN|RUN TUTORIAL
COPIER MON CODE DE SAUVEGARDE|COPY MY SAVE CODE
RESTAURER AVEC UN CODE|RESTORE WITH A CODE
Le code contient toute ta progression (personnages, niveaux, records, équipement, réglages), jamais de mot de passe ni de session en ligne. Garde-le dans tes notes : il suffit de le coller pour tout retrouver.|The code holds all your progress (characters, levels, records, gear, settings), never a password or an online session. Keep it in your notes: just paste it to get everything back.
ENVOYER UN FICHIER|SEND A FILE
Crée une salle et donne le code à ton ami. Chacun prépare son personnage, son arme et ses reliques, puis touche PRÊT : l’hôte lance quand vous êtes prêts tous les deux. Mêmes vagues, mêmes ennemis, mêmes boss ; un joueur mort revient à la vague suivante.|Create a room and give the code to your friend. Each of you prepares a character, weapon and relics, then taps READY: the host starts once you are both ready. Same waves, same enemies, same bosses; a dead player comes back at the next wave.
MON ÉQUIPEMENT|MY GEAR
Tutoriel du Battle Mode|Battle Mode tutorial
COOP · MON ÉQUIPEMENT|COOP · MY GEAR
RETOUR AU SALON|BACK TO THE LOBBY
EN ATTENTE|WAITING
Recherche de la salle de coop…|Looking for the co-op room…
Crée une salle, ou entre le code de ton ami.|Create a room, or enter your friend's code.
Aucune salle de coop ne répond. Sur l’ordinateur, lance « node tools/salle.js --wifi » et ouvre l’adresse qu’il affiche, sur les deux appareils.|No co-op room is answering. On the computer, run "node tools/salle.js --wifi" and open the address it shows, on both devices.
Se déplacer|Moving
Joystick à gauche (ou ← → / Q D) pour courir. SAUT pour sauter, deux fois pour un double saut. ESQUIVE : une glissade pendant laquelle rien ne te touche.|Left joystick (or ← → / A D) to run. JUMP to jump, twice for a double jump. DODGE: a slide during which nothing can hit you.
Bouton ⚔ (ou J, ou clic) : ton personnage tire avec son arme, ou frappe au contact s’il combat en mêlée. Maintiens pour enchaîner.|⚔ button (or J, or click): your character fires their weapon, or strikes up close if they fight in melee. Hold to keep attacking.
Les vagues|Waves
Chaque vague envoie des ennemis. Élimine-les tous : la suivante arrive, plus forte. Toutes les 10 vagues, un nouveau monde.|Each wave sends enemies. Defeat them all: the next one arrives, stronger. Every 10 waves, a new world.
Les améliorations|Upgrades
Entre deux vagues, choisis UN bonus parmi trois (dégâts, cadence, vie…). Ils se cumulent jusqu’à la fin de la partie.|Between waves, pick ONE bonus out of three (damage, fire rate, health…). They stack until the end of the game.
Armes et reliques|Weapons and relics
Avant de jouer : ton arme et jusqu’à 5 reliques (bonus gagnés sur les boss ou en capsules ; emplacements gagnés en montant de niveau, ou achetés). « Équipement conseillé » les choisit pour toi. Les compétences (bouclier, givre, tourbillon…) s’achètent en boutique.|Before playing: your weapon and up to 5 relics (bonuses won from bosses or capsules; slots earned by leveling up, or bought). "Recommended gear" picks them for you. Skills (shield, frost, vortex…) are bought in the shop.
Les boss|Bosses
Toutes les 5 vagues, un boss. Ses attaques sont annoncées (zone rouge, signal sonore) : esquive, puis riposte. Il rapporte des reliques.|Every 5 waves, a boss. Its attacks are announced (red zone, sound cue): dodge, then strike back. It drops relics.
Et aussi…|And also…
COOP : joue à deux sur le même Wi-Fi. AVENTURE : 4 chapitres et un personnage à débloquer. Ce tutoriel se retrouve dans Réglages → Aide.|CO-OP: play as two on the same Wi-Fi. ADVENTURE: 4 chapters and a character to unlock. This tutorial is in Settings → Help.
JOUER !|PLAY!
Code de sauvegarde copié|Save code copied
Colle ton code dans la zone ci-dessous, puis touche « Charger ce code ».|Paste your code in the box below, then tap "Load this code".
Ce navigateur ne sait pas lire ce code : mets-le à jour, ou utilise le fichier de sauvegarde|This browser cannot read this code: update it, or use the save file
Code incomplet ou abîmé : recopie-le en entier|Incomplete or damaged code: copy it again in full
Terminer l’Aventure|Finish the Adventure
Tu apparais dans le classement mondial.|You appear in the world ranking.
Classement mondial|World ranking
Bouton CLASSEMENTS au menu, onglet MONDIAL : compare-toi à tous les joueurs, en RUN (meilleur score) et en BATTLE (meilleure vague, puis score). Podium, ta position, pages et actualisation.|New WORLD RANKING button in the menu: compare yourself with every player, in RUN (best score) and BATTLE (best wave, then score). Podium, your position, pages and refresh.
Scores vérifiés|Verified scores
Seuls les scores vérifiés par le serveur entrent au classement, à partir de tes prochaines parties RUN et BATTLE (pas en EASY ni en HARDCORE). Les joueurs abusifs peuvent être masqués.|Only server-verified scores enter the ranking, starting with your next RUN and BATTLE games (not EASY or HARDCORE). Abusive players can be hidden.
Ton choix, sans compte|Your choice, no account
Aucun compte ni mot de passe : ton pseudo et ton avatar suffisent. Tu y apparais par défaut ; décoche « Apparaître dans le classement » sous le classement mondial pour ne plus y apparaître. Ta progression et le classement entre amis ne changent pas.|No account or password: your nickname and avatar are enough. You appear by default; untick “Appear in the ranking” under the world ranking to stop appearing. Your progress and the friends ranking don't change.
Version 4.8 — Classement mondial|Version 4.8 — World ranking
Version 4.8 — Le Roi du Néant, le mode Extrême et le classement mondial|Version 4.8 — The Void King, Extreme mode and the world ranking
Vague 100 : le Roi du Néant|Wave 100: the Void King
Un nouveau boss final t’attend à la vague 100 : cinématique, arène et musique propres, trois phases différentes. Le vaincre donne le succès LÉGENDE DE LUMA, un titre et une récompense mythique. Le Néant de la vague 50 ne change pas.|A new final boss awaits you at wave 100: its own cutscene, arena and music, three different phases. Defeating it grants the LEGEND OF LUMA achievement, a title and a mythic reward. The Void at wave 50 does not change.
Mode Extrême : vagues 101 à 150|Extreme mode: waves 101 to 150
Après le Roi, la partie continue : une règle annoncée sur chaque vague impaire, et 25 nouveaux boss (un toutes les deux vagues), chacun avec sa silhouette et sa mécanique, présentée avant le combat. Récompenses aux vagues 110, 120, 130, 140 et 150.|After the King, the game goes on: an announced rule on every odd wave, and 25 new bosses (one every two waves), each with its own silhouette and mechanic, introduced before the fight. Rewards at waves 110, 120, 130, 140 and 150.
Atouts|Perks
À partir de la vague 100, trois atouts au choix après chaque vague : de commun à mythique, avec niveaux, synergies, comparaison avant / après, une recommandation et l’écran MES ATOUTS (aussi en pause). Ils sont gardés quand tu reprends ta partie.|From wave 100, pick one of three perks after each wave: from common to mythic, with levels, synergies, a before / after comparison, a recommendation and the MY PERKS screen (also in pause). They are kept when you resume your game.
Paliers toutes les 10 vagues|Milestones every 10 waves
Les vagues 10 à 90 ont chacune leur épreuve : vague parfaite récompensée, renforts, pluie d’étoiles, garde d’élite, survie contre la montre, boss éveillé, arène dangereuse et épreuve finale. Jamais de blocage ni de pénalité, et tout est partagé en coop.|Waves 10 to 90 each have their own challenge: rewarded perfect wave, reinforcements, star shower, elite guard, timed survival, awakened boss, hazardous arena and final trial. Never a blocker or a penalty, and everything is shared in co-op.
Mondes 5 et 6 : Faille et Abîme|Worlds 5 and 6: Rift and Abyss
Vagues 41 à 60 : la Faille corrompue puis l’Abîme du Néant, six nouveaux ennemis, quatre mini-boss et un nouveau boss, la Trame du vide, chacun avec son décor et sa musique.|Waves 41 to 60: the Corrupted Rift then the Void Abyss, six new enemies, four mini-bosses and a new boss, the Weft of the Void, each with its own scenery and music.
Coop : réanimation|Co-op: revive
En coop, reste près de ton ami à terre pendant 3 secondes pour le relever. Chacun choisit ses propres atouts et voit ceux de l’autre.|In co-op, stay next to your downed friend for 3 seconds to revive them. Each player picks their own perks and sees the other’s.
CLASSEMENT MONDIAL|WORLD RANKING
‹ PRÉCÉDENT|‹ PREVIOUS
SUIVANT ›|NEXT ›
↻ ACTUALISER|↻ REFRESH
RUN : meilleur score. BATTLE : meilleure vague, puis score. À égalité, le premier à l’avoir atteint passe devant. Seuls les scores vérifiés par le serveur (ticket de partie, durée, limites) sont classés ; le jeu tourne sur l’appareil, le classement est donc modéré.|RUN: best score. BATTLE: best wave, then score. On a tie, whoever reached it first goes ahead. Only scores verified by the server (game ticket, duration, limits) are ranked; the game runs on the device, so the ranking is moderated.
Activé par défaut : tes meilleurs scores RUN et BATTLE vérifiés y apparaissent avec ton pseudo et ton avatar, rien d’autre. Décoche pour ne plus apparaître : ton choix s’applique aussitôt. Le classement entre amis n’est pas concerné.|On by default: your best verified RUN and BATTLE scores appear with your nickname and avatar, nothing else. Untick to stop appearing: your choice applies at once. The friends ranking is not affected.
Score envoyé : nouveau record au classement en ligne !|Score sent: new online ranking best!
Profil en ligne absent : il sera recréé à ta prochaine partie.|Online profile missing: it will be recreated on your next game.
En ligne · tous les joueurs|Online · all players
Joue une partie RUN ou BATTLE pour créer ton profil en ligne.|Play a RUN or BATTLE game to create your online profile.
Connexion au classement expirée : elle sera recréée à ta prochaine partie.|Ranking connection expired: it will be recreated on your next game.
Connexion au classement indisponible pour l’instant.|Ranking connection unavailable right now.
Classement indisponible pour l’instant. Réessaie plus tard.|Ranking unavailable right now. Try again later.
Hors ligne : connecte-toi à Internet pour voir le classement mondial. Tes scores sont gardés et seront envoyés plus tard.|Offline: connect to the Internet to see the world ranking. Your scores are kept and will be sent later.
Chargement du classement…|Loading the ranking…
Tu n’apparais pas dans le classement mondial (case ci-dessous).|You don't appear in the world ranking (checkbox below).
Ton profil a été masqué du classement mondial par la modération.|Your profile was hidden from the world ranking by moderation.
Aucun joueur sur cette page.|No player on this page.
Choix enregistré.|Choice saved.
La coop en ligne n’est pas encore activée sur le serveur du jeu.|Online co-op is not enabled on the game server yet.
Serveur injoignable : vérifie Internet puis réessaie.|Server unreachable: check the Internet, then try again.
Connexion au serveur de coop indisponible pour l’instant.|Co-op server connection unavailable right now.
Connexion expirée : réessaie.|Connection expired: try again.
Salle impossible à ouvrir pour l’instant. Réessaie.|Can't open a room right now. Try again.
Connexion directe impossible entre vos deux réseaux (pare-feu, 4G ou Wi-Fi d’école). Essayez tous les deux sur un autre réseau (par exemple un partage de connexion), puis recréez la salle.|No direct connection between your two networks (firewall, 4G or school Wi-Fi). Both try another network (for example a hotspot), then create the room again.
Choix enregistré : tu n’apparaîtras pas dans le classement mondial.|Choice saved: you won't appear in the world ranking.
Tu n’apparais plus dans le classement mondial.|You no longer appear in the world ranking.
Envoi…|Sending…
Chapitre 2 : la forêt qui compile|Chapter 2: the compiling forest
Chapitre 3 : le cœur en fusion|Chapter 3: the molten core
Chapitre 4 : le dernier commit|Chapter 4: the last commit
Cinématique : la Forêt des Murmures|Cutscene: the Whispering Forest
Le portail du Mac s’ouvre sur une forêt de code.|The Mac's portal opens onto a forest of code.
Le terminal de la clairière|The clearing terminal
Reste dans la lumière du terminal jusqu’à 100 % de compilation.|Stay in the terminal's light until it is 100% compiled.
Les graines de code|The code seeds
Ramasse 4 graines dans les racines, puis rejoins le portail.|Collect 4 seeds among the roots, then reach the portal.
L’Élagueuse|The Pruner
La machine qui abat la forêt. Boss exclusif.|The machine cutting down the forest. Exclusive boss.
Cinématique : le Volcan|Cutscene: the Volcano
La terre se fend. Le monde recompile à toute vitesse.|The ground splits. The world recompiles at full speed.
La coulée|The lava flow
Atteins la sortie avant que la lave ne recouvre tout.|Reach the exit before the lava covers everything.
La Forge du Fork|The Fork's Forge
Détruis les 3 tourelles qui gardent la Forge.|Destroy the 3 turrets guarding the Forge.
Le Compilateur|The Compiler
La fournaise du cratère. Boss exclusif.|The crater's furnace. Exclusive boss.
Cinématique : la Banquise|Cutscene: the Ice Floe
Le dernier serveur du monde, gelé.|The world's last server, frozen.
Les antennes gelées|The frozen antennas
Réactive les 3 antennes pour ouvrir la route du Manoir.|Reactivate the 3 antennas to open the road to the Manor.
Le hall du Fork|The Fork's hall
Survis à 3 vagues de ses serviteurs.|Survive 3 waves of his servants.
Le Fork|The Fork
L’autre version de ton code. Boss final.|The other version of your code. Final boss.
Épilogue : le dernier commit|Epilogue: the last commit
Le retour au bureau.|Back to the desk.
Le portail du Mac s’ouvre sur une forêt. Les arbres murmurent des lignes de code.|The Mac's portal opens onto a forest. The trees whisper lines of code.
Ces arbres… ce sont mes fichiers ?|These trees… are they my files?
Au loin, une machine abat la forêt, arbre après arbre.|In the distance, a machine cuts down the forest, tree after tree.
Derrière la forêt, la terre se fend. Le Volcan recompile le monde à toute vitesse.|Beyond the forest, the ground splits. The Volcano recompiles the world at full speed.
Chaque fragment me rapproche de chez moi. Je continue.|Every fragment brings me closer to home. I keep going.
Au cœur du cratère, une fournaise transforme le code en armes.|At the heart of the crater, a furnace turns code into weapons.
La Banquise : le dernier serveur du monde, gelé pour ne plus rien perdre.|The Ice Floe: the world's last server, frozen so nothing else is lost.
Le Fork… une copie de mon jeu qui a continué sans moi.|The Fork… a copy of my game that carried on without me.
Dans le Manoir, il attend. Il a ta voix, et tes vieux bugs.|He waits in the Manor. He has your voice, and your old bugs.
Le Fork s’efface. Les fragments se rassemblent en un seul fichier.|The Fork fades. The fragments come together into a single file.
git merge fork : « Fusion réussie. »|git merge fork: "Merge successful."
3 h 13. Tu es de retour devant ton bureau. Une minute seulement a passé.|3:13 a.m. You are back at your desk. Only a minute has passed.
Bon. Cette fois, je fais une sauvegarde.|Right. This time, I'm making a backup.
Fin de l’Aventure. Merci d’avoir joué !|The end of the Adventure. Thanks for playing!
Ce terminal compile la forêt : sans lui, elle disparaît.|This terminal compiles the forest: without it, the forest disappears.
Alors je le protège. Combien de temps ?|Then I'll protect it. For how long?
Reste dans sa lumière jusqu’à 100 %. Les ronces vont tout faire pour t’en chasser.|Stay in its light until 100%. The brambles will do anything to push you out.
La moitié ! Tiens bon, ça compile !|Halfway! Hold on, it's compiling!
Compilation réussie. La forêt respire.|Compilation successful. The forest breathes.
Le portail s’ouvre à l’est. Vite !|The portal opens to the east. Quick!
Quatre graines de code sont tombées dans les racines. Ce sont des morceaux de ton programme.|Four code seeds fell among the roots. They are pieces of your program.
Je les ramasse, et on trouve qui coupe les arbres.|I'll pick them up, and we find out who's cutting the trees.
Une graine ! Attention, ça grouille autour.|A seed! Careful, it's swarming around here.
Les quatre graines ! J’entends une scie au bout du chemin…|All four seeds! I can hear a saw at the end of the path…
Tu es encore là, version 1 ? Mon Élagueuse va nettoyer ta forêt.|Still here, version 1? My Pruner will clean up your forest.
Qui parle ? Montre-toi !|Who's talking? Show yourself!
Cette voix vient du code. Détruis la machine d’abord !|That voice comes from the code. Destroy the machine first!
La machine est à terre. Qui était cette voix ?|The machine is down. Whose voice was that?
Elle a signé « le Fork ». Une copie de ton jeu… Elle s’est enfuie vers le Volcan.|It signed "the Fork". A copy of your game… It fled toward the Volcano.
Le Volcan recompile tout : la lave monte !|The Volcano is recompiling everything: the lava is rising!
Rejoins la sortie avant la fin du compte à rebours.|Reach the exit before the countdown ends.
Ouf… juste à temps.|Phew… just in time.
Mes tourelles gardent la Forge. Tu ne passeras pas, version 1.|My turrets guard the Forge. You shall not pass, version 1.
Trois tourelles. Détruis-les toutes pour couper son énergie.|Three turrets. Destroy them all to cut off his power.
Une de moins !|One down!
La Forge est éteinte. Mais quelque chose de très chaud se réveille au cœur du cratère…|The Forge is out. But something very hot is waking up at the heart of the crater…
C’est un four… géant ?|Is that a… giant oven?
Le Compilateur transforme ton vieux code en armes. Bon courage.|The Compiler turns your old code into weapons. Good luck.
Vise la grille ! Et surveille le ciel : des braises vont tomber.|Aim for the grate! And watch the sky: embers are about to fall.
Il refroidit…|It's cooling down…
Un fragment de plus ! Le Fork s’est réfugié au Manoir, derrière la Banquise.|One more fragment! The Fork took refuge in the Manor, beyond the Ice Floe.
Trois antennes gelées. Réactive-les pour ouvrir la route du Manoir.|Three frozen antennas. Reactivate them to open the road to the Manor.
Je reste à côté de chacune jusqu’à ce qu’elle s’allume, c’est ça ?|I stay next to each one until it lights up, right?
Exactement. Et le froid ne va pas t’aider.|Exactly. And the cold won't help you.
Antenne active !|Antenna online!
Le signal passe ! La porte du Manoir est ouverte.|The signal is through! The Manor's door is open.
Bienvenue chez moi. Ici, chaque ombre est une copie de toi.|Welcome to my home. Here, every shadow is a copy of you.
Trois vagues de ses serviteurs. Tiens bon !|Three waves of his servants. Hold on!
Encore debout ? Alors voici la suite.|Still standing? Then here's what comes next.
Plus personne. Il ne reste que lui.|Nobody left. Only he remains.
J’ai écrit ouvrirLaFaille(). Je voulais un monde sans toi pour me corriger.|I wrote ouvrirLaFaille(). I wanted a world without you to correct me.
Tu es mon code. Et un code, ça se corrige.|You are my code. And code can be fixed.
Tous les fragments brillent en toi. Vas-y !|All the fragments shine within you. Go!
Si tu me supprimes… tu supprimes une partie de ton jeu.|If you delete me… you delete part of your game.
Je ne te supprime pas. Je te fusionne.|I'm not deleting you. I'm merging you.
Le monde se stabilise… Tu peux rentrer chez toi.|The world is stabilizing… You can go home.
CLAIRIÈRE DU TERMINAL|TERMINAL CLEARING
LES RACINES|THE ROOTS
LA COUPE RASE|THE CLEAR-CUT
LA COULÉE|THE LAVA FLOW
LA FORGE DU FORK|THE FORK'S FORGE
LE CŒUR DU CRATÈRE|THE CRATER'S HEART
LES ANTENNES GELÉES|THE FROZEN ANTENNAS
LE HALL DU FORK|THE FORK'S HALL
LA SALLE DU MERGE|THE MERGE ROOM
Boss : l’Élagueuse|Boss: the Pruner
Boss : le Compilateur|Boss: the Compiler
Boss final : le Fork|Final boss: the Fork
Le portail est fermé : compile d’abord le terminal|The portal is closed: compile the terminal first
REGARDER|WATCH
Aventure terminée : merci d’avoir joué ! Chaque mission peut être rejouée.|Adventure complete: thanks for playing! Every mission can be replayed.
Progression sauvegardée après chaque mission réussie.|Progress is saved after every successful mission.
L’ÉLAGUEUSE|THE PRUNER
Machine du Fork|The Fork's machine
Elle coupe tout ce qui pousse dans la Forêt : chaque arbre est une ligne de ton code.|It cuts down everything that grows in the Forest: every tree is a line of your code.
LE COMPILATEUR|THE COMPILER
Fournaise du Fork|The Fork's furnace
Il transforme le code du Volcan en armes. Chaque erreur de compilation le rend plus chaud.|It turns the Volcano's code into weapons. Every compile error makes it hotter.
LE FORK|THE FORK
L’autre version de ton code|The other version of your code
Une copie de Luma Rush qui a continué sans toi. C’est lui qui a écrit ouvrirLaFaille().|A copy of Luma Rush that carried on without you. He is the one who wrote ouvrirLaFaille().
L’ÉLAGUEUSE CHARGE|THE PRUNER CHARGES
Saute par-dessus|Jump over it
ERREUR DE COMPILATION|COMPILE ERROR
Esquive les fenêtres|Dodge the windows
LE FORK PLONGE|THE FORK DIVES
Écarte-toi|Get out of the way
MERGE FORCÉ|FORCED MERGE
Des copies sortent du Fork|Copies pour out of the Fork
Classement de tous les joueurs qui ont accepté d’y apparaître. Les scores sont vérifiés par le serveur, mais le jeu tourne sur l’appareil : ce classement n’est|Ranking of every player who agreed to appear. Scores are checked by the server, but the game runs on the device: this ranking is
pas garanti|not guaranteed
contre la triche, et peut être modéré.|against cheating, and may be moderated.
Apparaître dans le classement mondial|Appear in the world ranking
PRÉCÉDENT|PREVIOUS
SUIVANT|NEXT
MONDIAL|WORLD
En ligne · non garanti|Online · not guaranteed
Le classement mondial n’est pas encore activé sur le serveur. Réessaie après la prochaine mise à jour.|The world ranking is not enabled on the server yet. Try again after the next update.
Crée d’abord ton profil dans l’onglet ENTRE AMIS (pseudo vérifié).|First create your profile in the FRIENDS tab (checked nickname).
Connexion au classement impossible pour l’instant.|Can't connect to the ranking right now.
Serveur injoignable : réessaie plus tard.|Server unreachable: try again later.
Classement en ligne non configuré sur cette version.|Online ranking is not configured in this version.
Personne n’est encore classé.|Nobody is ranked yet.
Classement indisponible pour l’instant.|Ranking unavailable right now.
Réglage impossible pour l’instant.|Setting unavailable right now.
SCORE|SCORE
DISTANCE|DISTANCE
Créez une salle, partagez le code, puis jouez ensemble : mêmes vagues, mêmes ennemis, mêmes boss. Un joueur à terre se relève si l’autre reste près de lui, ou à la fin de la vague.|Create a room, share the code, then play together: same waves, same enemies, same bosses. A downed player gets back up if the other stays close, or at the end of the wave.
Mêmes vagues, mêmes boss · salle et code|Same waves, same bosses · room and code
REVENIR DANS LA SALLE|BACK TO THE ROOM
Cette place n’est plus à toi : rejoins avec le code.|This seat is no longer yours: join with the code.
Retour dans la salle…|Returning to the room…
Cette salle n’existe plus.|This room no longer exists.
Retour impossible.|Unable to return.
L’hôte a fermé la salle.|The host closed the room.
DE RETOUR|BACK
AMI DÉCONNECTÉ|FRIEND DISCONNECTED
CONNEXION PERDUE|CONNECTION LOST
Tentative de reconnexion…|Trying to reconnect…
AMI PARTI|FRIEND LEFT
La partie continue|The game goes on
L’hôte a quitté : partie terminée.|The host left: game over.
Connexion perdue : partie terminée.|Connection lost: game over.
À TERRE ! RÉANIME-LE|DOWN! REVIVE THEM
RÉANIMÉ !|REVIVED!
DE RETOUR !|BACK UP!
À TERRE|DOWN
Toi|You
Records par personnage|Records by character
Mondes du BATTLE|BATTLE worlds
Dernières parties|Latest games
RECORD RUN|RUN RECORD
MEILLEURE VAGUE|BEST WAVE
MODE|MODE
RÉSULTAT|RESULT
DATE|DATE
Aucune partie terminée pour l’instant.|No finished game yet.
COOP · TERRAIN D’ESSAI|CO-OP · TEST GROUND
Code à 5 caractères|5-character code
COOP À DEUX|TWO-PLAYER CO-OP
Prototype réseau · salle et code|Network prototype · room and code
Prototype réseau : créez une salle, partagez le code, puis jouez chacun sur son appareil. Vous vous voyez en direct sur un terrain d’essai. Le combat partagé arrivera dans une prochaine étape.|Network prototype: create a room, share the code, then each play on your own device. You see each other live on a test ground. Shared combat will come in a later step.
CRÉER UNE SALLE|CREATE A ROOM
Code :|Code:
PRÊT|READY
PAS PRÊT|NOT READY
LANCER|START
Coop à deux|Two-player co-op
Code de la salle|Room code
En attente d’un ami…|Waiting for a friend…
Donne-lui le code ci-dessus|Give them the code above
Connexion directe en cours…|Connecting directly…
Salle ouverte. En attente de ton ami.|Room open. Waiting for your friend.
En attente du lancement par l’hôte.|Waiting for the host to start.
Touchez tous les deux PRÊT.|Both of you, tap READY.
Tout le monde est prêt : lance la partie !|Everyone is ready: start the game!
Connexion à la salle…|Joining the room…
Création de la salle…|Creating the room…
Salle introuvable : vérifie le code.|Room not found: check the code.
Cette salle est déjà complète.|This room is already full.
Le code fait 5 caractères (lettres et chiffres).|The code is 5 characters (letters and digits).
Trop de salles ouvertes : réessaie plus tard.|Too many rooms open: try again later.
Salle de coop injoignable. Sur l’ordinateur, lance « node tools/salle.js », puis réessaie.|Co-op room unreachable. On the computer, run “node tools/salle.js”, then try again.
La salle a expiré.|The room has expired.
Ton ami s’est déconnecté.|Your friend disconnected.
Ton ami a quitté la salle.|Your friend left the room.
Partie terminée|Game over
TERRAIN D’ESSAI COOP|CO-OP TEST GROUND
Mode AVENTURE|ADVENTURE mode
« Le Dernier Commit », chapitre 1 : un prologue au bureau, trois missions dans la faille, des dialogues et un boss inédit, le Mac possédé.|“The Last Commit”, chapter 1: a prologue at the desk, three missions in the rift, dialogue and a brand-new boss, the possessed Mac.
LA VILLE QUI BUGUE|THE GLITCHING CITY
LES FRAGMENTS DU PROGRAMME|THE PROGRAM FRAGMENTS
LE MAC POSSÉDÉ|THE POSSESSED MAC
Cinématique|Cutscene
Dialogue|Dialogue box
Le Dernier Commit|The Last Commit
Chapitre 1 : la ville qui bugue|Chapter 1: the glitching city
Prologue : le bureau|Prologue: the desk
Une ligne de code que tu n’as jamais écrite.|A line of code you never wrote.
La ville qui bugue|The glitching city
Rejoins le portail au bout de la rue. Mission : éliminer les bugs.|Reach the portal at the end of the street. Mission: wipe out the bugs.
Les fragments du programme|The program fragments
Récupère 3 fragments du code avant que la faille ne se referme.|Recover 3 code fragments before the rift closes.
Le Mac possédé|The possessed Mac
Ton propre ordinateur, habité par la faille. Boss.|Your own computer, inhabited by the rift. Boss.
3 h 12. Tu codes encore Luma Rush.|3:12 a.m. You are still coding Luma Rush.
git commit -m "dernier fix, promis"|git commit -m "last fix, I promise"
Allez… un dernier essai.|Come on… one last try.
Une ligne apparaît, que tu n’as jamais écrite : ouvrirLaFaille()|A line appears that you never wrote: openTheRift()
L’écran se tord. Le bureau est aspiré, puis toi.|The screen twists. The desk is sucked in, then you.
Mais… je fous quoi ici ?|But… what the heck am I doing here?
Enfin réveillé ! Je suis Luma… le héros que TU as codé.|Finally awake! I'm Luma… the hero YOU coded.
Luma ? Tu… parles ?|Luma? You… talk?
Et tes bugs aussi, ils bougent. Rejoins le portail au bout de la rue. Tire sur tout ce qui clignote.|And your bugs move too. Reach the portal at the end of the street. Shoot anything that flickers.
Des drones de débogage devenus fous. Saute sur les toits si ça chauffe !|Debug drones gone mad. Jump on the rooftops if it gets hot!
Pas si vite : il reste des bugs dans la rue. Le portail ne s’ouvrira pas.|Not so fast: there are still bugs in the street. The portal won't open.
Ce portail… il ressemble à ma barre de chargement.|This portal… it looks like my loading bar.
Normal. Tout ici vient de ton code. Viens.|Of course. Everything here comes from your code. Come on.
La salle des serveurs. Trois fragments de ton programme flottent ici.|The server room. Three fragments of your program float here.
Sans eux, impossible de rentrer chez toi. Récupère-les !|Without them, you can't go home. Grab them!
Un fragment ! Je reconnais ce code… c’est mon premier commit.|A fragment! I know this code… it's my first commit.
Les trois fragments ! Le portail suivant mène… à ton bureau ?|All three fragments! The next portal leads… to your desk?
C’est… mon Mac ?!|Is that… my Mac?!
C’est la faille qui l’habite. Vise l’écran, et méfie-toi de son clavier !|The rift lives inside it. Aim for the screen, and watch out for its keyboard!
Il s’éteint… J’ai battu mon propre ordinateur.|It's shutting down… I beat my own computer.
Un quatrième fragment s’en échappe. Il en reste d’autres : la Forêt, le Volcan, la Glace…|A fourth fragment escapes from it. There are more: the Forest, the Volcano, the Ice…
Quelqu’un a écrit cette ligne avant toi. Et il t’attend. À suivre…|Someone wrote that line before you. And they're waiting for you. To be continued…
RUE NÉON|NEON STREET
SALLE DES SERVEURS|SERVER ROOM
TON BUREAU, VERSION FAILLE|YOUR DESK, RIFT EDITION
Ton propre ordinateur|Your own computer
Il a vu chaque ligne de Luma Rush s’écrire. La faille lui a donné une voix.|It watched every line of Luma Rush being written. The rift gave it a voice.
VIRUS DÉTECTÉ|VIRUS DETECTED
Des bugs sortent de l’écran|Bugs crawl out of the screen
AVENTURE|ADVENTURE
Le Dernier Commit · chapitre 1|The Last Commit · chapter 1
PASSER|SKIP
SUITE|NEXT
Touche pour continuer|Tap to continue
REVOIR|WATCH AGAIN
REJOUER|PLAY AGAIN
Mission : rejoins le portail au bout de la rue|Mission: reach the portal at the end of the street
Mission : élimine les derniers bugs|Mission: wipe out the last bugs
Mission : rejoins le portail|Mission: reach the portal
Boss : le Mac possédé|Boss: the possessed Mac
Chapitre 1 terminé. La suite (Forêt, Volcan, Glace) arrivera dans une prochaine mise à jour.|Chapter 1 complete. The rest (Forest, Volcano, Ice) will come in a future update.
Les chapitres suivants arriveront dans une prochaine mise à jour.|The next chapters will come in a future update.
Mission échouée : réessaie, tes éclats sont gardés|Mission failed: try again, your shards are kept
Jusqu’à la vague 100|Up to wave 100
Faille instable à la vague 25, réveil du Néant à la 50, Nuit de la faille dès la 75, combat final à la 100. Après la 40, les mondes reviennent en cycles renforcés.|Unstable rift at wave 25, the Void awakens at 50, Night of the rift from 75, final battle at 100. After 40, the worlds return in reinforced cycles.
Éveil|Awakening
Atteindre la vague 50 en Battle|Reach wave 50 in Battle
Centurion de la faille|Rift centurion
Atteindre la vague 100 en Battle|Reach wave 100 in Battle
Éveillé|Awakened
Cent vagues|Hundred waves
FAILLE INSTABLE|UNSTABLE RIFT
Un ancien boss arrive avec son escorte|An old boss arrives with its escort
LE NÉANT S’ÉVEILLE|THE VOID AWAKENS
Événement majeur : affronte ton reflet|Major event: face your reflection
NUIT DE LA FAILLE|NIGHT OF THE RIFT
Désormais : ennemis plus rapides, plus d’élites|From now on: faster enemies, more elites
ÉPREUVE DU GARDIEN|GUARDIAN TRIAL
Vaincs le boss sans être touché : bonus de vague parfaite doublé|Beat the boss without being hit: perfect-wave bonus doubled
RENFORT|REINFORCEMENT
Un mini-boss du monde accompagne le boss|A mini-boss of this world joins the boss
Des colonnes d’énergie annoncées tombent : bouge !|Announced energy columns fall: keep moving!
GARDE D’ÉLITE|ELITE GUARD
Deux élites du monde escortent le boss|Two elites of this world escort the boss
Boss vaincu en moins de 90 s : bonus (aucune pénalité)|Beat the boss within 90 s: bonus (no penalty)
BOSS ÉVEILLÉ|AWAKENED BOSS
Nouvelle cadence : le boss attaque plus souvent|New rhythm: the boss attacks more often
ARÈNE DANGEREUSE|DANGEROUS ARENA
Le sol se dérobe sans cesse : reste en mouvement|The ground keeps giving way: stay on the move
ÉPREUVE FINALE|FINAL TRIAL
Boss renforcé, deux élites, colonnes d’énergie · sans être touché : bonus doublé|Stronger boss, two elites, energy columns · without being hit: bonus doubled
VAGUE 100|WAVE 100
Le Néant, forme finale|The Void, final form
La faille se déchire…|The rift tears open…
Le Néant : « Tu es allé trop loin. »|The Void: “You have gone too far.”
DERNIER COMBAT|FINAL BATTLE
MANOIR DES OMBRES|MANOR OF SHADOWS
Manoir des Ombres|Manor of Shadows
SALLE DU TRÔNE|THRONE ROOM
Spectre-valet|Phantom butler
Réapparaît derrière toi et te perturbe|Reappears behind you and scrambles you
Armure hantée|Haunted armor
Bouclier devant : frappe-la dans le dos|Shield in front: hit it from behind
Gargouille|Gargoyle
Pierre en hauteur, puis piqué : frappe-la quand elle remonte|Stone up high, then a dive: hit it as it climbs back
Chandelier vivant|Living candelabra
Flamme maudite (pas de soin) et bouffée d’ombre|Cursed flame (no healing) and a puff of shadow
Grand Majordome|Grand butler
Chevalier sans tête|Headless knight
ROI DES OMBRES|SHADOW KING
Maître du manoir|Master of the manor
Il a éteint chaque lumière du manoir pour ne plus voir ce qu’il avait perdu.|He put out every light in the manor so he would no longer see what he had lost.
LA TRAME DU VIDE|THE WEFT OF THE VOID
Conquérant des confins|Conqueror of the far reaches
Vaincre les boss des mondes 7 à 11 (Seigneur des cendres, Léviathan, Arbre-mère, Archonte, l’Oublié)|Defeat the bosses of worlds 7 to 11 (Lord of Ashes, Leviathan, Mother Tree, Archon, the Forgotten)
Voyageur des confins|Far-reaches traveler
Vague en partie accélérée|Wave in sped-up game
Parties RUN|RUN games
Parties BATTLE|BATTLE games
Vagues terminées|Waves cleared
Élites éliminées|Elites defeated
Distance totale|Total distance
Compétences utilisées|Skills used
Sauts|Jumps
Secrets trouvés|Secrets found
Version 4.9 — Cinq nouveaux mondes, boss en cinématique et menus simplifiés|Version 4.9 — Five new worlds, boss cinematics and simpler menus
Mondes 7 à 11|Worlds 7 to 11
Vagues 61 à 150 : l’Enfer ardent, les Abysses, la Forêt maudite, les Cieux brisés et la Dimension oubliée. Chaque monde a son décor, trois ennemis à lui, deux mini-boss et un boss en trois phases ; les quatre premiers ont leur musique, l’Oublié a la sienne pendant son combat.|Waves 61 to 150: the Blazing Inferno, the Abyss, the Cursed Forest, the Shattered Skies and the Forgotten Dimension. Each world has its own scenery, three enemies of its own, two mini-bosses and a three-phase boss; the first four have their own music, and the Forgotten has its own during its fight.
Cinq nouveaux boss|Five new bosses
Le Seigneur des cendres (vague 70), le Léviathan (80), l’Arbre-mère corrompu (90), l’Archonte des cieux (95) et l’Oublié (125). La première victoire contre chacun donne un skin exclusif.|The Lord of Ashes (wave 70), the Leviathan (80), the Corrupted Mother Tree (90), the Sky Archon (95) and the Forgotten (125). Your first win against each one gives an exclusive skin.
Accélérer les vagues|Speed up waves
Confort sur mobile|Mobile comfort
Nouveau réglage « Taille des menus » (85 à 130 %), séparé de la taille du HUD en partie. En RUN sur téléphone en paysage, ton personnage n’est plus caché sous le bouton GLISSE.|New “Menu size” setting (85 to 130%), separate from the in-game HUD size. In RUN on a phone in landscape, your character is no longer hidden under the SLIDE button.
Vagues plus fournies|Fuller waves
En BATTLE, le nombre d’ennemis continue de monter après la vague 20, avec un meilleur mélange d’ennemis au sol et volants (jamais plus de la moitié de volants à l’écran).|In BATTLE, the number of enemies keeps rising after wave 20, with a better mix of ground and flying enemies (never more than half flyers on screen).
Tirs plus percutants|More punchy shots
Chaque tir a plus d’impact : éclat blanc à la bouche du canon, étincelles qui rebondissent à l’impact et petite secousse pour les armes lourdes. Tout se coupe avec les réglages d’effets réduits.|Every shot hits harder: a white flash at the muzzle, sparks that bounce on impact and a small shake for heavy weapons. All of it turns off with the reduced effects settings.
Partie non classée : EASY MODE ne compte pas au classement.|Unranked game: EASY MODE does not count for the ranking.
Partie non classée : le mode DIFFICILE ne compte pas au classement.|Unranked game: HARD mode does not count for the ranking.
Partie non classée : une partie reprise ne compte pas au classement.|Unranked game: a resumed game does not count for the ranking.
Partie non classée : seules les parties RUN et BATTLE normales comptent au classement.|Unranked game: only normal RUN and BATTLE games count for the ranking.
Coop : reliques et compétences|Co-op: relics and skills
COOP en maintenance : elle revient bientôt. RUN, BATTLE en solo et AVENTURE restent disponibles.|Co-op is under maintenance: it will be back soon. RUN, solo BATTLE and ADVENTURE remain available.
En coop à deux, les 5 emplacements de relique de chaque joueur sont transmis à l’ami, et la 5e compétence fonctionne comme en solo. La COOP est temporairement en maintenance : elle revient bientôt.|In two-player co-op, each player’s 5 relic slots are passed to their friend, and the 5th skill works as in solo. Co-op is temporarily under maintenance: it will be back soon.
Menus simplifiés|Simpler menus
L’accueil garde une entrée par fonction : RUN, BATTLE, EASY MODE (sans boss), AVENTURE, CLASSEMENTS (mondial, entre amis, cet appareil), NOUVEAUTÉS, BOUTIQUE, PROFIL, COLLECTION (personnages, skins et thèmes) et SUCCÈS. La difficulté du RUN se choisit à la préparation, et l’avis se donne dans les réglages.|The home screen keeps one entry per feature: RUN, BATTLE, EASY MODE (no bosses), ADVENTURE, RANKINGS (world, friends, this device), WHAT’S NEW, SHOP, PROFILE, COLLECTION (characters, skins and themes) and ACHIEVEMENTS. RUN difficulty is chosen in preparation, and feedback is given in settings.
Reliques et compétences|Relics and skills
Jusqu’à 5 reliques : emplacements gagnés aux niveaux 12, 25, 35 et 45, ou achetés plus tôt, dans une collection en grille plus claire. 5e compétence au niveau 30. À la préparation, un toucher équipe ou retire une compétence, sans passer par MODIFIER.|Up to 5 relics: slots earned at levels 12, 25, 35 and 45, or bought earlier, in a clearer grid collection. 5th skill at level 30. In preparation, one tap equips or removes a skill, no more EDIT step.
Boss en cinématique|Boss cinematics
Les boss de monde, le Roi du Néant et l’Œil de la faille entrent en scène avec leur propre cinématique (un toucher la passe). À partir du monde 5, ils résistent bien davantage, même quand tu accélères les vagues, et un seul coup ne saute plus de phase.|World bosses, the Void King and the Rift Eye make their entrance with their own cinematic (tap to skip). From world 5 on, they are much tougher, even when you speed up waves, and a single hit no longer skips a phase.
BATTLE : les pièces reviennent au sol|BATTLE: coins drop on the ground again
Les ennemis vaincus lâchent de nouveau leurs pièces : elles volent vers toi, et celles qui restent sont ramassées en fin de vague. Les vagues sont plus fournies au fil des mondes, mieux réparties entre ennemis au sol et volants. Les boss des vagues 110 à 150 donnent une prime en plus.|Defeated enemies drop their coins again: they fly to you, and any left are collected at the end of the wave. Waves get bigger world after world, with a better mix of ground and flying enemies. Bosses of waves 110 to 150 give an extra bonus.
En BATTLE, commence directement à une vague que tu as déjà atteinte, contre des éclats : le prix exact s’affiche avant de payer. Les atouts des vagues sautées sont choisis pour toi ; la partie compte dans un record à part.|In BATTLE, start straight at a wave you already reached, for shards: the exact price shows before you pay. Perks for skipped waves are picked for you; the game counts toward a separate record.
Affichage|Display
Taille de l’interface|Interface size
Toucher pour passer ›|Tap to skip ›
COMBAT !|FIGHT!
Taille des menus|Menu size
Taille du HUD en partie|In-game HUD size
Menus, boutons, boutique, collection, réglages et écrans de choix, partout dans le jeu (limitée sur les petits écrans pour que tout reste visible).|Menus, buttons, shop, collection, settings and selection screens, everywhere in the game (limited on small screens so everything stays visible).
HUD et marges : le score, les cœurs, les éclats et la pause en partie (utile si un bord est caché). Le jeu lui-même ne change pas.|HUD and margins: score, hearts, shards and pause in game (useful if an edge is hidden). The game itself does not change.
Marge sur les côtés|Side margin
Marge en haut|Top margin
RÉINITIALISER L’AFFICHAGE|RESET DISPLAY
Déplace le score, les cœurs, les éclats et la pause vers l’intérieur de l’écran (utile si un bord est caché). Le jeu lui-même ne change pas.|Moves the score, hearts, shards and pause inward (handy if an edge is hidden). The game itself doesn’t change.
✓ TERMINÉ|✓ DONE
✎ MODIFIER|✎ EDIT
Tenue immaculée|Spotless outfit
Streetwear rouge|Red streetwear
Camouflage nuit|Night camo
Tenue du créateur|Creator’s outfit
Tenue de Luckenson|Luckenson’s outfit
Diablotin de braise|Ember imp
Plonge sur toi : sa trajectoire s’affiche avant|Dives at you: its path shows first
Cracheur de magma|Magma spitter
Fait pleuvoir de la lave là où tu te tiens : bouge|Rains lava where you stand: move
Garde de la forteresse|Fortress guard
Lève son bouclier puis frappe : saute ou recule|Raises its shield then bashes: jump or back off
Méduse abyssale|Abyssal jellyfish
Ses filaments s’illuminent, puis une onde tombe sous elle : écarte-toi|Its tendrils light up, then a shock falls below it: step aside
Requin des profondeurs|Deep shark
Ses yeux rougissent, puis il charge au ras du sol : saute|Its eyes turn red, then it charges low: jump
Baudroie|Anglerfish
Son leurre s’allume et vise : le tir part quand la ligne se fige|Its lure lights up and aims: it fires when the line freezes
Ronce vivante|Living bramble
Des épines jaillissent sous tes pieds : la zone est marquée avant|Thorns burst under your feet: the spot is marked first
Sylvain maudit|Cursed sylvan
S’accroupit puis bondit sur toi : esquive au dernier moment|Crouches then leaps at you: dodge at the last moment
Spore errante|Drifting spore
Relâche un nuage de poison au sol : ne reste pas dessous|Drops a poison cloud on the ground: don’t stay under it
Harpie des vents|Wind harpy
Traverse l’écran à ta hauteur : sa ligne de vol est marquée|Sweeps across at your height: its flight line is marked
Sentinelle céleste|Sky sentinel
Appelle la foudre sur toi : la colonne est annoncée|Calls lightning on you: the column is shown first
Gardien ailé|Winged guardian
Se cabre puis fonce : saute par-dessus|Rears up then charges: jump over it
Fragment dimensionnel|Dimensional shard
Se téléporte au-dessus de toi puis retombe : la destination est marquée|Teleports above you then drops: the spot is marked
Rôdeur du néant|Void prowler
Ouvre un vortex qui t’attire : cours dans l’autre sens|Opens a vortex that pulls you in: run the other way
Prisme oublié|Forgotten prism
Son œil rougit puis il tire trois éclats : passe entre eux|Its eye turns red then it fires three shards: slip between them
Prince des braises|Prince of embers
Gardien de la porte|Gatekeeper
Reine des méduses|Jellyfish queen
Mâchoire des abysses|Jaws of the abyss
Roncier ancestral|Ancient briar
Sylvain hurleur|Howling sylvan
Reine des tempêtes|Storm queen
Griffon d’or|Golden griffin
Cœur fracturé|Fractured heart
Dévoreur d’étoiles|Star devourer
ENFER ARDENT|BLAZING INFERNO
LA FORTERESSE|THE FORTRESS
Enfer ardent|Blazing Inferno
LE SEIGNEUR DES CENDRES|THE LORD OF ASHES
Maître de la forteresse|Master of the fortress
Il a forgé sa couronne dans la lave qui coulait par la première faille.|He forged his crown in the lava that poured through the first rift.
Cendre royale|Royal ash
Seigneur des cendres|Lord of ashes
LES ABYSSES|THE ABYSS
LA FOSSE|THE TRENCH
Les Abysses|The Abyss
LE LÉVIATHAN|THE LEVIATHAN
Souverain des abysses|Sovereign of the deep
Il dormait sous la cité engloutie. Les failles ont fait trembler son lit.|It slept beneath the sunken city. The rifts shook its bed.
Marée noire|Black tide
Plongeur des abysses|Abyss diver
FORÊT MAUDITE|CURSED FOREST
LA CLAIRIÈRE NOIRE|THE BLACK GLADE
Forêt maudite|Cursed Forest
L’ARBRE-MÈRE CORROMPU|THE CORRUPTED MOTHER TREE
Cœur de la forêt maudite|Heart of the cursed forest
La sœur du Gardien des Racines. Le Néant a coulé dans sa sève.|Sister of the Root Guardian. The Void flowed into her sap.
Sève maudite|Cursed sap
Druide corrompu|Corrupted druid
CIEUX BRISÉS|SHATTERED SKIES
LE SANCTUAIRE|THE SANCTUARY
Cieux brisés|Shattered Skies
L’ARCHONTE DES CIEUX|THE SKY ARCHON
Gardien des îles brisées|Keeper of the broken isles
Il veille sur ce qui reste du ciel depuis que le Roi du Néant l’a brisé.|He watches over what is left of the sky since the Void King shattered it.
Séraphin d’or|Golden seraph
Gardien céleste|Celestial guardian
DIMENSION OUBLIÉE|FORGOTTEN DIMENSION
LE POINT ZÉRO|POINT ZERO
Dimension oubliée|Forgotten Dimension
L’OUBLIÉ|THE FORGOTTEN
Ce qui reste quand tout s’efface|What remains when everything fades
Chaque niveau effacé, chaque idée abandonnée a fini ici. Il se souvient de tout.|Every erased level, every abandoned idea ended up here. It remembers everything.
Voile de l’oubli|Veil of oblivion
Voyageur oublié|Forgotten traveler
LA LAVE MONTE|THE LAVA RISES
Saute au bon moment|Jump at the right time
CHARGE DE CENDRES|ASH CHARGE
TOURBILLON|WHIRLPOOL
Nage dans l’autre sens|Swim the other way
MUR D’ÉPINES|WALL OF THORNS
Reste au sol|Stay on the ground
LA FORÊT SE VENGE|THE FOREST STRIKES BACK
Change de côté|Switch sides
BOURRASQUE|GUST
Résiste au vent|Hold against the wind
JUGEMENT|JUDGMENT
Écarte-toi du point d’impact|Get away from the impact point
SINGULARITÉ|SINGULARITY
DIMENSION RENVERSÉE|DIMENSION FLIPPED
Saute, puis reste au sol|Jump, then stay on the ground
Gardienne de l’abîme|Keeper of the abyss
Elle recoud le Néant avec les fils de chaque course abandonnée.|It sews the Void back together with the threads of every abandoned run.
Glitchling|Glitchling
Se téléporte à côté de toi : sa destination est marquée|Teleports next to you: its destination is marked
Rongeur de code|Code gnawer
Crache une flaque qui empoisonne : ne reste pas dedans|Spits a poisonous puddle: don't stay in it
Œil corrompu|Corrupted eye
Rayon annoncé à ta hauteur : change d’étage|Announced beam at your height: change level
Fragment d’ombre|Shadow shard
Lâche une goutte d’obscurité : écarte-toi|Drops a blob of darkness: step aside
Marcheur du vide|Void walker
Ses yeux rougissent, puis il charge : saute par-dessus|Its eyes turn red, then it charges: jump over it
Reflet|Reflection
Se place en miroir de toi et tire : la ligne se fige avant le tir|Mirrors your position and shoots: the line locks before the shot
Glitch primordial|Primordial glitch
Rongeur-roi|Gnawer king
Reflet parfait|Perfect reflection
Colosse du vide|Void colossus
FAILLE CORROMPUE|CORRUPTED RIFT
LE SEUIL|THE THRESHOLD
Faille corrompue|Corrupted rift
ABÎME DU NÉANT|ABYSS OF THE VOID
LE MÉTIER|THE LOOM
Abîme du Néant|Abyss of the Void
LE VIDE ASPIRE|THE VOID PULLS
Cours dans l’autre sens|Run the other way
EXTINCTION|BLACKOUT
Les lumières s’éteignent|The lights go out
Le Manoir des Ombres|The Manor of Shadows
Vagues 31 à 40 : planchers maudits, lustres qui tombent, Spectres-valets, Armures hantées, Gargouilles et Chandeliers, puis le Roi des ombres.|Waves 31 to 40: cursed floors, falling chandeliers, Phantom butlers, Haunted armors, Gargoyles and Candelabras, then the Shadow King.
Réduire l’obscurité|Reduce darkness
Obscurité réduite : les effets qui assombrissent l’écran (Manoir, Nuée nocturne) laissent voir plus loin.|Reduced darkness: effects that darken the screen (Manor, Night swarm) let you see further.
BANQUISE DU TITAN|TITAN'S ICE FIELD
Banquise du Titan|Titan's Ice Field
COL DU TITAN|TITAN'S PASS
Givrelin|Frostling
Bondit sur toi et ralentit à l’atterrissage|Leaps at you and slows on landing
Ours de gel|Frost bear
Lève la patte puis frappe fort : recule|Raises its paw, then hits hard: back off
Éclat flottant|Floating shard
Tire trois éclats de glace en éventail|Fires three ice shards in a fan
Lancier de glace|Ice lancer
Vise puis lance un javelot qui gèle|Aims, then throws a freezing javelin
Roi des Givrelins|Frostling king
Grand Ours blanc|Great white bear
TITAN DU GIVRE|FROST TITAN
Gardien du col|Guardian of the pass
Endormi sous la banquise depuis le premier hiver ; la faille l’a réveillé en plein rêve.|Asleep under the ice since the first winter; the rift woke it mid-dream.
La Banquise du Titan|The Titan's Ice Field
Vagues 21 à 30 : sol glissant, eau glacée, stalactites, Givrelins, Ours de gel, Éclats flottants et Lanciers, puis le Titan du givre.|Waves 21 to 30: slippery ground, icy water, icicles, Frostlings, Frost bears, Floating shards and Lancers, then the Frost Titan.
CALDEIRA|CALDERA
Caldeira|Caldera
CŒUR DU CRATÈRE|HEART OF THE CRATER
Braisard|Emberling
S’embrase puis brûle tout autour de lui|Flares up, then burns everything around it
Salamandre|Salamander
File au ras du sol et brûle|Dashes along the ground and burns
Obsidien|Obsidian
Carapace solide : frappe-le après son coup au sol|Hard shell: hit it after its ground slam
Cendre volante|Flying cinder
Lâche des braises par-dessus toi|Drops embers on you from above
Grand Braisier|Great Emberling
Titan d’obsidienne|Obsidian titan
COLOSSE DE LAVE|LAVA COLOSSUS
Gardien du cratère|Guardian of the crater
La faille a réveillé la montagne ; elle s’est levée pour la refermer, et n’a jamais su s’arrêter.|The rift woke the mountain; it rose to close it, and never learned to stop.
La Caldeira|The Caldera
Vagues 11 à 20 : lave, geysers de feu, Braisards, Salamandres, Obsidiens à carapace et Cendres volantes, puis le Colosse de lave.|Waves 11 to 20: lava, fire geysers, Emberlings, Salamanders, shelled Obsidians and Flying cinders, then the Lava Colossus.
Équilibrage mesuré|Measured balance
Nocturne et Striker gagnent 1 PV ; Givre, Roquettes et Arc voltaïque frappent plus fort ; un tir rapide ne traverse plus un ennemi collé à toi.|Nocturne and Striker gain 1 HP; Frost, Rockets and Volt arc hit harder; a fast shot no longer passes through an enemy right next to you.
Semeur de mines|Mine layer
Lance une mine sous l’ennemi le plus proche : elle s’arme, explose à son passage et bondit sur les volants qui passent au-dessus. 4 mines à la fois.|Throws a mine under the nearest enemy: it arms, explodes as the enemy passes and leaps at flying enemies overhead. 4 mines at a time.
Canon à charge|Charge cannon
Maintiens pour charger, relâche pour tirer : jusqu’à 4,5 fois plus de dégâts, et la charge complète traverse tout.|Hold to charge, release to fire: up to 4.5 times the damage, and a full charge pierces everything.
Marteau sismique|Seismic hammer
Une onde court au sol, traverse les ennemis et les étourdit 0,6 s. Contre un volant, elle part en tir direct, sans étourdir.|A wave runs along the ground, passes through enemies and stuns them for 0.6 s. Against a flying enemy, it fires straight, without stunning.
Rayon prisme|Prism ray
Plus tu restes sur la même cible, plus il brûle : jusqu’à 2 fois les dégâts. Changer de cible remet à zéro.|The longer you stay on the same target, the more it burns: up to 2 times the damage. Switching targets resets it.
Champ de mines|Minefield
Une mine de plus en même temps|One more mine at a time
Pleine charge|Full charge
Charge 25 % plus rapide|Charges 25% faster
Réplique|Aftershock
Étourdissement +0,3 s|Stun +0.3 s
Pixel parfait|Pixel perfect
MAÎTRISE|MASTERY
MAÎTRISE MAX|MASTERY MAX
Arme non possédée|Weapon not owned
FOCUS ×2|FOCUS ×2
Fiches détaillées, comparaison avec ton équipement, synergies gagnées ou perdues et équipement automatique.|Detailed cards, comparison with your gear, synergies gained or lost, and auto-equip.
Conseils mesurés|Measured advice
Entre les vagues, les conseils tiennent compte de ta partie : ce qui t’a blessé, le temps que mettent les ennemis à tomber et ton style de jeu.|Between waves, advice takes your game into account: what hurt you, how long enemies take to fall and your play style.
poison et brûlure|poison and burns
pièges et projectiles|traps and projectiles
coups divers|other hits
en mouvement|on the move
posé|steady
mixte|mixed
Mesuré : tu joues en mouvement, la vitesse te sert.|Measured: you play on the move, speed helps you.
Mesuré : tu restes souvent sur place et tu encaisses. Plus de vitesse aide à esquiver.|Measured: you often stand still and take hits. More speed helps you dodge.
Vague précédente sans dégât : tu peux miser sur l’attaque|No damage taken last wave: you can go for offense
Tu joues en mouvement : la vitesse paie|You play on the move: speed pays off
Tu restes sur place en encaissant : bouge davantage|You stand still and take hits: move more
▲ MIEUX|▲ BETTER
▼ MOINS BIEN|▼ WORSE
= ÉQUIVALENTE|= EQUAL
Coursier de lumière, fidèle depuis la première course.|Light courier, loyal since the very first run.
Polyvalent : recharge des compétences −10 %|All-rounder: skill cooldowns −10%
Un vieux robot 8-bit qui refuse la retraite.|An old 8-bit robot who refuses to retire.
Cosmétique : aucun bonus, tout le style|Cosmetic: no bonus, all style
Lame rapide à l’écharpe de feu. Frappe avant qu’on la voie.|A swift blade with a fiery scarf. Strikes before being seen.
Agile : double saut +20 %, esquive rechargée 30 % plus vite|Agile: double jump +20%, dodge recharges 30% faster
Un mur blindé sur deux jambes. Lent, mais il encaisse.|An armoured wall on two legs. Slow, but tough.
Résistant : +2 PV, bouclier +40 %|Tough: +2 HP, shield +40%
Rōnin cybernétique à la lame de plasma, maître du combo en trois coups.|Cyber ronin with a plasma blade, master of the three-hit combo.
Combattant : +1 PV, dégâts de mêlée +25 %|Fighter: +1 HP, melee damage +25%
Sphère d’ingénierie toujours suivie de son mini-drone.|An engineering sphere always followed by its mini drone.
Technologique : drone personnel permanent|Tech: permanent personal drone
Une étoile qui a choisi de courir. Son énergie brûle tout.|A star that chose to run. Its energy burns everything.
Offensive : attaque et laser +35 %|Offensive: attack and laser +35%
Un squelette de faille libéré par la chute du Roi-Os.|A rift skeleton freed by the fall of the Bone King.
Immortel : une seconde chance gratuite par partie|Undying: one free second chance per game
Héritière de la Nuée. Ne touche presque jamais le sol.|Heir of the Swarm. Almost never touches the ground.
Vol : un saut aérien supplémentaire|Flight: one extra air jump
Personne ne sait d’où il vient. Certains disent : d’un vieux code.|Nobody knows where it came from. Some say: from an old code.
Cosmétique : traînée spectrale|Cosmetic: ghostly trail
Braise|Ember
Feu|Fire
Menthe|Mint
Nature|Nature
Glace|Ice
Néant|Void
Ombre|Shadow
Robot doré|Golden robot
Galaxie|Galaxy
Prisme|Prism
Fantôme|Ghost
Chrome Oméga|Omega Chrome
Œil Rouge|Red Eye
Os d’ivoire|Ivory Bone
Sépulcre|Sepulchre
Nuit d’encre|Ink Night
Lune pâle|Pale Moon
Lave vive|Live Lava
Obsidienne|Obsidian
Éclipse|Eclipse
Aurore prismatique|Prismatic Dawn
Abysse|Abyss
Vole quelques secondes au-dessus des obstacles et des attaques au sol.|Fly for a few seconds above obstacles and ground attacks.
Bouclier|Shield
Bulle qui absorbe les collisions et les attaques pendant sa durée.|A bubble that absorbs hits and attacks while it lasts.
Hypervitesse|Hyperspeed
Accélère et pulvérise les dangers traversés.|Speed up and smash every danger you pass through.
Rayon d’énergie droit devant : détruit obstacles et ennemis.|A straight energy beam that destroys obstacles and enemies.
Bombe énergétique|Energy bomb
Onde de choc qui frappe tout autour de toi.|A shockwave that hits everything around you.
Aimant|Magnet
Attire les éclats et bonus proches.|Pulls in nearby shards and power-ups.
Seconde chance|Second chance
Survis une fois à un coup fatal (1 fois par partie, automatique).|Survive one fatal hit (once per game, automatic).
Drone protecteur|Guardian drone
Un drone t’accompagne et tire sur les dangers.|A drone follows you and shoots at dangers.
Bouclier longue durée|Long-lasting shield
+0,8 s de bouclier par niveau|+0.8 s of shield per level
Réservoir de jetpack|Jetpack tank
+0,5 s de vol par niveau|+0.5 s of flight per level
Cristal de laser|Laser crystal
+20 % de puissance laser et bombe par niveau|+20% laser and bomb power per level
Bobine d’aimant|Magnet coil
+40 de portée et +1 s par niveau|+40 range and +1 s per level
Processeur de drone|Drone processor
+15 % de cadence et de dégâts par niveau|+15% fire rate and damage per level
Prospecteur|Prospector
+5 % d’éclats gagnés par niveau|+5% shards earned per level
Surcadençage|Overclock
−5 % de temps de recharge par niveau|−5% cooldown per level
Blaster néon|Neon blaster
Fiable, équilibré.|Reliable and balanced.
Mitraillette pulse|Pulse SMG
Cadence infernale, faibles dégâts.|Insane fire rate, low damage.
Revolver lourd|Heavy revolver
Lent mais chaque balle compte.|Slow, but every bullet counts.
Fusil à dispersion|Scatter gun
Cinq plombs : dévastateur de près.|Five pellets: devastating up close.
Pistolet laser|Laser pistol
Traverse deux ennemis.|Pierces two enemies.
Transperce toute la ligne.|Pierces the whole line.
Lance-roquettes|Rocket launcher
Explosion de zone.|Area explosion.
La ville néon originelle.|The original neon city.
Crépuscule néon|Neon dusk
Aurore glacée|Frozen dawn
Fournaise|Furnace
Abysse électrique|Electric abyss
Monde glacé|Frozen world
Glaciers, aurores et neige qui tombe.|Glaciers, auroras and falling snow.
Banquise|Ice floe
Aurore boréale|Northern lights
Nuit polaire|Polar night
Cristal|Crystal
Monde volcanique|Volcanic world
Roche en fusion et pluie de braises.|Molten rock and raining embers.
Coulée|Lava flow
Cendres|Ashes
Cœur ardent|Burning core
Nébuleuses et astéroïdes flottants.|Nebulae and floating asteroids.
Nébuleuse|Nebula
Bras spiral|Spiral arm
Vide|Void
Forêt magique|Magic forest
Arbres géants, champignons et lucioles.|Giant trees, mushrooms and fireflies.
Sous-bois|Undergrowth
Clairière|Clearing
Brume|Mist
Lune des fées|Fairy moon
Univers futuriste|Future universe
Mégastructures blanches et anneaux orbitaux.|White megastructures and orbital rings.
Orbite|Orbit
Hyperespace|Hyperspace
SENTINELLE OMÉGA|OMEGA SENTINEL
Gardienne de la piste|Guardian of the track
Une IA de sécurité devenue folle depuis l’ouverture des failles.|A security AI gone mad since the rifts opened.
ROI-OS|BONE KING
Souverain des cryptes|Ruler of the crypts
Le roi d’un royaume oublié, traîné dans le monde néon par une faille.|King of a forgotten realm, dragged into the neon world by a rift.
NUÉE NOCTURNE|NIGHT SWARM
Reine des chauves-souris|Queen of bats
Mille ailes, un seul cri. Elle éteint les villes qu’elle survole.|A thousand wings, one scream. Cities go dark beneath her.
COLOSSE MAGMA|MAGMA COLOSSUS
Cœur du volcan|Heart of the volcano
Un golem de roche en fusion. Chaque pas fait trembler la piste.|A molten rock golem. Every step shakes the track.
PRISME ÉCLIPSE|ECLIPSE PRISM
Entité rare|Rare entity
Une entité cristalline qu’on n’aperçoit qu’une fois sur des dizaines.|A crystal being seen only once in dozens of runs.
LE NÉANT|THE VOID
Ton reflet, nourri par chaque course perdue.|Your reflection, fed by every lost run.
Scarabot|Scarabot
Petit robot rapide|Small fast robot
Chauve-souris de faille|Rift bat
Volante, imprévisible|Flying, unpredictable
Squelette de faille|Rift skeleton
Résistant, frappe au contact|Sturdy, strikes up close
Explose près de toi|Explodes near you
Drone tireur|Gunner drone
Tire à distance|Shoots from afar
Pylône sniper|Sniper pylon
Laser chargé, à esquiver en sautant|Charged laser: jump to dodge
Golem blindé|Armoured golem
Très résistant, fonce sur toi|Very tough, charges at you
Chauve-souris dorée|Golden bat
Rare : fuit, mais rapporte gros|Rare: it flees, but pays big
Capitaine Os|Captain Bone
Golem Alpha|Alpha Golem
Puissance|Power
Dégâts +20 %|Damage +20%
Frénésie|Frenzy
Cadence d’attaque +15 %|Attack speed +15%
Vitalité|Vitality
+1 PV max et soin|+1 max HP and heal
Soin complet|Full heal
Tous les PV restaurés|All HP restored
Vélocité|Velocity
Vitesse +12 %|Speed +12%
Concentration|Focus
Recharge des compétences −15 %|Skill cooldowns −15%
Œil de lynx|Eagle eye
15 % de coups critiques (x2)|15% critical hits (x2)
Vampirisme|Vampirism
+1 PV tous les 20 ennemis|+1 HP every 20 enemies
Cupidité|Greed
Éclats +25 % cette partie|Shards +25% this game
Premier sang de faille|First rift blood
Battre son premier boss|Beat your first boss
Cinq chiffres|Five digits
Atteindre 10 000 points en Run|Reach 10,000 points in Run
Légende de la piste|Track legend
Atteindre 50 000 points en Run|Reach 50,000 points in Run
Parcourir 5 000 m en une partie|Run 5,000 m in one game
Survivant|Survivor
Atteindre la vague 10 en Battle|Reach wave 10 in Battle
Gladiateur|Gladiator
Terminer 20 vagues au total|Clear 20 waves in total
Pluie d’éclats|Shard rain
Collecter 1 000 éclats au total|Collect 1,000 shards in total
Fortune néon|Neon fortune
Collecter 10 000 éclats au total|Collect 10,000 shards in total
Petite équipe|Small team
Débloquer 3 personnages|Unlock 3 characters
Collectionneur|Collector
Débloquer 10 personnages|Unlock 10 characters
Sans filet|No safety net
Parcourir 1 000 m sans aucun bouclier|Run 1,000 m without any shield
Intouchable|Untouchable
Battre un boss sans subir de dégâts|Beat a boss without taking damage
Chasseur de failles|Rift hunter
Vaincre 10 boss|Defeat 10 bosses
Frôleur|Close caller
50 frôlements au total|50 near misses in total
Exterminateur|Exterminator
Éliminer 500 ennemis|Defeat 500 enemies
Tueur d’élites|Elite slayer
Éliminer 25 élites|Defeat 25 elites
Vétéran|Veteran
Atteindre le niveau 10|Reach level 10
Maître des failles|Rift master
Atteindre le niveau 25|Reach level 25
Accro|Hooked
Jouer 50 parties|Play 50 games
Antiquaire|Antiquarian
Posséder 20 objets différents|Own 20 different items
Mythe vivant|Living myth
Obtenir un objet mythique|Get a mythic item
Globe-trotteur|Globetrotter
Posséder tous les thèmes|Own every theme
Curieux|Curious
Trouver l’œuf doré|Find the golden egg
Vieux réflexes|Old reflexes
Entrer un très vieux code au menu|Enter a very old code on the menu
Il connaît mon nom|It knows my name
Écrire le nom du héros au menu|Type the hero’s name on the menu
La salle cachée|The hidden room
Trouver la salle cachée|Find the hidden room
Face au Néant|Facing the Void
Vaincre le Néant|Defeat the Void
Éclipse dorée|Golden eclipse
Vivre l’éclipse dorée en Run|Live through the golden eclipse in Run
Commun|Common
Épique|Epic
Légendaire|Legendary
Mythique|Mythic
Briseur de faille|Rift Breaker
Cinq Chiffres|Five Figures
Marathonien néon|Neon Marathoner
Dernier Debout|Last One Standing
Glaneur d’éclats|Shard Gatherer
Fortune Néon|Neon Tycoon
Chef de bande|Crew Leader
Grand Collectionneur|Grand Collector
Sans Filet|Daredevil
Vétéran de la faille|Rift Veteran
Infatigable|Tireless
Mythe Vivant|Walking Myth
Dénicheur|Treasure Finder
Vieille École|Old School
Confident de Luma|Luma’s Confidant
Passe-Muraille|Wall Walker
Vainqueur du Néant|Voidbreaker
Témoin de l’Éclipse|Eclipse Witness
Quelque chose brille parfois très haut au-dessus de la piste.|Sometimes something shines very high above the track.
Au menu, les joueurs d’autrefois connaissent la combinaison.|On the menu, old-school players know the combo.
Au menu, appelle le héros par son nom.|On the menu, call the hero by name.
Le logo en sait plus qu’il n’en a l’air.|The logo knows more than it shows.
Ce qui dort derrière la porte cachée peut être vaincu.|What sleeps behind the hidden door can be beaten.
Pendant une course, le ciel devient très rarement doré.|During a run, very rarely, the sky turns gold.
RUN : nouvelle difficulté HARDCORE, avec son propre record.|RUN: new HARDCORE difficulty with its own best score.
Boss plus lisibles : dangers en rouge et violet, nouvelles animations et nouveaux sons.|Clearer bosses: dangers in red and purple, new animations and sounds.
Jeton x2 éclats, calendrier de connexion et partage du score.|x2 shard token, login calendar and score sharing.
Succès classés avec leur progression, bestiaire illustré, nouveau skin Stickman.|Sorted achievements with progress, illustrated bestiary, new Stickman skin.
Joystick, visée vers le bas, esquive et Striker corrigés.|Fixed joystick, downward aim, dodge and Striker.
Le jeu est disponible en français et en anglais.|The game is available in French and English.
Défie tes amis avec un lien d’invitation. Menus, affichage mobile et titres revus.|Challenge friends with an invite link. Reworked menus, mobile display and titles.
Saute|Jump
Touche le bouton SAUT.|Tap the JUMP button.
Appuie sur la touche de saut.|Press the jump key.
Double saut|Double jump
En l’air, touche SAUT une 2ᵉ fois.|In the air, tap JUMP again.
En l’air, appuie encore sur saut.|In the air, press jump again.
Glisse|Slide
Touche GLISSE.|Tap SLIDE.
Appuie sur la touche de glissade.|Press the slide key.
Course|Running
Combat|Combat
Progression|Progress
3e emplacement de compétence|3rd skill slot
2e emplacement de relique|2nd relic slot
3e emplacement de relique|3rd relic slot
4e emplacement de relique|4th relic slot
5e emplacement de relique|5th relic slot
5e emplacement de compétence|5th skill slot
Nova disponible en boutique|Nova available in the shop
Lame du coursier|Courier’s blade
Épée du gardien|Guardian’s sword
Rapière d’argent|Silver rapier
Cimeterre des dunes|Dune scimitar
Lame de braise|Ember blade
Épée d’émeraude|Emerald sword
Lame solaire|Solar blade
Lance de patrouille|Patrol spear
Lance au ruban|Ribbon spear
Trident des abysses|Abyss trident
Grande lame|Greatblade
Hachette|Hatchet
Hache double|Double axe
Pioche de mineur|Miner’s pickaxe
Hallebarde lunaire|Moon halberd
Arc de chasse|Hunting bow
Arbalète|Crossbow
Arc long|Longbow
Arc runique|Runic bow
Bâton noueux|Gnarled staff
Bâton de lierre|Ivy staff
Crosse dorée|Golden crook
Sceptre de rubis|Ruby sceptre
Bouclier de bois|Wooden shield
Pavois d’acier|Steel pavise
Rondache de bronze|Bronze buckler
Égide dorée|Golden aegis
Fiole écarlate|Scarlet vial
Élixir de vie|Elixir of life
Fiole d’azur|Azure vial
Potion de mana|Mana potion
Pendentif saphir|Sapphire pendant
Collier étoilé|Starry necklace
Collier de croc|Fang necklace
Amulette du crâne|Skull amulet
Parchemin de givre|Frost scroll
Parchemin de feu|Fire scroll
Carte au trésor|Treasure map
Pierre runique|Runestone
Anneau d’or|Gold ring
Anneau saphir|Sapphire ring
Anneau de rubis|Ruby ring
Anneau d’émeraude|Emerald ring
Heaume de garde|Guard helm
Heaume nasal|Nasal helm
Heaume du croisé|Crusader helm
Heaume cornu|Horned helm
Bottes de cuir|Leather boots
Solerets d’acier|Steel sabatons
Bottes ailées|Winged boots
Bottes de voyage|Travel boots
Chapeau d’oracle|Oracle hat
Chapeau d’archimage|Archmage hat
Diadème|Diadem
Capuche d’ombre|Shadow hood
Pagne tressé|Woven loincloth
Plastron|Breastplate
Armure cornue|Horned armour
Armure dorée|Golden armour
Gant de cuir|Leather glove
Gant de combat|Battle glove
Gantelet|Gauntlet
Gantelet d’acier|Steel gauntlet
Pomme croquante|Crisp apple
Fromage affiné|Aged cheese
Œuf au plat|Fried egg
Part de tarte|Slice of pie
Clé de bronze|Bronze key
Clé d’argent|Silver key
Bougie éternelle|Eternal candle
Calice des failles|Rift chalice
Excalumen|Excalumen
Chargement…|Loading…
Chargement|Loading
Chargement incomplet|Loading incomplete
RECHARGER|RELOAD
Une nouvelle version de Luma Rush est prête.|A new version of Luma Rush is ready.
METTRE À JOUR|UPDATE
Coursier|Courier
▶ JOUER|▶ PLAY
Course infinie|Endless run
Vagues & boss|Waves & bosses
Sans boss · plus tranquille|No bosses · more relaxed
Sans boss|No bosses
plus tranquille|more relaxed
BOUTIQUE|SHOP
PERSONNAGES|CHARACTERS
PROFIL|PROFILE
PERSONNALISATION|CUSTOMIZE
SUCCÈS|ACHIEVEMENTS
CLASSEMENT|RANKINGS
CLASSEMENTS|RANKINGS
NOUVEAUTÉS 4.9|WHAT'S NEW 4.9
AVIS|FEEDBACK
RÉGLAGES|SETTINGS
JOUR|DAILY
SEMAINE|WEEKLY
RANG|RANK
PRÉPARATION|LOADOUT
JOUER EN SOLO|PLAY SOLO
DÉFIER MES AMIS|CHALLENGE FRIENDS
CLASSEMENT DU GROUPE|GROUP RANKINGS
Difficulté|Difficulty
HARDCORE : la vitesse monte plus vite et les boss attaquent plus souvent. Éclats et XP ×1,5. Record à part, non envoyé au classement entre amis.|HARDCORE: speed rises faster and bosses attack more often. Shards and XP ×1.5. Separate best score, not sent to the friends ranking.
Mode EASY|EASY mode
: aucun boss, vitesse qui monte plus lentement, obstacles plus espacés. Records à part, non envoyés au classement entre amis ; éclats et XP réduits de moitié, sans missions ni succès.|: no bosses, slower speed increase, more space between obstacles. Separate best scores, not sent to the friends ranking; shards and XP halved, no missions or achievements.
BOUTIQUE DE VIES|LIFE SHOP
Personnage|Character
Compétences|Skills
Arme|Weapon
Reliques|Relics
C’EST PARTI|LET’S GO
changent le décor, les couleurs, la musique et l’interface (deux modes)|change scenery, colours, music and interface (both modes)
Thèmes|Themes
Apparence de|Look of
Local · cet appareil|Local · this device
cet appareil|this device
Cet appareil|This device
En ligne · groupe privé|Online · private group
En ligne|Online
groupe privé|private group
ENTRE AMIS|FRIENDS
CET APPAREIL|THIS DEVICE
Profil|Profile
MODIFIER PSEUDO ET PHOTO|EDIT NAME AND PICTURE
EFFETS SONORES :|SOUND EFFECTS:
EFFETS SONORES : OUI|SOUND EFFECTS: ON
EFFETS SONORES : NON|SOUND EFFECTS: OFF
EFFETS SONORES|SOUND EFFECTS
MUSIQUE : OUI|MUSIC: ON
MUSIQUE : NON|MUSIC: OFF
MUSIQUE|MUSIC
Affichage et fluidité|Display and performance
Qualité|Quality
Auto (allège si l’appareil ralentit)|Auto (lighter if the device slows down)
Élevée|High
Économie (téléphones modestes)|Saver (modest phones)
Secousses de l’écran|Screen shake
Afficher les images par seconde|Show frames per second
Commandes tactiles|Touch controls
Taille des boutons|Button size
Les vibrations fonctionnent sur la plupart des Android. Safari sur iPhone ne les propose pas.|Vibration works on most Android phones. Safari on iPhone does not offer it.
Deux boutons : SAUT et GLISSE|Two buttons: JUMP and SLIDE
Toucher = sauter · maintenir = glisser|Tap = jump · hold = slide
Toucher = sauter|Tap = jump
maintenir = glisser|hold = slide
Zones : gauche glisser · droite sauter (saut dosable)|Zones: left slides · right jumps (variable jump)
PERSONNALISER LE RUN|CUSTOMIZE RUN
PERSONNALISER LE BATTLE|CUSTOMIZE BATTLE
RÉINITIALISER|RESET
Clavier (PC)|Keyboard (PC)
PERSONNALISER LES TOUCHES|CUSTOMIZE KEYS
Aide|Help
REVOIR LE TUTORIEL|REPLAY TUTORIAL
Compte et application|Account and app
Aucun compte en ligne pour le moment : ta progression est enregistrée sur cet appareil. Utilise le transfert ci-dessous pour la retrouver ailleurs.|No online account yet: your progress is saved on this device. Use the transfer below to move it elsewhere.
INSTALLER LUMA RUSH|INSTALL LUMA RUSH
PLEIN ÉCRAN|FULL SCREEN
Transférer la sauvegarde|Transfer your save
entre navigateur, application installée et Mac|between browser, installed app and Mac
EXPORTER|EXPORT
IMPORTER|IMPORT
COPIER LE CODE|COPY CODE
TÉLÉCHARGER LE FICHIER|DOWNLOAD FILE
CHARGER CE CODE|LOAD THIS CODE
CHOISIR UN FICHIER|CHOOSE A FILE
Crédits des ressources|Asset credits
Zone de danger|Danger zone
RÉINITIALISER LA PROGRESSION|RESET ALL PROGRESS
Langue|Language
BIENVENUE|WELCOME
Choisis ton pseudo pour commencer.|Choose your nickname to start.
CONTINUER|CONTINUE
Enregistré sur cet appareil. Tu pourras le modifier dans ton profil.|Saved on this device. You can change it in your profile.
NOUVEAUTÉS|WHAT’S NEW
C’EST COMPRIS|GOT IT
PASSER|SKIP
DONNER SON AVIS|SEND FEEDBACK
PARTAGER|SHARE
COPIER|COPY
Rien n’est envoyé automatiquement : tu choisis à qui transmettre le message.|Nothing is sent automatically: you choose who receives the message.
REPRENDRE|RESUME
Mon titre|My title
Records|Best scores
Statistiques|Statistics
Derniers succès|Latest achievements
MON PROFIL|MY PROFILE
Pseudo|Nickname
Photo de profil|Profile picture
tes personnages Luma Rush|your Luma Rush characters
CONFIRMER|CONFIRM
ANNULER|CANCEL
TOUCHES|KEYS
RÉINITIALISER LES TOUCHES|RESET KEYS
TOUT RÉINITIALISER|RESET ALL
Taille|Size
Opacité|Opacity
TERMINER|DONE
Glisse chaque commande pour la déplacer. Tourne l’appareil pour régler l’autre orientation.|Drag each control to move it. Rotate the device to set up the other orientation.
★ NOUVEAU RECORD ★|★ NEW BEST ★
★ NOUVEAU RECORD EASY ★|★ NEW EASY BEST ★
★ NOUVEAU RECORD HARDCORE ★|★ NEW HARDCORE BEST ★
PARTAGER MON SCORE|SHARE MY SCORE
↻ REVANCHE|↻ REMATCH
ESPACE|SPACE
pour rejouer instantanément|to replay instantly
VAGUE TERMINÉE|WAVE CLEARED
Choisis un bonus pour la suite|Pick a boost for what comes next
SUPER !|GREAT!
Menu principal|Main menu
Réglages|Settings
Difficulté du RUN|RUN difficulty
Récompenses de connexion sur 7 jours|7-day login rewards
Préparation|Loadout
Boutique|Shop
Personnalisation|Customize
Succès|Achievements
Classement|Rankings
Code de sauvegarde|Save code
Choix du pseudo|Choose a nickname
Ton pseudo|Your nickname
Nouveautés|What’s new
Donner son avis|Send feedback
Ton message|Your message
Décris le bug ou ton idée|Describe the bug or your idea
Modifier le profil|Edit profile
Touches du clavier|Keyboard keys
Éditeur de commandes tactiles|Touch control editor
Fin de partie|Game over
Fin de partie EASY|EASY game over
Bonus de vague|Wave boost
Récompense|Reward
Confirmation|Confirmation
Boss inconnu|Unknown boss
Niveau maximum|Max level
Course infinie · boss tous les 10 000 pts|Endless run · boss every 10,000 pts
boss tous les 10 000 pts|boss every 10,000 pts
Vagues d’ennemis · boss toutes les 5 vagues|Enemy waves · boss every 5 waves
Vagues d’ennemis|Enemy waves
boss toutes les 5 vagues|boss every 5 waves
Légende|Legend
Recrue|Rookie
Mêlée|Melee
Distance|Ranged
AUTO|AUTO
aucun objet pour l’instant : bats des boss ou ouvre des capsules|no items yet: beat bosses or open capsules
Bouton|Button
SAUT|JUMP
(maintiens = plus haut, 2ᵉ appui en l’air = double saut) · bouton|(hold = higher, 2nd press in the air = double jump) · button
GLISSE|SLIDE
(maintiens pour rester au sol ; en l’air = plongeon) · compétences : boutons ronds|(hold to stay low; in the air = dive) · skills: round buttons
Toucher|Tap
l’écran : sauter (un 2ᵉ toucher en l’air = double saut)|the screen: jump (2nd tap in the air = double jump)
maintenir|hold
: glisser|: slide
relâcher|release
: se relever · boutons ronds : compétences|: stand up · round buttons: skills
Touche|Tap
à droite|on the right
: sauter (maintiens = plus haut, 2ᵉ touche en l’air = double saut)|: jump (hold = higher, 2nd tap in the air = double jump)
à gauche|on the left
: glisser · boutons ronds : compétences|: slide · round buttons: skills
Joystick|Joystick
: se déplacer (la vitesse suit l’inclinaison ; vers le bas = descendre ; en jetpack, vol dans toutes les directions)|: move (speed follows the tilt; down = drop; with the jetpack, fly in any direction)
SAUT (double saut)|JUMP (double jump)
⚔ : attaquer (maintiens)|⚔: attack (hold)
ESQUIVE|DODGE
compétences|skills
sauter (maintiens = plus haut, encore = double saut)|jump (hold = higher, again = double jump)
glisser / plonger|slide / dive
se déplacer|move
sauter|jump
ou clic : attaquer|or click: attack
esquive|dodge
descendre|drop
pause|pause
RUN —|RUN —
Espace|Space
Maj G|L Shift
Maj D|R Shift
Retour|Backspace
Suppr|Del
Inser|Ins
Début|Home
Fin|End
Échap|Esc
Capsule de faille|Rift capsule
Achat|Purchase
VIES & BOOSTS|LIVES & BOOSTS
COMPÉTENCES|SKILLS
AMÉLIORATIONS|UPGRADES
ARMES|WEAPONS
THÈMES|THEMES
POSSÉDÉ|OWNED
ACHETER|BUY
1 utilisation par partie (automatique)|1 use per game (automatic)
NIVEAU MAX|MAX LEVEL
AMÉLIORER|UPGRADE
perforant|piercing
zone|area
cosmétique|cosmetic
Pack 7 vies|7-life pack
RÉSERVE PLEINE|STOCK FULL
Réserve de vies pleine|Life stock is full
Réserve de jetons pleine|Token stock is full
Pas assez d’éclats|Not enough shards
Objet inconnu|Unknown item
Déjà possédé|Already owned
Niveau max|Max level
Non achetable|Not for sale
Acheter un Pack 7 vies ?|Buy a 7-life pack?
Jeton x2 éclats|x2 shard token
À la fin de la partie de ton choix, double les éclats gagnés. Ne change ni le score ni les classements.|At the end of any game you choose, doubles the shards earned. Does not change score or rankings.
Un objet aléatoire jamais en double. Si toute la rareté tirée est déjà possédée : éclats en compensation.|A random item, never a duplicate. If you own the whole rarity drawn, you get shards instead.
OUVRIR|OPEN
Ta collection|Your collection
VOIR|VIEW
ÉQUIPÉ|EQUIPPED
CHOISIR|SELECT
OBJETS|ITEMS
BESTIAIRE|BESTIARY
Un personnage secret…|A secret character…
SÉLECTIONNÉ|SELECTED
Skin secret|Secret skin
ÉQUIPER|EQUIP
Butin de boss, capsules, élites, succès|Boss loot, capsules, elites, achievements
ÉQUIPÉE|EQUIPPED
Équiper dans Préparation|Equip in Loadout
NON TROUVÉ|NOT FOUND
On dit qu’une salle cachée existe…|They say a hidden room exists…
Pas encore rencontré.|Not met yet.
VAINCU|DEFEATED
À VAINCRE|TO DEFEAT
INCONNU|UNKNOWN
SECRET|SECRET
thème|theme
skin|skin
personnage|character
BRONZE|BRONZE
ARGENT|SILVER
OR|GOLD
✓ OBTENU|✓ UNLOCKED
Succès secret : continue d’explorer|Secret achievement: keep exploring
Meilleur score Run|Best Run score
Meilleure distance|Best distance
Meilleure vague|Best wave
Record EASY|EASY best
Record HARDCORE|HARDCORE best
Boss vaincus|Bosses defeated
Éclats gagnés|Shards earned
Personnages|Characters
Parties jouées|Games played
Temps de jeu|Play time
Ennemis éliminés|Enemies defeated
Objets|Items
Boss différents vaincus|Different bosses defeated
Parties|Games
Frôlements|Near misses
JOUEUR|PLAYER
VAGUE|WAVE
ENNEMIS|ENEMIES
PERSO|CHARACTER
Aucune partie enregistrée pour l’instant.|No game recorded yet.
OUI|ON
NON|OFF
Code, décors, personnages vectoriels (dont Kael), boss, interface, musique et effets sonores : créations originales de Luma Rush.|Code, scenery, vector characters (including Kael), bosses, interface, music and sound effects: original Luma Rush creations.
Déjà possédé : compensation en éclats.|Already owned: paid back in shards.
Éclats ajoutés au portefeuille.|Shards added to your wallet.
Nouvelle récompense de palier !|New milestone reward!
exclusif de boss|boss exclusive
Coup de pouce : bouclier offert|A helping hand: free shield
Astuce : en paysage, le RUN est affiché plus grand|Tip: RUN looks bigger in landscape
VICTOIRE|VICTORY
VICTOIRE !|VICTORY!
POINTS · MODE EASY|POINTS · EASY MODE
MODE EASY|EASY MODE
Éclats|Shards
Frôlés|Near misses
Vague|Wave
Ennemis|Enemies
Éclats doublés|Shards doubled
Image enregistrée|Image saved
Image impossible à créer|Could not create the image
Score copié|Score copied
Code secret|Secret code
Mot secret|Secret word
??? Un secret a été découvert|??? A secret has been found
SIGNALER UN BUG|REPORT A BUG
PROPOSER UNE IDÉE|SUGGEST AN IDEA
Écris d’abord ton message|Write your message first
DONNER MON AVIS|SEND FEEDBACK
Donner mon avis|Send feedback
Mode concerné|Game mode
Ma note|My rating
MON AVIS|MY OPINION
AMÉLIORATION|IMPROVEMENT
IDÉE DE FONCTION|FEATURE IDEA
NOTER LE JEU|RATE THE GAME
Aventure|Adventure
Multijoueur|Multiplayer
Autre|Other
JOINDRE UNE CAPTURE|ATTACH A SCREENSHOT
RETIRER LA CAPTURE|REMOVE SCREENSHOT
Capture jointe|Attached screenshot
ENVOYER|SEND
N’écris ni mot de passe ni coordonnées. Le serveur masque les adresses e-mail et les longs numéros, mais pas le contenu d’une capture : vérifie-la avant de l’envoyer.|Do not write passwords or contact details. The server hides e-mail addresses and long numbers, but not what a screenshot shows: check it before sending.
Que s’est-il passé, et que faisais-tu juste avant ?|What happened, and what were you doing just before?
Un commentaire (facultatif)|A comment (optional)
Écris ton message|Write your message
Choisis une note de 1 à 5|Choose a rating from 1 to 5
Image illisible ou trop lourde.|The image could not be read or is too large.
Envoi en cours…|Sending…
La réception en ligne n’est pas encore activée. Rien n’a été envoyé : copie ou partage ton message.|Online reception is not enabled yet. Nothing was sent: copy or share your message.
Le serveur n’a pas confirmé la réception. Ton message est conservé : réessaie, il ne sera pas compté deux fois.|The server did not confirm reception. Your message is kept: try again, it will not be counted twice.
Trop de messages en peu de temps. Réessaie plus tard : ton texte est conservé.|Too many messages in a short time. Try again later: your text is kept.
Message refusé par le serveur : écris au moins 5 caractères.|The server refused the message: write at least 5 characters.
Capture refusée par le serveur. Retire-la puis réessaie.|The server refused the screenshot. Remove it and try again.
Copie impossible|Could not copy
Message copié|Message copied
Partage indisponible : message copié|Sharing unavailable: message copied
Bravo, tu es prêt !|Well done, you’re ready!
En BATTLE : le joystick pour bouger, ⚔ pour attaquer, ESQUIVE pour éviter. Rouge et violet blessent ; cyan et doré t’aident.|In BATTLE: joystick to move, ⚔ to attack, DODGE to evade. Red and purple hurt; cyan and gold help.
Commandes tactiles réinitialisées|Touch controls reset
Une porte s’ouvre quelque part…|A door opens somewhere…
Tout effacer ?|Erase everything?
Pièces, niveaux, personnages, objets, succès et records seront supprimés définitivement. Tape EFFACER pour confirmer.|Shards, levels, characters, items, achievements and best scores will be permanently deleted. Type ERASE to confirm.
EFFACER|ERASE
Progression réinitialisée|Progress reset
Rendu allégé pour rester fluide|Lighter graphics to stay smooth
Luma Rush est installé|Luma Rush is installed
Tu joues dans l’application Mac Luma Rush ✓|You are playing in the Luma Rush Mac app ✓
Luma Rush est installé : plein écran et jeu hors ligne ✓|Luma Rush is installed: full screen and offline play ✓
Sur iPhone : ouvre le jeu dans|On iPhone: open the game in
, touche|, tap
Partager|Share
puis|then
« Sur l’écran d’accueil »|“Add to Home Screen”
Installe Luma Rush comme une application : icône, plein écran et jeu hors ligne.|Install Luma Rush as an app: icon, full screen and offline play.
Sur Mac avec Safari : menu|On Mac with Safari: menu
Fichier → Ajouter au Dock|File → Add to Dock
Dans Chrome ou Edge : icône d’installation dans la barre d’adresse, ou menu ⋮ →|In Chrome or Edge: install icon in the address bar, or menu ⋮ →
Installer Luma Rush|Install Luma Rush
Plein écran refusé par le navigateur|Full screen refused by the browser
Colle ici le code de sauvegarde, ou choisis un fichier|Paste your save code here, or choose a file
Code copié|Code copied
Sélectionne le code et copie-le|Select the code and copy it
Code invalide|Invalid code
Aucun code à importer|No code to import
Code illisible|Unreadable code
Ce n’est pas une sauvegarde Luma Rush|This is not a Luma Rush save
Remplacer la progression ?|Replace your progress?
Sauvegarde importée|Save imported
Images manquantes : dessin de secours utilisé|Missing images: fallback drawing used
Connexion impossible. Vérifie Internet puis réessaie.|Cannot connect. Check your internet and try again.
Code d’invitation inconnu. Vérifie-le avec ton ami.|Unknown invite code. Check it with your friend.
Trop de codes erronés : patiente un quart d’heure.|Too many wrong codes: wait fifteen minutes.
Ce groupe est complet (30 joueurs).|This group is full (30 players).
Limite atteinte : 10 groupes rejoints, dont 3 créés.|Limit reached: 10 groups joined, including 3 created.
Nom du groupe : 3 à 24 caractères, sans insulte.|Group name: 3 to 24 characters, no insults.
Pseudo ou avatar refusé par le serveur.|Nickname or avatar refused by the server.
Tu ne fais plus partie de ce groupe.|You are no longer in this group.
Action réservée au créateur du groupe.|Only the group creator can do this.
Connexion invitée désactivée sur le serveur (Supabase : Authentication → Sign In / Providers → Anonymous).|Guest sign-in is disabled on the server (Supabase: Authentication → Sign In / Providers → Anonymous).
La base du classement n’est pas encore installée.|The ranking database is not installed yet.
Trop de demandes : patiente un moment.|Too many requests: wait a moment.
Score refusé par le serveur.|Score refused by the server.
Ta connexion au classement a expiré. Rejoins ton groupe avec son code.|Your ranking session expired. Rejoin your group with its code.
Erreur du serveur. Réessaie plus tard.|Server error. Try again later.
Hors ligne : ton score est gardé et sera envoyé plus tard.|Offline: your score is kept and will be sent later.
Score envoyé à tes amis : nouveau record du classement !|Score sent to your friends: new ranking best!
Score envoyé. Ton record du classement reste meilleur.|Score sent. Your ranking best is still higher.
Nouveau record envoyé au classement|New best sent to the ranking
MODIFIER PSEUDO ET AVATAR|EDIT NAME AND AVATAR
Un joueur crée le groupe et touche « Inviter un ami ».|One player creates the group and taps “Invite a friend”.
L’ami ouvre le lien reçu et touche « Rejoindre ».|The friend opens the link and taps “Join”.
Chacun joue quand il veut : les meilleurs scores sont comparés.|Everyone plays whenever they like: best scores are compared.
Défie tes amis au score. Ce n’est pas une partie en direct à plusieurs.|Challenge your friends on score. This is not live multiplayer.
Tu as reçu une invitation|You have an invitation
Rejoindre avec un code|Join with a code
Code d’invitation|Invite code
REJOINDRE|JOIN
Groupe rejoint|Group joined
Ou créer un groupe privé|Or create a private group
Nom du groupe|Group name
CRÉER|CREATE
Groupe créé : partage son code|Group created: share its code
Seuls les membres du groupe voient son classement. Les parties jouées après l’inscription comptent. Sur iPhone, le jeu ajouté à l’écran d’accueil et Safari ont chacun leur compte : rejoins avec celui où tu joues.|Only group members see its ranking. Games played after joining count. On iPhone, the Home Screen app and Safari each have their own account: join from the one you play on.
RETOUR AU CLASSEMENT|BACK TO RANKING
Groupe|Group
INVITER UN AMI|INVITE A FRIEND
▶ LANCER MA PARTIE BATTLE|▶ START MY BATTLE GAME
Chacun joue quand il veut sur son appareil. Ton meilleur score BATTLE compte dans tous tes groupes.|Everyone plays on their own device whenever they like. Your best BATTLE score counts in all your groups.
ACTUALISER|REFRESH
AUTRE GROUPE|OTHER GROUP
QUITTER LE GROUPE|LEAVE GROUP
Quitter le groupe ?|Leave the group?
Groupe quitté|Group left
Ton ancienne connexion n’est plus valable : rien ne peut être récupéré depuis cet appareil.|Your old connection is no longer valid: nothing can be recovered from this device.
Tes groupes d’amis étaient sur l’ancien serveur.|Your friend groups were on the old server.
RÉCUPÉRER MES DONNÉES|RECOVER MY DATA
L’ancien serveur refuse la connexion pour le moment. Rien n’est perdu : réessaie plus tard.|The old server is refusing the connection for now. Nothing is lost: try again later.
Récupérer mes données|Recover my data
Le classement en ligne a changé de serveur. Ta progression (personnages, éclats, succès, records) est sur cet appareil : elle ne change pas. Tu peux reprendre tes groupes d’amis et ton meilleur score depuis l’ancien serveur.|The online ranking moved to a new server. Your progress (characters, shards, achievements, records) is on this device: it does not change. You can bring back your friend groups and your best score from the old server.
Lecture seule : rien n’est modifié sur l’ancien serveur, et seules tes propres données sont lues.|Read-only: nothing is changed on the old server, and only your own data is read.
VOIR CE QUI EST RÉCUPÉRABLE|SEE WHAT CAN BE RECOVERED
Aucun groupe sur l’ancien serveur.|No group on the old server.
créé par toi|created by you
recréé avec le même code|recreated with the same code
recréé avec un nouveau code|recreated with a new code
rejoint|joined
rejoint, tu en es à nouveau le créateur|joined, you are its creator again
déjà récupéré|already recovered
refusé (code différent)|refused (different code)
groupe plein (30 joueurs)|group full (30 players)
trop de groupes (10 au plus)|too many groups (10 at most)
trop d’essais : réessaie dans 15 minutes|too many attempts: try again in 15 minutes
données illisibles|unreadable data
Récupérable|Recoverable
Résultat|Result
Non récupérable : les scores de tes amis (chacun récupère les siens), le rang exact, les groupes quittés. Les anciens scores sont affichés à part, comme « non vérifiés ».|Not recoverable: your friends’ scores (each player recovers their own), the exact rank, groups you left. Old scores are shown separately, as “unverified”.
Récupération terminée et vérifiée ✓|Recovery complete and verified ✓
Récupération terminée.|Recovery complete.
RÉCUPÉRER|RECOVER
Données récupérées|Data recovered
Récupération incomplète : réessaie|Recovery incomplete: try again
NOUVEAU CODE|NEW CODE
Changer le code ?|Change the code?
L’ancien code ne fonctionnera plus. Les membres actuels restent dans le groupe.|The old code will stop working. Current members stay in the group.
Nouveau code créé|New code created
Invitation copiée|Invite copied
Nouveaux scores de tes amis|New scores from your friends
Joueur|Player
MOI|ME
NOUVEAU|NEW
Pas encore de score|No score yet
Retirer ce joueur ?|Remove this player?
Joueur retiré, nouveau code créé|Player removed, new code created
RÉESSAYER|RETRY
PLUS TARD|LATER
Connexion au classement…|Connecting to the ranking…
Le classement en ligne n’est pas encore configuré. Le classement local reste disponible.|Online ranking is not set up yet. The local ranking is still available.
Étoile x3|Star x3
RUÉE D’ÉCLATS|SHARD RUSH
Aucun obstacle : ramasse tout !|No obstacles: grab everything!
GRAVITÉ LUNAIRE|MOON GRAVITY
Sauts géants|Giant jumps
HYPERVITESSE|HYPERSPEED
Vitesse +30 % · score x2|Speed +30% · score x2
Vitesse +30 %|Speed +30%
FAILLE DIMENSIONNELLE|DIMENSIONAL RIFT
Des créatures d’un autre monde !|Creatures from another world!
PLUIE D’ÉTOILES|STAR SHOWER
Attrape les étoiles filantes|Catch the shooting stars
PLUIE DE MÉTÉORES|METEOR SHOWER
Surveille les impacts !|Watch the impacts!
La ville s’éteint…|The city goes dark…
ÉCLIPSE DORÉE|GOLDEN ECLIPSE
Événement extrêmement rare · éclats x5|Extremely rare event · shards x5
Événement extrêmement rare|Extremely rare event
éclats x5|shards x5
Faille|Rift
ÉVÉNEMENT SURVÉCU|EVENT SURVIVED
RECORD DE DISTANCE !|DISTANCE RECORD!
BOUCLIER BRISÉ|SHIELD BROKEN
SECONDE CHANCE !|SECOND CHANCE!
CAPSULE DE FAILLE !|RIFT CAPSULE!
Capsule de faille (Run)|Rift capsule (Run)
Œuf doré|Golden egg
ÉLITE !|ELITE!
Élite vaincue|Elite defeated
salle cachée|hidden room
SOIN COMPLET|FULL HEAL
RECHARGE !|RECHARGED!
BOUCLIER !|SHIELD!
AIMANT !|MAGNET!
SCORE X2 !|SCORE X2!
HYPER !|HYPER!
ÉTOILE X3 !|STAR X3!
RAGE FINALE|FINAL RAGE
PHASE 2|PHASE 2
Sauvegarde illisible : tentative de restauration.|Unreadable save: trying to restore it.
Progression restaurée depuis la copie de secours.|Progress restored from the backup copy.
Ancienne sauvegarde importée : tout est conservé.|Old save imported: everything is kept.
Sauvegarde impossible (stockage plein ou bloqué)|Cannot save (storage full or blocked)
Défi du jour|Daily challenge
Défi de la semaine|Weekly challenge
Appuie sur la nouvelle touche · Échap pour annuler|Press the new key · Esc to cancel
Appuie sur la nouvelle touche|Press the new key
Échap pour annuler|Esc to cancel
Clique sur une touche puis appuie sur la nouvelle. Échap met toujours en pause. Enregistrement automatique.|Click a key, then press the new one. Esc always pauses. Saved automatically.
Appuie…|Press…
Touche déjà utilisée|Key already used
Touche réservée au système ou aux menus|Key reserved for the system or menus
Cette touche est déjà attribuée à cette action|This key is already assigned to this action
Maximum atteint|Maximum reached
Toutes les touches réinitialisées|All keys reset
Touches RUN réinitialisées|RUN keys reset
Touches BATTLE réinitialisées|BATTLE keys reset
Glisser|Slide
Sauter|Jump
Joystick de déplacement|Movement joystick
Attaque|Attack
ATTAQUE|ATTACK
Saut|Jump
Esquive|Dodge
Disposition paysage|Landscape layout
Disposition portrait|Portrait layout
⚠ Des commandes se chevauchent|⚠ Some controls overlap
Sauter / double saut|Jump / double jump
Glisser / plonger|Slide / dive
Compétence 1|Skill 1
Compétence 2|Skill 2
Compétence 3|Skill 3
Aller à gauche|Move left
Aller à droite|Move right
Descendre / chute rapide|Drop / fast fall
Attaquer|Attack
Débloque un succès pour gagner ton premier titre.|Unlock an achievement to earn your first title.
Titre de niveau|Level title
Aucun succès pour l’instant.|No achievements yet.
Profil mis à jour|Profile updated
Aperçu : voici comment tu apparaîtras|Preview: this is how you will appear
3 à 16 caractères : lettres, chiffres, espace, tiret, apostrophe.|3 to 16 characters: letters, numbers, space, hyphen, apostrophe.
Choisis ton propre pseudo.|Choose your own nickname.
Utilise des lettres latines, des chiffres, espace, tiret ou apostrophe.|Use Latin letters, numbers, space, hyphen or apostrophe.
Au moins 2 lettres.|At least 2 letters.
Pas de numéro de téléphone ni de longue suite de chiffres.|No phone numbers or long strings of digits.
Ce pseudo est réservé.|This nickname is reserved.
Ce pseudo n’est pas autorisé.|This nickname is not allowed.
Secret à découvrir|A secret to find
Astuce : ESQUIVE te rend invulnérable un instant. Les plateformes permettent de souffler.|Tip: DODGE makes you invulnerable for a moment. Platforms give you room to breathe.
Coup de pouce : ta prochaine partie EASY commence avec un bouclier.|A helping hand: your next EASY game starts with a shield.
Astuce : maintiens SAUT pour aller plus haut, et garde le double saut pour la fin.|Tip: hold JUMP to go higher, and save the double jump for the end.
Rétro : cadence d’attaque +10 %|Retro: attack speed +10%
Spectral : esquive rechargée 20 % plus vite, traînée spectrale|Spectral: dodge recharges 20% faster, ghostly trail
Canon à givre|Frost cannon
Givre les ennemis : ils agissent 45 % plus lentement pendant 1,6 s. Les boss résistent.|Frosts enemies: they act 45% slower for 1.6 s. Bosses resist.
Arc voltaïque|Volt arc
La foudre rebondit sur 2 ennemis proches (60 % des dégâts).|Lightning bounces to 2 nearby enemies (60% damage).
Disque boomerang|Boomerang disc
Traverse les ennemis puis revient : chacun peut être touché à l’aller et au retour.|Passes through enemies then comes back: each can be hit going out and coming back.
Mortier à gravité|Gravity mortar
Tir en cloche qui retombe et explose : atteint ce qui est en contrebas ou derrière une file.|A lobbed shot that falls and explodes: reaches targets below or behind a line.
Polyvalent|All-rounder
Tireur|Gunner
Duelliste|Duelist
Rempart|Bulwark
Bretteur|Swordmaster
Technicien|Technician
Offensif|Striker role
Increvable|Unkillable
Voltigeur|Skirmisher
Insaisissable|Elusive
Arsenal|Arsenal
Colosse|Colossus
Forteresse|Fortress
Mage gardien|Guardian mage
Tempo|Tempo
Chasseur de trésors|Treasure hunter
Fidèle compagnon|Faithful companion
Salve 8-bit|8-bit salvo
Glacier|Glacier
Surtension|Overvoltage
Supernova|Supernova
Aile tranchante|Razor wing
Tir fantôme|Phantom shot
+1 PV en Battle|+1 HP in Battle
Dégâts de mêlée +10 %|Melee damage +10%
Durée du bouclier +20 %|Shield duration +20%
Recharge des compétences −6 %|Skill cooldowns −6%
Cadence d’attaque +8 %|Attack speed +8%
Éclats et expérience +6 %|Shards and experience +6%
Dégâts +6 %|Damage +6%
Dégâts de l’arme +12 %|Weapon damage +12%
Dégâts de l’arme +15 %|Weapon damage +15%
Dégâts de l’arme +18 %|Weapon damage +18%
Le givre dure 1 s de plus|Frost lasts 1 s longer
La foudre rebondit une fois de plus|Lightning bounces one more time
Rayon d’explosion +25 %|Blast radius +25%
Dégâts|Damage
Points de vie|Health
Vitesse|Speed
Recharge|Cooldown
Expérience|Experience
Cadence|Attack speed
PV en Battle|HP in Battle
Vitesse en Battle|Speed in Battle
Durée du bouclier|Shield duration
TOUTES|ALL
DÉGÂTS|DAMAGE
POINTS DE VIE|HEALTH
VITESSE|SPEED
RECHARGE|COOLDOWN
BOUCLIER|SHIELD
ÉCLATS|SHARDS
EXPÉRIENCE|EXPERIENCE
Aucun gain de survie|No survival gain
Sans effet en RUN : un seul coup suffit à perdre|No effect in RUN: a single hit ends the game
Aucun gain de dégâts|No damage gain
Sans effet en RUN : la vitesse de course est fixe|No effect in RUN: running speed is fixed
Sans compétence active équipée, elle ne sert à rien|Useless without an active skill equipped
Inutile sans la compétence Bouclier|Useless without the Shield skill
Aucun effet au combat|No effect in combat
Utile avec toutes les armes et en mêlée|Works with every weapon and in melee
Renforce aussi les tirs au boss en RUN|Also boosts boss shots in RUN
Permet d’encaisser plus de coups en Battle|Lets you take more hits in Battle
Esquives et placement plus faciles en Battle|Easier dodging and positioning in Battle
Toutes tes compétences reviennent plus vite, en RUN et en Battle|All your skills come back faster, in RUN and Battle
Bouclier plus long, en RUN et en Battle|Longer shield, in RUN and Battle
Progression plus rapide en boutique, dans tous les modes|Faster shop progress in every mode
Niveaux et récompenses de palier plus vite|Faster levels and milestone rewards
Gros dégâts|High damage
Dégâts faibles pour cette vague|Low damage for this wave
Efficace contre les groupes|Good against groups
Peu efficace contre les groupes|Weak against groups
Solide|Sturdy
Santé critique|Critical health
Peu de points de vie|Few hit points
Les ennemis volants demandent de sauter|Flying enemies require jumping
Seconde chance disponible|Second chance available
Plafond atteint|Cap reached
Ce bonus n’apporterait plus rien.|This boost would add nothing.
Ton arme profite de chaque tir supplémentaire.|Your weapon benefits from every extra shot.
Chaque tir touche plusieurs cibles : la puissance paie double.|Each shot hits several targets: power pays off twice.
Tes dégâts sont justes face à la résistance des ennemis.|Your damage is tight against enemy toughness.
Un boss arrive : les dégâts raccourcissent le combat.|A boss is coming: damage shortens the fight.
Renforce tes attaques.|Strengthens your attacks.
Tu es en pleine santé.|You are at full health.
Aucun PV à rendre|No HP to restore
Ta santé est critique.|Your health is critical.
Récupère les PV perdus.|Recovers lost HP.
+1 PV maximum et soin de 1|+1 max HP and heal 1
Soin de 1 PV|Heal 1 HP
Les ennemis frappent plus fort : chaque PV compte.|Enemies hit harder: every HP counts.
Ton personnage est fragile.|Your character is fragile.
Améliore ta survie durablement.|Improves survival for good.
En mêlée, tu dois atteindre vite tes cibles.|In melee you must reach targets fast.
Aide à esquiver les charges et les rayons.|Helps dodge charges and beams.
Tes compétences reviendront plus vite.|Your skills will come back faster.
Aucune compétence active équipée : inutile pour toi.|No active skill equipped: useless for you.
Tu élimines des groupes : les PV reviendront souvent.|You clear groups: HP will return often.
Utile surtout sur une longue partie.|Mostly useful in a long game.
Éclats +25 %|Shards +25%
Ton build tient bien : profite-en pour gagner plus.|Your build holds up: take the chance to earn more.
Aucun effet sur le combat.|No effect on combat.
★ CONSEILLÉ|★ ADVISED
un boss arrive|a boss is coming
mini-boss|mini-boss
pylônes à laser|laser pylons
ils frappent plus fort|they hit harder
MENACE ACCRUE|THREAT RISING
Les ennemis frappent plus fort|Enemies hit harder
Emplacement 2|Slot 2
Choisis une relique ci-dessous|Pick a relic below
Touche une relique ci-dessous|Tap a relic below
touche une compétence pour l’équiper ou la retirer|tap a skill to equip or remove it
aucune pour l’instant : bats des boss ou ouvre des capsules|none yet: beat bosses or open capsules
Débloqué au niveau 12|Unlocked at level 12
Total avec cet équipement|Total with this loadout
Aucune synergie active|No active synergy
Aucune relique de ce type.|No relic of this type.
Bats des boss ou ouvre des capsules pour obtenir ta première relique.|Beat bosses or open capsules to get your first relic.
★ CONSEILLÉE|★ ADVISED
AFFINITÉ|AFFINITY
Avantages|Strengths
Limites|Limits
Synergies possibles|Possible synergies
Aucune différence de statistiques.|No difference in stats.
RETIRER|REMOVE
VOIR LA FICHE|VIEW DETAILS
Aucune relique n’améliore ce mode|No relic improves this mode
Aucune relique pour l’instant|No relic yet
Équipement conseillé pour le RUN|Advised loadout for RUN
Équipement conseillé pour le BATTLE|Advised loadout for BATTLE
RELIQUES|RELICS
Ma collection|My collection
ÉQUIPER AUTOMATIQUEMENT|EQUIP AUTOMATICALLY
GÉRER ET COMPARER LES RELIQUES|MANAGE AND COMPARE RELICS
ÉQUIPEMENT CONSEILLÉ|ADVISED LOADOUT
Luma Rush a évolué !|Luma Rush has evolved!
Ta progression, tes personnages et tes récompenses sont conservés.|Your progress, characters and rewards are kept.
COMMENCER À JOUER|START PLAYING
REPRENDRE LA PARTIE|RESUME GAME
TERMINER ET GARDER LES GAINS|END IT AND KEEP REWARDS
NOUVELLE VERSION PRÊTE : METTRE À JOUR|NEW VERSION READY: UPDATE
Confirme ou choisis ton pseudo. Ta progression est conservée.|Confirm or choose your nickname. Your progress is kept.
La reprise repart au début de la vague, hors classement entre amis.|Resuming restarts the wave, outside the friends ranking.
La reprise repart au début de la vague, hors classement entre amis|Resuming restarts the wave, outside the friends ranking
La course reprend à cette distance, piste dégagée, hors classement entre amis.|The run resumes at this distance, with a clear track, outside the friends ranking.
La course reprend à cette distance, piste dégagée, hors classement entre amis|The run resumes at this distance, with a clear track, outside the friends ranking
BATTLE sauvegardé|BATTLE saved
RUN sauvegardé|RUN saved
SAUVEGARDER ET QUITTER|SAVE AND QUIT
ABANDONNER|GIVE UP
Course enregistrée. Tu peux fermer le jeu et la reprendre plus tard.|Run saved. You can close the game and resume it later.
Sauvegarde impossible : le jeu est ouvert dans un autre onglet, ou le stockage est plein ou bloqué.|Could not save: the game is open in another tab, or storage is full or blocked.
Partie sauvegardée|Game saved
Remplacer la partie sauvegardée ?|Replace the saved game?
Une partie est en attente. Si tu en lances une nouvelle, ses gains sont comptés et elle ne pourra plus être reprise.|A game is waiting. If you start a new one, its rewards are counted and it can no longer be resumed.
Abandonner la partie ?|Give up this game?
La partie se termine et ses gains sont comptés. Elle ne pourra pas être reprise.|The game ends and its rewards are counted. It cannot be resumed.
PLACE NÉON|NEON SQUARE
rien ne se perd si tu t’absentes|nothing is lost if you stay away
Bienvenue dans Luma Rush !|Welcome to Luma Rush!
Voici les nouveautés !|Here is what’s new!
C’est parti !|Let’s go!
Armes et équipement|Weapons and gear
Jeu et combats|Gameplay and combat
Corrections|Fixes
Visuel et interface|Visuals and interface
La Forêt des Murmures|The Whispering Forest
Vagues 1 à 10 : une grande carte à explorer, avec branches, champignons rebondissants, ronces, spores et sa musique.|Waves 1 to 10: a large map to explore, with branches, bouncy mushrooms, brambles, spores and its own music.
Le Gardien des Racines|The Root Guardian
Le boss de la vague 10, en trois phases. Aux vagues 5, 15, 25 et 35, les anciens boss reviennent en mini-boss.|The wave 10 boss, in three phases. On waves 5, 15, 25 and 35, the original bosses return as mini-bosses.
4 nouveaux ennemis|4 new enemies
Ronceux, Loup-mousse, Sporeur et Guêpe-épine, qui peut aussi lancer son dard.|Brambler, Moss wolf, Sporecap and Thorn wasp, which can also throw its stinger.
Apparence Stickman|Stickman look
Une nouvelle apparence rejoint la collection.|A new look joins the collection.
Effets à surveiller|Effects to watch
Poison, enracinement et ralentissement : une icône indique chaque effet et le temps restant.|Poison, roots and slowing: an icon shows each effect and the time left.
Combats plus intenses|More intense fights
Séries d’éliminations, vagues parfaites, paliers, conseils entre les vagues, mode HARDCORE et nouvelles arènes toutes les 10 vagues.|Kill streaks, perfect waves, milestones, between-wave advice, HARDCORE mode and new arenas every 10 waves.
Confort sur téléphone|Phone comfort
Visée assistée, joystick flottant, boutons plus grands et caméra tournée vers la menace.|Assisted aim, floating joystick, bigger buttons and a camera that looks toward threats.
Sauvegarder et quitter|Save and quit
BATTLE et RUN se reprennent plus tard, même après avoir fermé le jeu.|BATTLE and RUN can be resumed later, even after closing the game.
Ennemis et plateformes|Enemies and platforms
Les ennemis restent à portée, et les plateformes ne sont plus un abri.|Enemies stay within reach, and platforms are no longer a shelter.
Animations et fin de partie|Animations and game over
Squelettes et glissade du Stickman corrigés. En paysage, les boutons de fin de partie ne se superposent plus.|Skeletons and Stickman slide fixed. In landscape, game-over buttons no longer overlap.
Flèches et repères|Arrows and markers
De grandes flèches indiquent d’où arrivent les ennemis.|Large arrows show where enemies come from.
Deux boutons pour envoyer et récupérer ta sauvegarde, avec comparaison, copie de secours et annulation.|Two buttons to send and get your save, with comparison, backup copy and undo.
Français et anglais|French and English
Tout le jeu est disponible dans les deux langues, avec des menus et un tutoriel revus.|The whole game is available in both languages, with revised menus and tutorial.
Changer d’appareil|Change device
ou passer sur l’application installée|or move to the installed app
1. Sur l’ancien appareil : « Envoyer ma sauvegarde ». 2. Sur le nouveau : « Récupérer une sauvegarde ». Le classement entre amis reste lié à chaque appareil : rejoins ton groupe avec son code.|1. On the old device: “Send my save”. 2. On the new one: “Get a save”. The friends ranking stays tied to each device: join your group again with its code.
ENVOYER MA SAUVEGARDE|SEND MY SAVE
RÉCUPÉRER UNE SAUVEGARDE|GET A SAVE
ANNULER LE DERNIER TRANSFERT|UNDO LAST TRANSFER
ENREGISTRER LE FICHIER|SAVE THE FILE
Fichier partagé. Sur le nouvel appareil, touche « Récupérer une sauvegarde » et choisis ce fichier.|File shared. On the new device, tap “Get a save” and pick this file.
Choisis le fichier reçu. Tu peux aussi coller un code ci-dessous.|Pick the file you received. You can also paste a code below.
Les deux sauvegardes ont la même progression.|Both saves have the same progress.
La sauvegarde reçue est plus avancée : rien de ta progression n’est perdu.|The received save is further ahead: none of your progress is lost.
ATTENTION : la sauvegarde reçue est MOINS avancée que celle de cet appareil.|WARNING: the received save is LESS advanced than the one on this device.
CONFLIT : chaque sauvegarde contient une progression que l’autre n’a pas. Elles ne sont pas fusionnées : choisis celle à garder.|CONFLICT: each save has progress the other lacks. They are not merged: choose which one to keep.
Vérifie avant de remplacer|Check before replacing
Récupérer cette sauvegarde ?|Get this save?
Une copie de ta progression actuelle est gardée sur cet appareil.|A copy of your current progress is kept on this device.
La partie en pause sur cet appareil sera mise de côté ; « Annuler le dernier transfert » la rend.|The paused game on this device will be set aside; “Undo last transfer” brings it back.
Pour remplacer quand même, tape REMPLACER.|To replace anyway, type REMPLACER.
Sauvegarde récupérée et vérifiée|Save received and checked
Annuler le dernier transfert ?|Undo the last transfer?
La progression d’avant le transfert sera remise. La progression actuelle sera copiée à son tour : tu pourras revenir en arrière.|The progress from before the transfer will be restored. Current progress is copied too, so you can go back.
Progression d’avant le transfert remise|Progress from before the transfer restored
Reçue|Received
Actuelle|Current
Avant transfert|Before transfer
Record RUN|RUN best
Missions accomplies|Missions done
Vies EASY|EASY lives
Reliques et objets|Relics and items
* Même nombre ou davantage, mais certains éléments de cet appareil manquent.|* Same count or more, but some items on this device are missing.
Fichier abîmé : recommence l’envoi depuis l’autre appareil|Damaged file: send it again from the other device
Sauvegarde d’une version plus récente : mets d’abord le jeu à jour sur cet appareil|Save from a newer version: update the game on this device first
Le jeu est ouvert dans un autre onglet : ferme-le puis recommence.|The game is open in another tab: close it and try again.
Impossible de créer la copie de secours (stockage plein ou bloqué) : rien n’a été modifié.|Could not create the backup copy (storage full or blocked): nothing was changed.
La sauvegarde n’a pas pu être vérifiée après écriture : ta progression précédente a été remise.|The save could not be checked after writing: your previous progress was restored.
Aucune copie à restaurer.|No copy to restore.
Visée automatique|Automatic aim
Joystick flottant|Floating joystick
Visée automatique : en BATTLE, au clavier comme au tactile, le héros vise l’ennemi le plus proche, même derrière lui, et garde sa cible. Joystick flottant : il se place sous ton pouce, dans la partie basse gauche de l’écran.|Automatic aim: in BATTLE, with keyboard or touch, your hero aims at the nearest enemy, even behind, and keeps that target. Floating joystick: it moves under your thumb, in the lower left part of the screen.
GARDIEN DES RACINES|ROOT GUARDIAN
Cœur de la forêt|Heart of the forest
La forêt l’a fait pousser pour garder ce que la faille voulait lui voler.|The forest grew it to guard what the rift wanted to steal.
FORÊT DES MURMURES|WHISPERING FOREST
CLAIRIÈRE DU GARDIEN|GUARDIAN’S CLEARING
Ronceux|Brambler
Roule en boule et t’enracine|Rolls into a ball and roots you
Loup-mousse|Moss wolf
Rapide, bondit sur toi|Fast, pounces on you
Sporeur|Sporecap
Lance des spores empoisonnées|Throws poisonous spores
Guêpe-épine|Thorn wasp
Pique en piqué et te ralentit|Dive-stings and slows you
Pique en piqué, ralentit et lance son dard|Dive-stings, slows you and throws its stinger
Roncier ancien|Ancient brambler
Meneur de la meute|Pack leader
Mini-boss|Mini-boss
GEL|FROZEN
ENRACINÉ|ROOTED
PERTURBÉ|DISRUPTED
RALENTI|SLOWED
BRÛLURE|BURNING
POISON|POISON
MALÉDICTION|CURSED
OBSCURITÉ|DARKNESS
SOIN BLOQUÉ|HEALING BLOCKED
PASSERELLES SUSPENDUES|HANGING WALKWAYS
FONDERIE|FOUNDRY
RÉACTEUR|REACTOR
CITADELLE|CITADEL
Partie interrompue comptée : gains conservés|Interrupted game counted: rewards kept
Partie reprise : non classée entre amis|Resumed game: not ranked with friends
Progression restaurée depuis la copie d’avant la mise à jour.|Progress restored from the pre-update copy.
Le jeu est ouvert dans un autre onglet : celui-ci ne sauvegarde plus|The game is open in another tab: this one no longer saves
Battle plus intense|A more intense Battle
Séries d’éliminations, vagues parfaites, paliers récompensés, arrivée des ennemis signalée.|Kill streaks, perfect waves, rewarded milestones, incoming enemy markers.
Difficulté revue|Reworked difficulty
Ennemis et boss de plus en plus résistants, et qui frappent plus fort à partir des vagues 15 et 29. Les bonus ont un plafond.|Enemies and bosses get tougher and hit harder from waves 15 and 29. Boosts are capped.
8 nouvelles armes|8 new weapons
Givre, foudre, disque, mortier, mines, tir chargé, onde sismique et rayon prisme : chacune a sa mécanique et une synergie.|Frost, lightning, disc, mortar, mines, charged shot, seismic wave and prism ray: each has its own mechanic and a synergy.
Maîtrise des armes|Weapon mastery
En boutique, chaque arme possédée gagne jusqu’à 3 niveaux de maîtrise : +8 % de dégâts par niveau.|In the shop, every weapon you own gains up to 3 mastery levels: +8% damage per level.
Reliques repensées|Relics redesigned
Fiches détaillées, comparaison, synergies et équipement automatique.|Detailed cards, comparison, synergies and auto-equip.
Conseils de combat|Combat advice
Entre deux vagues, le jeu analyse ton build et t’indique le bonus le plus utile.|Between waves, the game analyses your build and shows the most useful boost.
Sauvegarde renforcée|Stronger saving
Copies de secours, et reprise d’un BATTLE interrompu au début de la vague.|Backup copies, and resume an interrupted BATTLE at the start of the wave.
Confort|Comfort
Français et anglais, tutoriel, HARDCORE, menus revus, invitations entre amis, corrections de commandes.|French and English, tutorial, HARDCORE, new menus, friend invites, control fixes.
ENREGISTRER|SAVE
Niveau|Level
4e emplacement de compétence|4th skill slot
2e emplacement d’arme|2nd weapon slot
4e EMPLACEMENT DE COMPÉTENCE|4th SKILL SLOT
2e EMPLACEMENT D’ARME|2nd WEAPON SLOT
Niveau 20 atteint : tu peux équiper 4 compétences (touche 4 au clavier).|Level 20 reached: you can equip 4 skills (key 4 on keyboard).
5e EMPLACEMENT DE COMPÉTENCE|5th SKILL SLOT
Niveau 30 atteint : tu peux équiper 5 compétences (touche 5 au clavier).|Level 30 reached: you can equip 5 skills (key 5 on keyboard).
Niveau 40 atteint : emporte deux armes en BATTLE et change d’arme en pleine partie (bouton ⇄, ou la touche indiquée sur l’écran de préparation).|Level 40 reached: carry two weapons in BATTLE and switch mid-game (⇄ button, or the key shown on the preparation screen).
Compétence 4|Skill 4
Changer d’arme|Switch weapon
Canette de Vody|Vody can
ARME|WEAPON
VODY|VODY
2e arme au niveau 40|2nd weapon at level 40
VODY ! VITESSE +35 % · 60 s|VODY! SPEED +35% · 60 s
VODY · 60 s|VODY · 60 s
Doucement sur la Vody…|Easy on the Vody…
Je te l’avais dit !|Told you so!
Oups… ça remonte !|Uh-oh… here it comes!
ROOKY ⚡ ONDE !|ROOKY ⚡ WAVE!
ROOKY PRÊT|ROOKY READY
Comète du Créateur|Creator’s Comet
Marque sa cible d’un sceau stellaire : 0,5 s plus tard, nova (50 % des dégâts autour) et 3 éclats qui traquent d’autres ennemis (25 % chacun).|Brands its target with a star seal: 0.5 s later, a nova (50% damage around it) and 3 shards that hunt other enemies (25% each).
Aventure terminée|Adventure completed
ROOKY|ROOKY
Le chat du créateur. Il te suit en partie et repousse les ennemis d’une onde de choc.|The creator’s cat. He follows you in game and pushes enemies back with a shockwave.
Stade ultime atteint : ailes de lumière et auréole.|Final stage reached: wings of light and a halo.
ACTIVÉ|ON
DÉSACTIVÉ|OFF
Portée de l’onde|Wave range
L’onde de choc va plus loin autour de toi.|The shockwave reaches further around you.
Puissance de l’onde|Wave power
Plus de dégâts et un recul plus fort.|More damage and a stronger knockback.
ROOKY, COMPAGNON LÉGENDAIRE|ROOKY, LEGENDARY COMPANION
Il te suit en BATTLE et lance une onde de choc autour de toi. Améliore sa portée et sa puissance en boutique (onglet ROOKY) : son apparence évolue.|He follows you in BATTLE and sends a shockwave around you. Upgrade his range and power in the shop (ROOKY tab): his look evolves.
Chaton|Kitten
Rôdeur|Prowler
Gardien|Guardian
Légende|Legend
Luma Rush 4.6 — ROOKY|Luma Rush 4.6 — meet ROOKY
ROOKY, compagnon légendaire|ROOKY, legendary companion
En finissant l’Aventure, le chat roux du créateur te suit en BATTLE : son onde de choc frappe et repousse les ennemis. Améliore-le : il change d’apparence en 4 stades.|Finish the Adventure and the creator’s ginger cat follows you in BATTLE: his shockwave hits and pushes enemies back. Upgrade him: his look changes across 4 stages.
Arme mythique de fin d’Aventure : sa comète marque la cible, explose en nova et libère des éclats qui traquent les autres ennemis.|Mythic weapon for finishing the Adventure: its comet brands the target, bursts into a nova and releases shards that hunt the other enemies.
Réservée à Luckenson (touche V) : vitesse +35 % pendant 60 s… mais doucement : trop de Vody brouille la vue, puis c’est le malaise.|Luckenson only (V key): +35% speed for 60 s… but easy: too much Vody blurs your sight, then you get sick.
4e compétence au niveau 20|4th skill at level 20
Un quatrième emplacement de compétence, acquis d’office pour les joueurs déjà au niveau 20.|A fourth skill slot, granted right away to players already at level 20.
2 armes au niveau 40|2 weapons at level 40
Emporte deux armes en BATTLE et change en pleine partie (bouton ⇄ ou touche dédiée), en solo comme en coop.|Carry two weapons in BATTLE and switch mid-game (⇄ button or its own key), solo or co-op.
Luckenson mieux animé|Better Luckenson animations
Saut en plusieurs temps (préparation, impulsion, chute, atterrissage), vraie glissade jambe tendue et relevé progressif.|Multi-stage jump (wind-up, push-off, fall, landing), a real leg-out slide and a smooth get-up.
Vomissement bien visible|Clearly visible throw-up
Trop de Vody ? L’écran redevient net pendant le malaise : trois haut-le-cœur animés, éclaboussures, flaque et une réplique. Le flou revient ensuite, en douceur.|Too much Vody? The screen turns sharp again during the sickness: three animated heaves, splashes, a puddle and a line of dialogue. The blur then fades back in.
Compte à rebours de ROOKY|ROOKY countdown
Sous tes cœurs : le temps exact avant la prochaine onde de ROOKY, « PRÊT » quand il attend un ennemi, et un éclat quand il attaque.|Under your hearts: the exact time before ROOKY’s next wave, “READY” when he is waiting for an enemy, and a flash when he strikes.
Portrait plus net|Cleaner portrait mode
En portrait, l’annonce d’une nouvelle zone ne chevauche plus la bannière de vague.|In portrait, the new-area announcement no longer overlaps the wave banner.
Toutes les nouveautés|Everything new
Cette rubrique présente désormais l’historique complet, version par version.|This section now shows the full history, version by version.
Vody : compte à rebours et parfums|Vody: countdown and flavours
Le temps restant du boost s’affiche en direct sous tes cœurs, et chaque nouvelle canette a sa couleur (5 parfums).|The boost time left is shown live under your hearts, and each new can has its own colour (5 flavours).
Attaques de ROOKY électrisantes|Electrifying ROOKY attacks
Avant chaque onde, ROOKY se charge et bondit ; arcs électriques autour des ennemis touchés, impacts et nouveaux sons.|Before each wave ROOKY charges up and pounces; electric arcs around the enemies hit, impacts and new sounds.
Commandes et réglages|Controls and settings
Clavier : touche 4 pour la 4e compétence, une touche pour changer d’arme et V pour la Vody, visibles dans Réglages → Personnaliser les touches. Tes touches personnalisées sont gardées. Au tactile, les boutons ⇄ et VODY n’apparaissent que si tu peux t’en servir.|Keyboard: key 4 for the 4th skill, a key to switch weapons and V for the Vody, shown in Settings → Customise keys. Your custom keys are kept. On touch, the ⇄ and VODY buttons only appear when you can use them.
Mise à jour en un geste|One-tap update
À l’ouverture, le jeu détecte la nouvelle version et propose METTRE À JOUR. Aucune réinstallation : progression, personnages, armes, reliques, scores et réglages sont gardés. Les versions 2.7 à 3.3 se mettent à jour d’elles-mêmes.|When you open the game it detects the new version and offers UPDATE. No reinstall: progress, characters, weapons, relics, scores and settings are kept. Versions 2.7 to 3.3 update on their own.
COOP en paysage|Landscape CO-OP
Le salon et la partie à deux s’affichent aussi en paysage sur téléphone.|The lobby and two-player games also work in landscape on phones.
Chaque arme a son style|Every weapon has its style
Projectile, éclair de tir et impact propres à chaque arme ; la maîtrise se voit sur l’arme.|Each weapon has its own projectile, muzzle flash and impact; mastery shows on the weapon.
Compétences animées|Animated skills
Chaque compétence a son effet visible quand tu la lances.|Every skill has its own visible effect when you use it.
Réglage des effets visuels|Visual effects setting
Réglages → Effets visuels : Complets, Réduits ou Minimum, pour les téléphones plus modestes.|Settings → Visual effects: Full, Reduced or Minimum, for lighter phones.
Bonus de vague en coop|Co-op wave bonuses
En coop, chacun choisit son bonus entre les vagues, et la partie attend les deux joueurs.|In co-op, each player picks their own bonus between waves, and the game waits for both.
Tutoriels à revoir|Replay the tutorials
Réglages → Aide : relance le tutoriel du BATTLE MODE ou du RUN quand tu veux.|Settings → Help: replay the BATTLE MODE or RUN tutorial whenever you like.
Mode Aventure|Adventure mode
Le Dernier Commit : une histoire avec cinématiques et dialogues, à jouer chapitre par chapitre.|The Last Commit: a story with cutscenes and dialogue, played chapter by chapter.
4 armes à mécanique propre|4 weapons with their own mechanic
Semeur de mines, Canon à charge, Marteau sismique et Rayon prisme : chacun se joue différemment.|Mine Sower, Charge Cannon, Seismic Hammer and Prism Ray: each one plays differently.
Confort mobile|Mobile comfort
Joystick flottant (il se place sous ton doigt), flèches vers les ennemis hors écran et icônes des effets subis. Réglables dans Réglages → Commandes tactiles.|Floating joystick (it appears under your finger), arrows towards off-screen enemies and icons for active effects. Adjustable in Settings → Touch controls.
Nouveau réglage d’affichage pour éclaircir les mondes les plus sombres.|New display setting to brighten the darkest worlds.
Records de l’appareil|Device records
Tes meilleurs résultats par personnage, par monde et ton historique de parties.|Your best results per character, per world and your game history.
Nouvelles armes et synergies|New weapons and synergies
Canon à givre, Arc voltaïque, Disque boomerang et Mortier à gravité ; certains personnages ont une synergie avec une arme.|Frost Cannon, Voltaic Arc, Boomerang Disc and Gravity Mortar; some characters have a synergy with a weapon.
Succès et titres|Achievements and titles
Chaque succès donne un titre à afficher sur ton profil ; des indices guident vers les secrets.|Each achievement gives a title to show on your profile; hints point you towards the secrets.
Réglages pratiques|Handy settings
Taille des boutons, vibrations, compteur d’images par seconde, et réglages accessibles depuis la pause.|Button size, vibration, frames-per-second counter, and settings available from the pause menu.
Skin Stickman et nouveau thème|Stickman skin and new theme
Un skin Stickman et un thème de menu original.|A Stickman skin and an original menu theme.
Mode EASY et Pack 7 vies|EASY mode and 7-life pack
Un mode plus tranquille, sans boss, avec des vies en réserve.|A calmer mode without bosses, with spare lives.
Classement entre amis|Friends leaderboard
Crée un groupe, invite tes amis avec un code et comparez vos scores RUN et BATTLE.|Create a group, invite friends with a code and compare your RUN and BATTLE scores.
Commandes à ton goût|Controls your way
Touches du clavier et boutons tactiles personnalisables, quatre façons de jouer au RUN au toucher.|Custom keyboard keys and touch buttons, four ways to play RUN by touch.
Version 4.7 — Dernières finitions|Version 4.7 — Final touches
Version 4.6 — ROOKY et la Comète|Version 4.6 — ROOKY and the Comet
Version 4.5 — Mise à jour sans réinstaller|Version 4.5 — Update without reinstalling
Version 4.4 — Luckenson et les armes|Version 4.4 — Luckenson and the weapons
Version 4.3 — Mondes et boss redessinés|Version 4.3 — Worlds and bosses redrawn
Version 4.2 — Combats plus lisibles|Version 4.2 — Clearer fights
Version 4.1 — Coop à deux|Version 4.1 — Two-player co-op
Version 4.0 — Quatre mondes et l’Aventure|Version 4.0 — Four worlds and the Adventure
Versions 3.4 à 3.6 — Le jeu s’enrichit|Versions 3.4 to 3.6 — The game grows
Versions 3.0 à 3.3|Versions 3.0 to 3.3
👑 LÉGENDE|👑 LEGEND
Vague 100 validée par le serveur|Wave 100 validated by the server
Choisis un atout puis valide|Pick a perk, then confirm
VALIDER|CONFIRM
ÉQUIPEMENT|GEAR
MES ATOUTS|MY PERKS
VOIR MES ATOUTS|SEE MY PERKS
Bonus gagnés depuis la vague 100, gardés jusqu’à la fin de la partie.|Bonuses earned from wave 100 on, kept until the end of the run.
Aucun atout pour l’instant|No perks yet
Synergies actives|Active synergies
Tous tes atouts sont au maximum.|All your perks are maxed out.
bon choix polyvalent|a good all-round pick
il te reste peu de PV|you are low on HP
tu prends beaucoup de coups|you take a lot of hits
un boss arrive à la prochaine vague|a boss arrives next wave
renforce votre duo|strengthens your duo
tu bouges peu et tu es souvent touché|you move little and get hit often
ton build est électrique|your build is electric
PV|HP
Critiques|Crits
Recharge des compétences|Skill cooldowns
Dégâts aux boss|Boss damage
ton ami|your friend
LE ROI DU NÉANT|THE VOID KING
Souverain de la faille|Sovereign of the rift
Roi du Néant|Void King
Le Néant a fini par se couronner. Son armure date d’avant la première faille.|The Void finally crowned itself. Its armour is older than the first rift.
LE DÉVOREUR|THE DEVOURER
Gueule de la faille|Maw of the rift
Il t’aspire vers sa gueule : cours dans l’autre sens.|It sucks you towards its maw: run the other way.
LA REINE DE GLACE|THE ICE QUEEN
Souveraine du givre|Sovereign of frost
Elle gèle le sol : ne reste pas sur la glace.|She freezes the ground: don’t stay on the ice.
LE COLOSSE VOLCANIQUE|THE VOLCANIC COLOSSUS
Cœur de magma|Magma heart
La lave gagne l’arène à chaque phase.|Lava spreads over the arena with each phase.
LE FANTÔME FRACTURÉ|THE SHATTERED GHOST
Écho brisé|Broken echo
Il se téléporte et laisse de faux reflets : vise le vrai.|It teleports and leaves fake reflections: aim at the real one.
LE GARDIEN DU TEMPS|THE TIME WARDEN
Horloger de la faille|Clockmaker of the rift
Des bulles de temps ralenti apparaissent : contourne-les.|Bubbles of slowed time appear: go around them.
L’HYDRE DE CÂBLES|THE CABLE HYDRA
Trois têtes, un réseau|Three heads, one network
Ses trois têtes tirent de trois côtés.|Its three heads fire from three sides.
LE MIROIR NOIR|THE BLACK MIRROR
Reflet sans fond|Bottomless reflection
Quand il brille, ne tire pas : il renvoie tes coups.|When it shines, don’t shoot: it sends your hits back.
LA FOURMILIÈRE|THE ANTHILL
Reine des nuées|Queen of swarms
Elle lâche des nuées : élimine-les vite.|She releases swarms: take them out fast.
LE JUGE DE FER|THE IRON JUDGE
Sentence d’acier|Steel sentence
Un bouclier le protège : brise-le avant de le blesser.|A shield protects him: break it before you can hurt him.
L’ARCHITECTE|THE ARCHITECT
Bâtisseur de murs|Builder of walls
Des murs d’énergie laissent un seul passage libre.|Energy walls leave a single safe gap.
LA MÉDUSE STELLAIRE|THE STAR JELLYFISH
Dérive des étoiles|Drift of the stars
Un puits de gravité t’attire : garde tes distances.|A gravity well pulls you in: keep your distance.
LE TISSEUR|THE WEAVER
Fileur d’ombres|Spinner of shadows
Ses toiles ralentissent : saute par-dessus.|Its webs slow you down: jump over them.
LE SOLEIL MOURANT|THE DYING SUN
Dernière lumière|Last light
Ses novas rasent le sol : saute au bon moment.|Its novas sweep the ground: jump at the right time.
LE PROPHÈTE|THE PROPHET
Celui qui voit avant|The one who sees first
Il marque l’endroit où tu seras : change de direction.|It marks where you will be: change direction.
LE TITAN BICÉPHALE|THE TWO-HEADED TITAN
Givre et braise|Frost and ember
Le sol alterne glace et lave : lis les couleurs.|The ground alternates ice and lava: read the colours.
L’ESSAIM ÉCARLATE|THE SCARLET SWARM
Mille ailes|A thousand wings
Il se disperse puis se reforme ailleurs.|It scatters, then reforms elsewhere.
LE MONOLITHE|THE MONOLITH
Pierre de données|Data stone
Quand il s’emballe, ses attaques doublent de vitesse.|When it overheats, its attacks double in speed.
LA SIRÈNE DU VIDE|THE VOID SIREN
Chant de la faille|Song of the rift
Son chant t’attire pendant qu’elle tire.|Her song pulls you in while she fires.
LE BOURREAU|THE EXECUTIONER
La hache de la faille|Axe of the rift
Trois coups de hache visent ta position : ne reste jamais immobile.|Three axe blows target your position: never stand still.
LE DRAGON D’ONYX|THE ONYX DRAGON
Écailles de nuit|Night scales
Son souffle balaie l’arène, puis la lave reste.|Its breath sweeps the arena, then lava remains.
LA LICHE|THE LICH
Maîtresse des os|Mistress of bones
Tant que ses serviteurs vivent, elle est invulnérable.|While her servants live, she is invulnerable.
LE CHRONOPHAGE|THE TIME EATER
Mangeur d’instants|Devourer of moments
Il remonte le temps et se soigne si tu ne le frappes pas.|It rewinds time and heals if you don’t hit it.
LE NÉANT JUMEAU|THE TWIN VOID
Deux fois toi|Twice you
Deux silhouettes : une seule saigne.|Two silhouettes: only one bleeds.
L’ARCHONTE|THE ARCHON
Juge des cieux|Judge of the skies
Des piliers de lumière tombent en vagues : suis les espaces libres.|Pillars of light fall in waves: follow the gaps.
L’ŒIL DE LA FAILLE|THE EYE OF THE RIFT
Origine de tout|Origin of everything
Il utilise les mécaniques des boss vaincus, une après l’autre.|It uses the mechanics of defeated bosses, one after another.
LÉGENDE DE LUMA|LEGEND OF LUMA
Vaincre le Roi du Néant à la vague 100|Defeat the Void King at wave 100
Au bout de la faille|End of the rift
Atteindre la vague 150|Reach wave 150
Inséparables|Inseparable
Atteindre la vague 150 en coop|Reach wave 150 in co-op
Couronne partagée|Shared crown
Vaincre le Roi du Néant en coop|Defeat the Void King in co-op
Légende de Luma|Legend of Luma
Fin de la faille|End of the Rift
Duo légendaire|Legendary duo
Régicides|Regicides
Une couronne d’ombre flotte au-dessus de l’arène.|A crown of shadow floats above the arena.
Le Roi du Néant : « Cent vagues… et te voilà à genoux devant mon trône. »|The Void King: “A hundred waves… and here you are, kneeling before my throne.”
Le Roi du Néant : « Le Néant que tu as vaincu n’était que mon reflet. »|The Void King: “The Void you defeated was only my reflection.”
Le Roi du Néant : « Approche. Que la faille se souvienne de ta chute. »|The Void King: “Come closer. Let the rift remember your fall.”
Le Roi du Néant : « Tu crois m’avoir blessé ? Mon trône, lui, ne saigne pas. »|The Void King: “You think you hurt me? My throne does not bleed.”
Le Roi du Néant : « Alors disparais avec moi dans le Néant ! »|The Void King: “Then vanish with me into the Void!”
Le Roi du Néant|The Void King
LE SOL SE DÉROBE|THE GROUND GIVES WAY
Rejoins l’autre moitié de l’arène|Get to the other half of the arena
MIROIR DU NÉANT|VOID MIRROR
Ne frappe pas tant qu’il brille|Don’t strike while it shines
L’ŒIL SE SOUVIENT|THE EYE REMEMBERS
SURCHAUFFE|OVERHEAT
LE ROI DU NÉANT EST TOMBÉ|THE VOID KING HAS FALLEN
Tu es une LÉGENDE DE LUMA · le mode EXTRÊME commence (vagues 101 à 150)|You are a LEGEND OF LUMA · EXTREME mode begins (waves 101 to 150)
LA FAILLE SE REFERME|THE RIFT CLOSES
L’Œil est vaincu · vague 150 : tu es allé au bout|The Eye is defeated · wave 150: you went all the way
TEMPS ÉCOULÉ|TIME’S UP
Les ennemis enragent : +1 dégât|Enemies are enraged: +1 damage
INVULNÉRABLE : abats ses serviteurs|INVULNERABLE: take down her servants
BOUCLIER BRISÉ !|SHIELD BROKEN!
PASSAGE|GAP
↺ REMONTE LE TEMPS|↺ REWINDING TIME
PORTE-ÉTENDARD ABATTU|STANDARD-BEARER DOWN
PORTE-ÉTENDARD|STANDARD-BEARER
BATTERIE|BATTERY
ÉGIDE|AEGIS
PARÉ|BLOCKED
PROTÉGÉ|PROTECTED
PHÉNIX !|PHOENIX!
SURCHARGE|OVERLOAD
Recharge des compétences +40 %|Skill cooldowns +40%
DISETTE|SCARCITY
Aucun soin en fin de vague, cœurs deux fois plus rares|No healing at wave end, hearts twice as rare
FRÉNÉSIE|FRENZY
Ennemis 20 % plus rapides|Enemies 20% faster
SOL INSTABLE|UNSTABLE GROUND
Des colonnes d’énergie annoncées tombent régulièrement : bouge !|Announced energy columns keep falling: keep moving!
CIBLE PRIORITAIRE|PRIORITY TARGET
Un Porte-étendard renforce les ennemis : abats-le en premier|A Standard-bearer strengthens the enemies: take it down first
CONTRE LA MONTRE|AGAINST THE CLOCK
75 s pour finir la vague, sinon les ennemis enragent (+1 dégât)|75 s to finish the wave, or enemies get enraged (+1 damage)
COMMUN|COMMON
RARE|RARE
ÉPIQUE|EPIC
LÉGENDAIRE|LEGENDARY
MYTHIQUE|MYTHIC
DÉFENSE|DEFENCE
MOBILITÉ|MOBILITY
COOP|CO-OP
Force brute|Brute force
Coup précis|Precise strike
Frappe fatale|Fatal blow
Arc électrique|Electric arc
Onde de choc|Shockwave
Tueur de titans|Titan slayer
Armure|Armour
Égide|Aegis
Régénération|Regeneration
Second souffle|Second wind
Foulée|Stride
Esquive vive|Quick dodge
Élan|Momentum
Horloge|Clockwork
Batterie|Battery
Secouriste|Medic
Lien de duo|Duo bond
Protecteur|Protector
Cœur du Néant|Heart of the Void
Phénix|Phoenix
Éclairs critiques|Critical lightning
Les arcs électriques peuvent être critiques et se déclenchent 50 % plus souvent|Electric arcs can crit and trigger 50% more often
Sprint|Sprint
Après une esquive : vitesse +30 % pendant 1,5 s|After a dodge: speed +30% for 1.5 s
Rupture|Rupture
Quand l’Égide bloque un coup, elle explose autour de toi|When the Aegis blocks a hit, it explodes around you
Bastion|Bastion
Régénération 30 % plus rapide|Regeneration 30% faster
Exécution|Execution
Pendant un combat de boss : coups critiques ×1,3 en plus|During a boss fight: critical hits ×1.3 more
Duo inséparable|Inseparable duo
Une réanimation rend les deux joueurs invincibles 3 s|A revive makes both players invincible for 3 s
Dégâts +25 % et vitesse +10 %|Damage +25% and speed +10%
Une fois par partie : revient à la vie avec tous ses PV|Once per game: come back to life with full HP
Aucun|None
CIBLE PRIORITAIRE + CONTRE LA MONTRE|PRIORITY TARGET + AGAINST THE CLOCK
Un Porte-étendard renforce les ennemis : abats-le en premier · 75 s pour finir la vague, sinon les ennemis enragent (+1 dégât)|A Standard-bearer strengthens the enemies: take it down first · 75 s to finish the wave, or enemies get enraged (+1 damage)
DISETTE + SURCHARGE|SCARCITY + OVERLOAD
Aucun soin en fin de vague, cœurs deux fois plus rares · Recharge des compétences +40 %|No healing at wave end, hearts twice as rare · Skill cooldowns +40%
CONTRE LA MONTRE + FRÉNÉSIE|AGAINST THE CLOCK + FRENZY
75 s pour finir la vague, sinon les ennemis enragent (+1 dégât) · Ennemis 20 % plus rapides|75 s to finish the wave, or enemies get enraged (+1 damage) · Enemies 20% faster
SURCHARGE + SOL INSTABLE|OVERLOAD + UNSTABLE GROUND
Recharge des compétences +40 % · Des colonnes d’énergie annoncées tombent régulièrement : bouge !|Skill cooldowns +40% · Announced energy columns keep falling: keep moving!
FRÉNÉSIE + CIBLE PRIORITAIRE|FRENZY + PRIORITY TARGET
Ennemis 20 % plus rapides · Un Porte-étendard renforce les ennemis : abats-le en premier|Enemies 20% faster · A Standard-bearer strengthens the enemies: take it down first
SOL INSTABLE + DISETTE|UNSTABLE GROUND + SCARCITY
Des colonnes d’énergie annoncées tombent régulièrement : bouge ! · Aucun soin en fin de vague, cœurs deux fois plus rares|Announced energy columns keep falling: keep moving! · No healing at wave end, hearts twice as rare
MÉCANIQUE : Il t’aspire vers sa gueule : cours dans l’autre sens.|MECHANIC: It sucks you towards its maw: run the other way.
MÉCANIQUE : Elle gèle le sol : ne reste pas sur la glace.|MECHANIC: She freezes the ground: don’t stay on the ice.
MÉCANIQUE : La lave gagne l’arène à chaque phase.|MECHANIC: Lava spreads over the arena with each phase.
MÉCANIQUE : Il se téléporte et laisse de faux reflets : vise le vrai.|MECHANIC: It teleports and leaves fake reflections: aim at the real one.
MÉCANIQUE : Des bulles de temps ralenti apparaissent : contourne-les.|MECHANIC: Bubbles of slowed time appear: go around them.
MÉCANIQUE : Ses trois têtes tirent de trois côtés.|MECHANIC: Its three heads fire from three sides.
MÉCANIQUE : Quand il brille, ne tire pas : il renvoie tes coups.|MECHANIC: When it shines, don’t shoot: it sends your hits back.
MÉCANIQUE : Elle lâche des nuées : élimine-les vite.|MECHANIC: She releases swarms: take them out fast.
MÉCANIQUE : Un bouclier le protège : brise-le avant de le blesser.|MECHANIC: A shield protects him: break it before you can hurt him.
MÉCANIQUE : Des murs d’énergie laissent un seul passage libre.|MECHANIC: Energy walls leave a single safe gap.
MÉCANIQUE : Un puits de gravité t’attire : garde tes distances.|MECHANIC: A gravity well pulls you in: keep your distance.
MÉCANIQUE : Ses toiles ralentissent : saute par-dessus.|MECHANIC: Its webs slow you down: jump over them.
MÉCANIQUE : Ses novas rasent le sol : saute au bon moment.|MECHANIC: Its novas sweep the ground: jump at the right time.
MÉCANIQUE : Il marque l’endroit où tu seras : change de direction.|MECHANIC: It marks where you will be: change direction.
MÉCANIQUE : Le sol alterne glace et lave : lis les couleurs.|MECHANIC: The ground alternates ice and lava: read the colours.
MÉCANIQUE : Il se disperse puis se reforme ailleurs.|MECHANIC: It scatters, then reforms elsewhere.
MÉCANIQUE : Quand il s’emballe, ses attaques doublent de vitesse.|MECHANIC: When it overheats, its attacks double in speed.
MÉCANIQUE : Son chant t’attire pendant qu’elle tire.|MECHANIC: Her song pulls you in while she fires.
MÉCANIQUE : Trois coups de hache visent ta position : ne reste jamais immobile.|MECHANIC: Three axe blows target your position: never stand still.
MÉCANIQUE : Son souffle balaie l’arène, puis la lave reste.|MECHANIC: Its breath sweeps the arena, then lava remains.
MÉCANIQUE : Tant que ses serviteurs vivent, elle est invulnérable.|MECHANIC: While her servants live, she is invulnerable.
MÉCANIQUE : Il remonte le temps et se soigne si tu ne le frappes pas.|MECHANIC: It rewinds time and heals if you don’t hit it.
MÉCANIQUE : Deux silhouettes : une seule saigne.|MECHANIC: Two silhouettes: only one bleeds.
MÉCANIQUE : Des piliers de lumière tombent en vagues : suis les espaces libres.|MECHANIC: Pillars of light fall in waves: follow the gaps.
MÉCANIQUE : Il utilise les mécaniques des boss vaincus, une après l’autre.|MECHANIC: It uses the mechanics of defeated bosses, one after another.
`;

// [expression, remplacement]. Les groupes capturés sont eux-mêmes traduits, sauf ceux listés dans « brut » (pseudos, nombres).
const PATTERNS = [
  [/^(\d+)\/(\d+) niveaux$/, '$1/$2 levels'],
  [/^✎ MODIFIER \((\d+) de plus\)$/, '✎ EDIT ($1 more)'],
  [/^Solde : ([\d\s]+) ◆\. Choisis ta vague de départ\. Les récompenses des vagues sautées ne sont pas données ; tes bonus sont choisis automatiquement \(CONSEILLÉ\)\. La partie est assistée : record à part, hors classements\.$/, 'Balance: $1 ◆. Pick your starting wave. Skipped waves give no rewards; your bonuses are picked automatically (RECOMMENDED). The game is assisted: separate record, not ranked.', [1]],
  [/^VAGUE (\d+)$/, 'WAVE $1'], [/^Atteins la vague (\d+) d’abord$/, 'Reach wave $1 first'], [/^Il manque ([\d\s]+) ◆$/, '$1 ◆ short', [1]],
  [/^PAYER ([\d\s]+) ◆ ET JOUER$/, 'PAY $1 ◆ AND PLAY', [1]], [/^départ vague (\d+)$/, 'start at wave $1'], [/^−([\d\s]+) ◆$/, '−$1 ◆', [1]],
  [/^Ancien record RUN : (.+) \(non vérifié\)$/, 'Old RUN record: $1 (unverified)', [1]], [/^Ancien record BATTLE : vague (\d+) \(non vérifié\)$/, 'Old BATTLE record: wave $1 (unverified)'],
  [/^Ancien : vague (\d+) \(non vérifié\)$/, 'Old: wave $1 (unverified)'], [/^Ancien : (.+) \(non vérifié\)$/, 'Old: $1 (unverified)', [1]],
  [/^(.+) restaure sa dernière sauvegarde$/, '$1 restores their last save', [1]],
  [/^En attente du choix de (.+)…$/, 'Waiting for $1 to choose…', [1]],
  [/^(.+) est mort\. Il réapparaîtra à la fin de cette vague\.$/, '$1 died. They will respawn at the end of this wave.', [1]], [/^Nouveau personnage : (.+) ! Choisis-le dans PERSONNAGES\.$/, 'New character: $1! Pick them in CHARACTERS.', [1]],
  [/^Code copié \((\d+) caractères\)\. Colle-le dans tes notes, ou sur l’autre appareil avec « Restaurer avec un code »\.$/, 'Code copied ($1 characters). Paste it in your notes, or on the other device with "Restore with a code".'],
  [/^Mission : compilation (\d+) %$/, 'Mission: compiling $1%'], [/^Mission : graines (\d+) \/ 4$/, 'Mission: seeds $1 / 4'], [/^Le portail est fermé : graines (\d+) \/ 4$/, 'The portal is closed: seeds $1 / 4'],
  [/^Mission : sortie dans (\d+) s$/, 'Mission: exit in $1 s'], [/^Mission : tourelles (\d+) \/ 3$/, 'Mission: turrets $1 / 3'], [/^Le portail est fermé : tourelles (\d+) \/ 3$/, 'The portal is closed: turrets $1 / 3'],
  [/^Mission : antennes (\d+) \/ 3$/, 'Mission: antennas $1 / 3'], [/^Le portail est fermé : antennes (\d+) \/ 3$/, 'The portal is closed: antennas $1 / 3'], [/^Mission : vague (\d+) \/ 3$/, 'Mission: wave $1 / 3'],
  // Les formes précises passent avant les formes générales.
  [/^(\d+) joueurs? classés?$/, '$1 ranked player(s)'], [/^Ta position : (\d+)e · (.+)$/, 'Your position: #$1 · $2'],
  [/^([\d\s\u00a0\u202f,.]+) joueurs? classés? en (RUN|BATTLE) · actualisé à (.+)$/, '$1 player(s) ranked in $2 · updated at $3'], [/^Ta position : (\d+)e sur ([\d\s\u00a0\u202f,.]+) · (.+)$/, 'Your position: #$1 of $2 · $3'],
  [/^Tu n’as pas encore de score (RUN|BATTLE) classé\. Les anciens scores récupérés ne comptent pas ici : joue une partie \1 normale \(pas EASY\) pour entrer au classement !$/, 'No ranked $1 score yet. Recovered old scores do not count here: play a normal $1 game (not EASY) to enter the ranking!'],
  [/^Personne n’a encore de score (RUN|BATTLE) au classement mondial\. Sois le premier !$/, 'Nobody has a $1 score in the world ranking yet. Be the first!'],
  [/^Page (\d+) \/ (\d+)$/, 'Page $1 / $2'], [/^(.+) Ton choix sera renvoyé à la prochaine connexion\.$/, '$1 Your choice will be sent again on the next connection.'], [/^(\d+)e : (.+), (.+)$/, '#$1: $2, $3'],
  [/^REVENIR DANS LA SALLE (\w{5})$/, 'BACK TO ROOM $1', [1]], [/^(.+) a rejoint la partie$/, '$1 joined the game', [1]], [/^Il peut revenir avec le code (\w{5})$/, 'They can come back with code $1', [1]],
  [/^Partie terminée à la vague (\d+) · \+(\d+) éclats pour chacun$/, 'Game over at wave $1 · +$2 shards each'], [/^COOP · VAGUE (\d+)( · avec (.+))?$/, 'CO-OP · WAVE $1$2'], [/^ · avec (.+)$/, ' · with $1', [1]],
  [/^Vagues (\d+)-(\d+) · (\d+)\/10( · boss battu ✓)?$/, 'Waves $1-$2 · $3/10$4'], [/^ · boss battu ✓$/, ' · boss beaten ✓'], [/^vague (\d+)$/, 'wave $1'], [/^([\d\s\u00a0\u202f]+) pts$/, '$1 pts', [1]],
  [/^COOP · TERRAIN D’ESSAI · avec (.+)$/, 'CO-OP · TEST GROUND · with $1', [1]],
  [/^Départ dans (\d+)…$/, 'Starting in $1…'], [/^Toi : (.+)$/, 'You: $1', [1]], [/^(.+) · (.+) · (\d+) reliques? · niveau (\d+)$/, '$1 · $2 · $3 relic(s) · level $4'],
  [/^Récompense : (\d+) éclats \+ objet (.+)$/, 'Reward: $1 shards + $2 item'], [/^(.+) : réussi !$/, '$1: complete!'],
  [/^Mission : fragments (\d+) \/ 3$/, 'Mission: fragments $1 / 3'], [/^Le portail est fermé : fragments (\d+) \/ 3$/, 'The portal is closed: fragments $1 / 3'],
  [/^Mission : élimine les bugs \((\d+)\)$/, 'Mission: wipe out the bugs ($1)'], [/^Luckenson : « (.+) »$/, 'Luckenson: “$1”'], [/^Aventure : (.+)$/, 'Adventure: $1'],
  [/^CYCLE (\d+) · RENFORCÉ$/, 'CYCLE $1 · REINFORCED'],
  [/^(.+) · maîtrise \+(\d+) %$/, '$1 · mastery +$2%'],
  [/^Mesuré : (.+) t’a coûté le plus de PV\.$/, 'Measured: $1 cost you the most HP.'],
  [/^Mesuré : un ennemi tient (\d+),(\d) s en moyenne sous tes coups\.$/, 'Measured: an enemy lasts $1.$2 s on average under your attacks.', [1, 2]],
  [/^Renforce ta synergie (.+)\.$/, 'Strengthens your $1 synergy.'],
  [/^Vague précédente : −(\d+) PV, surtout (.+)$/, 'Last wave: −$1 HP, mostly $2'],
  [/^Ennemis lents à tomber : (\d+),(\d) s en moyenne sous tes coups$/, 'Enemies fall slowly: $1.$2 s on average under your attacks', [1, 2]],
  [/^Mesuré sur les dernières vagues : un ennemi tombe en (\d+),(\d) s · style (.+)$/, 'Measured over the last waves: an enemy falls in $1.$2 s · $3 style', [1, 2]],
  [/^Rang (\d+) sur (\d+) reliques (.+) · selon la rareté : (.+)$/, 'Rank $1 of $2 $3 relics · by rarity: $4', [4]],
  [/^Active la synergie (.+)$/, 'Activates the $1 synergy'], [/^Perd la synergie (.+)$/, 'Loses the $1 synergy'],
  [/^Fichier « (.+) » préparé : retrouve-le dans tes téléchargements, envoie-le au nouvel appareil, puis touche « Récupérer une sauvegarde » là-bas\.$/, 'File “$1” prepared: find it in your downloads, send it to the new device, then tap “Get a save” there.', [1]],
  [/^Partie enregistrée au début de la vague (\d+)\. Tu peux fermer le jeu et la reprendre plus tard\.$/, 'Game saved at the start of wave $1. You can close the game and resume it later.'],
  [/^NOUVELLE ZONE : (.+)$/, 'NEW AREA: $1'],
  [/^Prochaine vague (\d+)$/, 'Next wave $1'], [/^(\d+) ennemis$/, '$1 enemies'], [/^Tes dégâts : (.+) par seconde$/, 'Your damage: $1 per second'], [/^Synergies actives : (.+)$/, 'Active synergies: $1'],
  [/^\+(\d+) % de dégâts par seconde$/, '+$1% damage per second'], [/^\+(\d+) % de vitesse$/, '+$1% speed'], [/^−(\d+) % de recharge$/, '−$1% cooldown'], [/^\+(\d+) PV$/, '+$1 HP'],
  [/^SÉRIE x(\d+)$/, 'STREAK x$1'], [/^VAGUE PARFAITE ! \+(\d+) ◆$/, 'PERFECT WAVE! +$1 ◆'], [/^CHRONO RÉUSSI ! \+(\d+) ◆$/, 'BEAT THE CLOCK! +$1 ◆'], [/^Palier : vague (\d+)$/, 'Milestone: wave $1'],
  [/^Note de combat : ([SABC])$/, 'Combat grade: $1'], [/^Vagues parfaites : (\d+)$/, 'Perfect waves: $1'], [/^Meilleure série : (\d+)$/, 'Best streak: $1'],
  [/^Conseils calculés pour (.+)$/, 'Advice computed for $1'], [/^arme : (.+)$/, 'weapon: $1'], [/^Affinité : (.+) \+30 %$/, 'Affinity: $1 +30%'],
  [/^Emplacement (\d) libre$/, 'Slot $1 empty'], [/^Emplacement (\d)$/, 'Slot $1'], [/^(.+) \(affinité comprise\)$/, '$1 (affinity included)'],
  [/^(.+) : avec une relique (.+)$/, '$1: with a $2 relic'], [/^à trouver$/, 'not found yet'], [/^En remplaçant (.+)$/, 'Replacing $1'], [/^Dans l’emplacement (\d)$/, 'In slot $1'], [/^ÉQUIPER \(EMPLACEMENT (\d)\)$/, 'EQUIP (SLOT $1)'],
  [/^(.+) \(([^()]*(?:\+|−|plus)[^()]*)\)$/, '$1 ($2)'], [/^Synergie d’arme possible : (.+) avec (.+)$/, 'Possible weapon synergy: $1 with $2'], [/^synergie : (.+)$/, 'synergy: $1'],
  [/^vague (\d+)$/, 'wave $1'], [/^([\d\s,.  ]+) points\. (.+)$/, '$1 points. $2'], [/^Version (.+)$/, 'Version $1'], [/^(-?\+?\d+) → (-?\+?\d+)(.*)$/, '$1 → $2$3'],
  [/^Retirer la touche (.+) de (.+)$/, 'Remove key $1 from $2'],
  [/^(Commun|Rare|Épique|Légendaire|Mythique) ([\d.]+) %$/, '$1 $2%'],
  [/^Ramasse (.+) éclats en une partie$/, 'Collect $1 shards in one game'], [/^Parcours (.+) m en une partie$/, 'Run $1 m in one game'], [/^Réussis (.+) frôlements en une partie$/, 'Make $1 near misses in one game'],
  [/^Saute (\d+) fois$/, 'Jump $1 times'], [/^Glisse sous (\d+) obstacles$/, 'Slide under $1 obstacles'], [/^Attrape (\d+) bonus$/, 'Grab $1 power-ups'], [/^Survis à (\d+) événements?$/, 'Survive $1 event(s)'],
  [/^Pulvérise (\d+) obstacles$/, 'Smash $1 obstacles'], [/^Fais (\d+) doubles sauts$/, 'Do $1 double jumps'], [/^Termine (\d+) parties$/, 'Finish $1 games'], [/^Bats (\d+) boss$/, 'Beat $1 boss(es)'],
  [/^Élimine (\d+) ennemis en Battle$/, 'Defeat $1 enemies in Battle'], [/^Atteins la vague (\d+) en Battle$/, 'Reach wave $1 in Battle'], [/^Utilise (\d+) compétences$/, 'Use $1 skills'],
  [/^Parcours (.+) m$/, 'Run $1 m'], [/^Ramasse (\d+) éclats$/, 'Collect $1 shards'], [/^Élimine (\d+) ennemis$/, 'Defeat $1 enemies'], [/^Termine (\d+) vagues$/, 'Clear $1 waves'], [/^Réussis (\d+) frôlements$/, 'Make $1 near misses'],
  [/^Dégâts \+(\d+) %$/, 'Damage +$1%'], [/^Vitesse en Battle \+(\d+) %$/, 'Battle speed +$1%'], [/^Éclats gagnés \+(\d+) %$/, 'Shards earned +$1%'], [/^Expérience \+(\d+) %$/, 'Experience +$1%'],
  [/^Recharge des compétences −(\d+) %$/, 'Skill cooldowns −$1%'], [/^Durée du bouclier \+(\d+) %$/, 'Shield duration +$1%'], [/^\+(\d+) PV en Battle$/, '+$1 HP in Battle'],
  [/^Record (EASY|NORMAL|HARDCORE) : (.+) pts$/, '$1 best: $2 pts'], [/^record (.+)$/, 'best $1'], [/^Record (.+) pts$/, 'Best $1 pts'], [/^Meilleure vague : (\d+)$/, 'Best wave: $1'],
  [/^RECORD (\d.*)$/, 'BEST $1'], [/^RECORD BATTU$/, 'NEW BEST'], [/^BOSS À (.+)$/, 'BOSS AT $1'], [/^NIV\. (\d+)$/, 'LVL $1'], [/^(.+) XP$/, '$1 XP'],
  [/^🎁 Jour de jeu (\d+) — récupérer \+(\d+) ◆$/, '🎁 Play day $1 — claim +$2 ◆'], [/^🎁 Jour de jeu (\d+)$/, '🎁 Play day $1'], [/^Jour de jeu (\d+)$/, 'Play day $1'], [/^🎁 (\d+) jours? de jeu$/, '🎁 $1 play days'], [/^récupérer \+(\d+) ◆$/, 'claim +$1 ◆'], [/^🔥 Série de (\d+) jours?$/, '🔥 $1-day streak'], [/^reviens demain$/, 'come back tomorrow'],
  [/^Jour (\d+) : (\d+) éclats \+ un objet rare$/, 'Day $1: $2 shards + a rare item'], [/^Jour (\d+) : (\d+) éclats$/, 'Day $1: $2 shards'], [/^J(\d)$/, 'D$1'],
  [/^♥ (\d+) vies? en réserve$/, '♥ $1 lives in stock'], [/^(\d+) utilisables par partie$/, '$1 usable per game'], [/^(\d+) PV$/, '$1 HP'], [/^(\d+)\/(\d+) emplacements$/, '$1/$2 slots'], [/^3e au niveau 5$/, '3rd at level 5'], [/^4e au niveau 20$/, '4th at level 20'], [/^2 armes · (.+) ou ⇄ pour changer en partie$/, '2 weapons · $1 or ⇄ to switch in game'], [/^⇄ (.+)$/, '⇄ $1'], [/^VODY (\d+) s$/, 'VODY $1 s'], [/^ROOKY (\d+) s$/, 'ROOKY $1 s'], [/^ROOKY · (.+)$/, 'ROOKY · $1'], [/^Stade suivant \((.+)\) à (\d) améliorations au total\.$/, 'Next stage ($1) at $2 upgrades in total.'], [/^Onde : (\d+) de portée · (\d+) dégâts · toutes les (\d+) s$/, 'Wave: $1 range · $2 damage · every $3 s'], [/^(\d+) → (\d+)$/, '$1 → $2'], [/^(\d+) \(max\)$/, '$1 (max)'], [/^ROOKY évolue : (.+) !$/, 'ROOKY evolves: $1!'], [/^2e au niveau 12$/, '2nd at level 12'],
  [/^(\d+)\/(\d+) équipées$/, '$1/$2 equipped'], [/^5e au niveau 30$/, '5th at level 30'], [/^(\d+)\/(\d+) équipée\(s\)$/, '$1/$2 equipped'], [/^(\d+) possédée\(s\)$/, '$1 owned'],
  [/^MONDE (\d+) · (.+)$/, 'WORLD $1 · $2'],
  [/^🔒 Emplacement (\d)$/, '🔒 Slot $1'], [/^Niveau (\d+)$/, 'Level $1'], [/^ou maintenant : (.+) ◆$/, 'or now: $1 ◆'], [/^Débloquer l’emplacement (\d) \?$/, 'Unlock slot $1?'],
  [/^(.+) éclats \(tu en as (.+)\)\. Il reste débloqué pour toujours\.$/, '$1 shards (you have $2). It stays unlocked forever.'], [/^Emplacement (\d) débloqué$/, 'Slot $1 unlocked'], [/^ÉQUIPÉE · (\d)$/, 'EQUIPPED · $1'],
  [/^(\d) emplacements pleins : touche une compétence équipée pour la retirer$/, '$1 slots full: tap an equipped skill to remove it'],
  [/^(\d+)\/(\d+) équipée\(s\)$/, '$1/$2 equipped'], [/^(.+) combat en mêlée : l’arme n’est pas utilisée$/, '$1 fights in melee: the weapon is not used'], [/^([\d.]+) dég\.$/, '$1 dmg'], [/^(.*?)(\d+) dégâts$/, '$1$2 damage'], [/^([\d.]+) tirs\/s$/, '$1 shots/s'],
  [/^([\d.]+) s$/, '$1 s'], [/^recharge (\d+) s$/, 'cooldown $1 s'], [/^Donne (\d+) vies supplémentaires pour le mode EASY : au lieu de perdre, tu repars\. (\d+) vies maximum par partie\.$/, 'Gives $1 extra lives for EASY mode: instead of losing, you carry on. $2 lives max per game.'],
  [/^Prix : (\d+) éclats$/, 'Price: $1 shards'], [/^Tes vies : (\d+) \/ (\d+)$/, 'Your lives: $1 / $2'], [/^Packs disponibles en réserve : (.+)$/, 'Packs in stock: $1'],
  [/^(\d+) éclats gagnés en jouant \(aucun argent réel\)\. Tu auras (\d+) vies\.$/, '$1 shards earned by playing (no real money). You will have $2 lives.'],
  [/^Tes jetons : (\d+) \/ (\d+)$/, 'Your tokens: $1 / $2'], [/^rentable au-delà de (\d+) éclats gagnés$/, 'worth it above $1 shards earned'],
  [/^(\d+)\/(\d+) objets\. Les boss garantissent un objet Rare ou mieux\.$/, '$1/$2 items. Bosses always drop a Rare item or better.'],
  [/^Boutique$/, 'Shop'], [/^Boutique · (.+) ◆$/, 'Shop · $1 ◆'], [/^Niveau (\d+)$/, 'Level $1'], [/^Vaincre (.+)$/, 'Defeat $1'], [/^Exclusif : (.+) \(50 %\)$/, 'Exclusive: $1 (50%)'], [/^Style : (.+)$/, 'Style: $1'], [/^Style (.+)$/, 'Style $1'],
  [/^Relique : (.+)$/, 'Relic: $1'], [/^Relique$/, 'Relic'], [/^Rencontré (\d+)×$/, 'Met $1×'], [/^vaincu (\d+)×$/, 'defeated $1×'], [/^objet (.+)\+$/, '$1+ item'],
  [/^Secret · Indice : (.+)$/, 'Secret · Hint: $1'], [/^Indice : (.+)$/, 'Hint: $1'], [/^Titre : (.+)$/, 'Title: $1'], [/^Luma Rush · version (.+)$/, 'Luma Rush · version $1'], [/^version (.+)$/, 'version $1'],
  [/^Skin : (.+)$/, 'Skin: $1'], [/^Thème : (.+)$/, 'Theme: $1'], [/^Compétence : (.+)$/, 'Skill: $1'], [/^Nouveau personnage ! (.+)$/, 'New character! $1'], [/^NIVEAU (\d+) !$/, 'LEVEL $1!'], [/^NIVEAU (\d+)$/, 'LEVEL $1'], [/^\+(.+) éclats$/, '+$1 shards'],
  [/^POINTS$/, 'POINTS'], [/^VAGUE (\d+)$/, 'WAVE $1'], [/^BOSS · VAGUE (\d+)$/, 'BOSS · WAVE $1'], [/^(\d+) ennemis?$/, '$1 enemies'], [/^VAGUE (\d+) TERMINÉE$/, 'WAVE $1 CLEARED'], [/^VAGUE (\d+) TERMINÉE · \+(\d+) ◆$/, 'WAVE $1 CLEARED · +$2 ◆'],
  [/^\+(.+) éclats bonus$/, '+$1 bonus shards'], [/^(\d+) boss vaincus?$/, '$1 boss(es) defeated'], [/^gains EASY réduits$/, 'reduced EASY rewards'], [/^♥ (\d+) utilisées?, reste (\d+)$/, '♥ $1 used, $2 left'], [/^♥ reste (\d+)$/, '♥ $1 left'],
  [/^RANG (\d+) — multiplicateur x(\d+) à la prochaine partie !$/, 'RANK $1 — x$2 multiplier next game!'], [/^RANG (\d+)$/, 'RANK $1'], [/^score x(\d+)$/, 'score x$1'],
  [/^x2 ÉCLATS : \+(.+) ◆ \(1 jeton sur (\d+)\)$/, 'x2 SHARDS: +$1 ◆ (1 token of $2)'], [/^x2 ÉCLATS : \+(.+) ◆ \(jeton (\d+) ◆\)$/, 'x2 SHARDS: +$1 ◆ (token $2 ◆)'],
  [/^♥ (\d+) VIES?$/, '♥ $1 LIVES'], [/^(\d+) UTILISABLES?$/, '$1 USABLE'], [/^VIE UTILISÉE$/, 'LIFE USED'], [/^RESTE (\d+)$/, '$1 LEFT'], [/^FRÔLÉ ! \+(.+)$/, 'NEAR MISS! +$1'],
  [/^(.+) m — VITESSE ×(.+)$/, '$1 m — SPEED ×$2'], [/^(.+) m · \+(\d+) ◆$/, '$1 m · +$2 ◆'], [/^ZONE (\d+)$/, 'ZONE $1'], [/^MUNITIONS \+60 %$/, 'AMMO +60%'], [/^\+1 PV$/, '+1 HP'],
  [/^Mini-boss : (.+)$/, 'Mini-boss: $1'], [/^(\d+) PV max$/, '$1 max HP'], [/^⚠ (.+)$/, '⚠ $1'], [/^(.+) vaincu$/, '$1 defeated'], [/^Boss vaincu : (.+)$/, 'Boss defeated: $1'],
  [/^Mission : (.+)$/, 'Mission: $1'], [/^Rang (\d+) atteint !$/, 'Rank $1 reached!'], [/^Défi du jour : (.+)$/, 'Daily challenge: $1'], [/^Défi de la semaine : (.+)$/, 'Weekly challenge: $1'], [/^Succès : (.+)$/, 'Achievement: $1'], [/^Niveau (\d+)$/, 'Level $1'],
  [/^Bienvenue (.+) !$/, 'Welcome $1!', [1]], [/^NOUVEAUTÉS (.+)$/, 'WHAT’S NEW $1'], [/^(\d)\/3 · (.+)$/, '$1/3 · $2'], [/^Appuie sur la touche de saut\. \((.+)\)$/, 'Press the jump key. ($1)'], [/^En l’air, appuie encore sur saut\. \((.+)\)$/, 'In the air, press jump again. ($1)'], [/^Appuie sur la touche de glissade\. \((.+)\)$/, 'Press the slide key. ($1)'],
  [/^Bien reçu par le serveur ✓ Référence ([0-9A-F]+)$/, 'Received by the server ✓ Reference $1'], [/^(\d) sur 5$/, '$1 out of 5'],
  [/^Ajouté au message : (.+)$/, 'Added to your message: $1', [1]], [/^Prochain changement de pseudo dans (\d+) jours?\.$/, 'Next nickname change in $1 day(s).'],
  [/^Sauvegarde importée : niveau (\d+), (.+) éclats, record (.+)\. Ta progression actuelle est gardée en copie sur cet appareil\.$/, 'Imported save: level $1, $2 shards, best $3. A copy of your current progress is kept on this device.'],
  [/^Score non classé\. (.*)$/, 'Score not ranked. $1'], [/^Tu ne verras plus le classement de « (.+) »\. Ta progression dans le jeu est conservée\.$/, 'You will no longer see the ranking of “$1”. Your game progress is kept.', [1]],
  [/^Défie-moi sur Luma Rush ! Rejoins mon groupe « (.+) » \(code (.+)\)$/, 'Challenge me on Luma Rush! Join my group “$1” (code $2)', [1, 2]], [/^Code : (.+)$/, 'Code: $1', [1]], [/^Nouveau score de (.+)$/, 'New score from $1', [1]],
  [/^(\d+) membres?$/, '$1 member(s)'], [/^(\d+) joueurs?$/, '$1 player(s)'], [/^(\d+) avec un score (RUN|BATTLE)$/, '$1 with a $2 score'], [/^(\d+) sans score$/, '$1 without a score'], [/^Vague (\d+)$/, 'Wave $1'],
  [/^(.+) pts · (\d+) ennemis$/, '$1 pts · $2 enemies'], [/^Retirer (.+)$/, 'Remove $1', [1]], [/^(.+) sera retiré du groupe et le code d’invitation changera\.$/, '$1 will be removed from the group and the invite code will change.', [1]],
  [/^Actualisé à (.+)$/, 'Updated at $1'], [/^mise à jour automatique$/, 'auto refresh'], [/^(.+) : ajouter une touche$/, '$1: add a key'], [/^(.+) : touche (.+), modifier$/, '$1: key $2, change'],
  [/^« (.+) » sert déjà à « (.+) »\. La déplacer vers « (.+) » \?$/, '“$1” is already used for “$2”. Move it to “$3”?'], [/^Impossible : « (.+) » n’aurait plus de touche$/, 'Not possible: “$1” would have no key left'],
  [/^À (\d+) pts$/, 'At $1 pts'], [/^(\d+) points$/, '$1 points'], [/^(.+) m \((EASY|HARDCORE)\)$/, '$1 m ($2)'], [/^à toi de faire mieux !$/, 'your turn to do better!'], [/^vague (\d+)$/, 'wave $1'], [/^Pavé (\d)$/, 'Numpad $1'],
  [/^Équipement de (.+)$/, 'Gear of $1', [1]], [/^Atouts de (.+)$/, 'Perks of $1', [1]], [/^PRÊT POUR LA VAGUE (\d+)$/, 'READY FOR WAVE $1'], [/^Synergie : (.+)$/, 'Synergy: $1'], [/^Conseillé : (.+)$/, 'Recommended: $1'],
  [/^complète la synergie (.+)$/, 'completes the $1 synergy'], [/^Prochaine vague (\d+) : boss (.+) — (.+)$/, 'Next wave $1: boss $2 — $3'], [/^Prochaine vague (\d+) : (.+)$/, 'Next wave $1: $2'], [/^Prochaine vague (\d+)$/, 'Next wave $1'],
  [/^(COMMUN|RARE|ÉPIQUE|LÉGENDAIRE|MYTHIQUE) · (.+)$/, '$1 · $2'], [/^(\d+) % \(×([\d.]+)\)$/, '$1% (×$2)'],
  [/^(.+) · 👑 LÉGENDE vérifiée$/, '$1 · 👑 verified LEGEND'],
  [/^VAGUE (\d+) · (.+)$/, 'WAVE $1 · $2'], [/^(.+) accélère$/, '$1 speeds up'], [/^NIV\. (\d) → (\d)$/, 'LV. $1 → $2'], [/^NIV\. (\d)\/(\d)$/, 'LV. $1/$2'],
  [/^Dégâts \+(\d+) %$/, 'Damage +$1%'], [/^Coups critiques \+(\d+) %$/, 'Critical hits +$1%'], [/^Critiques ×([\d,]+) \(au lieu de ×2\)$/, 'Crits ×$1 (instead of ×2)', [1]],
  [/^(\d+) % de chances d’électriser un ennemi proche \(40 % des dégâts\)$/, '$1% chance to shock a nearby enemy (40% of the damage)'], [/^Tous les 8 coups : explosion de (\d+) px \(60 % des dégâts\)$/, 'Every 8 hits: $1 px explosion (60% of the damage)'],
  [/^Dégâts aux boss \+(\d+) %$/, 'Boss damage +$1%'], [/^(\d+) % de chances d’annuler un coup$/, '$1% chance to cancel a hit'], [/^Bouclier qui bloque un coup, rechargé en (\d+) s$/, 'Shield that blocks one hit, recharges in $1 s'],
  [/^\+1 PV toutes les (\d+) s$/, '+1 HP every $1 s'], [/^Après une réanimation ou une seconde chance : invincible ([\d,]+) s de plus$/, 'After a revive or a second chance: invincible $1 s longer', [1]], [/^Vitesse \+(\d+) %$/, 'Speed +$1%'],
  [/^Recharge de l’esquive −(\d+) %$/, 'Dodge cooldown −$1%'], [/^Après une esquive : dégâts \+25 % pendant ([\d,]+) s$/, 'After a dodge: damage +25% for $1 s', [1]], [/^Recharge des compétences −(\d+) %$/, 'Skill cooldowns −$1%'],
  [/^Tous les 15 ennemis : recharges −(\d+) %$/, 'Every 15 enemies: cooldowns −$1%'], [/^Réanimer ton partenaire (\d+) % plus vite$/, 'Revive your partner $1% faster'], [/^Dégâts \+(\d+) % près de ton partenaire$/, 'Damage +$1% near your partner'],
  [/^(\d+) % de chances d’annuler un coup reçu par ton partenaire proche$/, '$1% chance to cancel a hit taken by your nearby partner'],
];

const LANG_EN = { pairs: PAIRS, patterns: PATTERNS };
if (typeof module !== 'undefined' && module.exports) module.exports = LANG_EN;
else root.LR = Object.assign(root.LR || {}, { LANG_EN });
})(this);
