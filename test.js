// Tests de la logique pure de Luma Rush : `node test.js`
const assert = require('node:assert/strict');
const L = require('./js/data.js');

let n = 0;
const pending = [];
const t = (name, fn) => { const r = fn(); if (r && r.then) pending.push(r.catch(e => { console.error('✗ ' + name); throw e; })); n++; };
const box = (b, alt = 0, x = 0) => ({ x: x + b[0], y: alt + b[1], w: b[2], h: b[3] });
const obs = (k, x = 0, y = L.OT[k].y) => box(L.OT[k].box, y, x);
const top = b => b.y + b.h;
const apex = v => (v * v) / (2 * L.GRAVITY);
const tapApex = v => (v * v) / (2 * L.GRAVITY * L.RISE_CUT);
const stand = L.PBOX.stand, slide = L.PBOX.slide;
const seq = arr => { let i = 0; return () => arr[i++ % arr.length]; };

t('vitesse croissante et bornée', () => {
  let prev = 0;
  for (let d = 0; d <= 2e6; d += 5000) { const s = L.speedAt(d); assert.ok(s >= prev && s <= L.SPEED_MAX); prev = s; }
  assert.equal(L.speedAt(0), L.SPEED_BASE);
});
t('écart mini > portée d’un saut, même en hypervitesse', () => {
  const air = (2 * L.JUMP_V) / L.GRAVITY;
  for (const sp of [L.SPEED_BASE, L.SPEED_MAX, L.SPEED_MAX * 1.3]) assert.ok(L.gapFor(sp, 1e6, 0) >= sp * air);
});
t('chaque obstacle a une solution', () => {
  assert.ok(!L.overlap(box(slide), obs('droneLo')) && L.overlap(box(stand), obs('droneLo')));
  assert.ok(!L.overlap(box(slide), obs('laser')) && L.overlap(box(stand, apex(L.JUMP_V)), obs('laser')));
  assert.ok(!L.overlap(box(stand), obs('droneHi')));
  for (const k of ['spike', 'block', 'crawler', 'rock', 'skel']) assert.ok(tapApex(L.JUMP_V) > top(obs(k)), k);
  assert.ok(apex(L.JUMP_V) > top(obs('totem')));
  assert.ok(tapApex(L.JUMP_V) + stand[1] + stand[3] < obs('droneHi').y);
  assert.ok(apex(L.JUMP_V) + stand[1] + stand[3] > obs('droneHi').y);
  // Chauve-souris : quelle que soit sa phase, on passe en glissant.
  for (let k = -1; k <= 1; k += 0.25) assert.ok(!L.overlap(box(slide), obs('bat', 0, L.OT.bat.y + k * L.OT.bat.wave)));
  // Scie orbitale : à chaque hauteur, la glissade ou le petit saut passe.
  for (let k = 0; k <= 1; k += 0.05) {
    const s = obs('saw', 0, L.OT.saw.y + k * L.OT.saw.bob);
    assert.ok(!L.overlap(box(slide), s) || tapApex(L.JUMP_V) > top(s), 'scie ' + k);
  }
});
t('AABB', () => {
  assert.ok(L.overlap({ x: 0, y: 0, w: 10, h: 10 }, { x: 5, y: 5, w: 10, h: 10 }));
  assert.ok(!L.overlap({ x: 0, y: 0, w: 10, h: 10 }, { x: 10, y: 0, w: 10, h: 10 }));
});
t('missions sans doublon', () => {
  for (let rank = 1; rank < 12; rank++) for (let i = 0; i < 100; i++) {
    const active = [L.MISSIONS[i % L.MISSIONS.length].id];
    const m = L.makeMission(rank, Math.random, active), def = L.MISSIONS.find(d => d.id === m.id);
    assert.ok(!active.includes(m.id) && def.goals.includes(m.goal));
  }
  assert.deepEqual([0, 2, 3, 6].map(L.rankFor), [1, 1, 2, 3]);
});

t('migration v1 → v2 conserve la progression', () => {
  const v1 = { best: 584, bestDist: 1100, coins: 2760, completed: 4, skins: ['luma', 'braise'], skin: 'braise', missions: [{ id: 'jumps', goal: 40, progress: 12, reward: 60 }], sfx: false, music: true };
  const s = L.sanitize(L.migrateV1(v1));
  assert.equal(s.coins, 2760); assert.equal(s.best, 5840); assert.equal(s.bestDist, 1100); assert.equal(s.completed, 4);
  assert.deepEqual(s.skins, ['default', 'braise']); assert.equal(s.skinByChar.luma, 'braise');
  assert.equal(s.missions[0].progress, 12); assert.equal(s.sfx, false);
});
t('nettoyage : valeurs corrompues corrigées sans perte', () => {
  const s = L.sanitize({ coins: '120', xp: -5, chars: ['luma', 'striker', 'inconnu', 'striker'], char: 'fantome', loadout: ['laser', 'shield', 'shield'], relics: ['i3'], items: ['i3', 'zzz'], upgrades: { cd: 99, bad: 2 }, stats: null, bosses: { omega: { kills: 2 }, faux: { kills: 1 } } });
  assert.equal(s.coins, 120); assert.equal(s.xp, 0);
  assert.deepEqual(s.chars, ['luma', 'striker']); assert.equal(s.char, 'luma');
  assert.deepEqual(s.loadout, [null, 'shield', null, null, null]); // 5 emplacements (4.9) ; compétence non possédée et doublon retirés
  assert.deepEqual(s.relics, ['i3', null, null, null, null]); assert.equal(s.upgrades.cd, 5); assert.equal(s.upgrades.bad, undefined);
  assert.equal(s.bosses.omega.kills, 2); assert.equal(s.bosses.faux, undefined); assert.equal(s.stats.kills, 0);
});

