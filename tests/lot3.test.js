// Lot 3 — pseudo, tutoriel, avis, succès, taille des boutons, lisibilité des boss.
'use strict';
const { test: t } = require('node:test');
const assert = require('node:assert/strict');
const { L, read, absorb, load, battle } = require('./helpers.js');
const I = require('../js/input-core.js');

t('pseudo : format, nom par défaut et insultes refusés ; les noms ordinaires passent', () => {
  for (const bad of ['', 'ab', 'x'.repeat(17), 'Coursier', 'coursier', 'connard', 'C0nn4rd', 'Sal ope', 'puuutain', 'enculé', 'FDP', 'gros con', 'FuCk_you', 'sh1t', '<script>']) assert.equal(L.checkName(bad).ok, false, bad);
  for (const good of ['Lulu', 'Ashitaka', 'Constance', 'Pénélope', 'Ricochet', 'Violette', 'Dickens', 'Bitume', 'Culbuto', 'Neo 2049', 'Jean-Luc']) assert.equal(L.checkName(good).ok, true, good);
});
t('pseudo : une sauvegarde existante n’est jamais renommée par le filtre', () => {
  const s = L.sanitize(Object.assign(L.freshSave(), { profile: { name: 'Vieux con', avatar: 'luma' } }));
  assert.equal(s.profile.name, 'Vieux con');
});
t('tutoriel : chaque étape exige le geste réel', () => {
  const [jump, dbl, slide] = L.TUTORIAL, idle = { onGround: true, air: 1, sliding: false };
  for (const s of L.TUTORIAL) assert.equal(s.done(idle, 1), false);
  assert.ok(jump.done({ onGround: false, air: 1 }, 1)); assert.ok(!dbl.done({ onGround: false, air: 1 }, 1));
  assert.ok(dbl.done({ onGround: false, air: 0 }, 1)); assert.ok(slide.done({ sliding: true }, 1));
});
t('tutoriel : ni partie comptée ni obstacle', () => {
  const ui = read('js/ui.js');
  assert.ok(/mode = 'run'; lastOpts = \{\}; P\.game = null;/.test(ui));
  assert.ok(/else if \(r\.tutorial\) G\.step\(dt\);/.test(read('js/run.js')));
});
t('avis : pseudo, version et appareil joints, message borné, aucun envoi automatique', () => {
  const m = L.feedbackText({ type: 'bug', name: 'Lulu', device: 'iPhone · Safari · 390×844', text: 'a'.repeat(5000) });
  for (const part of ['Bug', 'Lulu', L.VERSION, 'iPhone · Safari']) assert.ok(m.includes(part));
  assert.ok(m.length < 1700);
  const ua = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile Safari/604.1';
  assert.equal(L.deviceLabel(ua, 390.4, 844, 5), 'iPhone · Safari · 390×844');
  assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon/.test(read('js/ui.js')));
  // Un seul départ possible : le geste « Envoyer » du joueur (le résultat vient de la confirmation du serveur, voir retours.test.js).
  assert.equal(read('js/ui.js').split('F.send(').length, 2); assert.ok(/\$\('fbSend'\)\.onclick/.test(read('js/ui.js')));
});
t('succès : chacun a une catégorie, un niveau et une progression cohérente avec sa condition', () => {
  const cats = new Set(L.ACH_CATEGORIES.map(c => c[0])), fresh = L.freshSave();
  const rich = L.freshSave();
  Object.assign(rich, { best: 1e6, bestDist: 1e5, bestWave: 150, xp: 1e8, chars: L.CHARACTERS.map(c => c.id), items: L.ITEMS.map(i => i.id), themes: L.THEMES.map(x => x.id),
    bosses: Object.fromEntries(L.BOSSES.map(b => [b.id, { kills: 1, seen: 1 }])) }); // 4.9 : succès « boss des mondes 7 à 11 »
  for (const k in rich.stats) rich.stats[k] = 1e6;
  for (const a of L.ACHIEVEMENTS) {
    const low = L.achInfo(a, fresh), high = L.achInfo(a, rich);
    assert.ok(cats.has(low.cat) && ['bronze', 'silver', 'gold'].includes(low.tier), a.id);
    assert.ok(low.cur >= 0 && low.cur <= low.goal);
    if (low.goal > 1) { assert.equal(high.cur, high.goal, a.id); assert.ok(a.test(rich), a.id); assert.ok(low.cur < low.goal && !a.test(fresh), a.id); }
  }
});
t('taille des boutons : de 85 % à 120 %, sans chevauchement ni sortie d’écran sur les tailles courantes', () => {
  const safe = { t: 47, r: 0, b: 34, l: 0 };
  for (const [w, h, s] of [[320, 568, { t: 20, r: 0, b: 0, l: 0 }], [375, 667, safe], [390, 844, safe], [430, 932, safe], [844, 390, { t: 0, r: 47, b: 21, l: 47 }], [932, 430, safe], [820, 1180, safe], [1180, 820, safe]])
    for (const mode of ['run', 'battle']) for (const scale of [0.85, 1, 1.1, 1.2]) {
      const o = I.resolveLayout(null, w, h, s, mode, scale);
      assert.deepEqual(I.overlaps(o), [], `${w}×${h} ${mode} ×${scale}`);
      for (const [id, p] of Object.entries(o)) { assert.ok(p.d >= I.MIN_TARGET, id); assert.ok(p.x - p.d / 2 >= s.l && p.x + p.d / 2 <= w - s.r && p.y + p.d / 2 <= h - s.b, `${w}×${h} ${mode} ×${scale} ${id}`); }
    }
  assert.ok(I.resolveLayout(null, 390, 844, safe, 'run', 1.2).runJump.d > I.resolveLayout(null, 390, 844, safe, 'run', 1).runJump.d);
});
t('réglages : taille bornée et vibrations conservées', () => {
  const s = L.sanitize(Object.assign(L.freshSave(), { opts: { btnScale: 9, vibrate: false } }));
  assert.equal(s.opts.btnScale, 1.2); assert.equal(s.opts.vibrate, false);
  assert.equal(L.sanitize({ opts: {} }).opts.btnScale, 1);
});
t('lisibilité : tous les dangers sont dessinés en rouge ou violet, quel que soit le boss', () => {
  const used = [], E = absorb({ VW: 900, GY: 320, rgba: c => (used.push(c), '#000'), glowAt: (g, c) => used.push(c), rand: a => a });
  const B = load('js/bosses.js', { D: L, E, I, UI: absorb(), G: {} }).B;
  B.orb(100, 50, 0, 0, { col: '#3ef2ff' }); B.beam(0, 40, 1, 1, '#3ef2ff'); B.strike(100, 30, 1, 1, '#ffd34d'); B.wave(200, 1, 10, 30, '#9dff8a');
  B.hz.push({ k: 'beam', a0: 0, a1: 20, x0: 0, x1: 100, tele: 0, act: 1, col: '#3ef2ff', t: 0.5 });
  const ctxStyles = [], g = new Proxy(absorb(), { set: (o, k, v) => { if (k === 'fillStyle' || k === 'strokeStyle') ctxStyles.push(v); return true; } });
  B.drawHazards(g, 1);
  assert.ok(used.length >= 5);
  for (const c of used) assert.ok([B.DANGER, B.DANGER2].includes(c), c);
  for (const c of ctxStyles) assert.ok(!['#3ef2ff', '#ffd34d', '#9dff8a'].includes(c), c);
});
