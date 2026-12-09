// Luma Rush — banc d'équilibrage reproductible : un robot joue dans le VRAI moteur du BATTLE (Forêt comprise),
// (Forêt et Caldeira comprises), avec un hasard à graine fixe. Mêmes graines = mêmes résultats. Aucune valeur du jeu n'est modifiée ici.
// Lancer : node tools/equilibrage.js [--vagues 1-12] [--graines 3] [--json fichier]
'use strict';
const path = require('node:path'), fs = require('node:fs');
const T = p => path.join(__dirname, '..', p);
const { L, absorb, load } = require(T('tests/helpers.js'));
const Maps = require(T('js/maps.js')), Camera = require(T('js/camera.js')), Status = require(T('js/status.js')), Pixel = require(T('js/pixel.js')), I = require(T('js/input-core.js'));
const Bd = require(T('js/build.js'));
const DT = 1 / 60, BASE_ENEMIES = Object.keys(L.ENEMIES), BASE_MINIS = Object.keys(L.MINIBOSSES);

function game(charId, weaponId, seed) {
  for (const k of Object.keys(L.ENEMIES)) if (!BASE_ENEMIES.includes(k)) delete L.ENEMIES[k];
  for (const k of Object.keys(L.MINIBOSSES)) if (!BASE_MINIS.includes(k)) delete L.MINIBOSSES[k];
  const VW = 640, GY = 748;
  const E = absorb({ W: VW, H: GY, VW, VH: GY + 200, GY, safeL: 0, safeR: 0, rand: (a, b) => a + (b - a) * rnd(), clamp: (v, a, b) => Math.min(b, Math.max(a, v)), parts: [], music: {} });
  let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const math = Object.create(Math); math.random = rnd;
  const save = L.freshSave(); save.weapon = weaponId;
  const mods = L.mods(save, charId, [], weaponId), boost = L.newBoost();
  // Seconde chance : seulement l'atout gratuit d'Ossian (le robot n'équipe pas la compétence).
  let used = false;
  const G = absorb({ mods, boost, slots: [], charId, trySecond: () => (mods.freeSecond && !used ? (used = true) : false), second: 0 });
  const LR = { D: L, E, I, Build: Bd, Maps, Camera, Status, Pixel, ForetArt: absorb({ S: 1.6 }), VolcanArt: absorb({ S: 1.6 }), GlaceArt: absorb({ S: 1.6 }), CorrompuArt: absorb({ S: 1.6 }), NeantArt: absorb({ S: 1.6 }), ManoirArt: absorb({ S: 1.6 }), EnferArt: absorb({ S: 1.6 }), AbyssesArt: absorb({ S: 1.6 }), MauditeArt: absorb({ S: 1.6 }), CieuxArt: absorb({ S: 1.6 }), OublieeArt: absorb({ S: 1.6 }), P: absorb({ save, game: { id: 'sim', stats: {} }, level: () => ({ level: 1 }) }), UI: absorb(), G };
  for (const f of ['js/bosses.js', 'js/extreme.js', 'js/worlds.js', 'js/worlds/foret.js', 'js/worlds/volcan.js', 'js/worlds/glace.js', 'js/worlds/manoir.js', 'js/worlds/corrompu.js', 'js/worlds/neant.js', 'js/worlds/enfer.js', 'js/worlds/abysses.js', 'js/worlds/maudite.js', 'js/worlds/cieux.js', 'js/worlds/oubliee.js', 'js/battle.js']) load(f, LR, { Math: math });
  const Bt = LR.Battle; Bt.start();
  return { Bt, W: Bt.get(), PL: Bt.player(), G, rnd };
}