t('achat atomique : jamais de débit sans objet', () => {
  const s = L.sanitize({ coins: 1000 });
  assert.equal(L.buy(s, 'char', 'striker').ok, false); assert.equal(s.coins, 1000); // trop cher
  assert.equal(L.buy(s, 'char', 'nova').reason, 'Niveau 15'); // niveau requis
  assert.equal(L.buy(s, 'char', 'ossian').ok, false); // boss requis, pas de prix
  const r = L.buy(s, 'skill', 'laser');
  assert.ok(r.ok); assert.equal(s.coins, 100); assert.ok(s.skills.includes('laser'));
  assert.equal(L.buy(s, 'skill', 'laser').reason, 'Déjà possédé'); assert.equal(s.coins, 100);
  s.coins = 10000; const before = s.coins;
  assert.ok(L.buy(s, 'upgrade', 'cd').ok); assert.equal(s.upgrades.cd, 1); assert.equal(s.coins, before - L.upgradePrice('cd', 0));
  for (let i = 0; i < 4; i++) L.buy(s, 'upgrade', 'cd');
  assert.equal(L.buy(s, 'upgrade', 'cd').reason, 'Niveau max'); assert.equal(s.upgrades.cd, 5);
});
t('prix des améliorations strictement croissants', () => {
  for (const u of L.UPGRADES) for (let l = 1; l < u.max; l++) assert.ok(L.upgradePrice(u.id, l) > L.upgradePrice(u.id, l - 1));
});
t('capsule : objet non possédé, ou compensation si rareté complète', () => {
  const s = L.sanitize({ coins: 450 });
  const r = L.buy(s, 'capsule', null, seq([0.01, 0.5]));
  assert.ok(r.ok && r.got.kind === 'item' && L.ITEMS.find(i => i.id === r.got.id).rarity === 'common');
  assert.ok(s.items.includes(r.got.id)); assert.equal(s.coins, 0);
  const full = L.sanitize({ coins: 450, items: L.ITEMS.filter(i => i.rarity === 'common').map(i => i.id) });
  const r2 = L.buy(full, 'capsule', null, seq([0.01]));
  assert.equal(r2.got.kind, 'coins'); assert.equal(full.coins, L.RARITY.common.value);
  const tot = Object.values(L.LOOT_TABLES.capsule).reduce((a, b) => a + b, 0);
  assert.equal(Math.round(tot * 1000), 100000); // probabilités affichées = 100 %
});
t('récompense de boss : jamais créditée deux fois, skin exclusif sans doublon', () => {
  const s = L.sanitize({});
  const boss = L.byId(L.BOSSES, 'roios'), bundle = L.bossReward(boss, s, 0);
  assert.equal(bundle.char, 'ossian'); // récompense de premier kill
  const a = L.grant(s, bundle, 'boss:partie1:0', seq([0.1, 0.3, 0.1]));
  assert.ok(a && s.chars.includes('ossian') && s.items.length === 1);
  const coins = s.coins, b = L.grant(s, bundle, 'boss:partie1:0', Math.random);
  assert.equal(b, null); assert.equal(s.coins, coins);
  s.skins.push('ivoire', 'sepulcre');
  assert.deepEqual(L.rollBossSkin(s, 'roios', () => 0.1), { kind: 'coins', rarity: 'epic', amount: 250, dupe: true });
  assert.equal(L.rollBossSkin(s, 'roios', () => 0.9), null); // 50 % : pas de skin
  const rare = L.rollItem(s, () => 0, L.LOOT_TABLES.boss);
  assert.ok(L.RARITY[rare.rarity].order >= 1); // butin de boss : rare minimum
});
t('niveaux : paliers crédités une seule fois', () => {
  const s = L.sanitize({});
  assert.equal(L.levelInfo(0).level, 1); assert.equal(L.levelInfo(L.xpNeed(1)).level, 2);
  L.addXp(s, 5000, Math.random);
  const lvl = L.levelInfo(s.xp).level;
  assert.equal(s.levelClaimed, lvl); assert.ok(s.skills.includes('magnet')); assert.ok(s.themes.includes('galaxy'));
  const coins = s.coins; L.addXp(s, 0, Math.random); assert.equal(s.coins, coins);
  s.skills.push('drone'); s.levelClaimed = 11; const c2 = s.coins; L.addXp(s, 100000, Math.random);
  assert.ok(s.coins > c2); // compétence déjà possédée → compensation
  assert.equal(L.levelInfo(1e9).level, L.MAX_LEVEL);
});
t('succès : crédités une fois', () => {
  const s = L.sanitize({ best: 12000 });
  const got = L.checkAchievements(s, Math.random);
  assert.ok(got.some(a => a.id === 'score10k')); assert.equal(L.checkAchievements(s, Math.random).length, 0);
});
t('boss : progression, rareté, difficulté plafonnée', () => {
  const s = L.sanitize({});
  assert.equal(L.pickBoss(s, Math.random).id, 'omega');
  s.stats.bosses = 5; const seen = new Set();
  for (let i = 0; i < 2000; i++) seen.add(L.pickBoss(s, Math.random).id);
  assert.ok(seen.has('eclipse') && !seen.has('neant'));
  assert.ok(L.bossScale(100, 50) <= 3 && L.bossScale(1, 1) > L.bossScale(0, 1));
});
t('vagues : budget croissant, boss toutes les 5 vagues', () => {
  const cost = w => L.waveList(w, L.mulberry(w)).reduce((a, k) => a + L.ENEMIES[k].cost, 0);
  assert.ok(cost(9) > cost(1)); assert.equal(L.waveList(5, Math.random).length, 0);
  assert.ok(L.waveList(1, L.mulberry(3)).every(k => L.ENEMIES[k].from <= 1 || k === 'goldbat'));
  assert.equal(L.miniBossFor(3), 'captain'); assert.equal(L.miniBossFor(4), null);
});
t('défis quotidiens reproductibles, classement limité', () => {
  assert.deepEqual(L.makeTasks('2026-11-26', 3), L.makeTasks('2026-11-26', 3));
  assert.notDeepEqual(L.makeTasks('2026-11-26', 3), L.makeTasks('2026-11-27', 3));
  const s = L.sanitize({});
  for (let i = 0; i < 15; i++) L.submitScore(s, 'run', { score: i * 10 });
  assert.equal(s.board.run.length, 10); assert.equal(s.board.run[0].score, 140);
  assert.equal(L.weekKey(new Date(2026, 0, 1)), '2026-S1');
});
t('équilibre : bonus bornés', () => {
  const s = L.sanitize({ upgrades: { cd: 5 }, items: ['i70', 'i22'], relics: ['i70', 'i22'], xp: 1e7 });
  for (const c of L.CHARACTERS) { const m = L.mods(s, c.id); assert.ok(m.cdMult >= 0.5 && m.hp <= 9 && m.dmg < 2); }
  assert.ok(L.ITEMS.length === 72 && L.ITEMS.filter(i => i.rarity === 'mythic').length === 3);
});

