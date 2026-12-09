// 4.9 dans le vrai Chrome (sans son, sans serveur : configuration vide) : les mondes 7 à 11 dessinés pour de vrai —
// décor, chaque ennemi dans chacune de ses attaques, mini-boss, boss du monde dans ses trois phases, victoire et skin exclusif.
// Lancer : node tests/mondes-7-11-chrome.js   (captures dans SHOTS ou un dossier temporaire)
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { serve, launch, available, sleep } = require('./chrome.js');
if (!available()) { console.log('Non exécuté : Google Chrome absent.'); process.exit(2); }
const step = s => console.log('  ✓ ' + s), SHOTS = process.env.SHOTS || fs.mkdtempSync(path.join(os.tmpdir(), 'luma-shots-'));
const $ = id => `document.getElementById('${id}')`;
const WORLDS = [
  { id: 'enfer', wave: 64, foes: ['diablotin', 'cracheur', 'garde'], mini: 63, boss: 'seigneur', bossWave: 70, skin: 'cendres' },
  { id: 'abysses', wave: 74, foes: ['meduse', 'requin', 'baudroie'], mini: 73, boss: 'leviathan', bossWave: 80, skin: 'maree' },
  { id: 'maudite', wave: 84, foes: ['ronce', 'sylvain', 'spore'], mini: 83, boss: 'arbremere', bossWave: 90, skin: 'seve' },
  { id: 'cieux', wave: 94, foes: ['harpie', 'sentinelle', 'griffon'], mini: 93, boss: 'archonte', bossWave: 95, skin: 'seraphin' },
  { id: 'oubliee', wave: 103, foes: ['fragment', 'rodeur', 'prisme'], mini: 113, boss: 'oublie', bossWave: 125, skin: 'oubli' },
];

