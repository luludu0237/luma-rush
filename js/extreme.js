/* Luma Rush 4.8 — LE ROI DU NÉANT (vague 100) et les 25 boss du mode EXTRÊME (vagues 102 à 150).
   Construits sur le moteur commun (js/bosses.js) : attaques annoncées (anneau + triangle), dangers rouges ou violets,
   zones au sol annoncées, aspirations. Chaque boss a sa silhouette, son kit d'attaques et une mécanique propre.
   Tout l'état est fait de données simples (aucune fonction dans le boss ni dans les dangers) : la coop le recopie tel quel. */
'use strict';
(function (LR) {
  const D = LR.D, E = LR.E, B = LR.B, XD = LR.XD || D.XD;
  const { rand, rgba, glowAt } = E;
  const X = (LR.X = {});
  const DANGER = B.DANGER, VOID = B.DANGER2, TAU = Math.PI * 2;
  const span = () => Math.max(E.VW, B.span || 0);
  const clampX = x => Math.max(50, Math.min(span() - 50, x));
  const later = B.later;
  const sfx = k => LR.E.sfx(k);

  // ───────────── Attaques communes (paramétrées par la couleur et la phase du boss) ─────────────
  const K = {
    volley(b, c) { const n = 3 + b.phase; for (let i = 0; i < n; i++) later(b, i * 0.2, () => { sfx('bossShot'); const dx = c.px - b.x, da = c.pa - B.center(b).a, d = Math.hypot(dx, da) || 1, s = (i - (n - 1) / 2) * 0.12, sp = 400 + 40 * b.phase; B.orb(b.x, B.center(b).a, (dx / d) * sp * Math.cos(s) - (da / d) * sp * Math.sin(s), (da / d) * sp * Math.cos(s) + (dx / d) * sp * Math.sin(s), { col: b.def.col }); }); },
    spiral(b, c) { sfx('bossShot'); const n = 8 + 2 * b.phase, o = rand(0, TAU), a = B.center(b).a; for (let i = 0; i < n; i++) { const t = o + (i / n) * TAU; B.orb(b.x, a, Math.cos(t) * 300, Math.sin(t) * 300, { col: b.def.col2, r: 8 }); } },
    beam(b, c) { const a = Math.max(0, c.pa - 24); B.beam(a, a + 48, 0.85, 0.4, b.def.col).sfx = 'bossBeam'; if (b.phase) later(b, 0.9, () => { const h = a > 60 ? 0 : 70; B.beam(h, h + 44, 0.75, 0.4, b.def.col2).sfx = 'bossBeam'; }); },
    slam(b, c) { LR.E.shake(9, 0.3); sfx('boom'); B.wave(b.x - 30, -1, 360, 30, b.def.col, false); B.wave(b.x + 30, 1, 360, 30, b.def.col, false); if (b.phase === 2) later(b, 0.7, () => { B.wave(b.x - 30, -1, 420, 30, b.def.col2, false); B.wave(b.x + 30, 1, 420, 30, b.def.col2, false); }); },
    meteor(b, c) { for (let i = 0; i < 3 + b.phase; i++) later(b, i * 0.25, () => { sfx('bossShot'); const tx = clampX(c.px + rand(-140, 140)), T = 1.0, y = B.center(b).a + 40; B.orb(b.x, y, (tx - b.x) / T, 0.5 * 1400 * T - y / T, { g: 1400, r: 11, col: '#ff6a1e', fire: tx }); }); },
    mines(b, c) { for (let i = 0; i < 3 + b.phase; i++) B.zone(clampX(c.px + (i - 1.5) * 130 + rand(-20, 20)), 54, 1.0, 2.4, b.def.col); sfx('windup'); },
    grid(b, c) { const step = 150, off = rand(0, step); for (let x = off; x < span(); x += step) later(b, 0, () => { B.strike(x, 46, 1.0, 0.35, b.def.col).sfx = 'bossStrike'; }); if (b.phase) later(b, 1.3, () => { for (let x = off + step / 2; x < span(); x += step) B.strike(x, 46, 0.9, 0.35, b.def.col2).sfx = 'bossStrike'; }); },
    summon(b, c) { sfx('bossSummon'); const n = 1 + b.phase; for (let i = 0; i < n; i++) later(b, i * 0.4, () => c.summon(i % 2 ? 'bat' : 'drone', b.x)); },
    rain(b, c) { const n = 3 + b.phase; for (let i = 0; i < n; i++) later(b, i * 0.12, () => { B.strike(clampX(c.px + (i - (n - 1) / 2) * 110 + rand(-20, 20)), 40, 0.9, 0.35, b.def.col).sfx = 'bossStrike'; }); },
    charge(b, c) { if (fly(b)) { b.swoop = { t: 0, from: b.x, fa: b.alt, ta: c.pa, tx: c.px }; sfx('dash'); } else { b.charge = { t: 0, dir: c.px < b.x ? -1 : 1 }; sfx('alarm'); } },
    freeze(b, c) { for (let i = 0; i < 2 + b.phase; i++) B.zone(clampX(c.px + (i - 1) * 150), 120, 0.9, 2.6, '#9fe6ff', 'freeze'); sfx('windup'); },
  };
  const bodyOf = b => BODY[b.def.extreme === 'roi' ? 'roi' : (XD.BOSSES.find(o => o.id === b.def.extreme) || {}).body];
  const fly = b => !!(bodyOf(b) || {}).fly;

  // ───────────── Mécaniques propres (une par boss) ─────────────
  const SIG = {
    pull(b, c) { B.pull(b.x, 150 + 40 * b.phase, 3.2, b.def.col); b.open = 3.2; later(b, 1.2, () => K.volley(b, c)); },
    freeze(b, c) { const n = 2 + b.phase; for (let i = 0; i < n; i++) B.zone(clampX(c.px + (i - (n - 1) / 2) * 160), 140, 1.0, 3.2, '#9fe6ff', 'freeze'); later(b, 1.1, () => K.spiral(b, c)); },
    lava(b, c) { const n = 2 + 2 * b.phase; for (let i = 0; i < n; i++) B.zone(clampX(rand(60, span() - 60)), 110, 1.2, 4 + b.phase, '#ff6a1f'); },
    blink(b, c) { b.x = clampX(rand(120, span() - 120)); b.alt = rand(150, 230); b.decoys = [clampX(b.x - 260), clampX(b.x + 260)].map(x => ({ x, a: rand(150, 230) })); b.decoyT = 3.2; sfx('dash'); later(b, 0.5, () => K.volley(b, c)); },
    slowfield(b, c) { for (let i = 0; i < 2 + b.phase; i++) B.zone(clampX(c.px + rand(-260, 260)), 200, 0.8, 3.5, '#7fb4ff', 'slow'); later(b, 0.9, () => K.grid(b, c)); },
    trivolley(b, c) { sfx('bossShot'); for (const [ox, ang] of [[-46, -0.5], [0, 0], [46, 0.5]]) for (let i = 0; i < 2 + b.phase; i++) later(b, i * 0.22, () => { const d = Math.sign(c.px - b.x) || -1; B.orb(b.x + ox, B.center(b).a + 30, d * 380 * Math.cos(ang), 380 * Math.sin(ang) - 60, { col: b.def.col }); }); },
    mirror(b, c) { b.mirror = 2.4 + 0.4 * b.phase; sfx('shield'); },
    swarm(b, c) { sfx('bossSummon'); for (let i = 0; i < 3 + b.phase; i++) later(b, i * 0.25, () => c.summon('bat', b.x + rand(-60, 60))); },
    shield(b, c) { if (!(b.shield > 0) && b.phase) { b.shield = Math.round(b.maxHp * 0.06); b.shieldMax = b.shield; sfx('shield'); } K.slam(b, c); },
    maze(b, c) { const gap = clampX(rand(120, span() - 120)), w = 150; for (let x = 30; x < span(); x += 60) if (Math.abs(x - gap) > w / 2) B.strike(x, 62, 1.3, 0.45, b.def.col).sfx = 'bossStrike'; b.gap = gap; b.gapT = 1.75; },
    gravity(b, c) { B.pull(b.x, 190 + 30 * b.phase, 2.8, b.def.col); later(b, 0.6, () => K.spiral(b, c)); later(b, 1.6, () => K.spiral(b, c)); },
    web(b, c) { for (let i = 0; i < 3; i++) B.zone(clampX(c.px + (i - 1) * 120), 90, 0.7, 4, '#c9b8ff', 'slow'); later(b, 0.8, () => K.volley(b, c)); },
    nova(b, c) { for (let i = 0; i < 2 + b.phase; i++) later(b, i * 0.9, () => { sfx('boom'); LR.E.flash = 0.25; B.wave(b.x - 30, -1, 440, 34, b.def.col, false); B.wave(b.x + 30, 1, 440, 34, b.def.col, false); }); },
    mark(b, c) { for (let i = 0; i < 3 + b.phase; i++) later(b, i * 0.55, () => { const p = LR.Battle.nearestTo ? LR.Battle.nearestTo(b.x) : null, x = p ? p.x + (p.vx || 0) * 0.75 : c.px; B.strike(clampX(x), 60, 0.75, 0.35, b.def.col).sfx = 'bossStrike'; }); },
    alternate(b, c) { const w = 140, flip = (b.flip = !b.flip); for (let x = 70, i = 0; x < span(); x += w, i++) B.zone(x, w - 6, 1.1, 2.6, (i + flip) % 2 ? '#9fe6ff' : '#ff6a1f', (i + flip) % 2 ? 'freeze' : 'dmg'); },
    scatter(b, c) { b.gone = 1.4; sfx('dash'); LR.E.emit(b.x, E.GY - B.center(b).a, 40, { c: b.def.col, sp: 420, life: 0.7, size: 6 }); later(b, 1.4, () => { b.x = clampX(c.px + (Math.random() < 0.5 ? -1 : 1) * rand(280, 420)); K.volley(b, c); }); },
    overclock(b, c) { b.over = 4 + b.phase; sfx('alarm'); LR.UI.banner('SURCHAUFFE', b.def.name + ' accélère', b.def.col); },
    song(b, c) { B.pull(b.x, 120 + 30 * b.phase, 3, b.def.col2); for (let i = 0; i < 4 + b.phase; i++) later(b, 0.4 + i * 0.35, () => { sfx('bossShot'); const d = Math.sign(c.px - b.x) || -1; B.orb(b.x, c.pa + (i % 2 ? 30 : -10), d * 360, 0, { r: 12, col: b.def.col }); }); },
    execute(b, c) { for (let i = 0; i < 3; i++) later(b, i * 0.6, () => { const p = LR.Battle.nearestTo ? LR.Battle.nearestTo(b.x) : null; B.strike(clampX(p ? p.x : c.px), 70, 0.65, 0.4, b.def.col).sfx = 'bossStrike'; LR.E.shake(6, 0.2); }); },
    breath(b, c) { const low = Math.random() < 0.5; B.beam(low ? 0 : 50, low ? 46 : 110, 0.9, 0.7, '#ff6a1f').sfx = 'bossBeam'; later(b, 1.7, () => { for (let i = 0; i < 2 + b.phase; i++) B.zone(clampX(rand(60, span() - 60)), 120, 0.5, 3, '#ff6a1f'); }); },
    phylactery(b, c) { sfx('bossSummon'); b.ward = (b.ward || 0) + 1; for (let i = 0; i < 2 + Math.min(1, b.phase); i++) later(b, i * 0.3, () => { const e = c.summon('skel', b.x + (i ? 80 : -80)); if (e) e.lich = b.ward; }); },
    rewind(b, c) { const old = b.trail && b.trail[0]; if (old) { b.x = old.x; b.alt = old.a; } sfx('dash'); K.spiral(b, c); },
    decoy(b, c) { b.decoys = [{ x: clampX(span() - b.x), a: b.alt }]; b.decoyT = 4.5; later(b, 0.5, () => K.rain(b, c)); },
    judgment(b, c) { for (let r = 0; r < 2 + b.phase; r++) later(b, r * 1.0, () => { const off = r % 2 ? 90 : 0; for (let x = 40 + off; x < span(); x += 180) B.strike(x, 70, 0.85, 0.4, '#ffd34d').sfx = 'bossStrike'; }); },
    all(b, c) { const pool = ['pull', 'freeze', 'lava', 'blink', 'maze', 'gravity', 'nova', 'execute', 'judgment', 'decoy', 'mirror']; const k = pool[(b.allI = ((b.allI || 0) + 1 + Math.floor(rand(0, 3))) % pool.length)]; LR.UI.banner('L’ŒIL SE SOUVIENT', XD.BOSSES.find(o => o.sig === k).name, b.def.col); SIG[k](b, c); },
  };

  // ───────────── Silhouettes (dessin vectoriel léger : quelques formes, pas d'images) ─────────────
  const circle = (g, x, y, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  const poly = (g, pts, f) => { g.fillStyle = f; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
  const eye = (g, x, y, r, col) => { circle(g, x, y, r, '#fff'); circle(g, x, y, r * 0.55, col); circle(g, x, y, r * 0.2, '#000'); };
  const dark = '#0b0712';
  const BODY = {
    maw: { size: [120, 110], draw(g, b, x, y, t, c1, c2) { const o = 0.25 + 0.35 * Math.abs(Math.sin(t * (b.open > 0 ? 8 : 2))); circle(g, x, y, 55, dark); g.fillStyle = c1; g.beginPath(); g.arc(x, y, 55, o, TAU - o); g.lineTo(x, y); g.fill(); circle(g, x + 12, y, 30 * o + 6, '#000'); for (let i = 0; i < 6; i++) poly(g, [[x + 8 + i * 7, y - 30 * o - 4], [x + 12 + i * 7, y - 6], [x + 16 + i * 7, y - 30 * o - 4]], c2); eye(g, x - 20, y - 30, 8, c2); } },
    queen: { fly: 1, size: [70, 130], draw(g, b, x, y, t, c1, c2) { poly(g, [[x - 40, y + 60], [x, y - 20], [x + 40, y + 60]], rgba(c1, 0.7)); for (let i = -3; i <= 3; i++) poly(g, [[x + i * 11 - 5, y + 60], [x + i * 11, y + 75 + (i % 2) * 8], [x + i * 11 + 5, y + 60]], c2); circle(g, x, y - 34, 16, '#dff8ff'); for (let i = -2; i <= 2; i++) poly(g, [[x + i * 8 - 4, y - 48], [x + i * 8, y - 66 - Math.abs(i) * -4], [x + i * 8 + 4, y - 48]], c1); eye(g, x - 6, y - 36, 3.5, c1); eye(g, x + 6, y - 36, 3.5, c1); } },
    golem: { size: [130, 130], draw(g, b, x, y, t, c1, c2) { g.fillStyle = '#3a2620'; g.fillRect(x - 55, y - 40, 110, 95); g.fillRect(x - 35, y - 70, 70, 34); g.fillRect(x - 75, y - 30, 24, 70); g.fillRect(x + 51, y - 30, 24, 70); g.strokeStyle = c1; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 40, y - 30); g.lineTo(x - 10, y); g.lineTo(x - 25, y + 30); g.moveTo(x + 30, y - 35); g.lineTo(x + 10, y + 10); g.lineTo(x + 35, y + 40); g.stroke(); glowAt(g, c1, x, y, 60, 0.3 + 0.2 * Math.sin(t * 4)); circle(g, x - 12, y - 54, 5, c2); circle(g, x + 12, y - 54, 5, c2); } },
    wraith: { fly: 1, size: [70, 110], draw(g, b, x, y, t, c1, c2) { g.fillStyle = rgba(c1, 0.75); g.beginPath(); g.moveTo(x - 34, y + 50); for (let i = 0; i <= 6; i++) g.lineTo(x - 34 + i * 11.3, y + 50 + Math.sin(t * 6 + i) * 8 * (i % 2 ? 1 : -1)); g.lineTo(x + 30, y - 20); g.quadraticCurveTo(x, y - 75, x - 30, y - 20); g.fill(); g.strokeStyle = rgba(c2, 0.8); g.lineWidth = 2; g.beginPath(); g.moveTo(x - 10, y - 40); g.lineTo(x + 6, y - 10); g.lineTo(x - 4, y + 20); g.stroke(); circle(g, x - 10, y - 30, 5, '#000'); circle(g, x + 10, y - 30, 5, '#000'); } },
    clock: { fly: 1, size: [110, 110], draw(g, b, x, y, t, c1, c2) { circle(g, x, y, 54, c1); circle(g, x, y, 46, dark); g.strokeStyle = c2; g.lineWidth = 3; for (let i = 0; i < 12; i++) { const a = i * TAU / 12; g.beginPath(); g.moveTo(x + Math.cos(a) * 38, y + Math.sin(a) * 38); g.lineTo(x + Math.cos(a) * 44, y + Math.sin(a) * 44); g.stroke(); } g.strokeStyle = c1; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(t * 2) * 34, y + Math.sin(t * 2) * 34); g.moveTo(x, y); g.lineTo(x + Math.cos(t / 3) * 22, y + Math.sin(t / 3) * 22); g.stroke(); circle(g, x, y, 5, c2); } },
    serpent: { size: [140, 110], draw(g, b, x, y, t, c1, c2) { g.fillStyle = '#12302a'; g.fillRect(x - 50, y + 20, 100, 35); g.strokeStyle = c1; g.lineWidth = 12; g.lineCap = 'round'; for (const k of [-1, 0, 1]) { const hx = x + k * 46 + Math.sin(t * 2 + k) * 8, hy = y - 40 + Math.abs(k) * 14; g.beginPath(); g.moveTo(x + k * 20, y + 25); g.quadraticCurveTo(x + k * 40, y, hx, hy); g.stroke(); circle(g, hx, hy, 13, c1); eye(g, hx + 4, hy - 3, 4, c2); } g.lineCap = 'butt'; } },
    crystal: { fly: 1, size: [90, 130], draw(g, b, x, y, t, c1, c2) { const m = b.mirror > 0; poly(g, [[x, y - 65], [x + 42, y], [x, y + 65], [x - 42, y]], m ? '#ffffff' : '#1b1b26'); poly(g, [[x, y - 65], [x + 42, y], [x, y]], rgba(c1, m ? 0.9 : 0.35)); poly(g, [[x, y + 65], [x - 42, y], [x, y]], rgba(c2, 0.45)); if (m) glowAt(g, '#ffffff', x, y, 90, 0.6); circle(g, x, y, 8, c2); } },
    hive: { size: [140, 100], draw(g, b, x, y, t, c1, c2) { g.fillStyle = '#4a3a1a'; g.beginPath(); g.ellipse(x, y + 10, 68, 50, 0, Math.PI, 0); g.lineTo(x + 68, y + 50); g.lineTo(x - 68, y + 50); g.fill(); g.strokeStyle = c1; g.lineWidth = 3; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(x, y + 10, 68 - i * 14, 50 - i * 14, 0, Math.PI, 0); g.stroke(); } for (const [ox, oy] of [[-30, 10], [0, -14], [30, 14], [-8, 30]]) circle(g, x + ox, y + oy, 7, '#000'); for (let i = 0; i < 5; i++) circle(g, x + Math.cos(t * 3 + i) * 70, y - 30 + Math.sin(t * 5 + i) * 20, 3, c2); } },
    knight: { size: [80, 130], draw(g, b, x, y, t, c1, c2) { g.fillStyle = '#5a606c'; g.fillRect(x - 26, y - 30, 52, 80); g.fillRect(x - 20, y - 64, 40, 36); g.fillStyle = '#000'; g.fillRect(x - 14, y - 50, 28, 5); g.fillStyle = c2; g.fillRect(x - 3, y - 76, 6, 14); const s = b.shield > 0; g.fillStyle = s ? rgba('#7df9ff', 0.8) : '#7a808c'; g.fillRect(x - 52, y - 40, 26, 70); if (s) { g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.strokeRect(x - 52, y - 40, 26, 70); } g.fillStyle = c1; g.fillRect(x + 30, y - 70, 6, 110); } },
    cube: { fly: 1, size: [100, 100], draw(g, b, x, y, t, c1, c2) { g.strokeStyle = c1; g.lineWidth = 3; const r = 38, a = t * 0.8, p = [], q = []; for (let i = 0; i < 4; i++) { const k = a + i * Math.PI / 2; p.push([x + Math.cos(k) * r, y - 14 + Math.sin(k) * r * 0.45]); q.push([x + Math.cos(k) * r, y + 26 + Math.sin(k) * r * 0.45]); } g.beginPath(); for (let i = 0; i < 4; i++) { g.moveTo(...p[i]); g.lineTo(...p[(i + 1) % 4]); g.moveTo(...q[i]); g.lineTo(...q[(i + 1) % 4]); g.moveTo(...p[i]); g.lineTo(...q[i]); } g.stroke(); circle(g, x, y + 6, 10, c2); } },
    jelly: { fly: 1, size: [100, 120], draw(g, b, x, y, t, c1, c2) { g.strokeStyle = rgba(c2, 0.8); g.lineWidth = 3; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(x + i * 10, y); g.quadraticCurveTo(x + i * 12 + Math.sin(t * 3 + i) * 12, y + 30, x + i * 9, y + 60); g.stroke(); } g.fillStyle = rgba(c1, 0.8); g.beginPath(); g.arc(x, y, 48, Math.PI, 0); g.quadraticCurveTo(x, y + 14, x - 48, y); g.fill(); for (let i = 0; i < 5; i++) circle(g, x - 28 + i * 14, y - 20 + Math.sin(t * 4 + i) * 3, 3, '#fff'); } },
    spider: { size: [150, 90], draw(g, b, x, y, t, c1, c2) { g.strokeStyle = '#2a2040'; g.lineWidth = 5; for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const k = Math.sin(t * 6 + i) * 6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + s * (30 + i * 12), y - 30 + k); g.lineTo(x + s * (50 + i * 14), y + 45); g.stroke(); } circle(g, x, y, 30, '#2a2040'); circle(g, x + (b.facing || -1) * 26, y - 4, 18, '#3a2a58'); for (let i = 0; i < 4; i++) circle(g, x + (b.facing || -1) * 30 + (i % 2) * 7 - 3, y - 10 + Math.floor(i / 2) * 7, 2.5, c1); g.strokeStyle = rgba(c2, 0.6); g.lineWidth = 1; g.beginPath(); g.moveTo(x, y - 30); g.lineTo(x, y - 200); g.stroke(); } },
    sun: { fly: 1, size: [120, 120], draw(g, b, x, y, t, c1, c2) { glowAt(g, c1, x, y, 110, 0.6); g.fillStyle = c2; for (let i = 0; i < 12; i++) { const a = t * 0.6 + i * TAU / 12, r = 62 + Math.sin(t * 5 + i) * 6; poly(g, [[x + Math.cos(a - 0.12) * 46, y + Math.sin(a - 0.12) * 46], [x + Math.cos(a) * r, y + Math.sin(a) * r], [x + Math.cos(a + 0.12) * 46, y + Math.sin(a + 0.12) * 46]], c2); } circle(g, x, y, 46, c1); circle(g, x, y, 30 + Math.sin(t * 3) * 3, '#fff3c4'); } },
    eyes: { fly: 1, size: [80, 130], draw(g, b, x, y, t, c1, c2) { poly(g, [[x - 38, y + 64], [x - 20, y - 40], [x, y - 62], [x + 20, y - 40], [x + 38, y + 64]], '#2a1a3a'); for (const [ox, oy, r] of [[0, -40, 9], [-14, -10, 6], [14, -6, 7], [-6, 20, 5], [12, 34, 6], [-16, 44, 4]]) { const bl = Math.sin(t * 2 + ox) > 0.95; if (bl) { g.fillStyle = c1; g.fillRect(x + ox - r, y + oy, r * 2, 2); } else eye(g, x + ox, y + oy, r, c1); } } },
    twin: { size: [130, 130], draw(g, b, x, y, t, c1, c2) { g.fillStyle = '#20303a'; g.fillRect(x - 50, y - 30, 100, 85); poly(g, [[x - 50, y - 30], [x, y - 30], [x, y + 55], [x - 50, y + 55]], rgba(c1, 0.45)); poly(g, [[x, y - 30], [x + 50, y - 30], [x + 50, y + 55], [x, y + 55]], rgba(c2, 0.45)); circle(g, x - 28, y - 46, 20, c1); circle(g, x + 28, y - 46, 20, c2); eye(g, x - 28, y - 48, 6, '#000'); eye(g, x + 28, y - 48, 6, '#000'); } },
    swarm: { fly: 1, size: [130, 90], draw(g, b, x, y, t, c1, c2) { if (b.gone > 0) g.globalAlpha *= 0.25; for (let i = 0; i < 26; i++) { const a = i * 2.4 + t * (1 + (i % 3) * 0.4), r = 18 + (i * 7) % 44, px = x + Math.cos(a) * r * 1.3, py = y + Math.sin(a) * r * 0.8; poly(g, [[px - 6, py], [px, py - 4 + Math.sin(t * 20 + i) * 3], [px + 6, py]], i % 4 ? c1 : c2); } circle(g, x, y, 10, c2); } },
    monolith: { size: [70, 150], draw(g, b, x, y, t, c1, c2) { const o = b.over > 0; g.fillStyle = '#0d1b24'; g.fillRect(x - 32, y - 75, 64, 150); g.fillStyle = rgba(c1, o ? 0.9 : 0.5); for (let i = 0; i < 8; i++) { const k = (Math.floor(t * (o ? 12 : 3)) + i * 7) % 5; g.fillRect(x - 20 + k * 6, y - 64 + i * 17, 10, 6); } g.strokeStyle = c1; g.lineWidth = 2; g.strokeRect(x - 32, y - 75, 64, 150); if (o) glowAt(g, c1, x, y, 90, 0.5); } },
    siren: { fly: 1, size: [90, 120], draw(g, b, x, y, t, c1, c2) { g.strokeStyle = c2; g.lineWidth = 14; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 30 * Math.sin(t * 2), y + 40, x - 10, y + 60); g.stroke(); g.lineCap = 'butt'; poly(g, [[x - 10, y + 60], [x - 30, y + 72], [x + 6, y + 70]], c2); circle(g, x, y - 16, 22, '#2a3a5a'); circle(g, x, y - 40, 14, '#3a4a6a'); g.strokeStyle = c1; g.lineWidth = 3; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(x + i * 5, y - 52); g.quadraticCurveTo(x + i * 14 + Math.sin(t * 3 + i) * 8, y - 30, x + i * 16, y - 6); g.stroke(); } circle(g, x - 5, y - 41, 2.5, c1); circle(g, x + 5, y - 41, 2.5, c1); } },
    executioner: { size: [90, 130], draw(g, b, x, y, t, c1, c2) { poly(g, [[x - 34, y + 64], [x - 26, y - 30], [x + 26, y - 30], [x + 34, y + 64]], '#2a1410'); poly(g, [[x - 20, y - 30], [x, y - 70], [x + 20, y - 30]], '#1a0a08'); circle(g, x - 7, y - 42, 3, c1); circle(g, x + 7, y - 42, 3, c1); const p = B.pose(b), sw = -1.2 + 1.6 * (p.act || 0) - 0.6 * (p.wind || 0); g.save(); g.translate(x + 26, y - 20); g.rotate(sw); g.fillStyle = '#5a3a20'; g.fillRect(-3, -60, 6, 80); poly(g, [[0, -60], [32, -72], [36, -40], [0, -44]], '#c7ccd4'); g.restore(); } },
    dragon: { fly: 1, size: [170, 110], draw(g, b, x, y, t, c1, c2) { const f = Math.sin(t * 4) * 20, d = b.facing || -1; poly(g, [[x - 20, y - 10], [x - 85, y - 40 - f], [x - 60, y + 10]], rgba(c1, 0.8)); poly(g, [[x + 20, y - 10], [x + 85, y - 40 - f], [x + 60, y + 10]], rgba(c1, 0.8)); g.fillStyle = '#1a1020'; g.beginPath(); g.ellipse(x, y, 40, 24, 0, 0, TAU); g.fill(); circle(g, x + d * 48, y - 14, 18, '#1a1020'); poly(g, [[x + d * 58, y - 26], [x + d * 70, y - 46], [x + d * 52, y - 30]], c2); circle(g, x + d * 54, y - 18, 4, c2); g.strokeStyle = '#1a1020'; g.lineWidth = 8; g.beginPath(); g.moveTo(x - d * 36, y + 4); g.quadraticCurveTo(x - d * 70, y + 30 + f * 0.5, x - d * 90, y + 10); g.stroke(); } },
    lich: { fly: 1, size: [80, 130], draw(g, b, x, y, t, c1, c2) { const inv = b.ward && b.minions; poly(g, [[x - 34, y + 64], [x - 18, y - 30], [x + 18, y - 30], [x + 34, y + 64]], '#1a2a1a'); circle(g, x, y - 44, 16, c2); circle(g, x - 6, y - 46, 4, c1); circle(g, x + 6, y - 46, 4, c1); g.fillStyle = '#000'; g.fillRect(x - 6, y - 36, 12, 3); g.fillStyle = '#6a5a3a'; g.fillRect(x + 32, y - 60, 4, 120); circle(g, x + 34, y - 64, 9 + Math.sin(t * 4) * 1.5, c1); if (inv) { g.strokeStyle = rgba(c1, 0.7); g.lineWidth = 3; g.beginPath(); g.arc(x, y, 72, 0, TAU); g.stroke(); } } },
    hourglass: { fly: 1, size: [80, 130], draw(g, b, x, y, t, c1, c2) { g.fillStyle = '#6a4a2a'; g.fillRect(x - 38, y - 66, 76, 8); g.fillRect(x - 38, y + 58, 76, 8); poly(g, [[x - 30, y - 58], [x + 30, y - 58], [x + 4, y], [x + 30, y + 58], [x - 30, y + 58], [x - 4, y]], rgba(c2, 0.35)); const k = (t * 0.15) % 1, top = 1 - k; poly(g, [[x - 26 * top, y - 4 - 50 * top], [x + 26 * top, y - 4 - 50 * top], [x, y - 2]], c1); poly(g, [[x - 26 * k, y + 56], [x + 26 * k, y + 56], [x, y + 56 - 46 * k]], c1); g.fillStyle = c1; g.fillRect(x - 1, y - 2, 2, 58); } },
    gemini: { fly: 1, size: [90, 120], draw(g, b, x, y, t, c1, c2) { poly(g, [[x - 26, y + 58], [x - 18, y - 24], [x + 18, y - 24], [x + 26, y + 58]], '#1a1024'); circle(g, x, y - 40, 16, '#1a1024'); circle(g, x - 6, y - 42, 3, c1); circle(g, x + 6, y - 42, 3, c2); if (b.decoyT > 0) for (let i = 0; i < 3; i++) circle(g, x - 10 + i * 10, y + 10 + ((t * 60 + i * 20) % 50), 2.5, DANGER); } },
    angel: { fly: 1, size: [130, 130], draw(g, b, x, y, t, c1, c2) { const f = Math.sin(t * 2) * 10; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) poly(g, [[x + s * 14, y - 20], [x + s * (70 - i * 6), y - 50 + i * 18 - f], [x + s * (40 - i * 4), y - 10 + i * 14]], rgba(c1, 0.9 - i * 0.15)); poly(g, [[x - 18, y + 62], [x - 12, y - 24], [x + 12, y - 24], [x + 18, y + 62]], '#e8e4d0'); circle(g, x, y - 38, 13, '#f8f4e0'); g.strokeStyle = c2; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y - 58, 16, 5, 0, 0, TAU); g.stroke(); } },
    bigeye: { fly: 1, size: [140, 140], draw(g, b, x, y, t, c1, c2) { g.strokeStyle = rgba(c2, 0.8); g.lineWidth = 6; for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + Math.sin(t + i) * 0.2; g.beginPath(); g.moveTo(x + Math.cos(a) * 50, y + Math.sin(a) * 50); g.quadraticCurveTo(x + Math.cos(a + 0.3) * 80, y + Math.sin(a + 0.3) * 80, x + Math.cos(a) * 95, y + Math.sin(a) * 95); g.stroke(); } circle(g, x, y, 58, '#f2e8e8'); g.strokeStyle = rgba(DANGER, 0.6); g.lineWidth = 1.5; for (let i = 0; i < 10; i++) { const a = i * 0.63; g.beginPath(); g.moveTo(x + Math.cos(a) * 58, y + Math.sin(a) * 58); g.lineTo(x + Math.cos(a + 0.2) * 34, y + Math.sin(a + 0.2) * 34); g.stroke(); } const p = LR.Battle.nearestTo ? LR.Battle.nearestTo(x) : null, lx = p ? Math.max(-16, Math.min(16, (p.x - x) / 20)) : 0; circle(g, x + lx, y, 26, c1); circle(g, x + lx, y, 12, '#000'); circle(g, x + lx - 6, y - 6, 4, '#fff'); } },
    roi: { size: [90, 140], draw: drawRoi },
  };

  // ───────────── Le Roi du Néant ─────────────
  // Trois phases réellement différentes : le Souverain (épée, couronne, gardes), le Trône brisé (sol du Néant, colonnes,
  // téléportation), le Néant absolu (aspiration, miroir, rafales combinées). Chaque attaque reste annoncée et esquivable.
  const ROI_PH = [
    [ // phase 1 : le Souverain
      (b, c) => K.slam(b, c),
      (b, c) => { const dir = Math.sign(c.px - b.x) || -1; for (let i = 0; i < 5; i++) later(b, i * 0.18, () => { sfx('bossShot'); B.orb(b.x, B.center(b).a + 50, dir * (220 + i * 45), 140 + i * 35, { col: VOID, g: 300 }); }); }, // éclats de couronne lancés en éventail
      (b, c) => { sfx('bossSummon'); c.summon('drone', b.x - 60); c.summon('drone', b.x + 60); },
    ],
    [ // phase 2 : le Trône brisé
      (b, c) => { const left = Math.random() < 0.5, half = span() / 2; for (let x = left ? 60 : half + 60; x < (left ? half : span()); x += 110) B.zone(x, 104, 1.2, 3, VOID); LR.UI.banner('LE SOL SE DÉROBE', 'Rejoins l’autre moitié de l’arène', VOID); },
      (b, c) => K.grid(b, c),
      (b, c) => { b.x = clampX(c.px + (Math.random() < 0.5 ? -1 : 1) * 220); sfx('dash'); LR.E.emit(b.x, E.GY - 70, 30, { c: VOID, sp: 300, life: 0.5, size: 8 }); later(b, 0.3, () => { B.strike(clampX(c.px), 90, 0.8, 0.4, DANGER).sfx = 'bossStrike'; }); },
    ],
    [ // phase 3 : le Néant absolu
      (b, c) => { B.pull(span() / 2, 200, 3, VOID); later(b, 0.8, () => K.rain(b, c)); later(b, 1.8, () => K.rain(b, c)); },
      (b, c) => { b.mirror = 2.2; sfx('shield'); LR.UI.banner('MIROIR DU NÉANT', 'Ne frappe pas tant qu’il brille', '#ffffff'); later(b, 0.6, () => K.spiral(b, c)); later(b, 1.5, () => K.spiral(b, c)); },
      (b, c) => { B.beam(0, 44, 1.0, 0.45, DANGER).sfx = 'bossBeam'; later(b, 1.5, () => { B.beam(60, 120, 0.8, 0.45, VOID).sfx = 'bossBeam'; }); later(b, 0.4, () => K.mines(b, c)); },
    ],
  ];
  const ROI_LINES = ['Le Roi du Néant : « Tu crois m’avoir blessé ? Mon trône, lui, ne saigne pas. »', 'Le Roi du Néant : « Alors disparais avec moi dans le Néant ! »'];
  function drawRoi(g, b, x, y, t, c1, c2) {
    const p = B.pose(b), ph = b.phase || 0, cape = Math.sin(t * 2) * 6;
    glowAt(g, ph === 2 ? c2 : c1, x, y, 130, (ph === 2 ? 0.45 : 0.3) + 0.12 * Math.sin(t * (ph === 2 ? 6 : 2))); // halo : le Roi reste lisible sur un décor sombre
    poly(g, [[x - 30, y - 40], [x - 52 - cape, y + 70], [x + 52 + cape, y + 70], [x + 30, y - 40]], ph === 2 ? '#5a0a22' : '#3a1466'); // cape
    g.strokeStyle = rgba(c1, 0.8); g.lineWidth = 2; g.beginPath(); g.moveTo(x - 52 - cape, y + 70); g.lineTo(x + 52 + cape, y + 70); g.stroke();
    g.fillStyle = '#2c1a44'; g.fillRect(x - 28, y - 44, 56, 84); g.fillRect(x - 24, y + 40, 18, 30); g.fillRect(x + 6, y + 40, 18, 30);
    g.fillStyle = '#4a3070'; g.fillRect(x - 28, y - 44, 56, 10); g.fillRect(x - 34, y - 44, 10, 18); g.fillRect(x + 24, y - 44, 10, 18); // épaulières
    g.strokeStyle = c1; g.lineWidth = 2.5; g.strokeRect(x - 28, y - 44, 56, 84);
    g.fillStyle = rgba(c1, 0.6 + 0.4 * Math.sin(t * 3)); g.fillRect(x - 4, y - 30, 8, 40); // cœur de la faille
    if (ph >= 1) { g.strokeStyle = c2; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 20, y - 30); g.lineTo(x - 4, y); g.lineTo(x - 16, y + 30); g.stroke(); } // armure fissurée
    circle(g, x, y - 60, 19, c1); circle(g, x, y - 60, 17, '#2c1a44'); circle(g, x - 7, y - 62, 4, ph === 2 ? c2 : '#ffffff'); circle(g, x + 7, y - 62, 4, ph === 2 ? c2 : '#ffffff');
    const cy = y - 80 - (ph === 2 ? 10 + Math.sin(t * 3) * 4 : 0); // la couronne se détache en dernière phase
    poly(g, [[x - 20, cy + 6], [x - 20, cy - 8], [x - 12, cy], [x - 6, cy - 14], [x, cy - 2], [x + 6, cy - 14], [x + 12, cy], [x + 20, cy - 8], [x + 20, cy + 6]], '#ffd34d');
    circle(g, x, cy - 2, 3, c2);
    const sw = -0.9 + 1.8 * (p.act || 0) - 0.5 * (p.wind || 0); // épée
    g.save(); g.translate(x + (b.facing || -1) * 34, y - 10); g.rotate(sw * (b.facing || -1));
    g.fillStyle = '#c7ccd4'; g.fillRect(-3, -86, 6, 80); g.fillStyle = c1; g.fillRect(-1, -84, 2, 76); g.fillStyle = '#ffd34d'; g.fillRect(-12, -8, 24, 5);
    g.restore();
  }
  // Arène exclusive : trône, ciel fendu, éclats de couronne. Dessinée derrière le combat ; peu de formes (mobiles).
  X.drawArena = function (g, b, clock) {
    const W = span(), GY = E.GY, ph = b ? b.phase || 0 : 0;
    g.save();
    g.fillStyle = rgba(ph === 2 ? '#3a0010' : '#12001f', 0.45); g.fillRect(-20, 0, W + 40, GY);
    g.strokeStyle = rgba(ph === 2 ? DANGER : VOID, 0.5); g.lineWidth = 3; // la faille dans le ciel
    g.beginPath(); g.moveTo(W * 0.5, 0); g.lineTo(W * 0.47, GY * 0.18); g.lineTo(W * 0.53, GY * 0.3); g.lineTo(W * 0.49, GY * 0.45); g.stroke();
    const tx = W - 120; // le trône, au fond de l'arène
    poly(g, [[tx - 50, GY], [tx - 50, GY - 150], [tx - 30, GY - 190], [tx, GY - 160], [tx + 30, GY - 190], [tx + 50, GY - 150], [tx + 50, GY]], rgba('#05010a', 0.85));
    g.strokeStyle = rgba(VOID, 0.6); g.lineWidth = 2; g.strokeRect(tx - 34, GY - 140, 68, 100);
    for (let i = 0; i < 6; i++) { const x = (i * 197 + clock * 14) % W, y = 60 + ((i * 83) % (GY * 0.5)) + Math.sin(clock + i) * 10; poly(g, [[x, y - 6], [x + 5, y], [x, y + 6], [x - 5, y]], rgba('#ffd34d', 0.5)); }
    g.fillStyle = rgba(VOID, 0.25); g.fillRect(-20, GY - 3, W + 40, 3);
    g.restore();
  };
  // Musique propre au Roi (même synthétiseur que les mondes : aucun fichier audio).
  X.ROI_SONG = { bpm: 132, bass: [38, 37, 34, 33], ch: [[62, 65, 68], [61, 65, 68], [58, 62, 65], [57, 61, 64]], lead: 'sawtooth' };
  X.EXTREME_SONG = { bpm: 140, bass: [40, 43, 38, 36], ch: [[64, 67, 71], [67, 70, 74], [62, 65, 69], [60, 63, 67]], lead: 'square' };

  // ───────────── Enregistrement ─────────────
  const ROI_ATTACKS = [0, 1, 2].map(i => (b, c) => ROI_PH[Math.min(2, b.phase)][i](b, c));
  B.register('roi', { size: BODY.roi.size, pref: ['near', 'far', 'any'], attacks: ROI_ATTACKS, draw: (g, b, x, y, t, c1, c2) => drawRoi(g, b, x, y, t, c1, c2), track: (b, c) => track(b, c) });
  for (const o of XD.BOSSES) {
    const body = BODY[o.body]; if (!body) throw new Error('silhouette manquante : ' + o.body);
    const kit = o.kit.map(k => K[k]), sig = SIG[o.sig];
    // Phase 1 : le kit ; phase 2 : la mécanique propre s'ajoute ; dernière phase : mécanique + attaque du kit enchaînées.
    const attacks = kit.concat([sig, (b, c) => { sig(b, c); later(b, 1.4, () => kit[0](b, c)); }]);
    const minPhase = kit.map(() => 0).concat([1, 2]);
    if (o.sig === 'all' || o.sig === 'shield' || o.sig === 'phylactery') minPhase[kit.length] = 0; // mécaniques présentes dès le début
    B.register('x_' + o.id, { fly: body.fly, size: body.size, attacks, minPhase, draw: body.draw, track: (b, c) => track(b, c) });
  }

  // Suivi image par image (sans dt fourni par le moteur : on le calcule à partir de b.t).
  function track(b, c) {
    const dt = Math.max(0, Math.min(0.1, b.t - (b.lt || b.t))); b.lt = b.t;
    for (const k of ['mirror', 'gone', 'over', 'decoyT', 'gapT', 'open']) if (b[k] > 0) b[k] = Math.max(0, b[k] - dt);
    if (b.decoyT <= 0) b.decoys = null;
    if (b.over > 0) b.atkT -= dt * b.aggr; // surchauffe : cadence doublée
    if (b.def.extreme === 'chronophage') { // remonte le temps : garde une trace, et se soigne s'il n'est plus frappé
      b.trailT = (b.trailT || 0) + dt; if (b.trailT > 0.5) { b.trailT = 0; (b.trail = b.trail || []).push({ x: b.x, a: b.alt }); if (b.trail.length > 8) b.trail.shift(); }
      if (b.t - (b.hitT || 0) > 3.5 && b.hp < b.maxHp && b.state === 'fight') { b.hp = Math.min(b.maxHp, b.hp + b.maxHp * 0.012 * dt); b.healing = true; } else b.healing = false;
    }
    if (b.def.extreme === 'juge' && b.shield == null) { b.shield = Math.round(b.maxHp * 0.1); b.shieldMax = b.shield; }
    if (b.def.extreme === 'liche') b.minions = c.minions ? c.minions(b.ward) : 0;
    if (b.def.extreme === 'roi' && b.phase !== b.seenPhase) { // dialogue à chaque changement de phase
      if (b.seenPhase != null && ROI_LINES[b.phase - 1]) { const line = ROI_LINES[b.phase - 1]; later(b, 1.2, () => LR.UI.banner(line, '', VOID)); }
      b.seenPhase = b.phase;
    }
  }

  // Coup porté au boss (battle.js) : renvoie les dégâts réellement infligés (0 si la mécanique les bloque).
  X.onHit = function (b, n, c) {
    b.hitT = b.t;
    if (b.gone > 0) return 0; // essaim dispersé
    if (b.def.extreme === 'liche' && b.minions > 0) { if (!(b.tipT > b.t)) { b.tipT = b.t + 1.5; c.say('INVULNÉRABLE : abats ses serviteurs', b.def.col); } return 0; }
    if (b.mirror > 0) { // miroir : le coup est renvoyé vers le joueur, sans dégâts au boss
      if (!(b.reflT > b.t)) { b.reflT = b.t + 0.35; const dx = c.px - b.x, da = c.pa - B.center(b).a, d = Math.hypot(dx, da) || 1; B.orb(b.x, B.center(b).a, (dx / d) * 420, (da / d) * 420, { col: '#ffffff' }); sfx('shield'); }
      return 0;
    }
    if (b.shield > 0) { const s = Math.min(b.shield, n); b.shield -= s; n -= s; if (b.shield <= 0) { c.say('BOUCLIER BRISÉ !', '#7df9ff'); sfx('boom'); LR.E.shake(8, 0.3); } }
    return n;
  };
  // Dessin des leurres et du passage libre, et de la jauge de bouclier (après le boss).
  X.drawOver = function (g, b, clock) {
    if (b.decoys) for (const d of b.decoys) { g.save(); g.globalAlpha = 0.75; bodyOf(b) && bodyOf(b).draw(g, b, d.x, E.GY - d.a, clock, b.def.col, b.def.col2); g.restore(); }
    if (b.gapT > 0 && b.gap != null) { g.fillStyle = rgba('#4dffb8', 0.25 + 0.2 * Math.sin(clock * 12)); g.fillRect(b.gap - 60, E.GY - 6, 120, 6); g.fillStyle = '#4dffb8'; g.font = `900 14px ${E.FONT}`; g.textAlign = 'center'; g.fillText('PASSAGE', b.gap, E.GY - 14); }
    if (b.shield > 0 && b.shieldMax) { const bx = B.box(b), w = 90; g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(b.x - w / 2, E.GY - bx.y - bx.h - 16, w, 6); g.fillStyle = '#7df9ff'; g.fillRect(b.x - w / 2, E.GY - bx.y - bx.h - 16, w * b.shield / b.shieldMax, 6); }
    if (b.healing) { g.fillStyle = '#4dffb8'; g.font = `900 13px ${E.FONT}`; g.textAlign = 'center'; g.fillText('↺ REMONTE LE TEMPS', b.x, E.GY - B.box(b).y - B.box(b).h - 22); }
  };
  X.BODY = BODY; X.SIG = SIG; X.K = K; X.bodyOf = bodyOf; // tests
})(window.LR);