t('licences : chaque fichier livré est couvert par une licence commerciale vérifiée', () => {
  const fs = require('node:fs'), path = require('node:path'), files = [];
  const walk = d => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); fs.statSync(p).isDirectory() ? walk(p) : files.push(path.relative('assets', p).split(path.sep).join('/')); } };
  walk('assets');
  assert.ok(files.length > 0);
  for (const f of files) {
    const c = L.ASSET_CREDITS.find(a => f.startsWith(a.path));
    assert.ok(c && c.commercial && c.license, 'licence manquante pour ' + f);
  }
  const used = fs.readFileSync('js/engine.js', 'utf8').match(/'[a-z/-]+\.png'/g).map(s => s.slice(1, -1));
  for (const u of used) assert.ok(files.includes(u), 'image référencée absente : ' + u);
  assert.ok(L.CHARACTERS.filter(c => c.kind === 'sprite').every(c => ['striker', 'skel', 'bat'].includes(c.sprite)));
});

t('PWA : tout ce que le jeu charge est mis en cache hors ligne et existe', () => {
  const fs = require('node:fs');
  const sw = fs.readFileSync('sw.js', 'utf8'), html = fs.readFileSync('index.html', 'utf8'), eng = fs.readFileSync('js/engine.js', 'utf8');
  const cached = JSON.parse('[' + sw.match(/const FILES = \[([\s\S]*?)\];/)[1].replace(/'/g, '"').replace(/,\s*$/, '') + ']');
  for (const f of cached) if (f !== './') assert.ok(fs.existsSync(f), 'absent : ' + f);
  const fromHtml = [...html.matchAll(/(?:src|href)="((?:js|css|icons)\/[^"?]+|manifest\.webmanifest)/g)].map(m => m[1]).filter(f => !f.includes('splash-'));
  const fromEngine = eng.match(/'[a-z/-]+\.png'/g).map(x => 'assets/' + x.slice(1, -1));
  const manifest = JSON.parse(fs.readFileSync('manifest.webmanifest', 'utf8'));
  for (const f of fromHtml.concat(fromEngine, manifest.icons.map(i => i.src))) assert.ok(cached.includes(f), 'non mis en cache : ' + f);
  for (const m of html.matchAll(/apple-touch-startup-image[^>]*href="([^"]+)"/g)) assert.ok(fs.existsSync(m[1]), 'écran de lancement absent : ' + m[1]);
  assert.ok(/const VERSION = 'luma-rush-[\d.]+'/.test(sw));
  assert.equal(manifest.start_url, './'); assert.ok(manifest.icons.some(i => i.purpose === 'maskable'));
});
t('transfert de sauvegarde : aller-retour fidèle, données invalides refusées', () => {
  const s = L.sanitize({ coins: 4242, best: 12345, xp: 999, chars: ['luma', 'kael'], items: ['i7'], skinByChar: { kael: 'braise' }, skins: ['default', 'braise'] });
  for (const back of [L.decodeSave(L.encodeSave(s)), L.decodeSave(L.exportJson(s))]) {
    assert.equal(back.coins, 4242); assert.equal(back.best, 12345); assert.deepEqual(back.chars, ['luma', 'kael']); assert.equal(back.skinByChar.kael, 'braise');
  }
  for (const bad of ['', 'xx', '{"app":"autre","save":{}}', btoa('{"save":{}}')]) assert.throws(() => L.decodeSave(bad));
  const hacked = L.decodeSave(JSON.stringify({ app: 'luma-rush', save: { coins: -5, chars: ['inconnu'], items: ['zzz'] } }));
  assert.equal(hacked.coins, 0); assert.deepEqual(hacked.chars, ['luma']); assert.deepEqual(hacked.items, []);
});