// Robot identique pour tous : vise la menace la plus proche, garde ses distances (à distance) ou colle (mêlée),
// saute vers les volants, esquive un contact imminent, tient l'attaque (le canon à charge est relâché à pleine charge).
function pilot(g, melee, state) {
  const { Bt, W, PL } = g;
  const foes = W.enemies.filter(e => !e.dead && e.type !== 'goldbat' && !(e.portal && e.born > 0));
  let tx = null, fly = false, ta = 0;
  if (W.boss && W.boss.state === 'fight') { tx = W.boss.x; ta = 40; }
  for (const e of foes) if (tx === null || Math.abs(e.x - PL.x) < Math.abs(tx - PL.x)) { tx = e.x; fly = !!e.def.fly; ta = e.alt; }
  if (tx === null) { Bt.setStick(0, 0); Bt.releaseAttack(); return; }
  const dx = tx - PL.x, far = Math.abs(dx);
  const above = melee && !fly && PL.alt - ta > 40; // perché au-dessus d'une cible au sol : il descend
  // Distance de tir : 300 px, moins pour les armes de courte portée (le disque revient à ~270 px, la dispersion s'élargit).
  const w = W.weapon, range = melee ? 36 : w.boomer ? w.speed * w.boomer * 0.8 : w.pellets ? 170 : 300;
  const x = above ? Math.sign(dx) || 1 : far > range ? Math.sign(dx) : 0;
  if (above && PL.plat && !state.down) { Bt.pressDown(); state.down = true; } // traverse une plateforme ; sur un bloc, il marche jusqu'au bord else if (!above && state.down) { Bt.releaseDown(); state.down = false; }
  Bt.setStick(x, 0);
  if (!x && dx) PL.facing = Math.sign(dx); // à l'arrêt, le joueur se tourne vers sa cible
  // Bloqué par un obstacle (souche, bloc) : il saute, comme un joueur.
  state.stuckT = x && Math.abs(PL.vx) < 20 && PL.onGround ? (state.stuckT || 0) + DT : 0;
  if (((fly && ta > 70 && far < 160) || state.stuckT > 0.25) && PL.onGround) { Bt.pressJump(); state.jumpT = 0.3; state.stuckT = 0; }
  if (state.jumpT > 0 && (state.jumpT -= DT) <= 0) Bt.releaseJump();
  if (foes.some(e => Math.abs(e.x - PL.x) < 34 && Math.abs(e.alt - PL.alt) < 40) && PL.dashCd <= 0) Bt.dash();
  if (W.weapon.charge && !melee) { if (PL.chg >= 1) Bt.releaseAttack(); else Bt.pressAttack(); }
  else Bt.pressAttack();
}

// Une partie de la vague a à la vague b. Les bonus entre vagues suivent les conseils du jeu (premier conseillé).
function play(charId, weaponId, seed, a, b) {
  const g = game(charId, weaponId, seed), { Bt, W, PL } = g, melee = g.G.mods.ch.attack === 'melee', state = { jumpT: 0 };
  Object.assign(W, { wave: a - 1, phase: 'intro', phaseT: 0 });
  // Départ en cours de partie : les bonus qu'un joueur aurait choisis avant (mêmes règles, même hasard).
  for (let k = 1; k < a; k++) { const offer = L.offerBoosts({ boost: g.G.boost, hp: PL.hp, maxHp: PL.maxHp, baseHp: g.G.mods.hp }, g.rnd); Bt.pickBoost(Bd.recommend(Bt.buildState(), offer)[0].id); }
  // Un joueur arrivé à cette vague a déjà battu un boss toutes les 5 vagues : les boss suivants sont plus résistants.
  Object.assign(W, { wave: a - 1, phase: 'intro', phaseT: 0, bossCount: Math.floor((a - 1) / 5) });
  const waves = [];
  let cur = null, t = 0;
  const LIMIT = 240; // une vague qui dure plus de 4 minutes est notée comme non finie
  while (W.wave <= b && t < (b - a + 1) * LIMIT) {
    if (!cur || cur.wave !== W.wave) { if (cur) waves.push(cur); cur = { wave: W.wave, t: 0, lost: 0, deaths: 0, boss: W.wave % 5 === 0 }; }
    if (Bt.needsBoost()) {
      if (W.wave >= b) break;
      Bt.pickBoost(Bd.recommend(Bt.buildState(), Bt.offerBoosts(), Bt.log())[0].id); continue;
    }
    const hp0 = PL.hp;
    pilot(g, melee, state); Bt.update(DT); t += DT;
    if (W.phase !== 'break' && W.phase !== 'intro') cur.t += DT;
    if (PL.hp < hp0) cur.lost += hp0 - Math.max(0, PL.hp);
    if (PL.dead) { cur.deaths++; Object.assign(PL, { dead: false, hp: PL.maxHp, inv: 2, deadT: 0 }); } // on mesure : la partie continue
    if (cur.t > LIMIT) { cur.unfinished = true; break; }
  }
  if (cur && !waves.includes(cur)) waves.push(cur);
  const log = Bt.log(), all = log.waves.concat([log.cur]);
  return { waves: waves.filter(w => w.wave >= a && w.wave <= b), killT: all.reduce((x, w) => x + w.killT, 0) / Math.max(1, all.reduce((x, w) => x + w.kills, 0)) };
}

