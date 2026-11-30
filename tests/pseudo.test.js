// Pseudo et noms : filtre renforcé, noms venus du serveur masqués, un changement par semaine.
'use strict';
const { test: t } = require('node:test');
const assert = require('node:assert/strict');
const { L, read } = require('./helpers.js');

t('contournements refusés : chiffres, « ph », lettres répétées ou espacées, alphabets imitateurs', () => {
  for (const bad of ['phuck you', 'F U C K', 'fuuuck', 'c.o.n'.replace(/\./g, ' '), '8itch', 'n1gger', 'pédophile', 'sаlope', 'Μerde', 'ѕhit', 'ｆｕｃｋ', 'Sieg Heil', 'kkk']) assert.equal(L.checkName(bad).ok, false, bad);
});
t('réservés, numéros et noms sans lettres refusés', () => {
  for (const bad of ['Admin', 'Modérateur', 'Luma Rush', 'SUPPORT', 'Max 0612345678', '123456', '1 2 a']) assert.equal(L.checkName(bad).ok, false, bad);
});
t('pas de faux positifs sur des pseudos ordinaires', () => {
  for (const good of ['Phil', 'Raphaël', 'Zoé_92', 'Ashitaka', 'Constance', 'Pénélope', 'Cumulus', 'Titeuf', 'Analyste', 'Adminette', 'Bibi', 'Concorde', 'Scunthorpe', 'Max2024', 'Jean-Luc', 'Éléonore', 'Björn', 'Nguyễn', 'Dracula', 'Kuku']) assert.equal(L.checkName(good).ok, true, good);
});
t('noms reçus du serveur : les insultes sont masquées à l’affichage', () => {
  assert.equal(L.safeName('connard', 'Joueur'), 'Joueur'); assert.equal(L.safeName('Ana', 'Joueur'), 'Ana'); assert.equal(L.safeName(null, 'Joueur'), 'Joueur');
  assert.ok(/name: D\.safeName\(x\.name, 'Joueur'\)/.test(read('js/online.js')));
});
t('changement de pseudo : une fois tous les 7 jours, horloge reculée ou valeur trafiquée sans blocage à vie', () => {
  const now = 1e12, s = L.freshSave();
  assert.equal(L.nameWait(s, now), 0);
  s.nameChangedAt = now; assert.equal(L.nameWait(s, now), 7);
  assert.equal(L.nameWait(s, now + 6.5 * 86400000), 1); assert.equal(L.nameWait(s, now + 7 * 86400000), 0);
  s.nameChangedAt = now + 1e11; assert.equal(L.nameWait(s, now), 0);
  assert.equal(L.sanitize({ nameChangedAt: 'x' }).nameChangedAt, 0);
});