const I = require('./js/input-core.js');
t('clavier : défauts valides, conflits détectés, jamais d’action sans touche', () => {
  const k = I.defaultKeys();
  assert.deepEqual(I.sanitizeKeys(k), k);
  for (const mode of ['run', 'battle']) for (const [a] of I.ACTIONS[mode]) assert.ok(k[mode][a].length >= 1);
  assert.equal(I.actionFor(k, 'run', 'Space'), 'jump'); assert.equal(I.actionFor(k, 'battle', 'KeyJ'), 'attack');
  // conflit : refusé sans force, déplacé avec force, l'original n'est pas modifié
  const c = I.bindKey(k, 'battle', 'attack', 0, 'Space');
  assert.equal(c.ok, false); assert.equal(c.reason, 'conflict'); assert.equal(c.conflict, 'jump');
  const f = I.bindKey(k, 'battle', 'attack', 0, 'Space', true);
  assert.ok(f.ok); assert.equal(f.keys.battle.attack[0], 'Space'); assert.ok(!f.keys.battle.jump.includes('Space')); assert.equal(k.battle.attack[0], 'KeyJ');
  // échange quand l'autre action n'avait qu'une touche
  const sw = I.bindKey(k, 'run', 'jump', 0, 'KeyP', true);
  assert.ok(sw.ok); assert.deepEqual(sw.keys.run.pause, ['Space']); assert.equal(sw.keys.run.jump[0], 'KeyP');
  // ajout impossible s'il viderait l'autre action
  assert.equal(I.bindKey(k, 'run', 'slide', 2, 'KeyP', true).reason, 'wouldEmpty');
  for (const bad of ['Escape', 'Enter', 'Tab', 'F5', 'MetaLeft', 'ControlRight', 'AltLeft', '']) assert.equal(I.bindKey(k, 'run', 'jump', 0, bad).reason, 'reserved', bad);
  assert.equal(I.bindKey(k, 'run', 'jump', 1, 'Space').reason, 'same');
  const one = I.removeKey(k, 'run', 'pause', 0); assert.equal(one.reason, 'wouldEmpty');
});
t('clavier : RUN et BATTLE indépendants, sauvegardes corrompues réparées par mode', () => {
  const r = I.bindKey(I.defaultKeys(), 'run', 'jump', 0, 'KeyJ');
  assert.ok(r.ok); assert.equal(r.keys.battle.attack[0], 'KeyJ'); assert.equal(r.keys.battle.jump[0], 'Space');
  const broken = I.defaultKeys(); broken.run.jump = []; broken.battle.attack = ['KeyU'];
  const fixed = I.sanitizeKeys(broken);
  assert.deepEqual(fixed.run, I.defaultKeys().run); assert.deepEqual(fixed.battle.attack, ['KeyU']);
  const dup = I.defaultKeys(); dup.battle.dash = ['Space'];
  assert.deepEqual(I.sanitizeKeys(dup).battle, I.defaultKeys().battle);
  assert.equal(I.keyLabel('KeyW', {}, true), 'Z'); assert.equal(I.keyLabel('KeyW', {}, false), 'W');
  assert.equal(I.keyLabel('KeyW', { KeyW: 'Ç' }, true), 'Ç'); assert.equal(I.keyLabel('Space'), 'Espace');
});
t('RUN tactile : toucher = saut, maintien = glissade, pas de double commande', () => {
  const log = [], timers = new Map(); let id = 0;
  const g = I.makeRunGesture({ tap: () => log.push('tap'), slideStart: () => log.push('start'), slideEnd: () => log.push('end'),
    setTimer: f => { timers.set(++id, f); return id; }, clearTimer: x => timers.delete(x) });
  const fire = () => { const l = [...timers.entries()]; timers.clear(); l.forEach(([, f]) => f()); };
  g.down(1); g.up(1); assert.deepEqual(log.splice(0), ['tap']);                         // toucher bref
  g.down(1); g.down(1); fire(); assert.deepEqual(log.splice(0), ['start']);              // maintien (événement répété ignoré)
  g.up(1); assert.deepEqual(log.splice(0), ['end']);                                      // relâcher : pas de saut en plus
  g.down(1); g.cancel(1); fire(); assert.deepEqual(log.splice(0), []);                    // geste annulé par le système
  g.down(1); fire(); g.down(2); g.up(2); assert.deepEqual(log.splice(0), ['start', 'tap']); // 2e doigt bref pendant la glissade
  g.down(3); fire(); g.up(3); assert.deepEqual(log.splice(0), []);                        // 2e doigt maintenu : ignoré
  g.reset(); assert.deepEqual(log.splice(0), ['end']);
});
const SCREENS_TEST = [[568, 320], [667, 375], [740, 360], [812, 375], [844, 390], [896, 414], [932, 430], [1024, 768], [1366, 1024],
  [667, 331], [812, 325], [844, 340], [852, 345], [932, 380], [956, 440], // paysage dans Safari (barre d'outils visible) et grands iPhone
  [320, 568], [360, 740], [375, 667], [390, 844], [414, 896], [430, 932], [768, 1024]];
