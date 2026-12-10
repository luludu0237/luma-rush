// 4.9 : réglages AFFICHAGE (taille et marges du HUD) et écran de préparation plus court (compétences équipées + MODIFIER).
'use strict';
const test = require('node:test'), assert = require('node:assert');
const { L, read } = require('./helpers.js');

test('AFFICHAGE : valeurs par défaut, bornées à la lecture (jamais hors écran), gardées dans la sauvegarde', () => {
  const s = L.freshSave(); assert.deepEqual([s.opts.uiScale, s.opts.uiX, s.opts.uiY], [1, 0, 0]);
  const bad = L.freshSave(); Object.assign(bad.opts, { uiScale: 9, uiX: -50, uiY: 'abc' });
  const c = L.sanitize(JSON.parse(JSON.stringify(bad))).opts; assert.deepEqual([c.uiScale, c.uiX, c.uiY], [1.2, 0, 0]);
  const old = L.freshSave(); delete old.opts.uiScale; delete old.opts.uiX; delete old.opts.uiY; // sauvegarde d'avant la 4.9
  const o = L.sanitize(JSON.parse(JSON.stringify(old))).opts; assert.deepEqual([o.uiScale, o.uiX, o.uiY], [1, 0, 0]);
  const ok = L.freshSave(); Object.assign(ok.opts, { uiScale: 0.9, uiX: 24, uiY: 12 });
  const k = L.sanitize(JSON.parse(JSON.stringify(ok))).opts; assert.deepEqual([k.uiScale, k.uiX, k.uiY], [0.9, 24, 12]);
});

test('AFFICHAGE : seul le HUD bouge, vers l’intérieur ; aperçu, réinitialisation ; le canvas du jeu n’est pas touché', () => {
  const html = read('index.html'), css = read('css/style.css'), ui = read('js/ui.js');
  for (const id of ['uiScale', 'uiX', 'uiY', 'uiPreview', 'uiReset']) assert.ok(html.includes(`id="${id}"`), id);
  assert.match(html, /id="uiScale" min="80" max="120"/); assert.match(html, /id="uiX" min="0" max="40"/); assert.match(html, /id="uiY" min="0" max="40"/);
  assert.match(css, /#hud \.hud-l \{ transform: translate\(var\(--ui-x\), var\(--ui-y\)\)/); assert.match(css, /#hud \.hud-r \{ transform: translate\(calc\(-1 \* var\(--ui-x\)\), var\(--ui-y\)\)/);
  for (const line of css.split('\n').filter(l => l.includes('var(--ui-'))) assert.match(line.trim(), /^(#hud \.hud-[lr]|\.ui-preview|#bossBar|@media [^{]+\{ #bossBar)/, 'seuls le HUD et la barre de boss suivent ces réglages, jamais le jeu : ' + line);
  assert.match(ui, /setProperty\('--ui-s', s\)/); assert.match(ui, /addEventListener\('resize', \(\) => applyUi\(\)\)/); assert.match(ui, /uiScale: 1, uiX: 0, uiY: 0 \}\); renderUiOpts\(\); applyOpts\(\); P\.persist\(\)/);
});

test('préparation : toutes les compétences visibles, un toucher équipe ou retire (plus de MODIFIER / TERMINÉ), reliques en emplacements', () => {
  const ui = read('js/ui.js');
  assert.ok(!/prepSkillsOpen|chip-edit|✎ MODIFIER|✓ TERMINÉ/.test(ui), 'plus de mode modification');
  assert.match(ui, /const free = lo\.slice\(0, slots\)\.indexOf\(null\)/); assert.match(ui, /for \(let i = 0; i < rs; i\+\+\)/);
  assert.ok(read('index.html').includes('id="prepSkills"'), 'l’éditeur de compétences reste là');
});