function measure(charId, weaponId, seeds, a, b) {
  const runs = seeds.map(sd => play(charId, weaponId, sd, a, b));
  const sum = (f, filt = () => true) => runs.reduce((x, r) => x + r.waves.filter(filt).reduce((y, w) => y + f(w), 0), 0) / runs.length;
  const n = w => !w.boss;
  return {
    char: charId, weapon: weaponId,
    clear: +(sum(w => w.t, n) / Math.max(1, runs[0].waves.filter(n).length)).toFixed(1), // durée moyenne d'une vague sans boss
    boss: +(sum(w => w.t, w => w.boss) / Math.max(1, runs[0].waves.filter(w => w.boss).length)).toFixed(1),
    lost: +(sum(w => w.lost) / Math.max(1, runs[0].waves.length)).toFixed(2), // PV perdus par vague
    deaths: +sum(w => w.deaths).toFixed(2),
    killT: +(runs.reduce((x, r) => x + r.killT, 0) / runs.length).toFixed(2),
    unfinished: runs.some(r => r.waves.some(w => w.unfinished)),
  };
}

if (require.main === module) {
  const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
  const [a, b] = (arg('--vagues') || '1-10').split('-').map(Number), seeds = Array.from({ length: +(arg('--graines') || 3) }, (_, i) => 101 + i * 7919);
  const only = arg('--seulement');
  const rows = [];
  const ranged = L.CHARACTERS.filter(c => c.attack === 'ranged').map(c => c.id), melee = L.CHARACTERS.filter(c => c.attack === 'melee').map(c => c.id);
  const jobs = only === 'armes' ? L.WEAPONS.map(w => ['luma', w.id]) : only === 'persos' ? ranged.map(c => [c, 'blaster']).concat(melee.map(c => [c, 'blaster']))
    : ranged.map(c => [c, 'blaster']).concat(melee.map(c => [c, 'blaster']), L.WEAPONS.filter(w => w.id !== 'blaster').map(w => ['luma', w.id]));
  const t0 = Date.now();
  for (const [c, w] of jobs) { const r = measure(c, w, seeds, a, b); rows.push(r); console.log([r.char.padEnd(9), r.weapon.padEnd(9), 'vague', String(r.clear).padStart(5) + ' s', 'boss', String(r.boss).padStart(5) + ' s', 'PV/vague', String(r.lost).padStart(5), 'morts', String(r.deaths).padStart(4), 'élim.', r.killT + ' s', r.unfinished ? 'NON FINI' : ''].join('  ')); }
  console.log(`vagues ${a}-${b}, graines ${seeds.join(', ')}, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  if (arg('--json')) fs.writeFileSync(arg('--json'), JSON.stringify({ vagues: [a, b], graines: seeds, rows }, null, 1));
}
module.exports = { play, measure };
