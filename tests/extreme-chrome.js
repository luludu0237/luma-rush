// 4.8 dans le vrai Chrome (sans son) : vague 100 et LE ROI DU NÉANT (cinématique, 3 phases, arène, victoire, récompenses, sauvegarde),
// écran des atouts (CONSEILLÉ, VALIDER, équipement, CONTINUER) en paysage et en portrait, règles des vagues impaires,
// les 25 boss des vagues 102 à 150 (chaque phase jouée et dessinée), atouts propres à chaque joueur et réanimation en coop (hôte).
// Lancer : node tests/extreme-chrome.js
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { serve, launch, available, sleep } = require('./chrome.js');
if (!available()) { console.log('Non exécuté : Google Chrome absent.'); process.exit(2); }
const step = s => console.log('  ✓ ' + s), SHOTS = process.env.SHOTS || fs.mkdtempSync(path.join(os.tmpdir(), 'luma-shots-'));
const $ = id => `document.getElementById('${id}')`;

(async () => {
  const server = await serve(path.join(__dirname, '..')), c = await launch();
  const size = (w, h) => c.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 1000 });
  // Simulation accélérée dans la page : n secondes de jeu d'un coup, puis une image dessinée (le dessin est donc vérifié aussi).
  const sim = (secs, each = '') => c.run(`const Bt = LR.Battle, W = Bt.get(), g = LR.E.ctx; for (let i = 0; i < ${secs} * 60; i++) { ${each}; Bt.update(1 / 60); if (i % 30 === 0) Bt.render(g); } return W.phase;`);
  const godMode = 'for (const p of LR.Battle.players()) { p.inv = 1e9; p.hp = p.maxHp; }';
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

    // ── Vague 50 inchangée : le Néant ──
    await c.run(`const W = LR.Battle.get(); Object.assign(W, { wave: 49, phase: 'intro', phaseT: 0, boss: null, enemies: [], queue: [] }); return 1;`);
    await sim(0.1, godMode);
    assert.equal(await c.run('return LR.Battle.get().boss && LR.Battle.get().boss.id;'), 'neant', 'vague 50 : le Néant, comme avant');
    await c.run('const W = LR.Battle.get(); W.boss = null; LR.B.clear(); LR.UI.bossBar(null); return 1;');
    step('vague 50 : le Néant, inchangé');

    // ── Vague 100 : cinématique dialoguée, puis le Roi ──
    await c.run(`const W = LR.Battle.get(); Object.assign(W, { wave: 99, phase: 'intro', phaseT: 0, boss: null, enemies: [], queue: [], bossCount: 19 }); return 1;`);
    await sim(0.1, godMode);
    assert.equal(await c.run('return LR.Battle.get().phase;'), 'cine');
    const lines = await c.run('return LR.Battle.get().cine.lines.length;');
    assert.ok(lines >= 5, 'cinématique : ' + lines + ' annonces');
    await sim(4, godMode); await sleep(300); await c.shot(path.join(SHOTS, 'roi-cinematique.png'));
    await sim(12, godMode);
    const roi = await c.run(`const W = LR.Battle.get(), b = W.boss; return { id: b && b.id, hp: b && b.maxHp, song: LR.E.music.world === LR.X.ROI_SONG, boss: LR.E.music.boss };`);
    assert.equal(roi.id, 'roi'); assert.ok(roi.song && roi.boss, 'musique propre au Roi');
    // Trois phases : on joue chacune et on relève ce que le Roi a lancé.
    const phases = [];
    for (const [k, cut] of [[0, null], [1, 0.55], [2, 0.25]]) {
      if (cut) await c.run(`const b = LR.Battle.get().boss; LR.B.damage(b, b.hp - b.maxHp * ${cut}); LR.B.clear(); return b.phase;`);
      const seen = await c.run(`const Bt = LR.Battle, W = Bt.get(), b = W.boss, kinds = new Set(), g = LR.E.ctx; let mirror = 0, tele = 0;
        for (let i = 0; i < 20 * 60; i++) { ${godMode}; Bt.update(1 / 60); for (const h of LR.B.hz) { kinds.add(h.k); if ((h.k === 'strike' || h.k === 'zone' || h.k === 'beam') && h.t === 0 && h.tele < 0.6) tele++; } if (b.mirror > 0) mirror = 1; if (i % 30 === 0) Bt.render(g); }
        return { phase: b.phase, kinds: [...kinds].sort(), mirror, tele, summons: W.enemies.filter(e => !e.dead).length };`);
      assert.equal(seen.phase, k); phases.push(seen);
      await sleep(200); await c.shot(path.join(SHOTS, `roi-phase-${k + 1}.png`));
    }
    assert.ok(phases[0].kinds.includes('wave') && phases[0].kinds.includes('orb'), 'phase 1 : épée et éclats ' + JSON.stringify(phases[0]));
    assert.ok(phases[1].kinds.includes('zone') && phases[1].kinds.includes('strike'), 'phase 2 : sol du Néant et colonnes ' + JSON.stringify(phases[1]));
    assert.ok(phases[2].kinds.includes('pull') && (phases[2].mirror || phases[2].kinds.includes('beam')), 'phase 3 : aspiration, miroir, rayons ' + JSON.stringify(phases[2]));
    assert.equal(phases.reduce((n, p) => n + p.tele, 0), 0, 'chaque danger au sol est annoncé au moins 0,6 s');
    assert.notDeepEqual(phases[0].kinds, phases[2].kinds, 'phases réellement différentes');
    step(`Roi du Néant : cinématique (${lines} annonces), musique, 3 phases différentes : ${phases.map(p => p.kinds.join('+')).join(' | ')}`);

    // Victoire : récompense, succès LÉGENDE DE LUMA, sauvegarde immédiate.
    await c.run('const b = LR.Battle.get().boss; b.mirror = 0; LR.Battle.hitBoss(b.hp + 1); return b.state;');
    await c.run('LR.Battle.get().bossWonT = 0; return 1;'); // pas d'attente de l'animation de victoire
    await sim(0.5, godMode);
    const won = await c.run(`const s = LR.P.save, key = Object.keys(localStorage).find(k => { try { return !!(JSON.parse(localStorage.getItem(k)) || {}).bosses; } catch (e) { return false; } }), stored = key ? JSON.parse(localStorage.getItem(key)) : {};
      return { kills: (s.bosses.roi || {}).kills, ach: !!s.ach.legende, title: LR.D.TITLES.legende, stored: ((stored.bosses || {}).roi || {}).kills, song: LR.E.music.world === LR.X.EXTREME_SONG };`);
    assert.equal(won.kills, 1); assert.ok(won.ach, 'succès LÉGENDE DE LUMA'); assert.equal(won.title, 'Légende de Luma'); assert.equal(won.stored, 1, 'victoire déjà enregistrée'); assert.ok(won.song);
    step('victoire : succès LÉGENDE DE LUMA, titre, récompense et sauvegarde immédiate ; musique du mode EXTRÊME');

    // ── Atouts : trois cartes, CONSEILLÉ, VALIDER, équipement, CONTINUER ──
    // Les récompenses s'affichent d'abord (révélations) : on les ferme, l'écran des atouts suit.
    const reached = await c.run(`for (let i = 0; i < 150; i++) { if (${$('reveal')}.classList.contains('on')) ${$('rvOk')}.click(); if (${$('boost')}.classList.contains('on')) return true; await new Promise(r => setTimeout(r, 100)); } return LR.UI.state() + ' / ' + LR.Battle.get().phase;`);
    assert.equal(reached, true, 'écran des atouts : ' + reached);
    const cards = await c.run(`const cs = [...document.querySelectorAll('#boostList .atout')]; return { n: cs.length, best: cs.filter(x => x.classList.contains('best')).length, rar: cs.every(x => x.querySelector('.rar')), ok: ${$('atoutBar')}.querySelector('.primary').disabled, next: ${$('boostAdvice')}.textContent };`);
    assert.equal(cards.n, 3); assert.equal(cards.best, 1); assert.ok(cards.rar && cards.ok, 'VALIDER inactif avant le choix'); assert.match(cards.next, /Prochaine vague 101 : SURCHARGE/);
    await c.run(`[...document.querySelectorAll('#atoutBar .btn')][1].click(); return 1;`);
    assert.ok(await c.run(`return !!${$('boostAdvice')}.querySelector('.equip.mine .equip-stats');`), 'équipement et statistiques consultables');
    await sleep(200); await c.shot(path.join(SHOTS, 'atouts-paysage.png'));
    await size(390, 844); await sleep(300);
    const fit = await c.run(`const r = [...document.querySelectorAll('#boost *')].filter(e => { const b = e.getBoundingClientRect(); return b.width > 0 && (b.right > innerWidth + 1 || b.left < -1); }).length; return r;`);
    assert.equal(fit, 0, 'portrait : rien ne dépasse'); await c.shot(path.join(SHOTS, 'atouts-portrait.png'));
    await size(1280, 800);
    const chosen = await c.run(`const card = document.querySelector('#boostList .atout'); card.click(); return card.querySelector('b').textContent;`);
    await c.run(`${$('atoutBar')}.querySelector('.primary').click(); return 1;`);
    const prep = await c.run(`return { title: ${$('boostTitle')}.textContent, eq: ${$('boostList')}.textContent, go: ${$('atoutBar')}.textContent };`);
    assert.equal(prep.title, 'PRÊT POUR LA VAGUE 101'); assert.ok(prep.eq.includes(chosen), 'atout choisi visible dans l’équipement'); assert.equal(prep.go, 'CONTINUER');
    await c.run(`${$('atoutBar')}.querySelector('.primary').click(); return 1;`);
    await sim(1.5, godMode);
    const w101 = await c.run(`const W = LR.Battle.get(); return { wave: W.wave, rules: W.ruleIds, cd: LR.Battle.cdRule(), at: Object.keys(LR.G.boost.at || {}).length, state: LR.UI.state() };`);
    assert.equal(w101.wave, 101); assert.deepEqual(w101.rules, ['surcharge']); assert.equal(w101.cd, 1.4); assert.equal(w101.at, 1); assert.equal(w101.state, 'play');
    step(`atouts : 3 cartes (1 CONSEILLÉE), équipement, VALIDER puis CONTINUER (« ${chosen} ») ; vague 101 sous la règle SURCHARGE ; portrait sans débordement`);

    // ── Reprise : les atouts sont dans le point de reprise ──
    const snap = await c.run(`const c = LR.P.save.resume && LR.P.save.resume.battle; return c ? { wave: c.wave, at: c.boost && c.boost.at } : null;`);
    assert.ok(snap && snap.wave === 101 && Object.keys(snap.at || {}).length === 1, 'point de reprise avec atouts : ' + JSON.stringify(snap));
    step('point de reprise : vague 101 et atouts enregistrés');

    // ── Les 25 boss, une phase après l'autre ──
    const report = [];
    for (let wave = 102; wave <= 150; wave += 2) {
      await c.run(`const W = LR.Battle.get(); W.enemies.length = 0; Object.assign(W, { wave: ${wave - 1}, phase: 'intro', phaseT: 0, boss: null, queue: [] }); LR.B.clear(); return 1;`);
      await sim(0.05, godMode);
      const cine = await c.run('const W = LR.Battle.get(); return W.phase === "cine" ? W.cine.lines.slice() : null;');
      assert.ok(cine && cine.some(l => l.startsWith('MÉCANIQUE : ')), `vague ${wave} : mécanique annoncée`);
      await c.run('LR.Battle.get().cine.lines.length = 0; LR.Battle.get().cine.t = 0; return 1;');
      await sim(2.5, godMode); // entrée en scène
      const r = await c.run(`const Bt = LR.Battle, W = Bt.get(), b = W.boss, g = LR.E.ctx, kinds = new Set(), marks = new Set();
        if (!b || b.state !== 'fight') return { err: 'pas de boss en combat : ' + (b && b.state) };
        for (const cut of [null, 0.55, 0.25]) {
          if (cut) { LR.B.damage(b, Math.max(0, b.hp - b.maxHp * cut - (b.shield || 0))); b.shield = 0; }
          for (let i = 0; i < 14 * 60; i++) { ${godMode}; Bt.update(1 / 60); for (const h of LR.B.hz) kinds.add(h.k === 'zone' ? 'zone-' + h.eff : h.k);
            for (const k of ['mirror', 'gone', 'over', 'decoys', 'shield', 'gapT', 'healing']) if (b[k]) marks.add(k); if (W.enemies.some(e => !e.dead && e.lich)) marks.add('serviteurs');
            if (i % 40 === 0) Bt.render(g); }
        }
        return { id: b.id, name: b.def.name, phase: b.phase, kinds: [...kinds].sort(), marks: [...marks].sort() };`);
      assert.ok(!r.err, `vague ${wave} : ${r.err}`); assert.equal(r.phase, 2, r.id);
      assert.ok(r.kinds.length >= 2, `${r.id} : ${r.kinds}`);
      // Victoire : tous les serviteurs et boucliers retirés, puis le coup final.
      await c.run(`const W = LR.Battle.get(), b = W.boss; for (const e of W.enemies) e.dead = true; b.shield = 0; b.mirror = 0; b.gone = 0; b.minions = 0; LR.Battle.hitBoss(b.hp + 1); W.bossWonT = 0; return 1;`);
      await sim(0.3, godMode);
      const done = await c.run(`const id = '${r.id}', s = LR.P.save; return (s.bosses[id] || {}).kills || 0;`);
      assert.equal(done, 1, r.id + ' vaincu et compté');
      // L'écran des atouts s'ouvre à chaque fin de vague : on prend le premier choix, puis CONTINUER.
      await c.run(`for (let i = 0; i < 40 && !${$('boost')}.classList.contains('on'); i++) { if (${$('reveal')}.classList.contains('on')) ${$('rvOk')}.click(); await new Promise(r => setTimeout(r, 100)); } return 1;`);
      await c.run(`for (let k = 0; k < 2; k++) { if (!${$('boost')}.classList.contains('on')) break; const a = document.querySelector('#boostList .atout'); if (a) { a.click(); ${$('atoutBar')}.querySelector('.primary').click(); } ${$('atoutBar')}.querySelector('.primary') && ${$('atoutBar')}.querySelector('.primary').click(); } return 1;`);
      report.push(r);
    }
    assert.equal(new Set(report.map(r => r.id)).size, 25, '25 boss différents');
    const sigs = { x_devoreur: 'pull', x_reine: 'zone-freeze', x_colosse: 'zone-dmg', x_fantome: 'decoys', x_gardien: 'zone-slow', x_miroir: 'mirror', x_juge: 'shield', x_architecte: 'gapT', x_meduse: 'pull', x_tisseur: 'zone-slow', x_essaim: 'gone', x_monolithe: 'over', x_sirene: 'pull', x_liche: 'serviteurs', x_chronophage: 'healing', x_jumeau: 'decoys' };
    for (const [id, k] of Object.entries(sigs)) { const r = report.find(x => x.id === id); assert.ok(r.kinds.includes(k) || r.marks.includes(k), `${id} : mécanique ${k} absente (${r.kinds} / ${r.marks})`); }
    console.log(report.map(r => `    ${r.name} : ${r.kinds.join(', ')}${r.marks.length ? ' · ' + r.marks.join(', ') : ''}`).join('\n'));
    const fin = await c.run('const s = LR.P.save; return { oeil: (s.bosses.x_oeil || {}).kills, palier150: !!s.flags.palier150, errors: 0 };');
    assert.equal(fin.oeil, 1); assert.ok(fin.palier150, 'récompense de la vague 150 versée');
    step('25 boss des vagues 102 à 150 : annoncés, 3 phases jouées et dessinées, mécanique propre vérifiée, vaincus et récompensés');

    // ── Coop (côté hôte) : atouts propres à chaque joueur, réanimation près du partenaire ──
    const duo = await c.run(`const Bt = LR.Battle, W = Bt.get(); const ally = Bt.addAlly({ name: 'Ami', char: 'luma', weapon: 'blaster' });
      const before = (LR.G.boost.at || {}).bond || 0; Bt.pickBoostFor(ally, 'at:bond'); const mine = (LR.G.boost.at || {}).bond || 0, his = ally.boost.at.bond;
      const me = Bt.player(); ally.dead = true; ally.hp = 0; ally.x = me.x + 20; ally.alt = me.alt; ally.reviveT = 0;
      for (let i = 0; i < 3.2 * 60; i++) { me.inv = 1e9; me.x = ally.x - 20; Bt.update(1 / 60); }
      return { before, mine, his, alive: !ally.dead, hp: ally.hp, max: ally.maxHp };`);
    assert.equal(duo.his, 1); assert.equal(duo.mine, duo.before, 'l’atout de l’ami ne s’applique qu’à lui');
    assert.ok(duo.alive && duo.hp === Math.ceil(duo.max / 2), 'réanimé à moitié de ses PV : ' + JSON.stringify(duo));
    step('coop : atout propre à l’ami ; réanimation en restant 3 s près de lui');

    // Pause : MON ÉQUIPEMENT.
    await c.run(`${$('pauseBtn')}.click(); return 1;`);
    await c.until(`${$('pause')}.classList.contains('on')`, 'pause');
    await c.run(`${$('equipBtn')}.click(); return 1;`);
    assert.ok(await c.run(`return !${$('equipBtn')}.hidden && !${$('pauseEquip')}.hidden && ${$('pauseEquip')}.querySelectorAll('.equip-at').length > 3;`), 'équipement en pause');
    await c.shot(path.join(SHOTS, 'pause-equipement.png'));
    step('pause : MON ÉQUIPEMENT (atouts, synergies, statistiques, équipement de l’ami)');

    assert.deepEqual(c.errors, [], 'aucune erreur JavaScript');
    step('aucune erreur JavaScript · captures : ' + SHOTS);
  } catch (e) {
    console.error('ÉCHEC :', e.message); if (c.errors.length) console.error('Erreurs JS :', c.errors.slice(0, 5));
    await c.shot(path.join(SHOTS, 'extreme-echec.png')).catch(() => {});
    process.exitCode = 1;
  } finally { await c.quit(); server.close(); }
})();
