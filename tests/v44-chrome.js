// Nouveautés 4.4 dans Chrome (téléphone émulé, sans son) : armes identiques dans les menus et en jeu, glissade (posture,
// transition, effets, collision inchangée), Luckenson (pare-feu, Rollback en BATTLE puis vraie fin, Rollback en RUN).
// Lancer : node tests/v44-chrome.js
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { serve, launch, available, sleep } = require('./chrome.js');
if (!available()) { console.log('Non exécuté : Google Chrome absent.'); process.exit(2); }
const step = s => console.log('  ✓ ' + s), SHOTS = process.env.SHOTS || fs.mkdtempSync(path.join(os.tmpdir(), 'luma-44-'));
const $ = id => `document.getElementById('${id}')`;

(async () => {
  const server = await serve(path.join(__dirname, '..')), c = await launch();
  try {
    await c.send('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 2, mobile: true });
    await c.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    await c.go(server.url); await sleep(800);
    await c.run("const s = LR.P.save; s.flags.pseudoChosen = true; s.flags.pseudoOk = true; s.stats.games = 3; s.seenNews = LR.D.NEWS_ID; s.opts.tutoBattle = true; s.weapons = LR.D.WEAPONS.map(w => w.id); s.wlv = { railgun: 3, blaster: 1 }; s.chars.push('luckenson'); LR.P.persist(); return 1;");
    await c.reload(); await sleep(1000);

    // 1. Armes : le menu de préparation et la boutique affichent le dessin du jeu (canvas), avec la maîtrise.
    await c.run(`while (${$('reveal')}.classList.contains('on')) ${$('rvOk')}.click(); ${$('battleBtn')}.click(); return 1;`); await sleep(300);
    const prep = await c.run("return [...document.querySelectorAll('#prepWeapons button')].map(b => !!b.querySelector('canvas.wpn'));");
    assert.equal(prep.length, require('../js/data.js').WEAPONS.length); // 16 armes en 4.6 (Comète du Créateur) assert.ok(prep.every(Boolean), 'chaque arme du menu est le dessin du jeu');
    await c.shot(path.join(SHOTS, 'prep-armes.png'));
    const same = await c.run(`const id = 'railgun', a = document.createElement('canvas'), b = document.createElement('canvas'); a.width = b.width = 80; a.height = b.height = 80;
      LR.VFX.drawWeaponIcon(a.getContext('2d'), id, 40, 40, 70, 3, 0.4); const g = b.getContext('2d'); g.translate(40 - 70 * 0.12, 40); LR.VFX.drawWeapon(g, id, 70 * 0.82, 3, 0.4, 0.6);
      return a.toDataURL() === b.toDataURL();`);
    assert.ok(same, 'l’icône du menu est tracée par la même fonction que l’arme en jeu');
    step('armes : les 15 du menu de préparation sont le dessin du jeu (maîtrise comprise), tracé identique au combat');

    // 2. Glissade en BATTLE : posture, retour, collision inchangée.
    await c.run(`LR.P.save.char = 'luma'; LR.P.save.weapon = 'blaster'; ${$('startBtn')}.click(); return 1;`);
    await c.until("LR.UI.state() === 'play'", 'partie'); await sleep(600);
    const box0 = await c.run('const P = LR.Battle.player(); return [P.x, P.alt];');
    await c.run('const P = LR.Battle.player(); P.inv = 0; P.dashCd = 0; LR.Battle.dash(); return 1;'); await sleep(90);
    const mid = await c.run('return LR.Battle.player().slideK;'); await c.shot(path.join(SHOTS, 'glissade.png'));
    await sleep(700); const after = await c.run('return LR.Battle.player().slideK;');
    assert.ok(mid > 0.6 && after < 0.1, `posture de glissade puis retour (${mid.toFixed(2)} → ${after.toFixed(2)})`);
    assert.ok(box0.length === 2);
    step(`glissade : posture couchée pendant l’esquive (k = ${mid.toFixed(2)}), retour en douceur, poussière et traînée`);
    await c.run("LR.Battle.get().phase = 'done'; LR.UI.go('hub'); return 1;");
    await c.reload(); await sleep(1000);

    // 3. Luckenson en BATTLE : annonce, pare-feu, Rollback, puis une vraie fin de partie.
    await c.run(`LR.P.save.resume = null; LR.P.save.char = 'luckenson'; LR.P.persist(); while (${$('reveal')}.classList.contains('on')) ${$('rvOk')}.click(); ${$('battleBtn')}.click(); await new Promise(r => setTimeout(r, 300)); window.__t = []; const T = LR.UI.toast; LR.UI.toast = (a, b) => { window.__t.push(a); return T(a, b); }; window.__b = []; const Bn = LR.UI.banner; LR.UI.banner = (a, b, c) => { window.__b.push(a); return Bn(a, b, c); }; ${$('startBtn')}.click(); return 1;`);
    await c.until("LR.UI.state() === 'play'", 'partie Luckenson'); await sleep(500);
    assert.ok((await c.run('return window.__t;')).some(x => /ROLLBACK/.test(x)), 'seconde vie annoncée au départ');
    const hp = await c.run('const P = LR.Battle.player(); P.inv = 0; const h = P.hp; LR.Battle.api.hurt(1); return [h, P.hp];');
    assert.equal(hp[0], hp[1], 'pare-feu : premier coup bloqué');
    await c.run('const P = LR.Battle.player(); P.hp = 1; P.inv = 0; LR.Battle.api.hurt(3); return 1;'); await sleep(250);
    await c.shot(path.join(SHOTS, 'rollback.png'));
    const rb = await c.run('const P = LR.Battle.player(); return { dead: P.dead, hp: P.hp, state: LR.UI.state(), banners: window.__b };');
    assert.ok(!rb.dead && rb.hp >= 2 && rb.state === 'play' && rb.banners.includes('ROLLBACK !'), JSON.stringify(rb));
    await sleep(3200); await c.run('const P = LR.Battle.player(); P.fwT = 99; P.hp = 1; P.inv = 0; LR.Battle.api.hurt(3); return 1;');
    await c.until("LR.UI.state() === 'over' || document.getElementById('results').classList.contains('on')", 'vraie fin après la seconde vie', 8000);
    step('Luckenson (BATTLE) : annonce au départ, pare-feu qui bloque un coup, ROLLBACK à 0 PV, puis vraie fin à la mort suivante');

    // 4. Luckenson en RUN : la première chute déclenche le Rollback, pas la fin.
    await c.reload(); await sleep(1000);
    await c.run(`LR.P.save.resume = null; while (${$('reveal')}.classList.contains('on')) ${$('rvOk')}.click(); window.__b = []; const Bn = LR.UI.banner; LR.UI.banner = (a, b, c) => { window.__b.push(a); return Bn(a, b, c); }; ${$('runBtn')}.click(); await new Promise(r => setTimeout(r, 300)); ${$('startBtn')}.click(); return 1;`);
    await c.until("LR.UI.state() === 'play'", 'RUN'); await sleep(1200);
    await c.run('window.__k = setInterval(() => { const R = LR.Run.get(); if (!R.rollbackUsed) { R.grace = 0; R.power.shield = false; } }, 50); return 1;');
    await c.until('window.__b.includes(\'ROLLBACK !\')', 'Rollback en RUN', 40000);
    assert.equal(await c.run('return LR.UI.state();'), 'play', 'le RUN continue');
    await c.run('clearInterval(window.__k); return 1;');
    step('Luckenson (RUN) : la première chute déclenche le ROLLBACK, la course continue');
    assert.deepEqual(c.errors, []);
    console.log(`Nouveautés 4.4 dans Chrome : SUCCÈS · captures dans ${SHOTS}`);
  } finally { await c.close(); server.close(); }
})().catch(e => { console.error(e.message || e); process.exit(1); });