(async () => {
  const server = await serve(path.join(__dirname, '..')), c = await launch();
  // Aucune requête vers une base réelle : la configuration servie est vide (mode hors ligne du jeu).
  server.overrides['js/config.js'] = 'window.LR = window.LR || {}; LR.CONFIG = { supabaseUrl: "", supabaseKey: "" };';
  const size = (w, h) => c.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 1000 });
  const sim = (secs, each = '') => c.run(`const Bt = LR.Battle, W = Bt.get(), g = LR.E.ctx; for (let i = 0; i < ${secs} * 60; i++) { ${each}; Bt.update(1 / 60); if (i % 20 === 0) Bt.render(g); } Bt.render(g); return W.phase;`);
  const god = 'for (const p of LR.Battle.players()) { p.inv = 1e9; p.hp = p.maxHp; }';
  const toWave = (w, extra = '') => c.run(`const W = LR.Battle.get(); LR.B.clear(); LR.UI.bossBar(null); Object.assign(W, { wave: ${w - 1}, phase: 'intro', phaseT: 0, boss: null, enemies: [], queue: [] ${extra} }); return 1;`);
  try {
    await size(1280, 800);
    await c.go(server.url);
    await c.until(`${$('onboard')}.classList.contains('on')`, 'pseudo');
    await c.run(`${$('obName')}.value = 'Testeur'; ${$('obOk')}.click(); return 1;`);
    await c.until(`!${$('tuto')}.hidden`, 'tutoriel'); await c.run(`${$('tutoSkip')}.click(); return 1;`);
    await c.run(`const s = LR.P.save; s.xp = 400000; s.stats.games = 9; s.opts.tutoBattle = true; LR.P.persist(); return 1;`);
    await c.run(`${$('battleBtn')}.click(); return 1;`);
    await c.until(`${$('prep')}.classList.contains('on')`, 'préparation');
    await c.run(`${$('startBtn')}.click(); return 1;`);
    await c.until("LR.UI.state() === 'play' && LR.Battle.get() && LR.Battle.get().phase !== 'preview'", 'partie lancée');

    for (const w of WORLDS) {
      // Décor et ennemis : la vague se joue, puis chaque ennemi est observé jusqu'à son attaque.
      await toWave(w.wave); await sim(0.2, god);
      const lvl = await c.run(`return { world: LR.Worlds.forWave(${w.wave}).id, queue: LR.Battle.get().queue.slice() };`);
      assert.equal(lvl.world, w.id);
      for (const type of w.foes) {
        const st = await c.run(`const Bt = LR.Battle, W = Bt.get(), g = LR.E.ctx, P = Bt.player(); W.enemies.length = 0; W.queue = []; LR.B.clear();
          Object.assign(P, { x: 600, alt: 0, vx: 0, onGround: true, plat: null }); const e = Bt.spawnForTest('${type}', 820), seen = new Set();
          for (let i = 0; i < 9 * 60; i++) { ${god}; Object.assign(P, { x: 600, alt: 0, vx: 0, onGround: true, plat: null }); Bt.update(1 / 60); seen.add(e.state); if (i % 15 === 0) Bt.render(g); }
          return [...seen];`);
        assert.ok(st.length >= 2, `${type} n’attaque jamais : ${st}`);
      }
      await sleep(150); await c.shot(path.join(SHOTS, `${w.id}-ennemis.png`));
      // Mini-boss.
      await toWave(w.mini); await sim(3, god);
      assert.ok(await c.run('return LR.Battle.get().enemies.some(e => e.mini);'), w.id + ' : mini-boss');
      // Boss du monde : trois phases jouées et dessinées, puis victoire et récompense.
      await toWave(w.bossWave); await sim(0.2, god);
      if (await c.run('return LR.Battle.get().phase === "cine";')) await sim(14, god);
      assert.equal(await c.run('return LR.Battle.get().boss && LR.Battle.get().boss.id;'), w.boss, w.id + ' : boss');
      for (const cut of [null, 0.55, 0.25]) {
        if (cut) await c.run(`const b = LR.Battle.get().boss; LR.B.damage(b, b.hp - b.maxHp * ${cut}); LR.B.clear(); return 1;`);
        await sim(12, god);
        await sleep(100); await c.shot(path.join(SHOTS, `${w.id}-boss-phase-${cut ? (cut > 0.5 ? 2 : 3) : 1}.png`));
      }
      assert.equal(await c.run('return LR.Battle.get().boss.phase;'), 2);
      await c.run('const b = LR.Battle.get().boss; LR.Battle.hitBoss(b.hp * 10 + 1e6); return 1;'); // vrai coup du joueur : déclenche la victoire
      await sim(6, god);
      const won = await c.run(`const s = LR.P.save, W = LR.Battle.get(); return { kills: (s.bosses['${w.boss}'] || {}).kills || 0, skin: s.skins.includes('${w.skin}'), phase: W.phase, all: Object.entries(s.bosses).filter(([k, v]) => v.kills || v.seen).map(([k, v]) => k + ':' + v.kills + '/' + v.seen).join(), skins: s.skins.join(), boss: W.boss && [W.boss.id, W.boss.state, W.boss.hp], wave: W.wave };`);
      assert.ok(won.kills >= 1 && won.skin, `${w.id} : victoire ${JSON.stringify(won)}`);
      for (let i = 0; i < 20; i++) { if (!(await c.run(`if (${$('reveal')}.classList.contains('on')) { ${$('rvOk')}.click(); return 1; } if (${$('boost')}.classList.contains('on')) { const b = document.querySelector('#boost .boost-card'); if (b) b.click(); const ok = document.querySelector('#boost .btn.primary:not([disabled])'); if (ok) ok.click(); return 1; } return 0;`))) break; await sleep(150); }
      step(`${w.id} : décor, 3 ennemis qui attaquent, mini-boss, boss en 3 phases, victoire et skin ${w.skin}`);
    }
    assert.deepEqual(c.errors, [], 'aucune erreur JavaScript');
    step('aucune erreur JavaScript · captures : ' + SHOTS);
  } catch (e) {
    console.error('ÉCHEC :', e.message); if (c.errors.length) console.error('Erreurs JS :', c.errors.slice(0, 5));
    await c.shot(path.join(SHOTS, 'mondes-echec.png')).catch(() => {});
    process.exitCode = 1;
  } finally { await c.quit(); server.close(); }
})();
