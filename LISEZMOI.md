# Luma Rush

Jeu d'arcade pour navigateur, avec deux modes :
- **RUN MODE** : course infinie, avec un boss tous les 10 000 points.
- **BATTLE MODE** : vagues d'ennemis, avec un boss toutes les 5 vagues.

Il fonctionne hors ligne, sans dépendance externe, sur ordinateur et téléphone.

## Installer
Voir **[INSTALLATION.md](INSTALLATION.md)** : app Mac (Dock), iPhone, Android, PWA.

## Lancer dans le navigateur
```bash
python3 tools/serve.py 8000
```
Ouvrir ensuite http://localhost:8000. Depuis un téléphone sur le même Wi-Fi : `http://<IP-de-l'ordinateur>:8000`.

On peut aussi ouvrir `index.html` directement, mais cette méthode n'a pas été testée avec la version actuelle.

## Tester
```bash
node test.js
```
Les tests couvrent la logique, l'économie, les sauvegardes et la conformité des licences.

## Organisation
| Emplacement | Contenu |
|---|---|
| `index.html`, `css/style.css` | Écrans et interface |
| `js/data.js` | Contenu et règles (testés sous Node) |
| `js/engine.js` | Rendu, sons, sprites, décors |
| `js/progress.js` | Sauvegarde et progression |
| `js/session.js` | Personnage et compétences en partie |
| `js/run.js`, `js/battle.js`, `js/bosses.js` | Modes de jeu et boss |
| `js/ui.js` | Menus, entrées, boucle principale |
| `js/input-core.js` | Logique pure des commandes : touches, gestes, joystick, disposition tactile, choix d'attaque des boss |
| `js/controls.js` | Joystick et boutons tactiles, éditeur de disposition, personnalisation du clavier |
| `js/profile.js` | Profil, pseudo, photo choisie parmi les personnages existants |
| `tools/serve.py` | Serveur local fiable (Mac → iPhone) |
| `ETUDE-EN-LIGNE.md` | Étude comptes, multijoueur et applications de bureau (rien d'installé) |
| `manifest.webmanifest`, `sw.js`, `icons/` | PWA : installation, icône, écrans de lancement, mode hors ligne |
| `macos/`, `tools/build_mac_app.sh` | Code de l'app Mac et script de construction |
| `dist/Luma Rush.app`, `dist/LumaRush-mac.zip` | App Mac prête à installer ou à partager |
| `tools/webkit_selftest.swift` | Banc d'essai du jeu dans WebKit (non livré dans l'app) |
| `tools/make_icons.py` | Génère l'icône et les écrans de lancement |
| `assets/` | Images, avec leurs licences détaillées dans `INVENTAIRE.md` |
| `backup/v1-avant-refonte/` | Le premier jeu, avant la refonte |
| `backup/v2-avant-licences/` | Le jeu complet, avec les ressources retirées depuis |
| `backup/ressources-retirees/` | Les deux fichiers retirés pour raison de licence |

## Nouveautés 3.0
- **Classement entre amis** (menu → Classement → Entre amis) : groupe privé, code d'invitation, pseudo et avatar, classements RUN et BATTLE, actualisation toutes les 15 s, départ du groupe. Le classement local reste dans « Cet appareil ». Mise en place du serveur : `supabase/README.md` (tant que `js/config.js` est vide, le classement en ligne n'est pas actif).
- **Menu principal en paysage sur téléphone** corrigé (encoche et petits écrans compris).
- La version 2.9 est conservée dans `backup/v2.9-avant-classement/`.

## Nouveautés 2.9 (retours iPhone)
- **RUN tactile :** deux boutons **GLISSE** (gauche) et **SAUT** (droite), réglables dans **Réglages → Personnaliser le RUN** (position, taille, opacité, par orientation). Les modes « toucher / maintenir » et « zones » restent proposés.
- **Paysage :** écran de fin, bonus de vague et confirmation recentrés ; HUD compact ; barre du boss dégagée ; personnage tenu hors de l'encoche ; sol calculé d'après la hauteur des boutons ; recalcul fiable après une rotation.

La version 2.8 est conservée dans `backup/v2.8-avant-iphone/`.

## Nouveautés 2.8
- **RUN tactile :** toucher pour sauter, maintenir pour glisser (le mode « zones » reste disponible dans les Réglages).
- **BATTLE tactile :** joystick analogique ; position, taille et opacité réglables, séparément en portrait et en paysage.
- **PC :** touches personnalisables, séparément pour RUN et BATTLE, avec détection des conflits.
- **Profil :** pseudo et photo choisie parmi les personnages du jeu.
- **Corrections :** squelettes et chauves-souris orientés dans le bon sens ; frappes brèves d'attaque prises en compte ; saisie de texte qui ne bloque plus certaines lettres.

La version 2.7 est conservée dans `backup/v2.7-avant-arcade/`.

## Sauvegardes du joueur
Elles sont stockées dans le navigateur :
- `luma-rush-v2` : la sauvegarde courante ;
- `luma-rush-v2-backup` : une copie de secours ;
- `luma-rush-v1` : l'ancienne sauvegarde, jamais effacée.

La réinitialisation se fait dans Réglages, en tapant « EFFACER ». Le transfert entre appareils se fait dans **Réglages → Transférer la sauvegarde** (code ou fichier). Avant chaque import, la progression remplacée est copiée sous `luma-rush-v2-avant-import`.
