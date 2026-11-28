# Tests

```bash
node --test tests/*.test.js
```

Ces tests exécutent les vrais fichiers du jeu dans Node, avec un faux navigateur (`helpers.js`).
Ils ne remplacent pas un essai sur un vrai téléphone (tactile, son, performances).
La suite historique `test.js` reste locale et se lance avec `node test.js`.

À chaque nouvelle version : `VERSION` (`js/data.js` et `sw.js`), les `?v=` d'`index.html` et la liste `NEWS`.