const NOTCH = { landscape: { t: 0, r: 59, b: 21, l: 59 }, portrait: { t: 59, r: 0, b: 34, l: 0 } };
t('RUN et BATTLE tactiles : aucune commande hors zone sûre ni superposée, toujours sous l’arène', () => {
  for (const [w, h] of SCREENS_TEST) for (const notch of [false, true]) {
    const o = I.orientationOf(w, h);
    if (notch && Math.max(w, h) < 800) continue; // les petits iPhone n'ont pas d'encoche
    const safe = notch ? NOTCH[o] : { t: 0, r: 0, b: 0, l: 0 };
    for (const mode of ['battle', 'run']) {
    const lay = I.resolveLayout(null, w, h, safe, mode), tag = `${mode} ${w}x${h}${notch ? ' encoche' : ''}`;
    assert.deepEqual(I.overlaps(lay), [], 'chevauchement ' + tag);
    const m = I.viewMetrics(w, h, I.reservePx(w, h, safe, mode)), ground = m.GY * m.S;
    for (const [id, p] of Object.entries(lay)) {
      assert.ok(p.d >= I.MIN_TARGET, `${tag} ${id} trop petit`);
      assert.ok(p.x - p.d / 2 >= safe.l && p.x + p.d / 2 <= w - safe.r && p.y - p.d / 2 >= safe.t && p.y + p.d / 2 <= h - safe.b, `${tag} ${id} hors zone sûre`);
      assert.ok(p.y - p.d / 2 >= ground, `${tag} ${id} empiète sur l’arène (${Math.round(p.y - p.d / 2)} < ${Math.round(ground)})`);
    }
    if (mode === 'run') {
      assert.ok(lay.runJump.d >= 72 && lay.runSlide.d >= 72, tag + ' boutons trop petits');
      assert.ok(lay.runSlide.x < w / 2 && lay.runJump.x > w / 2 && lay.runJump.x - lay.runSlide.x - (lay.runJump.d + lay.runSlide.d) / 2 >= 90, tag + ' boutons trop proches');
      // Le double saut (252 + 44 de haut) reste entièrement visible au-dessus du sol, hors très petites fenêtres.
      if (h >= 330 || o === 'portrait') assert.ok(m.GY >= 296, `${tag} double saut coupé (${Math.round(m.GY)})`);
    }
    }
  }
});
t('BATTLE tactile : préférences bornées et appliquées par orientation', () => {
  const saved = I.sanitizeTouch({ landscape: { attack: { x: 5, y: -3, s: 9, o: 0 }, inconnu: { x: 0 }, jump: 'x' }, portrait: { stick: { x: 0.5, y: 0.8 } } });
  assert.deepEqual(saved.landscape.attack, { x: 1, y: 0, s: 1.5, o: 0.25 }); assert.equal(saved.landscape.inconnu, undefined); assert.equal(saved.landscape.jump, undefined);
  const land = I.resolveLayout(saved, 844, 390), a = land.attack;
  assert.ok(a.x + a.d / 2 <= 844 && a.y - a.d / 2 >= 0 && a.o === 0.25);
  const port = I.resolveLayout(saved, 390, 844);
  assert.equal(Math.round(port.stick.x), 195); assert.deepEqual(port.attack, I.resolveLayout(null, 390, 844).attack);
  const v = I.stickVector(3, 0, 60); assert.deepEqual(v, { x: 0, y: 0, mag: 0 });
  const full = I.stickVector(60, -60, 60); assert.ok(Math.abs(Math.hypot(full.x, full.y) - 1) < 1e-9 && full.x > 0 && full.y < 0);
  assert.ok(I.stickVector(25, 0, 60).x > 0 && I.stickVector(25, 0, 60).x < 0.6);
});
t('RUN : migration 2.8 vers les deux boutons sans perdre les réglages ni la progression', () => {
  const from28 = L.sanitize({ v: 2, coins: 12867, best: 170861, runTouch: 'tap', touch: { landscape: { attack: { s: 1.2 } } } });
  assert.equal(from28.runControls, 'buttons'); assert.equal(from28.coins, 12867); assert.equal(from28.best, 170861); assert.deepEqual(from28.touch.landscape.attack, { s: 1.2 }); assert.equal('runTouch' in from28, false);
  assert.equal(L.sanitize({ runTouch: 'zones' }).runControls, 'zones'); assert.equal(L.sanitize({ runControls: 'tap' }).runControls, 'tap');
  const saved = L.sanitize({ touch: { portrait: { runJump: { x: 0.8, y: 0.9, s: 1.3, o: 0.5 } } } });
  const lay = I.resolveLayout(saved.touch, 390, 844, undefined, 'run');
  assert.equal(lay.runJump.o, 0.5); assert.ok(lay.runJump.d > lay.runSlide.d);
});
t('IA des boss : jamais deux fois la même attaque, toutes accessibles', () => {
  let last = -1; const seen = new Set(), rng = L.mulberry(7);
  for (let i = 0; i < 500; i++) { const k = I.pickAttack(4, last, [1, 3, 0.5, 1], rng); assert.notEqual(k, last); assert.ok(k >= 0 && k < 4); seen.add(k); last = k; }
  assert.equal(seen.size, 4); assert.equal(I.pickAttack(1, 0, [1], rng), 0);
  assert.ok(L.bossScale(50, 50) <= 1.8 && L.bossAggression(50, 50) <= 1.6 && L.bossAggression(3, 1) > L.bossAggression(0, 1));
});
t('profil : pseudo validé, photo limitée aux personnages disponibles, migration sans perte', () => {
  for (const ok of ['Lulu', 'Zoé_92', 'L’Éclair', '  Max   Rush ']) assert.ok(L.cleanName(ok), ok);
  for (const bad of ['ab', 'a'.repeat(17), '<script>', 'x@y.fr', '', null, 42]) assert.equal(L.cleanName(bad), null, String(bad));
  const old = L.sanitize({ v: 2, coins: 171, best: 390, chars: ['luma'] }); // sauvegarde 2.7 : champs absents
  assert.equal(old.coins, 171); assert.equal(old.best, 390); assert.deepEqual(old.profile, { name: 'Coursier', avatar: 'luma' });
  assert.deepEqual(old.keys, I.defaultKeys()); assert.equal(old.runControls, 'buttons'); assert.equal(old.opts.sfxVol, 0.8);
  assert.equal(L.sanitize({ profile: { name: 'Nia', avatar: 'nova' } }).profile.avatar, 'nova'); // personnage non secret : autorisé
  assert.equal(L.sanitize({ profile: { avatar: 'spectre' } }).profile.avatar, 'luma');            // secret non débloqué : refusé
  assert.equal(L.sanitize({ chars: ['luma', 'spectre'], profile: { avatar: 'spectre' } }).profile.avatar, 'spectre');
  assert.equal(L.sanitize({ profile: { avatar: 'data:image/png' } }).profile.avatar, 'luma');
  assert.deepEqual(L.sanitize({ keyLabels: { KeyW: 'Z', 'x"y': 'a', KeyA: 'trop long' } }).keyLabels, { KeyW: 'Z' });
});
t('préférences conservées par l’export / import de sauvegarde', () => {
  const s = L.sanitize({ profile: { name: 'Lulu', avatar: 'striker' }, touch: { landscape: { attack: { x: 0.9, y: 0.9, s: 1.2, o: 0.5 } } } });
  s.keys = I.bindKey(s.keys, 'battle', 'attack', 0, 'KeyU').keys; s.opts.quality = 'low'; s.runControls = 'zones';
  const b = L.decodeSave(L.encodeSave(s));
  assert.deepEqual(b.profile, s.profile); assert.deepEqual(b.keys, s.keys); assert.deepEqual(b.touch, s.touch); assert.equal(b.opts.quality, 'low'); assert.equal(b.runControls, 'zones');
});
t('orientation des sprites : les planches de profil tournées à gauche sont déclarées comme telles', () => {
  const eng = require('node:fs').readFileSync('js/engine.js', 'utf8');
  for (const [id, left] of [['striker', false], ['skel', true], ['bat', true]]) assert.ok(new RegExp(id + ": \\{[^}]*faceLeft: " + left).test(eng), id);
});

