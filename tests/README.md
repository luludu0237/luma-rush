# Tests

```bash
node --test tests/*.test.js
```

Ces tests exécutent les vrais fichiers du jeu dans Node, avec un faux navigateur (`helpers.js`).
Ils ne remplacent pas un essai sur un vrai téléphone (tactile, son, performances).
La suite historique `test.js` reste locale et se lance avec `node test.js`.

`node tests/online-local.js` rejoue « jouer avec ses amis » contre les vraies règles SQL, sur une base
PostgreSQL jetable (Docker lancé, dossier `supabase/` présent). Il ne contacte jamais Supabase.

`node tests/pwa-chrome.js` installe dans le vrai Chrome la version de la branche `main`, avec la sauvegarde d'un
ancien joueur, publie la version de travail à la même adresse (serveur local jetable) et vérifie mise à jour,
progression, hors-ligne et mise à jour suivante. `node tests/battle-chrome.js` joue dans Chrome au toucher et au clavier.

Comptes, contre un **vrai serveur** Supabase local et jetable (Docker lancé, images déjà présentes, dossier `supabase/`) :
`node tests/accounts-server.js` (inscription, e-mails réels capturés, migration, deux appareils, conflits, hors-ligne,
sécurité, récupération) et `node tests/accounts-chrome.js` (le même parcours par l'interface, dans deux Chrome).
Aucun ne contacte le projet en ligne. Activation réelle : voir `ACTIVATION-COMPTES.md` (local).

Tout nouveau texte affiché doit être ajouté à `js/lang-en.js` : `tests/langues.test.js` vérifie le catalogue et la page.

À chaque nouvelle version : `VERSION` (`js/data.js` et `sw.js`), les `?v=` d'`index.html` et la liste `NEWS`.

`node tests/save-chrome.js` sauvegarde une partie dans Chrome, **quitte puis relance** Chrome avec le même profil
et vérifie la reprise (BATTLE dès la vague 1, RUN, abandon). `tests/gameplay36.test.js` (inclus dans `node --test`)
couvre les ennemis hors écran ou coincés, les plateformes, les maps toutes les 10 vagues et le squelette.

`tests/fondations.test.js` (4.0) couvre la caméra, le format de niveau, les effets et le registre des mondes ;
`tests/monde-essai.js` est un monde fictif réservé aux tests, jamais chargé par le jeu.

`tests/foret.test.js` (4.0, lot 2) charge la vraie Forêt : carte, 4 ennemis, effets, Gardien des Racines, calendrier
des boss, sauvegarde, traductions et pixel art (aucune pose rognée).

`tests/mobile.test.js` : caméra, visée assistée, commandes tactiles, flèches, icônes d'effets, dard, verrou du héros et du
bureau validés. `node tests/mobile-chrome.js` rejoue le tout dans Chrome avec de vrais événements tactiles sur 8 écrans.

`tests/transfert.test.js` et `node tests/transfert-chrome.js` (deux Chrome = deux appareils, puis écran de bienvenue) ;
`node tests/results-chrome.js` : écran de fin en portrait et paysage, après une vraie défaite.
