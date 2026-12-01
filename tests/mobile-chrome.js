// Confort mobile dans le vrai Chrome : écrans de téléphones émulés, vrais événements tactiles à plusieurs doigts.
// Vérifie joystick flottant, boutons, visée assistée, icônes d'effets, flèches et chevauchements. Lancer : node tests/mobile-chrome.js
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { serve, launch, available, sleep } = require('./chrome.js');
if (!available()) { console.log('Non exécuté : Google Chrome absent.'); process.exit(2); }
const step = s => console.log('  ✓ ' + s), $ = id => `document.getElementById('${id}')`;
const SHOTS = process.env.SHOTS || fs.mkdtempSync(path.join(os.tmpdir(), 'luma-mobile-'));
const SIZES = [[320, 568], [360, 640], [390, 844], [430, 932], [568, 320], [667, 375], [844, 390], [932, 430]];

(async () => {
  const server = await serve(path.join(__dirname, '..')), c = await launch();
  const touch = (type, points) => c.send('Input.dispatchTouchEvent', { type, touchPoints: points });
  const center = sel => c.run(`const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width };`);
  const screen = async (w, h) => { await c.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true }); await c.send('Emulation.setTouchEmulationEnabled', { enabled: true }); };
  const state = () => c.run('const P = LR.Battle.player(), W = LR.Battle.get(); return { x: P.x, alt: P.alt, vx: P.vx, facing: P.facing, bullets: W.bullets.length, dashCd: P.dashCd, cam: W.cam.x };');
  try {
    await screen(390, 844); await c.go(server.url);
    await c.run(`const s = LR.P.save; s.flags.pseudoChosen = true; s.flags.pseudoOk = true; s.profile.name = 'Testeur'; s.stats.games = 3; s.seenVersion = LR.D.VERSION; s.resume = null; LR.P.persist(); return 1;`);
    for (const [w, h] of SIZES) {
      await screen(w, h); await c.go(server.url); await sleep(600);
      await c.run(`LR.P.save.resume = null; LR.P.save.opts.tutoBattle = true; ${$('battleBtn')}.click(); await new Promise(r => setTimeout(r, 200)); ${$('startBtn')}.click(); window.keep = setInterval(() => { const P = LR.Battle.player(); P.hp = P.maxHp; P.inv = Math.max(P.inv, 0.5); }, 80); return 1;`);
      await c.until("LR.UI.state() === 'play'", 'en jeu');
      await sleep(2000);
      await c.run(`const W = LR.Battle.get(), P = LR.Battle.player(); W.phase = 'preview'; W.queue = []; W.enemies.length = 0; W.level = Object.assign({}, W.level, { blocks: [], bounce: [], hazards: [] }); /* commandes mesurées sans relief */ P.x = 1100; P.vx = 0; LR.B.clear(); return 1;`); await sleep(700);

      // Joystick flottant : le doigt se pose à côté du joystick, la base vient dessous, le héros avance.
      const home = await center('#touchBattle .tc-stick');
      const at = { x: Math.round(home.x + 24), y: Math.round(home.y - home.w / 2 - 26) }; // à côté du joystick, pas dessus
      const before = await state();
      await touch('touchStart', [{ x: at.x, y: at.y, id: 1 }]); await sleep(60);
      const moved = await center('#touchBattle .tc-stick');
      await touch('touchMove', [{ x: at.x + 60, y: at.y, id: 1 }]); await sleep(500);
      const walking = await state();
      assert.ok(Math.abs(moved.x - at.x) < 8 || moved.x - moved.w / 2 <= 8, `${w}x${h} base sous le doigt : ${JSON.stringify([moved, at])}`);
      assert.ok(walking.x - before.x > 60, `${w}x${h} avance : ${walking.x - before.x}`);
      // Deux autres doigts, sans lâcher le joystick : saut puis attaque, vers un ennemi placé derrière.
      const jump = await center('#touchBattle .tc-jump'), attack = await center('#touchBattle .tc-attack'), dash = await center('#touchBattle .tc-dash');
      await touch('touchStart', [{ x: at.x + 60, y: at.y, id: 1 }, { x: jump.x, y: jump.y, id: 2 }]); await sleep(180);
      const air = await state(); assert.ok(air.alt > 10, `${w}x${h} saute en courant : ${air.alt}`);
      await touch('touchEnd', [{ x: at.x + 60, y: at.y, id: 1 }]); await sleep(900);
      await c.run(`const P = LR.Battle.player(), e = LR.Battle.spawnForTest('ronceux', P.x - 120); Object.assign(e, { born: 0, inside: true, hp: 1e6, maxHp: 1e6, speed: 0, rollT: 999 }); window.foe = e; return 1;`);
      await touch('touchStart', [{ x: at.x, y: at.y, id: 1 }]); await touch('touchMove', [{ x: at.x + 60, y: at.y, id: 1 }]); await sleep(80);
      await touch('touchStart', [{ x: at.x + 60, y: at.y, id: 1 }, { x: attack.x, y: attack.y, id: 3 }]); await sleep(120);
      await c.run('window.foe.x = LR.Battle.player().x - 120; return 1;'); await sleep(300);
      const kite = await state(), lost = await c.run('return 1e6 - window.foe.hp;');
      await touch('touchEnd', []); await sleep(200);
      assert.ok(lost > 0, `${w}x${h} touche l’ennemi dans son dos en s’éloignant : ${lost}`);
      assert.ok(kite.x > walking.x, `${w}x${h} continue d’avancer`);
      const home2 = await center('#touchBattle .tc-stick'); assert.ok(Math.abs(home2.x - home.x) < 3 && Math.abs(home2.y - home.y) < 3, `${w}x${h} le joystick revient à sa place`);
      await c.run('LR.Battle.player().dashCd = 0; return 1;');
      await touch('touchStart', [{ x: dash.x, y: dash.y, id: 4 }]); await sleep(40); await touch('touchEnd', []); await sleep(60);
      assert.ok((await state()).dashCd > 0.2, `${w}x${h} esquive`);

      // Icônes d'effets, flèches et mise en page, pendant un combat de boss (cas le plus chargé).
      await c.run(`const W = LR.Battle.get(); Object.assign(W, { wave: 9, phase: 'intro', phaseT: 0, boss: null, enemies: [], queue: [] }); return 1;`); await sleep(3600);
      await c.run(`const B = LR.Battle, P = B.player(); LR.B.clear(); P.fx = LR.Status.create(); P.inv = 0; B.affect('poison'); B.affect('root'); B.affect('curse'); B.affect('dark'); P.inv = 1; return 1;`); await sleep(500);
      const ui = await c.run(`const R = s => [...document.querySelectorAll(s)].filter(e => e.offsetParent !== null && getComputedStyle(e).display !== 'none').map(e => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; });
        return { fx: R('#hFx .fx'), hud: R('.hud-l .score, #hHearts, #hSub, #pauseBtn, .hud-r .pill'), boss: R('#bossBar'), ctrl: R('#touchBattle .tc-btn, #touchBattle .tc-stick, #touchBattle .sk.tc'), secs: [...document.querySelectorAll('#hFx b')].map(e => e.textContent), names: [...document.querySelectorAll('#hFx small')].map(e => e.textContent), W: innerWidth, H: innerHeight };`);
      const hit = (a, b) => a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1;
      assert.equal(ui.fx.length, 4, `${w}x${h} quatre icônes : ${ui.names}`);
      assert.ok(ui.secs.every(s => +s >= 1 && +s <= 5), ui.secs.join());
      for (const f of ui.fx) {
        assert.ok(f.l >= 0 && f.r <= ui.W && f.b <= ui.H, `${w}x${h} icône hors écran`);
        for (const [k, list] of [['interface', ui.hud], ['barre du boss', ui.boss], ['commandes', ui.ctrl]]) for (const o of list) assert.ok(!hit(f, o), `${w}x${h} icône sur ${k} : ${JSON.stringify([f, o])}`);
      }
      const arrows = await c.run(`const B = LR.Battle, W = B.get(), E = LR.E; W.boss.x = W.cam.x + E.VW + 200; const a = B.arrows(); return { a, S: E.S, W: E.W, ground: E.GY * E.S };`);
      assert.ok(arrows.a.length && arrows.a.every(a => a.x * arrows.S >= 0 && a.x * arrows.S <= arrows.W && a.y * arrows.S < arrows.ground && 2 * a.r * arrows.S >= 35), `${w}x${h} flèches : ${JSON.stringify(arrows)}`);
      await c.shot(path.join(SHOTS, `boss-effets-${w}x${h}.png`));
      // Ennemis volants très hauts des deux côtés : leurs flèches ne passent jamais sous l'interface (effets actifs compris).
      const high = await c.run(`const B = LR.Battle, W = B.get(), E = LR.E; for (const x of [W.cam.x - 150, W.cam.x + E.VW + 150]) Object.assign(B.spawnForTest('guepe', x), { alt: E.GY, inside: false }); return B.arrows().map(a => ({ l: (a.x - a.r) * E.S, r: (a.x + a.r) * E.S, t: (a.y - a.r) * E.S, b: (a.y + a.r) * E.S }));`);
      assert.ok(high.length >= 2, `${w}x${h} flèches hautes`);
      for (const a of high) for (const o of ui.hud.concat(ui.fx, ui.boss)) assert.ok(!hit(a, o), `${w}x${h} flèche sous l’interface : ${JSON.stringify([a, o])}`);
      await sleep(4800);
      assert.equal(await c.run("return document.querySelectorAll('#hFx .fx').length;"), 0, `${w}x${h} les icônes disparaissent à la fin`);
      await c.run('clearInterval(window.keep); return 1;');
      step(`${w}×${h} : joystick flottant, saut et attaque à plusieurs doigts, tir dans le dos en fuyant, esquive, icônes et flèches sans chevauchement`);
    }
    // Réglages : les deux options se désactivent et le choix est conservé.
    await screen(390, 844); await c.go(server.url); await sleep(600);
    await c.run(`LR.UI.go('settings'); await new Promise(r => setTimeout(r, 200)); ${$('assistChk')}.click(); ${$('floatChk')}.click(); return 1;`);
    await c.reload(); await sleep(600);
    assert.deepEqual(await c.run('return [LR.P.save.opts.assist, LR.P.save.opts.floatStick];'), [false, false]);
    await c.run(`LR.P.save.resume = null; LR.P.save.opts.tutoBattle = true; ${$('battleBtn')}.click(); await new Promise(r => setTimeout(r, 200)); ${$('startBtn')}.click(); await new Promise(r => setTimeout(r, 600)); return 1;`);
    assert.equal(await c.run("return document.querySelectorAll('#touchBattle .tc-zone').length;"), 0, 'joystick fixe');
    step('réglages : visée assistée et joystick flottant désactivables, choix conservé après rechargement');
    assert.deepEqual(c.errors, []);
    console.log(`Confort mobile dans Chrome : SUCCÈS · captures dans ${SHOTS}`);
  } catch (e) { console.error(e.message, c.errors); process.exitCode = 1; }
  finally { await c.close(); server.close(); }
})();
