# Applications, mises à jour et notifications — étude

Aucune application Windows ou `.dmg` n'a été construite. Aucune notification n'est configurée ni envoyée. Les points marqués « à vérifier » n'ont pas été revérifiés aujourd'hui.

## Tauri ou Electron

| | Tauri 2 | Electron |
|---|---|---|
| Moteur | Celui du système (WebView2 sous Windows, WebKit sous macOS) | Chromium embarqué |
| Taille | Quelques Mo | Nettement plus lourd (de l'ordre de 100 Mo) |
| Rendu identique partout | Non : deux moteurs à tester | Oui |
| Outils nécessaires | Rust, à installer | Node |
| Construire pour Windows | Sur Windows (ou machine virtuelle / intégration continue) | Idem, conseillé |

**Recommandation : Tauri 2.** Le jeu fonctionne déjà dans WebKit et ne dépend de rien : il n'a pas besoin d'embarquer un navigateur. L'application Mac actuelle (Swift + WebKit) peut être gardée.

## Chargement en ligne et hors connexion
- L'application ouvre `https://luludu0237.github.io/luma-rush/` : les mises à jour arrivent sans réinstallation.
- Hors connexion : le service worker sert la dernière version enregistrée, **après un premier lancement en ligne**. À vérifier dans chaque moteur d'application ; sinon, embarquer une copie de secours.
- Sécurité : n'autoriser la navigation que vers cette adresse et le serveur du classement ; ne donner à la page aucun accès au système.
- Les sauvegardes de l'application sont **séparées** de celles du navigateur : transfert par Réglages → Transférer.

## Mises à jour (fait dans la version 3.4)
- La nouvelle version se télécharge en arrière-plan ; le menu propose « METTRE À JOUR ». Aucun rechargement pendant une partie.
- Vérification à chaque retour sur le jeu.
- Passage depuis la 3.3 : remplacement immédiat, comme avant, car la 3.3 n'a pas le bouton.
- Fenêtre « Nouveautés » : une fois par version.
- À chaque version : changer `VERSION` dans `js/data.js` et `sw.js`, les `?v=` d'`index.html`, et les lignes `NEWS`. Un test vérifie la cohérence des versions.
- **Non testé sur le vrai site** : à vérifier au premier déploiement, avec un appareil resté en 3.3.

## `.dmg` et `.exe` sans signature
- **macOS** : une application non signée ni notariée téléchargée est bloquée par Gatekeeper. Le joueur doit l'autoriser dans Réglages système → Confidentialité et sécurité. Supprimer cette alerte demande l'abonnement payant au programme développeur Apple (tarif à vérifier).
- **Windows** : SmartScreen affiche un avertissement « application non reconnue ». Un certificat de signature est payant, et l'avertissement peut persister tant que la réputation n'est pas établie.
- Sans signature, la solution la plus propre reste l'installation depuis le navigateur (PWA).

## Notifications « nouveautés »
| Plateforme | Conditions |
|---|---|
| iPhone, iPad | iOS 16.4 ou plus récent, jeu **ajouté à l'écran d'accueil**, autorisation demandée après un geste du joueur |
| Android | Chrome ou navigateur compatible, autorisation du joueur |
| Ordinateur | Chrome, Edge, Firefox, Safari récents, autorisation du joueur |

- Il faut **un serveur** qui garde les abonnements et envoie : GitHub Pages ne suffit pas.
- **Firebase Cloud Messaging** : gratuit à l'envoi (à vérifier), ajoute le SDK et un compte Google.
- **OneSignal** : tableau de bord prêt, offre gratuite avec limites (à vérifier), service tiers qui traite des données d'appareils.
- **Web Push standard + Supabase** : pas de nouveau prestataire, mais plus de code serveur.
- Un abonnement à des notifications est une donnée liée à l'appareil : consentement, désinscription facile et information du joueur obligatoires.

**Recommandation** : se contenter pour l'instant de la fenêtre « Nouveautés ». Les notifications viendront, si vous le voulez, après les comptes.

## Étapes proposées (après accord)
1. Projet Tauri minimal pour macOS, test local.
2. `.exe` construit et **testé sur un PC Windows** (aucun n'est disponible ici).
3. Signature : décision de dépense, à vous.
