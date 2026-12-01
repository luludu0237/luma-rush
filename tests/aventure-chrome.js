// Le mode Aventure dans le vrai Chrome (téléphone en paysage) : menu, prologue, trois niveaux, dialogues,
// récompenses, sauvegarde après rechargement, aucune erreur JavaScript. Lancer : node tests/aventure-chrome.js
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { serve, launch, available, sleep } = require('./chrome.js');
if (!available()) { console.log('Non exécuté : Google Chrome absent.'); process.exit(2); }
const step = s => console.log('  ✓ ' + s), SHOTS = process.env.SHOTS || fs.mkdtempSync(path.join(os.tmpdir(), 'luma-aventure-'));
const $ = id => `document.getElementById('${id}')`;

(async () => {
  const server = await serve(path.join(__dirname, '..')), c = await launch();
  try {
    await c.send('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 2, mobile: true });
    await c.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    await c.go(server.url);
    await c.until(`${$('onboard')}.classList.contains('on')`, 'pseudo');
    await c.run(`${$('obName')}.value = 'Testeur'; ${$('obOk')}.click(); return 1;`);
    await c.until(`!${$('tuto')}.hidden`, 'tutoriel'); await c.run(`${$('tutoSkip')}.click(); while (${$('reveal')}.classList.contains('on')) ${$('rvOk')}.click(); return 1;`);
    const coins0 = await c.run('return LR.P.save.coins;');

    // Menu → écran de l'Aventure : seul le prologue est ouvert.
    await c.run(`${$('advBtn')}.click(); return 1;`);
    await c.until(`${$('adventure')}.classList.contains('on')`, 'écran Aventure');
    const list = await c.run(`return [...document.querySelectorAll('.adv-row')].map(r => [r.querySelector('b').textContent, !r.querySelector('button').disabled]);`);
    assert.deepEqual(list.map(x => x[1]), list.map((x, i) => i === 0), JSON.stringify(list));
    assert.equal(await c.run(`return document.querySelectorAll('.adv-chapter').length;`), 4, 'quatre chapitres');
    await c.shot(path.join(SHOTS, 'aventure-menu.png'));
    step('menu Aventure : 4 chapitres, 17 étapes, seul le prologue est ouvert');

    // Prologue : cinématique image par image, puis retour à l'écran avec la rue débloquée.
    await c.run(`document.querySelector('.adv-row button').click(); return 1;`);
    await c.until(`${$('cine')}.classList.contains('on')`, 'cinématique');
    const texts = [];
    for (let i = 0; i < 12 && (await c.run(`return ${$('cine')}.classList.contains('on');`)); i++) {
      texts.push(await c.run(`return ${$('cineText')}.textContent;`)); if (i === 3) await c.shot(path.join(SHOTS, 'aventure-prologue.png'));
      await c.run(`${$('cineNext')}.click(); return 1;`); await sleep(150);
    }
    assert.ok(texts.length === 7 && texts[6].includes('je fous quoi ici'), JSON.stringify(texts));
    await c.until(`${$('adventure')}.classList.contains('on')`, 'retour Aventure');
    assert.equal(await c.run('return LR.P.save.adventure.done.prologue;'), true);
    step('prologue : 7 planches (bureau, écran, visage, distorsion), progression enregistrée');

    // Un niveau : on suit le metteur en scène (dialogues touchés au doigt, zones atteintes), joueur protégé.
    const play = async (id, act) => {
      await c.run(`[...document.querySelectorAll('.adv-row')][LR.Aventure.ORDER.indexOf('${id}')].querySelector('button').click(); return 1;`);
      await c.until("LR.UI.state() === 'play' || document.getElementById('dlg').classList.contains('on')", 'niveau ' + id);
      await c.run("window.__g = setInterval(() => { const p = LR.Battle.player(); if (p) { p.inv = 5; p.hp = p.maxHp; } }, 100); return 1;");
      for (let k = 0; k < 400; k++) {
        if (await c.run(`return ${$('adventure')}.classList.contains('on');`)) break;
        if (await c.run(`return ${$('dlg')}.classList.contains('on');`)) { if (!globalThis.__dlgShot) { globalThis.__dlgShot = 1; await c.shot(path.join(SHOTS, 'aventure-dialogue.png')); } await c.run(`${$('dlg')}.click(); return 1;`); await sleep(80); continue; }
        await c.run(act); await sleep(120);
      }
      await c.run('clearInterval(window.__g); return 1;');
      assert.ok(await c.run(`return ${$('adventure')}.classList.contains('on');`), 'retour à l’écran Aventure après ' + id + ' ' + JSON.stringify(await c.run(`const W = LR.Battle.get(); return { st: LR.UI.state(), ds: W && W.director && W.director.state, x: LR.Battle.player().x, scr: [...document.querySelectorAll('.screen.on')].map(e => e.id) };`)));
      while (await c.run(`return ${$('reveal')}.classList.contains('on');`)) { await c.run(`${$('rvOk')}.click(); return 1;`); await sleep(120); }
    };
    // Rue : aller de zone en zone, éliminer les bugs.
    await play('ville', `const W = LR.Battle.get(), P = LR.Battle.player(), m = W.level; const z = LR.Maps.layout(m, LR.E.VW, LR.E.GY).triggers.find(t => !W.fired[t.id]);
      if (z) Object.assign(P, { x: z.x, alt: 0, onGround: true, plat: null }); for (const e of W.enemies) if (!e.dead && Math.random() < 0.5) e.hp = 0.1; LR.Battle.pressAttack(); return 1;`);
    assert.equal(await c.run('return LR.P.save.adventure.done.ville;'), true);
    step('la ville qui bugue : dialogues au doigt, bugs éliminés, portail, réussite');
    await play('serveur', `const W = LR.Battle.get(), P = LR.Battle.player(); const z = LR.Maps.layout(W.level, LR.E.VW, LR.E.GY).triggers.find(t => !W.fired[t.id]) || LR.Maps.layout(W.level, LR.E.VW, LR.E.GY).triggers.find(t => t.id === 'portail');
      Object.assign(P, { x: z.x, alt: 0, onGround: true, plat: null }); return 1;`);
    assert.equal(await c.run('return LR.P.save.adventure.done.serveur;'), true);
    step('les fragments du programme : 3 fragments, portail, réussite');
    let bossShot = false;
    await play('mac', `const W = LR.Battle.get(); if (W.boss && W.boss.state === 'fight') { if (!window.__hitT) window.__hitT = Date.now(); if (Date.now() - window.__hitT > 2500) LR.B.damage(W.boss, W.boss.maxHp * 0.08); } LR.Battle.pressAttack(); return 1;`);
    void bossShot;
    assert.equal(await c.run('return LR.P.save.adventure.done.mac;'), true);
    step('le Mac possédé : combat, chute, dialogue final « À suivre », chapitre terminé');

    // Récompenses et sauvegarde après rechargement.
    const after = await c.run('return { coins: LR.P.save.coins, done: LR.P.save.adventure.done };');
    assert.ok(after.coins >= coins0 + 400 + 600 + 1500, `éclats : ${coins0} → ${after.coins}`);
    await c.reload(); await c.until(`${$('hub')}.classList.contains('on') || ${$('news')}.classList.contains('on')`, 'menu après rechargement');
    assert.deepEqual(await c.run('return LR.P.save.adventure.done;'), { prologue: true, ville: true, serveur: true, mac: true });
    await c.run(`if (${$('news')}.classList.contains('on')) ${$('newsOk')}.click(); ${$('advBtn')}.click(); return 1;`);
    await c.until(`${$('adventure')}.classList.contains('on')`, 'écran Aventure');
    assert.ok((await c.run(`return ${$('advChapter')}.textContent;`)).startsWith('Chapitre 2'));
    await c.shot(path.join(SHOTS, 'aventure-chapitre2.png'));
    step(`récompenses versées (${after.coins - coins0} éclats et objets), progression intacte après rechargement, chapitre 2 ouvert`);

    // Chapitres 2 à 4 : cinématiques (décor du monde, boss), missions et boss exclusifs, jusqu'à l'épilogue.
    const cine = async (id, n) => {
      await c.run(`[...document.querySelectorAll('.adv-row')][LR.Aventure.ORDER.indexOf('${id}')].querySelector('button').click(); return 1;`);
      await c.until(`${$('cine')}.classList.contains('on')`, 'cinématique ' + id);
      let k = 0;
      for (; k < 12 && (await c.run(`return ${$('cine')}.classList.contains('on');`)); k++) {
        if (k === 2) { await sleep(900); await c.shot(path.join(SHOTS, `aventure-${id}.png`)); }
        await c.run(`${$('cineNext')}.click(); return 1;`); await sleep(150);
      }
      assert.equal(k, n, id); await c.until(`${$('adventure')}.classList.contains('on')`, 'retour après ' + id);
      assert.equal(await c.run(`return LR.P.save.adventure.done['${id}'];`), true);
    };
    const mission = `const W = LR.Battle.get(), P = LR.Battle.player(), s = (W.director && W.director.state) || {}, tr = LR.Maps.layout(W.level, LR.E.VW, LR.E.GY).triggers;
      let z = s.k && !s.open ? tr.find(t => s.k[t.id] < 1) : s.pct !== undefined && !s.open ? tr.find(t => t.id === 'terminal') : tr.find(t => !W.fired[t.id] && t.id !== 'portail') || (s.open ? tr.find(t => t.id === 'portail') : null);
      if (z) Object.assign(P, { x: z.x, alt: 0, onGround: true, plat: null });
      for (const e of W.enemies) if (!e.dead && (e.type === 'turret' || Math.random() < 0.3)) e.dead = true;
      if (W.boss && W.boss.state === 'fight') { if (!window.__hitT) window.__hitT = Date.now(); if (Date.now() - window.__hitT > 2500) LR.B.damage(W.boss, W.boss.maxHp * 0.08); }
      LR.Battle.pressAttack(); return 1;`;
    for (const ch of [['acte2', 'clairiere', 'racines', 'elagueuse'], ['acte3', 'coulee', 'forge', 'compilateur'], ['acte4', 'antennes', 'manoir', 'fork']]) {
      await cine(ch[0], 4);
      for (const id of ch.slice(1)) {
        await c.run('window.__hitT = 0; return 1;');
        await play(id, mission); assert.equal(await c.run(`return LR.P.save.adventure.done['${id}'];`), true, id);
        if (id === 'fork') await c.shot(path.join(SHOTS, 'aventure-fork.png'));
      }
      step(`${ch[0]} : cinématique, ${ch[1]}, ${ch[2]}, boss ${ch[3]} réussis`);
    }
    await cine('epilogue', 5);
    assert.ok((await c.run(`return ${$('advNote')}.textContent;`)).startsWith('Aventure terminée'));
    assert.equal(Object.keys(await c.run('return LR.P.save.adventure.done;')).length, 17);
    await c.shot(path.join(SHOTS, 'aventure-fin.png'));
    step('épilogue : Aventure terminée, 17 étapes enregistrées');
    assert.deepEqual(c.errors, []);
    console.log(`Aventure dans Chrome : SUCCÈS · captures dans ${SHOTS}`);
  } finally { await c.close(); server.close(); }
})().catch(e => { console.error(e.message || e); process.exit(1); });