t('PWA : le vrai service worker installe, remplace l’ancien cache et démarre hors ligne', async () => {
  const fs = require('node:fs'), vm = require('node:vm');
  const stores = new Map([['luma-rush-2.7', new Map([['http://x/vieux', 'v']])], ['autre-site', new Map()]]), handlers = {};
  const key = r => new URL(typeof r === 'string' ? r : r.url, 'http://x/').href.split('?')[0];
  const open = name => { if (!stores.has(name)) stores.set(name, new Map()); const m = stores.get(name); return {
    match: async r => m.get(key(r)),
    addAll: async list => { for (const r of list) { assert.equal(r.cache, 'reload', 'installation sans le cache du navigateur : ' + r.url); const f = r.url, file = f === './' ? 'index.html' : f; assert.ok(fs.existsSync(file), file); m.set(key(f), 'cache:' + file); } }, put: async (r, v) => m.set(key(r), v) }; };
  const caches = { open: async x => open(x), keys: async () => [...stores.keys()], delete: async x => stores.delete(x),
    match: async r => { for (const m of stores.values()) if (m.has(key(r))) return m.get(key(r)); return undefined; } };
  const self = { addEventListener: (ev, f) => { handlers[ev] = f; }, skipWaiting: async () => {}, clients: { claim: async () => {}, matchAll: async () => [{ url: 'http://x/', navigate: u => { reloaded.push(u); return new Promise(() => {}); } }] }, location: { origin: 'http://x' } };
  const reloaded = [];
  vm.runInNewContext(fs.readFileSync('sw.js', 'utf8'), { self, caches, URL, Request: function (url, o) { return { url, cache: o && o.cache }; }, Response: { error: () => 'erreur' }, fetch: async () => { throw new Error('hors ligne'); } });
  const wait = ev => new Promise((res, rej) => handlers[ev]({ waitUntil: p => p.then(res, rej) }));
  await wait('install');
  // L'activation ne doit pas attendre le rechargement des pages (qui attend lui-même l'activation : tout se figeait).
  await Promise.race([wait('activate'), new Promise((ok, ko) => setTimeout(() => ko(new Error('activation bloquée par le rechargement des pages')), 2000))]);
  assert.deepEqual([...stores.keys()].sort(), ['autre-site', 'luma-rush-' + L.VERSION.replace(/\.0$/, '')]);
  assert.deepEqual(reloaded, ['http://x/'], 'page 2.7 à 3.3 (sans bouton de mise à jour) rechargée une fois, sur la nouvelle version');
  const ask = (path, mode = 'no-cors') => new Promise(res => handlers.fetch({ request: { method: 'GET', url: 'http://x/' + path, mode }, respondWith: p => res(p) }));
  assert.equal(await ask('js/controls.js?v=2.8'), 'cache:js/controls.js');
  assert.equal(await ask('', 'navigate'), 'cache:index.html');
  assert.equal(await ask('page-inconnue', 'navigate'), 'cache:index.html');
  const html = fs.readFileSync('index.html', 'utf8');
  for (const m of html.matchAll(/<script src="([^"]+)"/g)) assert.ok((await ask(m[1])).startsWith('cache:'), 'hors ligne : ' + m[1]);
});

