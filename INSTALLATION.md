# Installer Luma Rush

> **À savoir :** chaque installation garde **ses propres sauvegardes** (navigateur, application Mac, iPhone…). Pour passer ta progression de l'une à l'autre, utilise **Réglages → Transférer la sauvegarde** : Exporter d'un côté, Importer de l'autre.

## Sur Mac (MacBook) — application avec icône dans le Dock
1. Ouvre le dossier `dist/` du jeu.
2. Glisse **Luma Rush.app** dans le dossier **Applications**.
3. Lance Luma Rush depuis **Applications** ou le **Launchpad**.
4. Pour le garder dans le Dock : pendant que le jeu est ouvert, clic droit sur son icône dans le Dock → **Options → Garder dans le Dock**.

Le dossier Documents est synchronisé avec iCloud Drive, qui ajoute ses propres étiquettes aux fichiers. L'app se lance quand même depuis `dist/`, mais il vaut mieux la **copier dans Applications**, hors d'iCloud. Le script `./tools/build_mac_app.sh` retire ces étiquettes avant de signer l'app.

Ce qu'il faut savoir :
- Le jeu fonctionne entièrement hors ligne.
- Les sauvegardes restent sur le Mac, même après une mise à jour de l'app.
- Le plein écran s'active avec **⌃⌘F** ou le bouton vert de la fenêtre.

Pour l'envoyer à un ami : partage `dist/LumaRush-mac.zip`. L'app n'est pas notarisée par Apple, car cela demande un compte développeur payant. Au premier lancement, ton ami doit donc faire **clic droit sur l'app → Ouvrir → Ouvrir**, ou passer par **Réglages Système → Confidentialité et sécurité → Ouvrir quand même**.

Pour reconstruire l'app après une modification du jeu :
```bash
./tools/build_mac_app.sh
```

### Variante sans l'app (PWA dans le navigateur du Mac)
```bash
python3 tools/serve.py 8000
```
Ouvre ensuite http://localhost:8000.
- **Chrome ou Edge :** icône d'installation dans la barre d'adresse.
- **Safari :** menu **Fichier → Ajouter au Dock**.

## Sur iPhone (et iPad)
Une installation 100 % hors ligne exige que le jeu soit servi en **HTTPS**. C'est une règle d'Apple pour les applications web.

**A. Sans rien publier, via le Wi-Fi de la maison.** Le Mac doit être allumé au lancement du jeu.
1. Sur le Mac, dans le dossier du jeu :
   ```bash
   python3 tools/serve.py 8000
   ```
2. Trouve l'adresse IP du Mac : **Réglages Système → Wi-Fi → Détails…**, par exemple `192.168.1.20`.
3. Sur l'iPhone, connecté au même Wi-Fi, ouvre **Safari** à l'adresse `http://192.168.1.20:8000`.
4. Touche **Partager** (carré avec une flèche), puis **Sur l'écran d'accueil**, puis **Ajouter**.

Tu obtiens l'icône Luma Rush, l'écran de lancement et l'ouverture en plein écran, et les sauvegardes restent sur l'iPhone. Mais en HTTP, l'iPhone ne peut pas garder le jeu hors ligne : sans le serveur du Mac, il ne démarre pas.

**B. Hors ligne complet.** Il faut héberger le dossier du jeu sur un site HTTPS (gratuit chez GitHub Pages, Netlify ou Cloudflare Pages). Cela **publie le jeu sur Internet** : c'est ta décision, je ne l'ai pas fait. Ouvre ensuite l'adresse HTTPS dans Safari, puis **Partager → Sur l'écran d'accueil**. Après la première ouverture, le jeu marche sans connexion.

## Sur Android
C'est la même règle que pour l'iPhone :
- **En HTTPS (option B) :** Chrome propose **Installer l'application**, ou le bouton **Installer** apparaît dans Réglages du jeu. Le jeu fonctionne alors hors ligne et en plein écran.
- **Sur le Wi-Fi local (option A) :** Chrome → menu ⋮ → **Ajouter à l'écran d'accueil**. Le Mac doit être allumé.

## Mises à jour (pour le développeur)
Après une modification du jeu :
1. Change `VERSION` dans `sw.js` et le `?v=` dans `index.html`, pour que les appareils installés récupèrent la nouvelle version.
2. Lance `./tools/build_mac_app.sh` pour l'app Mac.
3. Lance `node test.js`.
