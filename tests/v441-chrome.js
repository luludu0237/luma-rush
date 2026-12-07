// Correctifs 4.4.1 dans Chrome, sans son, sur ordinateur (clavier) puis téléphone émulé (tactile) :
// tir de Luckenson depuis le canon, visée automatique vers un ennemi derrière, jetpack visible, pose de saut, glissade en RUN.
// Lancer : node tests/v441-chrome.js
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { serve, launch, available, sleep } = require('./chrome.js');
if (!available()) { console.log('Non exécuté : Google Chrome absent.'); process.exit(2); }
const step = s => console.log('  ✓ ' + s), SHOTS = process.env.SHOTS || fs.mkdtempSync(path.join(os.tmpdir(), 'luma-441-'));
const $ = id => `document.getElementById('${id}')`, LR_VERSION = require('../js/data.js').VERSION, LR_NEWS_GROUPS = require('../js/data.js').NEWS_GROUPS;

async function battleChecks(c, tag, keyboard) {
  await c.run(`LR.P.save.resume = null; LR.P.save.char = 'luckenson'; LR.P.save.weapon = 'blaster'; LR.P.persist(); while (${$('reveal')}.classList.contains('on')) ${$('rvOk')}.click(); ${$('battleBtn')}.click(); await new Promise(r => setTimeout(r, 300)); ${$('startBtn')}.click(); return 1;`);
  await c.until("LR.UI.state() === 'play'", 'partie ' + tag); await sleep(600);
  // Ennemi derrière le joueur, qui regarde à droite : la visée doit se retourner et le toucher.
  const setup = await c.run(`const W = LR.Battle.get(), P = LR.Battle.player(); W.enemies.length = 0; W.queue = []; P.facing = 1; P.inv = 1e9;
    const e = LR.Battle.spawnForTest('ronceux', Math.max(40, P.x - 170)); Object.assign(e, { born: 0, inside: true, hp: 1e6, maxHp: 1e6, speed: 0 }); window.__e = e;
    window.__k = setInterval(() => { Object.assign(e, { x: Math.max(40, P.x - 170), vx: 0, state: 'move', rollT: 99 }); P.inv = 1e9; }, 16);
    window.__shots = []; const push = W.bullets.push; W.bullets.push = function (b) { window.__shots.push({ x: b.x, a: b.a, px: P.x, pa: P.alt, f: P.facing, mz: LR.Battle.muzzle() }); return push.apply(this, arguments); }; return P.x - e.x;`);
  assert.ok(setup > 100, 'ennemi placé derrière');
  if (keyboard) { await c.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'j', code: 'KeyJ', windowsVirtualKeyCode: 74 }); await sleep(900); await c.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'j', code: 'KeyJ', windowsVirtualKeyCode: 74 }); }
  else { await c.run('LR.Battle.pressAttack(); return 1;'); await sleep(900); await c.run('LR.Battle.releaseAttack(); return 1;'); }
  await c.shot(path.join(SHOTS, `tir-derriere-${tag}.png`));
  const r = await c.run('clearInterval(window.__k); const P = LR.Battle.player(); return { lost: 1e6 - window.__e.hp, facing: P.facing, tgt: LR.Battle.target() === window.__e, shots: window.__shots };');
  assert.ok(r.shots.length >= 2, `${tag} : tirs en continu (${r.shots.length})`);
  assert.equal(r.facing, -1, `${tag} : le héros s’est retourné vers l’ennemi`); assert.ok(r.tgt, `${tag} : cible verrouillée`);
  assert.ok(r.lost > 0, `${tag} : l’ennemi derrière est touché (${r.lost.toFixed(0)})`);
  for (const s of r.shots) { const dx = (s.x - s.px) * s.f; assert.ok(dx > 24 && Math.hypot(s.x - s.mz.x, s.a - s.mz.a) < 1, `${tag} : départ au canon (${dx.toFixed(0)} px devant)`); }
  step(`${tag} : ${r.shots.length} tirs de Luckenson au canon (${((r.shots[0].x - r.shots[0].px) * r.shots[0].f).toFixed(0)} px devant le corps), ennemi derrière visé, verrouillé et touché`);

  // Saut puis jetpack : poses et dessin du jetpack réellement appelés pendant le rendu.
  await c.run(`window.__poses = new Set(); const HP = LR.E.heroFrame; LR.E.heroFrame = p => { window.__poses.add(p.st); return HP(p); };
    window.__jet = 0; const DJ = LR.VFX.drawJetpack; LR.VFX.drawJetpack = function () { window.__jet++; return DJ.apply(this, arguments); }; LR.Battle.player().dashCd = 0; return 1;`);
  await c.run('LR.Battle.pressJump(); return 1;'); await sleep(120); await c.shot(path.join(SHOTS, `saut-${tag}.png`)); await c.run('LR.Battle.releaseJump(); return 1;'); await sleep(700);
  await c.run('const P = LR.Battle.player(); P.jet = 2.5; P.vy = 200; P.onGround = false; return 1;'); await sleep(350); await c.shot(path.join(SHOTS, `jetpack-${tag}.png`));
  const v = await c.run('return { poses: [...window.__poses], jet: window.__jet };');
  assert.ok(v.poses.includes('jump') && v.poses.includes('fall'), `${tag} : poses de saut et de chute (${v.poses})`);
  assert.ok(v.jet > 5, `${tag} : jetpack dessiné (${v.jet} images)`);
  step(`${tag} : poses ${v.poses.join(', ')} ; jetpack dessiné sur ${v.jet} images`);
  await c.run("LR.Battle.get().phase = 'done'; LR.UI.go('hub'); return 1;");
  await c.reload(); await sleep(1000);
}

