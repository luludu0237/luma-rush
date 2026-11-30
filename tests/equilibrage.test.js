// 4.0 phase 3 : le banc d'équilibrage (tools/equilibrage.js) fait jouer un robot dans le vrai moteur.
// Garde-fou permanent : aucune arme ni aucun personnage ne bloque une partie (vague impossible à finir), et le banc est reproductible.
'use strict';
const { test: t } = require('node:test');
const assert = require('node:assert/strict');
const { L } = require('./helpers.js');
const { play } = require('../tools/equilibrage.js');

t('banc reproductible : même graine, même partie', () => {
  assert.deepEqual(play('luma', 'mines', 101, 1, 3), play('luma', 'mines', 101, 1, 3));
});

t('vagues 1 à 10 : chaque personnage (Blaster) et chaque arme (Luma) finit toutes les vagues, boss compris', () => {
  const jobs = L.CHARACTERS.map(c => [c.id, 'blaster']).concat(L.WEAPONS.map(w => ['luma', w.id]));
  const stuck = [];
  for (const [c, w] of jobs) { const r = play(c, w, 101, 1, 10); if (r.waves.some(x => x.unfinished) || r.waves.length < 10) stuck.push(`${c}/${w}`); }
  assert.deepEqual(stuck, []);
});

t('vagues 11 à 20 (Caldeira) : chaque personnage et chaque arme finit toutes les vagues, Colosse compris', () => {
  const jobs = L.CHARACTERS.map(c => [c.id, 'blaster']).concat(L.WEAPONS.map(w => ['luma', w.id]));
  const stuck = [];
  for (const [c, w] of jobs) { const r = play(c, w, 101, 11, 20); if (r.waves.some(x => x.unfinished) || r.waves.length < 10) stuck.push(`${c}/${w}`); }
  assert.deepEqual(stuck, []);
});

t('vagues 21 à 30 (Banquise) : chaque personnage et chaque arme finit toutes les vagues, Titan compris', () => {
  const jobs = L.CHARACTERS.map(c => [c.id, 'blaster']).concat(L.WEAPONS.map(w => ['luma', w.id]));
  const stuck = [];
  for (const [c, w] of jobs) { const r = play(c, w, 101, 21, 30); if (r.waves.some(x => x.unfinished) || r.waves.length < 10) stuck.push(`${c}/${w}`); }
  assert.deepEqual(stuck, []);
});

t('vagues 31 à 40 (Manoir) : chaque personnage et chaque arme finit toutes les vagues, Roi des ombres compris', () => {
  const jobs = L.CHARACTERS.map(c => [c.id, 'blaster']).concat(L.WEAPONS.map(w => ['luma', w.id]));
  const stuck = [];
  for (const [c, w] of jobs) { const r = play(c, w, 101, 31, 40); if (r.waves.some(x => x.unfinished) || r.waves.length < 10) stuck.push(`${c}/${w}`); }
  assert.deepEqual(stuck, []);
});
