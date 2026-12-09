// Tour complet dans Chrome (sans son, téléphone paysage) : chaque personnage joue en BATTLE (tir ou frappe qui blesse)
// et en RUN ; chaque skin est dessiné sur chaque personnage, dans toutes les poses ; les quatre mondes et chaque vague
// de boss du BATTLE se lancent et s'affichent. Aucune erreur de page tolérée. Lancer : node tests/tour-complet-chrome.js
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { serve, launch, available, sleep } = require('./chrome.js');
if (!available()) { console.log('Non exécuté : Google Chrome absent.'); process.exit(2); }
const step = s => console.log('  ✓ ' + s), SHOTS = process.env.SHOTS || fs.mkdtempSync(path.join(os.tmpdir(), 'luma-tour-'));
const $ = id => `document.getElementById('${id}')`;
const close = `while (${$('reveal')}.classList.contains('on')) ${$('rvOk')}.click();`;

(async () => {
  const server = await serve(path.join(__dirname, '..')), c = await launch();
  try {
    await c.send('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 1, mobile: true });
    await c.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    await c.go(server.url); await sleep(800);
    await c.run("const s = LR.P.save, D = LR.D; s.flags.pseudoChosen = true; s.flags.pseudoOk = true; s.stats.games = 3; s.seenNews = D.NEWS_ID; s.opts.tutoBattle = true; s.chars = D.CHARACTERS.map(x => x.id); s.weapons = D.WEAPONS.map(x => x.id); s.skins = D.SKINS.map(x => x.id); LR.P.persist(); return 1;");
    await c.reload(); await sleep(900);
    const chars = await c.run('return LR.D.CHARACTERS.map(x => x.id);');

    // 1. Chaque skin sur chaque personnage, dans toutes les poses (le dessin du jeu, hors écran).
    const drawn = await c.run(`const D = LR.D, E = LR.E, cv = document.createElement('canvas'); cv.width = 200; cv.height = 200; const g = cv.getContext('2d'); let n = 0;
      for (const ch of D.CHARACTERS) for (const sk of D.SKINS) for (const st of ['idle', 'run', 'attack', 'jump', 'fall', 'slide', 'hurt', 'victory', 'dead']) {
        g.save(); g.translate(100, 160); E.drawChar(g, ch.id, 0, 0, { st, t: 0.3, runT: 2, facing: n % 2 ? 1 : -1, slideK: 1, vy: st === 'jump' ? 400 : -300, menu: true }, E.palette(ch.id, sk.id, 0.3)); g.restore(); n++; }
      return n;`);
    step(`${chars.length} personnages × ${await c.run('return LR.D.SKINS.length;')} skins × 9 poses dessinés sans erreur (${drawn} dessins)`);

    // 2. Chaque personnage en BATTLE (avec son arme ou sa frappe) puis en RUN.
    const res = [];
    for (const ch of chars) {
      await c.run(`LR.P.save.resume = null; LR.P.save.char = '${ch}'; LR.P.save.weapon = 'blaster'; LR.P.persist(); ${close} ${$('battleBtn')}.click(); await new Promise(r => setTimeout(r, 250)); ${$('startBtn')}.click(); return 1;`);
      await c.until("LR.UI.state() === 'play'", 'BATTLE ' + ch, 15000); await sleep(400);
      const hit = await c.run(`const W = LR.Battle.get(), P = LR.Battle.player(); W.enemies.length = 0; W.queue = []; P.inv = 1e9;
        const e = LR.Battle.spawnForTest('skel', P.x + 70); Object.assign(e, { born: 0, inside: true, hp: 1e6, maxHp: 1e6, speed: 0 });
        const k = setInterval(() => { Object.assign(e, { x: P.x + 70, vx: 0, state: 'move' }); P.inv = 1e9; }, 16);
        LR.Battle.pressAttack(); await new Promise(r => setTimeout(r, 1200)); LR.Battle.releaseAttack(); clearInterval(k); return 1e6 - e.hp;`);
      if (ch === chars[0] || ch === 'luckenson') await c.shot(path.join(SHOTS, `battle-${ch}.png`));
      await c.run("LR.Battle.get().phase = 'done'; LR.UI.go('hub'); return 1;");
      await c.reload(); await sleep(700);
      await c.run(`LR.P.save.resume = null; ${close} ${$('runBtn')}.click(); await new Promise(r => setTimeout(r, 250)); ${$('startBtn')}.click(); return 1;`);
      await c.until("LR.UI.state() === 'play'", 'RUN ' + ch, 15000); await sleep(1500);
      assert.equal(await c.run('return LR.UI.state();'), 'play', 'RUN ' + ch);
      await c.reload(); await sleep(700);
      assert.ok(hit > 0, `${ch} : blesse en BATTLE (${hit})`);
      res.push(`${ch} ${Math.round(hit)}`);
    }
    step(`chaque personnage blesse en BATTLE et court en RUN : ${res.join(', ')}`);

    // 3. Les six mondes (Corrompu et Néant : Lot 6) et chaque vague de boss du BATTLE : la vague se lance, le monde et le boss s'affichent.
    await c.run(`LR.P.save.resume = null; LR.P.save.char = 'luma'; LR.P.persist(); ${close} ${$('battleBtn')}.click(); await new Promise(r => setTimeout(r, 250)); ${$('startBtn')}.click(); return 1;`);
    await c.until("LR.UI.state() === 'play'", 'BATTLE'); await sleep(400);
    const seen = [];
    for (const n of [1, 5, 10, 11, 15, 20, 21, 25, 30, 31, 35, 40, 41, 44, 45, 50, 51, 54, 60, 75, 100]) {
      await c.run(`const W = LR.Battle.get(), P = LR.Battle.player(); P.inv = 1e9; Object.assign(W, { wave: ${n - 1}, phase: 'intro', phaseT: 0, boss: null, enemies: [], queue: [] }); return 1;`);
      await c.until(`(() => { const W = LR.Battle.get(); LR.Battle.player().inv = 1e9; return W.wave === ${n} && (!!W.boss || W.enemies.length + W.queue.length > 0); })()`, 'vague ' + n, 12000).catch(() => {});
      await sleep(600);
      const s = await c.run(`const W = LR.Battle.get(); LR.Battle.player().inv = 1e9; return { wave: W.wave, world: (W.world && (W.world.id || W.world.name)) || (W.level && W.level.id) || '', boss: W.boss ? (W.boss.id || W.boss.def && W.boss.def.id || 'boss') : '', foes: W.enemies.length + W.queue.length };`);
      assert.equal(s.wave, n, 'vague ' + n);
      assert.ok(s.boss || s.foes > 0, `vague ${n} : des ennemis ou un boss ${JSON.stringify(s)}`);
      if (n % 10 === 0 || n === 44 || n === 54) await c.shot(path.join(SHOTS, `vague-${n}.png`));
      seen.push(`${n}${s.boss ? ' (' + s.boss + ')' : ''}${s.world ? ' ' + s.world : ''}`);
    }
    step('vagues lancées et affichées : ' + seen.join(' · '));

    // 4. Chaque boss (BATTLE et Aventure) apparaît, entre en combat, se dessine et encaisse les tirs du joueur.
    const bosses = await c.run('return LR.D.BOSSES.map(b => b.id);'), hurt = [];
    for (const id of bosses) {
      await c.run(`const W = LR.Battle.get(), P = LR.Battle.player(); P.inv = 1e9; Object.assign(W, { boss: null, enemies: [], queue: [], phase: 'boss' }); LR.Battle.api.boss(LR.D.byId(LR.D.BOSSES, '${id}')); return 1;`);
      await c.until(`(() => { const b = LR.Battle.get().boss; LR.Battle.player().inv = 1e9; return b && b.id === '${id}' && b.state === 'fight'; })()`, 'boss en combat : ' + id, 15000);
      const d = await c.run(`await new Promise(r => setTimeout(r, 250)); /* une image de combat : le bouclier du Juge est créé à la première */ const W = LR.Battle.get(), P = LR.Battle.player(), b = W.boss, hp0 = b.hp + (b.shield || 0); /* 4.8 : le bouclier du Juge de Fer encaisse aussi les tirs */ const k = setInterval(() => { P.inv = 1e9; P.x = Math.max(60, b.x - 220); P.facing = 1; }, 16);
        LR.Battle.pressAttack(); await new Promise(r => setTimeout(r, 1500)); LR.Battle.releaseAttack(); clearInterval(k); return Math.round(hp0 - b.hp - (b.shield || 0));`);
      assert.ok(d > 0, `boss ${id} : touché (${d})`);
      if (['omega', 'neant', 'mac', 'trame'].includes(id)) await c.shot(path.join(SHOTS, `boss-${id}.png`));
      hurt.push(`${id} ${d}`);
    }
    step(`${bosses.length} boss en combat, dessinés et touchés : ${hurt.join(', ')}`);
    assert.deepEqual(c.errors, []);
    console.log(`Tour complet dans Chrome : SUCCÈS · captures dans ${SHOTS}`);
  } finally { await c.close(); server.close(); }
})().catch(e => { console.error(e.message || e); process.exit(1); });