(async () => {
  const server = await serve(path.join(__dirname, '..')), c = await launch();
  try {
    await c.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    await c.go(server.url); await sleep(800);
    await c.run("const s = LR.P.save; s.flags.pseudoChosen = true; s.flags.pseudoOk = true; s.stats.games = 3; s.seenNews = LR.D.NEWS_ID; s.opts.tutoBattle = true; s.weapons = LR.D.WEAPONS.map(w => w.id); s.chars.push('luckenson'); LR.P.persist(); return 1;");
    await c.reload(); await sleep(1000);

    // 0. NOUVEAUTÉS (4.7) : historique par version, la plus récente ouverte, les précédentes repliées.
    await c.run("LR.P.save.seenNews = ''; LR.P.persist(); return 1;"); await c.reload(); await c.until(`${$('news')}.classList.contains('on')`, 'nouveautés');
    const news = await c.run("const g = [...document.querySelectorAll('#newsList > .news-group')].map(h => h.textContent), d = document.querySelector('#newsList details.news-old'); return { g, folded: !!d && !d.open, old: d ? d.querySelectorAll('.news-card').length : 0, ver: LR.D.VERSION, want: LR.D.NEWS.filter(n => n.g === 1).length };");
    assert.deepEqual(news.g, [LR_NEWS_GROUPS[0]]);
    assert.ok(news.folded && news.old > 0 && news.old === news.want && news.ver === LR_VERSION, JSON.stringify(news));
    const main = await c.run("return [...document.querySelectorAll('#newsList .news-card b')].map(b => b.textContent);");
    for (const t of ['Les 4 mondes refaits', 'Boss améliorés', '15 armes redessinées', 'Animations', 'Jetpacks visibles', 'Luckenson, le créateur', 'PARE-FEU et ROLLBACK', 'Visée automatique', 'Skins animés', 'Coop à deux améliorée', 'Corrections et mobile']) assert.ok(main.includes(t), 'carte : ' + t);
    const groups = await c.run("return [...document.querySelectorAll('#newsList .news-group')].map(h => h.textContent);");
    assert.deepEqual(groups, LR_NEWS_GROUPS, 'un groupe par version, du plus récent au plus ancien');
    assert.ok(!main.some(t => /en ligne/i.test(t)), 'la coop en ligne n’est pas annoncée avant d’être testée entre deux réseaux');
    await c.shot(path.join(SHOTS, 'nouveautes.png'));
    await c.run(`${$('newsOk')}.click(); return 1;`); await sleep(400);
    step(`NOUVEAUTÉS : « ${news.g[0]} » (${main.length} cartes), puis ${news.old} cartes « Aussi dans Luma Rush » repliées ; version ${news.ver}`);

    // Accueil : lien Instagram (nouvel onglet) et étiquette SOLO · COOP sans chevauchement, sur ordinateur puis en téléphone paysage et portrait.
    for (const [w, h, m] of [[1280, 800, false], [844, 390, true], [390, 844, true], [568, 320, true]]) {
      await c.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: m }); await sleep(400);
      const hub = await c.run(`const a = document.querySelector('#hub .signature a'); a.scrollIntoView({ block: 'center' }); await new Promise(r => setTimeout(r, 300)); const r = a.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        const bd = document.querySelector('#battleBtn .mode-badge').getBoundingClientRect(), over = [...document.querySelectorAll('#battleBtn b, #battleBtn small')].some(e => { const x = e.getBoundingClientRect(); return x.left < bd.right && bd.left < x.right && x.top < bd.bottom && bd.top < x.bottom; });
        let opened = null; const wo = window.open; a.addEventListener('click', e => { opened = { prevented: e.defaultPrevented }; e.preventDefault(); }, { once: true }); a.click();
        return { href: a.href, target: a.target, rel: a.rel, visible: r.width > 0 && (hit === a || a.contains(hit)), clicked: !!opened, over };`);
      assert.deepEqual([hub.href, hub.target, hub.rel], ['https://www.instagram.com/lulu__ptl/', '_blank', 'noopener noreferrer'], JSON.stringify(hub));
      assert.ok(hub.visible && hub.clicked, `${w}x${h} : lien Instagram visible et cliquable ${JSON.stringify(hub)}`);
      assert.ok(!hub.over, `${w}x${h} : l’étiquette SOLO · COOP ne recouvre pas le titre`);
    }
    await c.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false }); await sleep(300);
    step('accueil : @lulu__ptl ouvre https://www.instagram.com/lulu__ptl/ dans un nouvel onglet (ordinateur, téléphone portrait et paysage) ; SOLO · COOP sans chevauchement');

    await battleChecks(c, 'ordinateur (clavier)', true);

    await c.send('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 2, mobile: true });
    await c.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    await c.reload(); await sleep(1000);
    await battleChecks(c, 'téléphone (tactile)', false);

    // RUN : glissade de Luckenson (posture accroupie), saut, jetpack.
    await c.run(`LR.P.save.resume = null; while (${$('reveal')}.classList.contains('on')) ${$('rvOk')}.click(); ${$('runBtn')}.click(); await new Promise(r => setTimeout(r, 300)); ${$('startBtn')}.click(); return 1;`);
    await c.until("LR.UI.state() === 'play'", 'RUN'); await sleep(1000);
    await c.run(`window.__k = setInterval(() => { const R = LR.Run.get(); R.grace = 9; }, 50); window.__poses = new Set(); const HP = LR.E.heroFrame; LR.E.heroFrame = p => { window.__poses.add(p.st); return HP(p); };
      window.__jet = 0; const DJ = LR.VFX.drawJetpack; LR.VFX.drawJetpack = function () { window.__jet++; return DJ.apply(this, arguments); }; return 1;`);
    await c.run('LR.Run.pressSlide(); return 1;'); await sleep(150); await c.shot(path.join(SHOTS, 'run-glissade.png')); await c.run('LR.Run.releaseSlide && LR.Run.releaseSlide(); return 1;'); await sleep(600);
    await c.run('LR.Run.pressJump(); return 1;'); await sleep(150); await c.run('LR.Run.releaseJump(); return 1;'); await sleep(700);
    await c.run('const P = LR.Run.player(); P.jet = 2; return 1;'); await sleep(400); await c.shot(path.join(SHOTS, 'run-jetpack.png'));
    const run = await c.run('clearInterval(window.__k); return { poses: [...window.__poses], jet: window.__jet, state: LR.UI.state() };');
    assert.ok(run.poses.includes('slide') && run.poses.includes('jump'), 'RUN : poses ' + run.poses);
    assert.ok(run.jet > 5, `RUN : jetpack dessiné (${run.jet})`);
    step(`RUN (Luckenson) : poses ${run.poses.join(', ')} ; jetpack dessiné sur ${run.jet} images`);
    assert.deepEqual(c.errors, []);
    console.log(`Correctifs 4.4.1 dans Chrome : SUCCÈS · captures dans ${SHOTS}`);
  } finally { await c.close(); server.close(); }
})().catch(e => { console.error(e.message || e); process.exit(1); });