t('Pack 7 vies : prix, achat atomique, réserve limitée, 3 vies au plus par partie', () => {
  const s = L.freshSave();
  assert.equal(s.lives, 0);
  s.coins = 699; assert.deepEqual([L.buy(s, 'lifepack').ok, s.coins, s.lives], [false, 699, 0]);
  s.coins = 2200; assert.ok(L.buy(s, 'lifepack').ok); assert.deepEqual([s.coins, s.lives], [1500, 7]);
  assert.ok(L.buy(s, 'lifepack').ok); assert.deepEqual([s.coins, s.lives], [800, 14]);
  const r = L.buy(s, 'lifepack'); assert.deepEqual([r.ok, r.reason, s.coins, s.lives], [false, 'Réserve de vies pleine', 800, 14]);
  let used = 0; while (L.useLife(s, used)) used++;
  assert.deepEqual([used, s.lives], [3, 11]);
  s.lives = 1; assert.ok(L.useLife(s, 0)); assert.ok(!L.useLife(s, 1)); assert.equal(s.lives, 0);
});
t('sauvegarde 3.3 : ancienne sauvegarde intacte, vies conservées, valeurs trafiquées bornées', () => {
  const old = L.freshSave(); delete old.lives; delete old.easy; Object.assign(old, { coins: 321, best: 9000, bestWave: 4 });
  const s = L.sanitize(JSON.parse(JSON.stringify(old)));
  assert.deepEqual([s.coins, s.best, s.bestWave, s.lives, s.easy.best], [321, 9000, 4, 0, 0]);
  s.lives = 9; s.easy = { best: 50, bestDist: 4, board: [{ score: 50, dist: 4 }] };
  const back = L.decodeSave(L.encodeSave(s)); assert.deepEqual([back.lives, back.easy.best, back.easy.board.length], [9, 50, 1]);
  for (const [bad, good] of [[9999, 14], [-3, 0], ['x', 0], [6.9, 6]]) assert.equal(L.sanitize({ lives: bad }).lives, good);
  assert.deepEqual(L.sanitize({ easy: 'x' }).easy, { best: 0, bestDist: 0, board: [] });
});
t('fin de partie EASY : records à part, aucun effet sur RUN, BATTLE, missions et succès ; vies conservées au redémarrage', () => {
  const fs = require('node:fs'), vm = require('node:vm'), disk = new Map();
  const boot = () => {
    const LR = { D: L, UI: { toast() {} }, E: { sfx() {} } };
    vm.runInNewContext(fs.readFileSync('js/progress.js', 'utf8'), { window: { LR }, performance: { now: () => 1000 }, localStorage: { getItem: k => disk.get(k) ?? null, setItem: (k, v) => disk.set(k, v), removeItem: k => disk.delete(k) } });
    return LR.P;
  };
  let P = boot(); const s = P.save; Object.assign(s, { coins: 1000, best: 777, bestDist: 66, bestWave: 3, lives: 0 });
  assert.ok(L.buy(s, 'lifepack').ok); P.persist();
  assert.equal(boot().save.lives, 7, 'achat conservé après fermeture');
  P = boot(); const v = P.save;
  const snap = () => JSON.stringify([v.best, v.bestDist, v.bestWave, v.board, v.completed, v.missions, v.daily, v.weekly, v.ach, Object.assign({}, v.stats, { coinsEarned: 0 }), v.flags, v.bosses]); // coinsEarned : les récompenses de niveau restent comptées
  P.startGame('run', true); const before = snap();
  assert.ok(L.useLife(v, 0)); P.persist();
  assert.equal(boot().save.lives, 6, 'une vie consommée reste consommée après redémarrage');
  for (const [k, n] of [['dist', 99999], ['coins', 500], ['near', 50], ['jumps', 80], ['skillsUsed', 9]]) P.stat(k, n, k === 'dist');
  const out = P.endGame({ mode: 'run', easy: true, score: 123456, dist: 5000, coins: 101, near: 50, bosses: 0 }, { coins: 1, xp: 1 });
  assert.equal(snap(), before);
  // 300 après l'achat + 101 éclats comptés à moitié ; le reste vient des récompenses de niveau, comptées à part dans coinsEarned.
  assert.deepEqual([out.coins, v.coins - v.stats.coinsEarned, v.easy.best, v.easy.bestDist, v.easy.board.length, out.missions.length], [50, 350, 123456, 5000, 1, 0]);
  P.startGame('run'); P.endGame({ mode: 'run', score: 500, dist: 40, coins: 10, near: 0, bosses: 0 }, { coins: 1, xp: 1 });
  assert.deepEqual([v.best, v.board.run.length, v.stats.runs, v.easy.board.length], [777, 1, 1, 1], 'le Run normal fonctionne comme avant');
});
t('EASY plus doux sans casser les obstacles : jamais plus rapide, ni plus lent que le départ', () => {
  assert.ok(L.EASY.gap > 1 && L.EASY.gap <= 1.3 && L.EASY.ramp < 1 && L.EASY.gains < 1);
  for (let d = 0; d <= 2e6; d += 5000) { const e = L.speedAt(d * L.EASY.ramp); assert.ok(e <= L.speedAt(d) && e >= L.SPEED_BASE); }
});

