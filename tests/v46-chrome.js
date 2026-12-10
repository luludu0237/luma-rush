// 4.6 dans Chrome, SANS SON (--mute-audio) : ancien joueur niveau 45 ayant fini l'Aventure, avec Luckenson.
// Annonces de déblocage, nouveautés, boutique ROOKY, deux armes, puis BATTLE au toucher (portrait et paysage) et au clavier :
// boutons ⇄ et Vody, changement d'arme, canette (flou de l'écran), ROOKY qui suit et lance son onde, Comète du Créateur.
// Lancer : node tests/v46-chrome.js   (captures dans $SHOTS ou un dossier temporaire)
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { serve, launch, available, sleep } = require('./chrome.js');
if (!available()) { console.log('Non exécuté : Google Chrome absent.'); process.exit(2); }
const step = s => console.log('  ✓ ' + s), SHOTS = process.env.SHOTS || fs.mkdtempSync(path.join(os.tmpdir(), 'luma-46-'));
const $ = id => `document.getElementById('${id}')`;
const L = require('../js/data.js');
let xp45 = 0; for (let l = 1; l < 45; l++) xp45 += L.xpNeed(l);

(async () => {
  const server = await serve(path.join(__dirname, '..')), c = await launch();
  const touch = (type, points) => c.send('Input.dispatchTouchEvent', { type, touchPoints: points });
  const tapSel = async sel => { const p = await c.run(`const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 };`);
    await touch('touchStart', [{ x: p.x, y: p.y, id: 9 }]); await sleep(60); await touch('touchEnd', []); };
  const screen = async (w, h, mobile = true) => { await c.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile }); await c.send('Emulation.setTouchEmulationEnabled', { enabled: mobile }); };
  const key = async (code, k) => { await c.send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code }); await sleep(50); await c.send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code }); };
  try {
    // Ancien joueur (sauvegarde 4.5) : niveau 45, Aventure finie, Luckenson, Comète absente, aucune annonce vue.
    await screen(390, 844); await c.go(server.url); await sleep(800);
    await c.run(`const s = LR.P.save; Object.assign(s.flags, { pseudoChosen: true, pseudoOk: true }); delete s.flags.slot4; delete s.flags.weapon2; delete s.flags.rooky;
      s.stats.games = 40; s.xp = ${xp45}; s.levelClaimed = 45; s.adventure.done.fork = true; s.chars.push('luckenson'); s.char = 'luckenson'; s.weapons.push('railgun', 'shotgun');
      s.weapons = s.weapons.filter(w => w !== 'comet'); s.weapon = 'blaster'; s.weapon2 = null; s.coins = 20000; s.seenNews = 'ancienne'; s.opts.tutoBattle = true; s.resume = null; LR.P.persist(); return 1;`);
    await c.reload();
    await c.until(`${$('news')}.classList.contains('on')`, 'nouveautés 4.6');
    const news = await c.run("return { g: document.querySelector('#newsList > .news-group').textContent, cards: [...document.querySelectorAll('#newsList .news-card b')].map(b => b.textContent) };");
    assert.equal(news.g, require('../js/data.js').NEWS_GROUPS[0]); for (const t of ['ROOKY, compagnon légendaire', 'Comète du Créateur', 'Canette de Vody', '4e compétence au niveau 20', '2 armes au niveau 40']) assert.ok(news.cards.includes(t), t);
    await c.shot(path.join(SHOTS, 'nouveautes-46.png')); step('nouveautés 4.6 affichées à l’ancien joueur');
    await c.run(`${$('newsOk')}.click(); return 1;`);
    await c.until(`${$('reveal')}.classList.contains('on')`, 'annonces de déblocage');
    const seen = []; for (let i = 0; i < 6 && await c.run(`return ${$('reveal')}.classList.contains('on');`); i++) { seen.push(await c.run(`return ${$('rvName')}.textContent;`)); if (i === 0) await c.shot(path.join(SHOTS, 'annonce-46.png')); await c.run(`${$('rvOk')}.click(); return 1;`); await sleep(250); }
    for (const n of ['4e EMPLACEMENT DE COMPÉTENCE', '2e EMPLACEMENT D’ARME', 'Comète du Créateur', 'ROOKY, COMPAGNON LÉGENDAIRE']) assert.ok(seen.includes(n), `annonce « ${n} » (${seen})`);
    const saved = await c.run('const s = LR.P.save; return { comet: s.weapons.includes("comet"), f: [s.flags.slot4, s.flags.weapon2, s.flags.rooky] };');
    assert.ok(saved.comet && saved.f.every(Boolean)); step('récompenses données d’office : ' + seen.join(' · '));
    await c.reload(); await sleep(800); assert.equal(await c.run(`return ${$('reveal')}.classList.contains('on');`), false, 'annonces une seule fois'); step('aucune annonce répétée au relancement');

    // Boutique ROOKY : 4 stades, achat d'une amélioration, évolution.
    await c.run(`LR.UI.go('shop'); await new Promise(r => setTimeout(r, 200)); [...document.querySelectorAll('#shopTabs button')].find(b => b.textContent === 'ROOKY').click(); return 1;`); await sleep(300);
    const shop = await c.run("return { stages: document.querySelectorAll('.rooky-evo canvas').length, cards: [...document.querySelectorAll('#shopGrid .card-it')].length };");
    assert.deepEqual(shop, { stages: 4, cards: 3 }); await c.shot(path.join(SHOTS, 'boutique-rooky.png'));
    await c.run(`const b = [...document.querySelectorAll('#shopGrid .card-it')]; b[1].click(); await new Promise(r => setTimeout(r, 100)); [...document.querySelectorAll('#shopGrid .card-it')][2].click(); return 1;`); await sleep(300);
    const rk = await c.run('return LR.P.save.rooky;'); assert.deepEqual([rk.r, rk.d], [1, 1]); step('boutique ROOKY : 4 stades, portée et puissance achetées (stade Rôdeur)');

    // Préparation : deux armes (1 et 2), quatre compétences.
    await c.run(`LR.P.save.skills = LR.D.SKILLS.filter(s => !s.passive).slice(0, 4).map(s => s.id); LR.P.save.loadout = LR.P.save.skills.slice(0, 4); LR.P.save.weapon = 'comet'; LR.P.save.weapon2 = 'railgun'; LR.P.persist(); LR.UI.go('hub'); return 1;`);
    for (const [w, h] of [[390, 844], [844, 390]]) {
      await screen(w, h); await c.reload(); await sleep(900);
      await c.run(`LR.P.save.resume = null; LR.P.persist(); ${$("battleBtn")}.click(); return 1;`); await sleep(400);
      const prep = await c.run(`return { slots: ${$('prepSlots')}.textContent, w: ${$('prepWeaponSlots')}.textContent, badges: [...document.querySelectorAll('#prepWeapons .chip.on .key')].map(k => k.textContent) };`);
      assert.match(prep.slots, /4\/5/); // 4.9 : 5e emplacement au niveau 30 assert.deepEqual(prep.badges.sort(), ['1', '2']); await c.shot(path.join(SHOTS, `preparation-${w}x${h}.png`));
      await c.run(`${$('startBtn')}.click(); return 1;`); await c.until("LR.UI.state() === 'play'", 'partie'); await sleep(1500);
      const ctl = await c.run(`const ids = [...document.querySelectorAll('#touchBattle .tc')].filter(n => !n.hidden).map(n => n.dataset.id);
        const r = id => document.querySelector('#touchBattle [data-id="' + id + '"]').getBoundingClientRect(), over = [];
        for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) { const a = r(ids[i]), b = r(ids[j]); if (Math.hypot(a.x + a.width / 2 - b.x - b.width / 2, a.y + a.height / 2 - b.y - b.height / 2) < (a.width + b.width) / 2 - 1) over.push(ids[i] + '/' + ids[j]); }
        return { ids, over, ground: LR.E.GY * LR.E.S, top: Math.min(...ids.map(id => r(id).y)) };`);
      for (const id of ['skill1', 'skill2', 'skill3', 'skill4', 'swap', 'vody']) assert.ok(ctl.ids.includes(id), `${w}x${h} : bouton ${id}`);
      assert.deepEqual(ctl.over, [], `${w}x${h} : aucun chevauchement`); assert.ok(ctl.top >= ctl.ground - 1, `${w}x${h} : boutons sous l’arène`);
      await c.run(`window.__keep = setInterval(() => { const P = LR.Battle.player(); P.hp = P.maxHp; P.inv = 9; }, 50); const W = LR.Battle.get(); W.phase = 'preview'; W.queue = []; W.enemies.length = 0; return 1;`);
      // Changement d'arme au bouton ⇄
      const w0 = await c.run('return LR.Battle.get().weapon.id;'); await tapSel('#touchBattle .tc-swap'); await sleep(450);
      const w1 = await c.run('return LR.Battle.get().weapon.id;'); assert.notEqual(w0, w1, 'arme changée'); step(`${w}x${h} : 4 compétences, ⇄ et Vody visibles, sans chevauchement ; ⇄ : ${w0} → ${w1}`);
      // ROOKY : ennemi proche → onde
      await c.run(`const P = LR.Battle.player(), e = LR.Battle.spawnForTest('ronceux', P.x + 90); Object.assign(e, { born: 0, inside: true, hp: 1e6, maxHp: 1e6, speed: 0, rollT: 999 }); window.__f = e; LR.Battle.rooky().cd = 0;
        window.__sfx = []; if (!LR.E.sfx.__rec) { const f = LR.E.sfx; LR.E.sfx = (n, a) => { window.__sfx.push(n); return f(n, a); }; LR.E.sfx.__rec = 1; } return 1;`);
      await sleep(250); await c.shot(path.join(SHOTS, `rooky-onde-${w}x${h}.png`)); await sleep(400);
      const wave = await c.run('return { lost: 1e6 - window.__f.hp, cd: LR.Battle.rooky().cd, stage: LR.Battle.rooky().stage };');
      assert.ok(wave.lost > 0 && wave.cd > 5, JSON.stringify(wave));
      const rk = await c.run("const n = document.getElementById('hRooky'); return { hidden: n.hidden, text: n.textContent };");
      assert.ok(!rk.hidden && /^ROOKY (\d+ s|PRÊT|⚡ ONDE !)$/.test(rk.text), `${w}x${h} : compte à rebours ROOKY visible (${rk.text})`);
      const rkLeft = await c.run('return LR.Battle.rookyTimer().left;'); assert.ok(rk.text.includes('ONDE') || Math.abs(Math.ceil(rkLeft) - +(rk.text.match(/\d+/) || [0])[0]) <= 1, 'compteur = vrai délai');
      const snd = await c.run('return window.__sfx;'); for (const n of ['meow', 'rookyCharge', 'rookyWave', 'rookyZap']) assert.ok(snd.includes(n), `son ${n} (${snd})`); step(`${w}x${h} : ROOKY (stade ${wave.stage}) suit et frappe d’une onde (${wave.lost.toFixed(0)} dégâts)`);
      // Vody : deux canettes → écran flou, dialogue
      await tapSel('#touchBattle .tc-vody'); await sleep(500); await c.shot(path.join(SHOTS, `vody-boit-${w}x${h}.png`)); await sleep(1100);
      // Compte à rebours visible et qui descend en temps réel, couleur de la 1re canette.
      const chip = () => c.run("const n = document.getElementById('hVody'); return { hidden: n.hidden, text: n.textContent, col: n.style.getPropertyValue('--vody') };");
      const c1 = await chip(); await sleep(1100); const c1b = await chip();
      assert.ok(!c1.hidden && /^VODY \d+ s$/.test(c1.text), JSON.stringify(c1)); assert.ok(+c1b.text.match(/\d+/)[0] < +c1.text.match(/\d+/)[0], 'le compte à rebours descend');
      await c.run('const v = LR.Battle.vodyState(); v.since = 3.5; return 1;'); await tapSel('#touchBattle .tc-vody'); await sleep(600);
      await c.shot(path.join(SHOTS, `vody-2e-canette-${w}x${h}.png`)); await sleep(1000);
      const c2 = await chip(); assert.ok(c2.col && c2.col !== c1.col, `nouvelle couleur à la 2e canette (${c1.col} → ${c2.col})`); assert.match(c2.text, /^VODY (59|60) s$/, 'durée remise à 60 s');
      step(`${w}x${h} : compte à rebours ${c1.text} → ${c1b.text}, couleur ${c1.col} → ${c2.col} (${c2.text})`);
      const blur = await c.run("return { f: document.getElementById('game').style.filter, say: LR.Battle.player().say, boost: LR.Battle.vodyState().boost };");
      assert.match(blur.f, /blur\(/); assert.equal(blur.say, 'Doucement sur la Vody…'); assert.ok(blur.boost > 55);
      await c.shot(path.join(SHOTS, `vody-flou-${w}x${h}.png`));
      // 4.7 : à la 4e canette, l'écran redevient net pendant le vomissement, puis le flou revient.
      for (let i = 0; i < 2; i++) { await c.run('const v = LR.Battle.vodyState(); v.since = 3.5; return 1;'); await tapSel('#touchBattle .tc-vody'); await sleep(1450); }
      await c.until('LR.Battle.vodyState().sickT > 0.5', 'malaise en cours');
      const sick = await c.run("const v = LR.Battle.vodyState(); return { sick: v.sickT, f: document.getElementById('game').style.filter, say: LR.Battle.player().say };");
      assert.ok(sick.sick >= 0 && sick.f === '' && sick.say === 'Oups… ça remonte !', JSON.stringify(sick));
      await c.shot(path.join(SHOTS, `vomit-${w}x${h}.png`)); await sleep(2700);
      const after = await c.run("return { sick: LR.Battle.vodyState().sickT, f: document.getElementById('game').style.filter };");
      assert.ok(after.sick === -1 && /blur\(/.test(after.f), JSON.stringify(after)); step(`${w}x${h} : vomissement net (« ${sick.say} »), puis flou revenu`); step(`${w}x${h} : Vody ×2 → boost ${blur.boost.toFixed(0)} s, « ${blur.say} », écran ${blur.f.split(' ')[0]}`);
      await c.run("clearInterval(window.__keep); document.getElementById('resMenuBtn').click(); return 1;"); await sleep(500);
      assert.equal(await c.run("return document.getElementById('game').style.filter;"), '', 'flou retiré en quittant');
    }
    // Clavier (ordinateur) : Q change d'arme, 4 lance la 4e compétence, V la canette ; la Comète marque une cible.
    await screen(1280, 800, false); await c.reload(); await sleep(900);
    await c.run(`LR.P.save.resume = null; LR.P.persist(); while (${$('reveal')}.classList.contains('on')) ${$('rvOk')}.click(); ${$('battleBtn')}.click(); await new Promise(r => setTimeout(r, 300)); ${$('startBtn')}.click(); return 1;`); await sleep(500);
    await c.until("LR.UI.state() === 'play'", 'partie clavier'); await sleep(1500);
    await c.run(`window.__keep = setInterval(() => { const P = LR.Battle.player(); P.hp = P.maxHp; P.inv = 9; }, 50); LR.Battle.get().phase = 'preview'; LR.Battle.get().queue = []; LR.Battle.get().enemies.length = 0; return 1;`);
    const k0 = await c.run('return LR.Battle.get().weapon.id;'); await key('KeyQ', 'q'); await sleep(400); const k1 = await c.run('return LR.Battle.get().weapon.id;'); assert.notEqual(k0, k1);
    if (k1 !== 'comet') { await key('KeyQ', 'q'); await sleep(400); }
    await key('Digit4', '4'); await sleep(200); const sk4 = await c.run('const s = LR.G.slots[3]; return s && (s.cd > 0 || s.active > 0);'); assert.ok(sk4, '4e compétence lancée');
    await key('KeyV', 'v'); await sleep(300); assert.ok(await c.run('return LR.Battle.vodyState().drinkT >= 0;'), 'V : canette'); await sleep(1300);
    await c.run(`const P = LR.Battle.player(), e = LR.Battle.spawnForTest('ronceux', P.x + 200 * P.facing); Object.assign(e, { born: 0, inside: true, hp: 1e6, maxHp: 1e6, speed: 0, rollT: 999 }); window.__f = e; return 1;`);
    await c.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'j', code: 'KeyJ' }); await sleep(450);
    const marked = await c.run('return !!window.__f.sigil || window.__f.hp < 1e6;'); await sleep(150); await c.shot(path.join(SHOTS, 'comete-clavier.png'));
    await c.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'j', code: 'KeyJ' }); assert.ok(marked, 'Comète : cible touchée/marquée');
    step(`clavier : Q (${k0} → ${k1}), 4 (4e compétence), V (canette), J avec la Comète (cible marquée)`);
    const errs = await c.run('return (window.__errors || []).length;'); assert.equal(errs, 0);
    console.log(`v46-chrome : réussi. Captures : ${SHOTS}`);
  } finally { await c.close(); server.close(); }
})().catch(e => { console.error('✗', e.message); process.exit(1); });
