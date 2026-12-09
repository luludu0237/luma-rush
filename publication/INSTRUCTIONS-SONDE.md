# Sonde de lecture 4.7 — instructions pas à pas

**But** : vérifier, avec ta propre session 4.7, que les vraies données de l'ancienne base ont la forme attendue par la récupération progressive.

**Garanties de la sonde** (testées en local, `tests/recuperation-chrome.js`) :
- Elle ne fait que 2 sortes d'appels en lecture : `lr_my_groups` et `lr_board`. Ce sont des fonctions STABLE : PostgreSQL leur interdit toute écriture.
- Elle **ne rafraîchit pas** ta session. Si celle-ci a expiré, elle s'arrête **sans aucun appel**.
- Elle n'affiche, ne copie et n'envoie aucun jeton. Le jeton d'accès sert seulement d'en-tête d'authentification vers l'ancienne base : c'est le seul endroit où il va, comme dans le jeu.
- Elle n'écrit rien dans `localStorage`, et le vérifie elle-même.
- Elle ne crée aucun compte et ne touche ni à ton compte ni à la nouvelle base.

## ⚠ Ce que tu ne dois PAS faire dans le jeu avant ou pendant le test

La version 4.7 publiée **écrit sur l'ancienne base** dans ces cas (vérifié dans son code) :

| Geste | Écriture déclenchée |
|---|---|
| Ouvrir **CLASSEMENT** (il s'ouvre sur ENTRE AMIS) | envoi des scores en attente, mise à jour du profil, rafraîchissement de session |
| Lancer une partie **RUN** | ouverture d'une partie classée |
| Ouvrir **COOP en ligne** ou **Donner mon avis** | création de session ou de signalement |
| Couper puis rétablir Internet, page ouverte | envoi des scores en attente |

Il faut donc **seulement ouvrir la page et rester sur le menu**. Fermer une fenêtre « Nouveautés » ou une révélation reste local, sans risque.

## À savoir avant de commencer

**Ta session expire une heure après son dernier rafraîchissement.** Si tu n'as pas utilisé le classement en ligne de la 4.7 dans l'heure précédente, la sonde s'arrêtera sur « Arrêt sans aucun appel : ta session est à rafraîchir ». C'est le résultat le plus probable. Il indique déjà que ta session est bien présente sur cet appareil. Pour aller plus loin, il faudrait un rafraîchissement, ce que tes consignes excluent ; c'est une décision à part (voir « Résultat B »).

**Le test se fait sur l'appareil et le navigateur où tu joues habituellement** : la session est enregistrée là, et nulle part ailleurs.
- **Ordinateur (Chrome, Edge, Brave)** : c'est le plus simple, suis les étapes ci-dessous.
- **iPhone ou iPad** : il faut un Mac.
  1. Sur l'iPhone : Réglages → Safari → Avancé → **Inspecteur web**.
  2. Relie l'iPhone au Mac.
  3. Dans Safari sur le Mac : menu **Développement** → ton iPhone → la page du jeu. C'est aussi valable pour le jeu ajouté à l'écran d'accueil, qui apparaît dans la liste.
- **Android** : relie le téléphone en USB (débogage USB activé), ouvre `chrome://inspect` dans Chrome sur l'ordinateur, puis **inspect** sous la page du jeu.

## Étapes (ordinateur, Chrome)

1. **Copier la sonde** depuis le dossier du projet, sur le Mac :
   ```bash
   pbcopy < ~/Documents/LumaRush/publication/sonde-lecture-4.7.js
   ```
   Tu peux d'abord la lire : elle tient en 38 lignes. Empreinte attendue : `shasum -a 256 publication/sonde-lecture-4.7.js` doit commencer par `13d722a65d555723`.

2. **Vérifier que ta connexion Internet est stable.** Pas de passage hors ligne pendant le test.

3. **Ouvrir le jeu publié** dans un onglet, à l'adresse exacte `https://luludu0237.github.io/luma-rush/`, sans `?groupe=` à la fin. Attendre le menu principal. **Ne cliquer sur rien d'autre.**

4. **Ouvrir la console** : `Cmd + Option + J` (Windows : `Ctrl + Maj + J`).

5. **Avertissement de collage.** Si Chrome affiche un message demandant de ne pas coller de code, tape `allow pasting` puis Entrée. C'est une protection normale de Chrome, et tu colles ici ton propre fichier.

6. **Coller** (`Cmd + V`) puis **Entrée**.

7. **Lire la ligne `[sonde] …`** et les tableaux qui suivent (voir « Résultats possibles »).

8. **Fermer la console.** Il n'y a rien à annuler.

**Ne fais pas de capture des onglets Network, Application ou Storage** : ils montrent les jetons. Ne tape aucune autre commande dans la console, en particulier rien qui contienne `localStorage`.

## Résultats possibles

| Ligne affichée | Signification |
|---|---|
| **A.** `Forme conforme : N groupe(s) récupérable(s). Rien n'a été modifié.` | Les vraies données ont la forme attendue. Deux tableaux : vérifications (toutes « OK ») et tes groupes (nom, membres, créateur, ton RUN, ta vague BATTLE). |
| **B.** `Arrêt sans aucun appel : ta session est à rafraîchir …` | Session présente, mais expirée. Aucun appel n'a été fait. Le test ne peut pas aller plus loin sans un rafraîchissement : c'est à toi de décider, plus tard, si tu l'autorises (voir ci-dessous). |
| **C.** `Aucune session 4.7 sur cet appareil …` | Ce navigateur ne contient pas ta session. Essaie l'appareil sur lequel tu as rejoint ou créé tes groupes. |
| **D.** `Forme NON conforme …` | Une donnée n'a pas la forme attendue. Ne rien lancer ; envoie-moi les tableaux. |
| **E.** `Lecture impossible (… HTTP xxx) …` | Refus ou panne du serveur. Rien n'a été modifié. Envoie-moi la ligne. |
| `Arrêt : cette page ne vise pas l'ancienne base …` | Ce n'est pas la version publiée 4.7. Vérifie l'adresse. |

Chaque ligne indique aussi `version` (attendu : `4.7.0`) et `scores en attente` : un nombre, sans contenu.

**Si tu obtiens B**, deux possibilités, que tu choisiras :
- s'arrêter là : on sait que ta session existe, mais pas encore la forme de tes données ;
- autoriser **un seul** rafraîchissement de session. C'est une écriture dans les tables d'authentification de l'ancien projet, sans aucune donnée du jeu, identique à ce que fait la 4.7 à chaque ouverture du classement. Il faudrait ensuite relancer la sonde dans l'heure. Je peux préparer une version de la sonde qui fait ce rafraîchissement proprement (nouveau jeton rangé exactement comme le jeu le fait, aucun envoi de score ni de profil), mais seulement si tu le demandes.

## Ce que tu m'envoies

Copie la ligne `[sonde] …` et les deux tableaux, par copier-coller du texte. **Ils ne contiennent aucun jeton.** Je les analyse et je te dis si la récupération progressive est compatible avec tes vraies données.
