// 4.9 dans le vrai Chrome (sans son, configuration vide) : réglages AFFICHAGE aux valeurs extrêmes, gros score (6 chiffres, V125),
// portrait 390×844 et paysage 480×270 et 1280×800 : le HUD reste dans l'écran, la gauche et la droite ne se chevauchent pas, la barre de boss reste libre.
// Lancer : node tests/affichage-chrome.js
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path'), os = require('node:os'), fs = require('node:fs');
const { serve, launch, available } = require('./chrome.js');
if (!available()) { console.log('Non exécuté : Google Chrome absent.'); process.exit(2); }
const SHOTS = process.env.SHOTS || fs.mkdtempSync(path.join(os.tmpdir(), 'luma-shots-'));
const $ = id => `document.getElementById('${id}')`;
const SIZES = [[390, 844], [480, 270], [1280, 800]], SETS = [[1, 0, 0], [1.2, 40, 40], [0.8, 0, 0], [1.2, 0, 0], [1, 40, 0]];

(async () => {
  const server = await serve(path.join(__dirname, '..')), c = await launch();
  try {
    await c.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await c.go(server.url);
    await c.until(`${$('onboard')}.classList.contains('on')`, 'pseudo');
    await c.run(`${$('obName')}.value = 'Testeur'; ${$('obOk')}.click(); return 1;`);
    await c.until(`!${$('tuto')}.hidden`, 'tutoriel'); await c.run(`${$('tutoSkip')}.click(); LR.P.save.opts.tutoBattle = true; LR.P.persist(); return 1;`);
    await c.run(`${$('battleBtn')}.click(); return 1;`);
    await c.until(`${$('prep')}.classList.contains('on')`, 'préparation');
    await c.run(`${$('startBtn')}.click(); return 1;`);
    await c.until("LR.UI.state() === 'play' && LR.Battle.get().phase !== 'preview'", 'partie');
    // Boss à l'écran et gros score : le pire cas pour la place disponible.
    await c.run(`const W = LR.Battle.get(); LR.B.clear(); Object.assign(W, { wave: 124, phase: 'intro', phaseT: 0, boss: null, enemies: [], queue: [], score: 987654, coins: 123456 }); for (let i = 0; i < 60 * 16; i++) { for (const p of LR.Battle.players()) { p.inv = 1e9; p.hp = p.maxHp; } LR.Battle.update(1 / 60); } return W.phase;`);
    let n = 0;
    for (const [w, h] of SIZES) {
      await c.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 1000 });
      for (const [s, x, y] of SETS) {
        await c.run(`Object.assign(LR.P.save.opts, { uiScale: ${s}, uiX: ${x}, uiY: ${y} }); dispatchEvent(new Event('resize')); return 1;`); // le jeu applique lui-même (bornes comprises)
        await new Promise(r => setTimeout(r, 700)); // fin de l'animation d'entrée de la barre de boss
        const m = await c.run(`const box = e => { const r = e.getBoundingClientRect(); return r.width && r.height ? { l: r.left, t: r.top, r: r.right, b: r.bottom } : null; };
          const left = [...document.querySelectorAll('#hud .hud-l > *')].filter(e => !e.hidden && getComputedStyle(e).display !== 'none').map(box).filter(Boolean);
          const right = [...document.querySelectorAll('#hud .hud-r > *')].filter(e => !e.hidden && getComputedStyle(e).display !== 'none').map(box).filter(Boolean);
          const boss = document.getElementById('bossBar'), bb = boss && getComputedStyle(boss).display !== 'none' && !boss.hidden ? box(boss) : null;
          return { left, right, bb, W: innerWidth, H: innerHeight };`);
        const hit = (a, b) => a.l < b.r - 0.5 && b.l < a.r - 0.5 && a.t < b.b - 0.5 && b.t < a.b - 0.5;
        for (const r of [...m.left, ...m.right]) assert.ok(r.l >= -0.5 && r.t >= -0.5 && r.r <= m.W + 0.5 && r.b <= m.H + 0.5, `${w}x${h} ${s}/${x}/${y} : hors écran ${JSON.stringify(r)}`);
        for (const a of m.left) for (const b of m.right) assert.ok(!hit(a, b), `${w}x${h} ${s}/${x}/${y} : gauche et droite se chevauchent ${JSON.stringify([a, b])}`);
        if (m.bb) for (const a of [...m.left, ...m.right]) assert.ok(!hit(a, m.bb), `${w}x${h} ${s}/${x}/${y} : HUD sur la barre de boss ${JSON.stringify([a, m.bb])}`);
        n++;
      }
      await c.shot(path.join(SHOTS, `affichage-${w}x${h}.png`));
    }
    assert.deepEqual(c.errors, []);
    console.log(`  ✓ AFFICHAGE : ${n} combinaisons (tailles × réglages extrêmes), HUD dans l’écran, sans chevauchement ni barre de boss masquée · captures : ${SHOTS}`);
  } catch (e) {
    console.error('ÉCHEC :', e.message); if (c.errors.length) console.error('Erreurs JS :', c.errors.slice(0, 5));
    process.exitCode = 1;
  } finally { await c.quit(); server.close(); }
})();