const Net = require('./js/online.js');
t('classement en ligne : clés secrètes refusées, session conservée hors ligne, scores en attente renvoyés', async () => {
  const jwt = role => 'x.' + Buffer.from(JSON.stringify({ role })).toString('base64url') + '.y';
  assert.ok(Net.isPublicKey('sb_publishable_abcdefghijklmnop') && Net.isPublicKey(jwt('anon')));
  for (const bad of ['', 'sb_secret_abcdefghijklmnop', jwt('service_role'), 'nimporte']) assert.ok(!Net.isPublicKey(bad), bad);
  const fs = require('node:fs'), vm = require('node:vm'), ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync('js/config.js', 'utf8'), ctx);
  const cfg = ctx.window.LR.CONFIG;
  assert.ok(cfg.supabaseKey === '' || Net.isPublicKey(cfg.supabaseKey), 'js/config.js : seule une clé publique est autorisée');

  const data = new Map(), store = { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v), removeItem: k => data.delete(k) };
  let online = true, refused = false, refreshes = 0, signups = 0; const sent = [];
  const reply = (status, body) => ({ ok: status < 300, status, text: async () => JSON.stringify(body) });
  const fake = async (url, o) => {
    if (!online) throw new Error('coupé');
    const body = JSON.parse(o.body);
    if (url.includes('/signup')) { signups++; return reply(200, { access_token: 'a1', refresh_token: 'r1', expires_in: 3600 }); }
    if (url.includes('grant_type=refresh_token')) { refreshes++; return refused ? reply(400, { error_code: 'refresh_token_not_found' }) : reply(200, { access_token: 'a2', refresh_token: 'r2', expires_in: 3600 }); }
    assert.ok(o.headers.Authorization.startsWith('Bearer a'));
    if (url.endsWith('lr_submit_score')) { if (body.p_ticket === 'vieux') return reply(400, { message: 'ticket_deja_utilise' }); sent.push(body.p_ticket); return reply(200, { best: true }); }
    return reply(200, []);
  };
  const c = Net.makeClient({ supabaseUrl: 'https://x.supabase.co', supabaseKey: jwt('anon') }, fake, store);
  assert.ok(c.configured && !Net.makeClient({ supabaseUrl: 'https://x.supabase.co', supabaseKey: jwt('service_role') }, fake, store).configured);
  assert.ok(!Net.makeClient({ supabaseUrl: 'http://exemple.com', supabaseKey: jwt('anon') }, fake, store).configured);
  await Promise.all([c.rpc('lr_my_groups'), c.rpc('lr_my_groups')]);
  assert.equal(signups, 1);
  const expire = () => { const s = JSON.parse(data.get('luma-online-session')); s.expires_at = 0; data.set('luma-online-session', JSON.stringify(s)); };
  expire(); await Promise.all([c.rpc('lr_my_groups'), c.rpc('lr_my_groups')]);
  assert.equal(refreshes, 1);
  online = false; expire(); c.queue({ p_ticket: 'bon' });
  assert.deepEqual(await c.flush(), []); assert.ok(c.session() && c.waiting() === 1);
  await assert.rejects(c.rpc('lr_my_groups'), { code: 'reseau' });
  online = true; c.queue({ p_ticket: 'vieux' });
  assert.deepEqual(await c.flush(), [{ best: true }, { error: 'ticket_deja_utilise' }]);
  assert.deepEqual(sent, ['bon']); assert.equal(c.waiting(), 0);
  refused = true; expire();
  await assert.rejects(c.rpc('lr_my_groups'), { code: 'session_perdue' }); assert.equal(c.session(), null);
});

t('BATTLE entre amis : tri par vague puis score, joueurs sans score, RUN séparé, nouveautés signalées', () => {
  const rows = [
    { id: 'a', name: 'Ana', me: true, run: { score: 999999, dist: 9 }, battle: { score: 500, wave: 3, kills: 4 } },
    { id: 'b', name: 'Bo', run: null, battle: { score: 100, wave: 5, kills: 2 } },
    { id: 'c', name: 'Cy', run: { score: 5, dist: 1 }, battle: null },
    { id: 'd', name: 'Dee', run: null, battle: { score: 500, wave: 3, kills: 9 } },
  ];
  assert.deepEqual(Net.rank(rows, 'battle').map(r => [r.id, r.place]), [['b', 1], ['a', 2], ['d', 2], ['c', null]]);
  assert.deepEqual(Net.rank(rows, 'run').map(r => [r.id, r.place]), [['a', 1], ['c', 2], ['b', null], ['d', null]]);
  const seen = new Map(), copy = () => JSON.parse(JSON.stringify(rows));
  assert.deepEqual(Net.news(seen, copy(), 'battle'), [], 'première lecture : rien de nouveau');
  assert.deepEqual(Net.news(seen, copy(), 'battle'), []);
  const next = copy(); next[2].battle = { score: 10, wave: 1, kills: 0 }; next[0].battle.wave = 9; next[1].run = { score: 1, dist: 1 };
  next.push({ id: 'e', name: 'Eli', battle: { score: 1, wave: 1, kills: 0 } });
  assert.deepEqual(Net.news(seen, next, 'battle'), ['c'], 'ni soi-même, ni un score RUN, ni un nouvel arrivant');
});

Promise.all(pending).then(() => console.log(`✓ Luma Rush : ${n} groupes de tests passent`), e => { console.error(e); process.exit(1); });
