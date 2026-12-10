/* Luma Rush — BATTLE MODE : arène latérale, vagues d'ennemis, mini-boss toutes les 5 vagues (3, 8, 13…), boss toutes les 5 vagues. */
'use strict';
(function (LR) {
  const D = LR.D, E = LR.E, B = LR.B, G = LR.G, P = LR.P, Bt = (LR.Battle = {});
  const { rand, clamp, rgba, rr, glowAt, HZ, HZ2, GOLD, M1, M2, FONT } = E;
  const { GRAVITY, JUMP_V, DBL_V, RISE_CUT, ENEMIES, MINIBOSSES } = D, Maps = LR.Maps, Camera = LR.Camera, Status = LR.Status, Hud = LR.BattleHud;

  let W = null, PL = null, PLS = []; // PLS : tous les joueurs (un seul hors coop) ; PL : le joueur « courant »
  // ax / ay : joystick analogique (-1..1, ay positif vers le bas) ; les booléens viennent du clavier.
  let input = (Bt.input = { left: false, right: false, down: false, attack: false, ax: 0, ay: 0 });
  const resetInput = () => { for (const k in input) input[k] = typeof input[k] === 'number' ? 0 : false; };
  Bt.get = () => W;
  Bt.player = () => PL;
  const save = () => P.save;
  // Hauteurs adaptées aux arènes basses (téléphone en paysage) tout en restant atteignables au saut puis au double saut.
  // Disposition de la map en cours, recalculée seulement quand la map ou l'écran change.
  let arenaKey = '', arenaSource = null, arenaNow = null;
  const arena = () => {
    const source = W ? W.level || W.mapIndex : 0, key = [E.VW, E.GY, E.safeL, E.safeR].join();
    if (source !== arenaSource || key !== arenaKey) { arenaSource = source; arenaKey = key; arenaNow = Maps.layout(source, E.VW, E.GY, E.safeL, E.safeR); }
    return arenaNow;
  };
  // Largeur du niveau (au moins l'écran) et partie visible, selon la caméra.
  const levelW = () => arena().width;
  const camX = () => (W && W.cam ? W.cam.x : 0);
  const midView = () => camX() + E.VW / 2;
  // « À l'écran » : dans la vue de l'hôte, ou, en coop, dans celle de l'allié (sa caméra est centrée sur lui chez l'ami).
  // Sans cela, ses tirs disparaîtraient et sa visée ignorerait les ennemis dès qu'il sort du champ de l'hôte.
  const onScreen = (x, margin = 40) => (x > camX() - margin && x < camX() + E.VW + margin) || (PLS.length > 1 && PLS.some(p => p.ally && !p.away && Math.abs(x - p.x) < E.VW * 0.6 + margin));
  const blockAt = (x, pad) => arena().blocks.find(b => Math.abs(x - b.x) < b.w / 2 + pad);
  // Bords de l'arène : on reste hors de l'encoche et des coins arrondis du téléphone.
  const inArena = (x, margin) => clamp(x, E.safeL + margin, levelW() - E.safeR - margin);
  const flyAlt = () => Math.min(rand(150, 240), E.GY - 70);

  // Un joueur : position, mouvement, santé, effets. mods : capacités de son personnage.
  const newPlayer = (mods, x) => ({ x, alt: 0, vx: 0, vy: 0, facing: 1, onGround: true, plat: null, air: mods.airJumps, held: false, buf: 0, fresh: false,
      hp: mods.hp, maxHp: mods.hp, inv: 1, dashT: 0, dashCd: 0, atkCd: 0, atkT: 0, combo: 0, comboT: 0, hurtT: 0, runT: 0, squash: 0, spin: 0,
      drop: 0, dead: false, deadT: 0, jet: 0, victoryT: 0, fx: Status.create() });
  // ───────────── Coop : plusieurs joueurs dans la même simulation ─────────────
  // as(p, fn) fait jouer fn « du point de vue » du joueur p : les fonctions du jeu (mouvement, tir, dégâts, ramassage)
  // s'appliquent à lui, avec ses commandes, son personnage, son arme et son coup d'épée. Hors coop, p est toujours PL.
  function as(p, fn) {
    if (W && PL === PLS[0]) W.hostBoost = G.boost; // 4.8 : bonus de l'hôte, lu par les atouts de duo de l'allié
    if (p === PL) return fn();
    const k = { PL, input, mods: G.mods, pal: G.pal, charId: G.charId, skin: G.skin, weapon: W.weapon, slash: W.slash, boost: G.boost };
    PL = p; input = p.input; W.weapon = p.weapon || k.weapon; W.slash = p.slash || null; if (p.boost) G.boost = p.boost; // bonus de vague propres à chaque joueur
    if (p.mods) { G.mods = p.mods; G.pal = p.pal; G.charId = p.char; G.skin = null; }
    try { return fn(); } finally {
      p.slash = W.slash;
      PL = k.PL; input = k.input; G.mods = k.mods; G.pal = k.pal; G.charId = k.charId; G.skin = k.skin; W.weapon = k.weapon; W.slash = k.slash; G.boost = k.boost;
    }
  }
  const living = () => PLS.filter(p => !p.dead && !p.away);
  // 4.8 : atouts (vagues 100 à 150) — bonus d'un joueur, partenaire proche.
  const XD = D.XD;
  const boostOf = q => q.boost || (q === PL ? G.boost : W.hostBoost) || G.boost;
  const mateNear = (r = 260) => living().find(q => q !== PL && Math.abs(q.x - PL.x) < r && Math.abs(q.alt - PL.alt) < 200) || null;
  // Niveau de maîtrise de l'arme du joueur courant (0 à 3) : il fait évoluer l'apparence de l'arme et de ses tirs.
  const wlv = () => (PL && PL.ally ? PL.wlv || 0 : Math.max(0, Math.min(3, ((save().wlv || {})[W.weapon.id] || 0))));
  // Cible d'un ennemi ou d'un boss : le joueur vivant le plus proche (le joueur local s'il est seul).
  const nearest = (x, a = 0) => { let best = null, bd = Infinity; for (const p of living()) { const d = Math.hypot(p.x - x, (p.alt - a) * 0.5); if (d < bd) { bd = d; best = p; } } return best || PL; };
  Bt.players = () => PLS;
  // Ajoute l'allié de la coop (côté hôte). spec : { name, char, weapon, mods } ; ses capacités viennent de son propre appareil.
  Bt.addAlly = function (spec) {
    const mods = Object.assign({}, G.mods, spec.mods, { ch: D.byId(D.CHARACTERS, spec.char) || D.CHARACTERS[0] });
    const p = newPlayer(mods, PL.x + 60);
    Object.assign(p, { ally: true, name: spec.name, char: mods.ch.id, skin: spec.skin || null, mods, weapon: D.byId(D.WEAPONS, spec.weapon) || D.WEAPONS[0], pal: t => E.palette(mods.ch.id, spec.skin || null, t), // 4.9 : skin de l'ami visible
      input: { left: false, right: false, down: false, attack: false, ax: 0, ay: 0 }, coins: 0, reviveT: 0, boost: D.newBoost(), wlv: Math.max(0, Math.min(3, Math.floor(+spec.wlv) || 0)) });
    const w2 = spec.weapon2 && spec.weapon2 !== p.weapon.id && D.byId(D.WEAPONS, spec.weapon2); // 2e arme de l'ami (niveau 40)
    p.weapons = [p.weapon, w2 || null]; p.wlvs = [p.wlv, Math.max(0, Math.min(3, Math.floor(+spec.wlv2) || 0))]; p.wIdx = 0;
    if (spec.rooky) p.rk = newRooky(p, spec.rooky); // ROOKY de l'ami (niveaux bornés par son profil)
    PLS.push(p); return p;
  };
  Bt.as = as;
  Bt.start = function (opts = {}) {
    Bt.mirror = !!opts.mirror; Bt.netHost(false); // coop : l'ami n'a jamais sa propre simulation, même avant le premier état reçu
    E.override = null; E.setScene(); B.span = 0; E.music.world = null;
    const mods = G.mods;
    W = {
      wave: 0, score: 0, coins: 0, kills: 0, enemies: [], bullets: [], drops: [], queue: [], spawnT: 0, boss: null, bossHit: false, bossWonT: 0,
      phase: 'intro', phaseT: 1.2, t: 0, mapIndex: 0, level: null, cam: Camera.create(),
      director: opts.director || null, fired: {}, sprang: {}, secret: !!opts.secret, laser: 0, shield: 0, hyper: 0, magnet: 0, drone: 0, droneT: 0, ammo: 0,
      swing: 0, leechCount: 0, bossCount: 0, eliteCount: 0, weapon: D.byId(D.WEAPONS, save().weapon) || D.WEAPONS[0], picks: [],
      streak: 0, streakT: 0, bestStreak: 0, perfect: 0, waveHit: false, waveTotal: 0, freeze: 0, arcs: [],
      log: LR.Build.newLog(), // mesures réelles pour les conseils de vague
    };
    PL = newPlayer(mods, E.VW * 0.3); PL.input = input; PL.boost = G.boost; PLS = [PL];
    // 4.6 : deuxième arme (niveau 40), changée en pleine partie avec Bt.swapWeapon.
    const w2id = D.weaponSlots(save()) >= 2 && save().weapon2;
    PL.weapons = [W.weapon, (w2id && w2id !== W.weapon.id && D.byId(D.WEAPONS, w2id)) || null]; PL.wIdx = 0; PL.swapT = 0;
    W.mods2 = PL.weapons[1] ? [weaponMods(W.weapon.id), weaponMods(PL.weapons[1].id)] : null;
    if (D.rookyOn(save())) PL.rk = newRooky(PL, save().rooky); // 4.6 : compagnon ROOKY
    PL.wlv = (save().wlv || {})[(D.byId(D.WEAPONS, opts.weapon || save().weapon) || {}).id] || 0; // vu par l'ami en coop
    resetInput();
    B.clear();
    E.setZone(Math.floor(Math.random() * 4), true);
    if (opts.level) setMap(-1, opts.level);
    if (W.director) W.phase = 'director';
  };
  // ───────────── Point de reprise : l'état au début de la vague qui commence ─────────────
  Bt.snapshot = wave => ({ wave, score: W.score, coins: W.coins, kills: W.kills, bossCount: W.bossCount, perfect: W.perfect, bestStreak: W.bestStreak, picks: W.picks.slice(),
    boost: Object.assign({}, G.boost, { at: Object.assign({}, G.boost.at) }), hp: PL.hp, maxHp: PL.maxHp, second: G.second || 0, char: G.charId, weapon: W.weapon.id, weapon2: (PL.weapons && PL.weapons[1 - (PL.wIdx || 0)] || {}).id || null,
    loadout: (G.slots || []).map(s => (s ? s.id : null)), relics: save().relics.slice(), rankStart: D.rankFor(save().completed), log: W.log });
  Bt.restore = function (c) {
    Object.assign(W, { wave: c.wave - 1, score: c.score, coins: c.coins, kills: c.kills, bossCount: c.bossCount, perfect: c.perfect || 0, bestStreak: c.bestStreak || 0, picks: (c.picks || []).slice() });
    W.log = LR.Build.logFrom(c.log);
    W.weapon = D.byId(D.WEAPONS, c.weapon) || W.weapon;
    if (PL.weapons) { const other = c.weapon2 && c.weapon2 !== W.weapon.id && D.byId(D.WEAPONS, c.weapon2); PL.weapons = [W.weapon, other || PL.weapons.find(w => w && w !== W.weapon) || null]; PL.wIdx = 0; W.mods2 = PL.weapons[1] ? [weaponMods(W.weapon.id), weaponMods(PL.weapons[1].id)] : null; }
    Object.assign(G.boost, D.newBoost(), c.boost); G.boost.at = XD.clean(G.boost.at); // atouts relus et bornés
    PL.maxHp = c.maxHp; PL.hp = Math.min(c.maxHp, c.hp); PL.inv = 2; G.second = c.second || 0;
    const spot = levelFor(c.wave); setMap(spot.index, spot.level);
    E.setZone(Math.max(0, W.wave), true);
  };
  // 4.9 : accélération — la partie commence à la vague dest. Les bonus des vagues sautées sont choisis automatiquement
  // (le choix CONSEILLÉ, comme un joueur qui les aurait joués) ; aucune récompense de ces vagues n'est donnée.
  // max : 100 pour le joueur ; la version de test ADMIN va jusqu'à 150 (après 100, les atouts des vagues sautées ne sont pas tirés).
  Bt.skipTo = function (dest, max = XD.FROM) {
    dest = Math.max(2, Math.min(max, Math.floor(dest) || 0));
    for (let w = 1; w < Math.min(dest, XD.FROM + 1); w++) {
      W.wave = w;
      const offered = Bt.offerBoosts(), ranked = LR.Build.recommend(Bt.buildState(), offered, W.log);
      const id = (ranked[0] && ranked[0].id) || (offered[0] && offered[0].id);
      if (id) applyBoostTo(PL, id);
    }
    PL.hp = PL.maxHp;
    Object.assign(W, { wave: dest - 1, phase: 'intro', phaseT: 1.2, assisted: dest });
    const spot = levelFor(dest); setMap(spot.index, spot.level);
    E.setZone(Math.max(0, W.wave), true);
  };
  // Niveau joué à une vague donnée : celui d'un monde enregistré, sinon l'arène d'origine.
  function levelFor(wave) {
    const world = LR.Worlds ? LR.Worlds.forWave(wave) : null;
    if (!world) return { world: null, index: Maps.indexFor(wave), level: null };
    return { world, index: -1, level: (wave % 5 === 0 && world.bossLevel) || world.level };
  }
  // Nouvelle map : tirs, dangers, arcs et effets de l'ancienne sont effacés, le joueur repart d'un point sûr.
  function setMap(index, level = null) {
    W.mapIndex = index; W.level = level; W.fired = {}; W.sprang = {};
    const m = arena();
    W.bullets.length = 0; W.arcs.length = 0; W.slash = null; B.clear(); B.span = m.width;
    Object.assign(PL, { x: m.start, alt: 0, vx: 0, vy: 0, onGround: true, plat: null, drop: 0, jet: 0, dashT: 0, inv: Math.max(PL.inv, 2), fx: Status.create() });
    for (const d of W.drops) d.x = inArena(d.x, 10);
    Camera.snap(W.cam, PL.x, E.VW, m.width);
    E.override = m.pal; E.setScene(m.sky, m.amb); E.music.world = m.music;
  }
  const melee = () => G.mods.ch.attack === 'melee';
  // Applique un effet (gel, poison…) au joueur. Les protections qui évitent un coup évitent aussi l'effet.
  Bt.affect = function (id, source) {
    if (!PL || PL.dead || W.hyper > 0 || PL.dashT > 0 || W.shield > 0 || !Status.apply(PL.fx, id, source)) return false;
    E.sfx('hurt'); // l'étiquette au-dessus du joueur (drawStatus) annonce l'effet : un second texte la rendait illisible
    return true;
  };
  // Soin : bloqué sous malédiction ; il retire le poison.
  function heal(amount) {
    if (!Status.mods(PL.fx).heal) { E.floatText('SOIN BLOQUÉ', PL.x, E.GY - PL.alt - 70, Status.EFFECTS.curse.col, 16); return false; }
    PL.hp = Math.min(PL.maxHp, PL.hp + amount); Status.onHeal(PL.fx);
    return true;
  }
  const slickAt = x => arena().slick.some(z => Math.abs(x - z.x) < z.w / 2);
  const pbox = () => ({ x: PL.x - 13, y: PL.alt + 2, w: 26, h: 42 });

  // ───────────── Commandes ─────────────
  // Attaque mémorisée : un appui plus bref qu'une image déclenche quand même un coup (maintenir = attaque continue).
  Bt.pressAttack = () => { input.attack = true; if (PL && !PL.dead) PL.atkBuf = 0.2; };
  Bt.releaseAttack = () => { input.attack = false; };
  Bt.pressJump = () => { netOut.jp++; netOut.jh = true; if (!PL || PL.dead) return; PL.held = true; PL.buf = 0.14; PL.fresh = true; };
  Bt.releaseJump = () => { netOut.jh = false; if (PL) PL.held = false; };
  Bt.pressDown = () => { if (!PL || PL.dead) return; input.down = true; if (PL.onGround && PL.plat && !PL.plat.solid) { PL.drop = 0.25; PL.onGround = false; PL.plat = null; } else if (!PL.onGround) PL.vy = Math.min(PL.vy, -200); };
  Bt.releaseDown = () => { input.down = false; };
  Bt.dash = function () {
    netOut.dp++;
    if (!PL || PL.dead || PL.dashCd > 0 || !Status.mods(PL.fx).dash) return;
    Status.onDash(PL.fx); // l'esquive éteint les flammes
    const keys = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const dir = keys || (Math.abs(input.ax) > 0.05 ? Math.sign(input.ax) : PL.facing); // clavier, puis joystick, puis regard
    LR.Build.logDash(W.log); PL.facing = dir; PL.dashT = 0.18; PL.dashCd = 0.85 * G.mods.dashCd * XD.k(G.boost, 'dash'); PL.inv = Math.max(PL.inv, 0.28);
    if (XD.k(G.boost, 'rush')) PL.rushT = XD.k(G.boost, 'rush'); // Élan
    if (XD.hasSyn(G.boost, 'sprint')) PL.sprintT = 1.5;
    E.sfx('dash'); E.emit(PL.x, E.GY - PL.alt - 20, 12, { c: G.pal(E.clock).glow, sp: 200, life: 0.3, size: 8, ang: dir > 0 ? Math.PI : 0, spread: 0.5 });
  };
  // ───────────── 4.6 : deux armes (niveau 40) ─────────────
  // Bonus liés à l'arme (synergies, reliques ciblées) : recalculés pour chacune des deux armes du joueur local.
  const WEAPON_MODS = ['weaponDmg', 'chainBonus', 'slowBonus', 'splashK', 'stunBonus', 'mineBonus'];
  function weaponMods(id) { const m = D.mods(save(), G.charId, null, id); return Object.fromEntries(WEAPON_MODS.filter(k => k in m).map(k => [k, m[k]])); }
  // Coop, côté ami : sa 2e arme est connue de l'hôte par son profil ; ici on sait seulement s'il en a une.
  Bt.canSwap = () => (Bt.mirror ? !!(D.weaponSlots(save()) >= 2 && save().weapon2 && save().weapon2 !== save().weapon) : !!(PL && PL.weapons && PL.weapons[1]));
  Bt.swapWeapon = function () {
    netOut.sw++;
    if (Bt.mirror || !PL || PL.dead || !Bt.canSwap() || PL.swapT > 0.15) return false;
    PL.wIdx = 1 - (PL.wIdx || 0);
    const w = PL.weapons[PL.wIdx];
    W.weapon = w; if (PL.ally) { PL.weapon = w; PL.wlv = (PL.wlvs || [])[PL.wIdx] || 0; }
    else if (W.mods2) Object.assign(G.mods, W.mods2[PL.wIdx]);
    // Changement propre : la charge en cours est perdue, un court délai avant le tir suivant, cadence de la nouvelle arme.
    PL.chg = 0; PL.charging = false; PL.swapT = 0.32; PL.atkCd = Math.max(PL.atkCd || 0, 0.22); PL.recoil = 0;
    E.sfx('click'); E.floatText('⇄ ' + w.name, PL.x, E.GY - PL.alt - 72, w.col || '#7df9ff', 15);
    return true;
  };
  // ───────────── 4.6 : Canette de Vody (Luckenson) ─────────────
  // Boire (1,3 s, mains prises) : vitesse +35 % pendant 60 s. Reboire avant que l'effet soit retombé (75 s après la
  // dernière canette) cumule : vision floue et avertissements. À la 4e canette d'affilée : malaise, vomissement,
  // 90 % des PV max retirés sans jamais tuer, fin du boost, vision floue 30 s.
  const VODY = { boost: 60, speed: 1.35, stackWindow: 75, cd: 3, sickAt: 4, blurSick: 30 };
  Bt.VODY = VODY;
  const vodyOf = p => p.vody || (p.vody = { n: 0, boost: 0, drinkT: -1, sickT: -1, blurT: 0, since: 99, sips: 0 });
  // Parfum de la canette en cours (change à chaque canette) et sa couleur, partagée avec le bouton et le compte à rebours.
  const VODY_COLS = ['#9b6dff', '#3ef2ff', '#ffb14d', '#ff5d8a', '#7dff8a'];
  Bt.VODY_COLS = VODY_COLS;
  const vodyFlavor = v => Math.max(0, (v.sips || 0) - 1) % VODY_COLS.length; // 1re canette : la violette d'origine
  const vodyBusy = p => !!p.vody && (p.vody.drinkT >= 0 || p.vody.sickT >= 0);
  const say = (text, col) => { PL.say = text; PL.sayT = 2.6; PL.sayCol = col || '#b6ff3b'; };
  Bt.vody = function () {
    netOut.vd++;
    if (Bt.mirror || !PL || PL.dead || G.charId !== 'luckenson') return false;
    const v = vodyOf(PL);
    if (v.drinkT >= 0 || v.sickT >= 0 || v.since < VODY.cd) { E.sfx('nope'); return false; }
    v.sips = (v.sips || 0) + 1; v.drinkT = 0; PL.chg = 0; PL.charging = false; E.sfx('vody'); // « pschitt » de l'ouverture, puis gorgées
    return true;
  };
  // Renvoie le multiplicateur de vitesse du joueur courant (0 pendant le malaise).
  function vodyTick(dt) {
    const v = PL.vody; if (!v) return 1;
    if (PL.sayT > 0) PL.sayT -= dt;
    if (v.blurT > 0) v.blurT = Math.max(0, v.blurT - dt);
    if (v.puddle && (v.puddle.t += dt) > 4) v.puddle = null; // la flaque sèche en 4 s
    if (v.sickT >= 0) {
      v.sickT += dt;
      vomitTick(v, dt);
      if (v.sickT >= E.SICK_TIME) { v.sickT = -1; v.blurT = VODY.blurSick; say('Je te l’avais dit !', '#ffd34d'); } // le flou habituel revient après l'animation
      return v.sickT >= 0 ? 0 : 1;
    }
    v.since += dt;
    if (v.boost > 0) v.boost = Math.max(0, v.boost - dt);
    if (v.since > VODY.stackWindow && v.drinkT < 0) v.n = 0; // l'effet est retombé : on repart de zéro
    if (v.drinkT >= 0) {
      v.drinkT += dt;
      const col = VODY_COLS[vodyFlavor(v)];
      // Pétillement de la canette pendant qu'il boit (bulles qui montent de la bouche).
      if (v.drinkT > 0.45 && v.drinkT < 1.05 && Math.random() < dt * 22) E.emit(PL.x + PL.facing * 20, E.GY - PL.alt - 62, 1, { c: Math.random() < 0.5 ? col : '#ffffff', sp: 50, life: 0.45, size: 4, ang: -Math.PI / 2, spread: 0.7, g: -60 });
      if (v.drinkT < E.VODY_DRINK) return 0.5; // on marche en buvant
      v.drinkT = -1; v.since = 0; v.n++;
      if (v.n >= VODY.sickAt) {
        v.preBlur = Bt.blur(); v.n = 0; v.boost = 0; v.sickT = 0; v.blurT = 0; PL.vx = 0; // flou d'avant gardé pour s'effacer en douceur
        PL.hp = Math.max(1, PL.hp - Math.round(PL.maxHp * 0.9)); PL.hurtT = 0; // 90 % des PV max, jamais mortel
        E.sfx('sick'); E.shake(6, 0.4);
        return 0;
      }
      v.boost = VODY.boost; E.sfx('power');
      // Fin de la canette : impulsion de sa couleur autour du héros et durée affichée (au-dessus de la bulle d'avertissement).
      E.emit(PL.x, E.GY - PL.alt - 30, 1, { c: col, life: 0.4, size: 70, kind: 2 });
      E.floatText(v.n === 1 ? 'VODY ! VITESSE +35 % · 60 s' : 'VODY · 60 s', PL.x, E.GY - PL.alt - 140, col, 16);
      if (v.n >= 2) say('Doucement sur la Vody…', v.n >= 3 ? '#ff8a5c' : '#b6ff3b');
    }
    if (v.boost > 0 && Math.abs(PL.vx) > 60 && Math.random() < dt * 25) E.emit(PL.x - PL.facing * 12, E.GY - PL.alt - 22, 1, { c: '#b6ff3b', sp: 80, life: 0.3, size: 5, ang: PL.facing > 0 ? Math.PI : 0, spread: 0.4 });
    return v.boost > 0 ? VODY.speed : 1;
  }
  // 4.7 : vomissement lisible. Réplique au début, un jet à chaque haut-le-cœur (gouttes en arc, éclaboussures), flaque qui grandit
  // puis sèche. Les jets suivent E.SICK_HEAVES, le même rythme que les poses du héros.
  const VOMIT = ['#b5cf3e', '#8fae2a', '#d7e86a'];
  function vomitTick(v, dt) {
    const H = E.SICK_HEAVES, a = v.sickT, prev = a - dt;
    if (prev < 0.12 && a >= 0.12) say('Oups… ça remonte !', '#b5cf3e');
    for (let i = 0; i < H.n; i++) {
      const at = H.start + i * H.len + H.peak * H.len;
      if (prev < at && a >= at) {
        const mx = PL.x + PL.facing * 17, my = E.GY - PL.alt - 22, lv = LR.VFX ? LR.VFX.level() : 2;
        E.emit(mx, my, lv === 2 ? 16 : 7, { c: VOMIT[i % 3], sp: 210, life: 0.55, size: 6, ang: PL.facing > 0 ? 0.75 : Math.PI - 0.75, spread: 0.45, g: 1100 });
        E.emit(mx + PL.facing * 34, E.GY - 2, lv === 2 ? 8 : 3, { c: VOMIT[(i + 1) % 3], sp: 120, life: 0.35, size: 4, ang: -Math.PI / 2, spread: 1.2, g: 700 });
        v.puddle = { x: PL.x + PL.facing * 40, t: 0, w: Math.min(34, ((v.puddle && v.puddle.w) || 10) + 9) };
        E.sfx('bleh'); E.shake(3, 0.12);
      }
    }
    if (v.sickT > 0.9 && Math.random() < dt * 10) E.emit(PL.x + PL.facing * 15, E.GY - PL.alt - 22, 1, { c: VOMIT[2], sp: 30, life: 0.5, size: 3, ang: Math.PI / 2, spread: 0.3, g: 400 }); // filet qui goutte
  }
  // Flaque : grandit à chaque jet, puis s'efface en 4 s.
  function drawPuddle(g, v) {
    const p = v.puddle; if (!p) return;
    const k = Math.max(0, 1 - Math.max(0, p.t - 1) / 3);
    g.save(); g.globalAlpha = 0.85 * k; g.fillStyle = '#8fae2a'; g.beginPath(); g.ellipse(p.x, E.GY + 1, p.w, 4, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#d7e86a'; g.beginPath(); g.ellipse(p.x - p.w * 0.25, E.GY, p.w * 0.35, 1.5, 0, 0, Math.PI * 2); g.fill(); g.restore();
  }
  // Flou de l'écran (px CSS) et oscillation : progressif selon les canettes cumulées, maximal pendant et après le malaise.
  Bt.blur = function () {
    const v = PL && PL.vody; if (!v || PL.dead) return 0;
    // 4.7 : pendant le vomissement, l'écran redevient net (fondu de 0,35 s) pour bien voir l'animation ; le flou revient en fondu après.
    if (v.sickT >= 0) return (v.preBlur || 0) * Math.max(0, 1 - v.sickT / 0.35);
    if (v.blurT > 0) return Math.min(1, (VODY.blurSick - v.blurT) / 0.6) * (1.2 + 2.3 * Math.min(1, v.blurT / 8));
    return v.boost > 0 ? (v.n >= 3 ? 2.2 : v.n >= 2 ? 1 : 0) : 0;
  };
  Bt.vodyState = () => (PL && PL.vody) || null;
  Bt.releaseAll = () => { resetInput(); if (PL) PL.held = false; };
  // Joystick : vers le bas = descendre d'une plateforme / chute rapide (avec hystérésis pour éviter les doubles déclenchements).
  Bt.setStick = function (x, y) {
    input.ax = x; input.ay = y;
    if (y > 0.72 && !PL_stickDown) { PL_stickDown = true; Bt.pressDown(); }
    else if (y < 0.45 && PL_stickDown) { PL_stickDown = false; Bt.releaseDown(); }
  };
  let PL_stickDown = false;

  // ───────────── Joueur ─────────────
  function jump(v, dbl) {
    PL.vy = v; PL.onGround = false; PL.plat = null; PL.buf = 0; PL.squash = -0.3;
    if (dbl) { PL.air--; PL.spin = 1; E.emit(PL.x, E.GY - PL.alt - 10, 1, { c: G.pal(E.clock).glow, life: 0.35, size: 34, kind: 2 }); } else PL.air = G.mods.airJumps;
    E.sfx(dbl ? 'dbl' : 'jump'); P.stat('jumps'); if (dbl) P.stat('doubleJumps');
  }
  function updatePlayer(dt) {
    const fx = Status.mods(PL.fx), vd = vodyTick(dt);
    const mods = G.mods, sp = 290 * mods.speed * G.boost.speed * (PL.sprintT > 0 ? 1.3 : 1) * (W.hyper > 0 ? 1.6 : 1) * (PL.jet > 0 ? 1.3 : 1) * fx.speed * vd;
    if (PL.fwT > 0) PL.fwT -= dt; // pare-feu qui se recharge
    if (PL.aegisT > 0) PL.aegisT -= dt; if (PL.rushT > 0) PL.rushT -= dt; if (PL.sprintT > 0) PL.sprintT -= dt; // atouts
    const rg = XD.k(G.boost, 'regen');
    if (rg && PL.hp < PL.maxHp && (PL.regenT = (PL.regenT || 0) + dt) >= rg) { PL.regenT = 0; if (heal(1)) E.floatText('+1', PL.x, E.GY - PL.alt - 70, '#4dffb8', 15); }
    PL.inv -= dt; PL.dashCd -= dt; PL.atkCd -= dt; PL.drop -= dt; if (PL.hurtT > 0) PL.hurtT -= dt; if (PL.victoryT > 0) PL.victoryT -= dt;
    if (PL.comboT > 0 && (PL.comboT -= dt) <= 0) PL.combo = 0;
    const keys = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const steer = keys || (Math.abs(input.ax) > 0.05 ? input.ax : 0); // analogique : la vitesse suit l'inclinaison
    const dir = fx.walk && vd > 0 ? steer : 0;
    if (!fx.jump || vd === 0) PL.buf = 0; // malaise : ni pas ni saut
    if (PL.aimT > 0) PL.aimT -= dt;
    if (dir && PL.atkT <= 0 && !(PL.aimT > 0)) PL.facing = Math.sign(dir);
    if (PL.coyote > 0) PL.coyote -= dt;
    if (PL.dashT > 0) { PL.dashT -= dt; PL.vx = PL.facing * 900; }
    // Glissade (4.4) : entrée rapide, sortie plus douce (le dessin suit ; la zone de collision ne change pas), poussière et traînée.
    PL.slideK = (PL.slideK || 0) + ((PL.dashT > 0 ? 1 : 0) - (PL.slideK || 0)) * Math.min(1, dt * (PL.dashT > 0 ? 34 : 11));
    if (PL.dashT > 0 && LR.VFX) LR.VFX.slideFx(PL.x, E.GY - PL.alt, PL.facing, PL.onGround, dt);
    else {
      // Sol glissant ou commandes perturbées : le joueur répond moins vite, sans jamais être inversé.
      const grip = fx.grip * (PL.onGround && PL.alt === 0 && slickAt(PL.x) ? 0.18 : 1), acc = (PL.onGround ? 2600 : 1500) * grip; PL.vx += clamp(dir * sp - PL.vx, -acc * dt, acc * dt); }
    const fromX = PL.x;
    PL.x = inArena(PL.x + PL.vx * dt, 16);
    const wall = blockAt(PL.x, 12);
    if (wall && PL.alt < wall.alt - 4) { PL.x = inArena(wall.x + (fromX < wall.x ? -1 : 1) * (wall.w / 2 + 12), 16); PL.vx = 0; }
    if (PL.jet > 0) {
      PL.jet -= dt; PL.onGround = false; PL.plat = null;
      // En vol, le joystick pilote réellement dans toutes les directions.
      const tv = Math.abs(input.ay) > 0.2 ? -input.ay * 300 : PL.held ? 260 : input.down ? -260 : 0; PL.vy += (tv - PL.vy) * Math.min(1, dt * 6);
      PL.alt = clamp(PL.alt + PL.vy * dt, 0, E.GY - 30);
      if (LR.VFX) LR.VFX.jetpackFx(PL.x, E.GY - PL.alt - 22, PL.facing, dt); else if (Math.random() < dt * 40) E.emit(PL.x - PL.facing * 6, E.GY - PL.alt + 2, 1, { c: HZ2, sp: 200, life: 0.3, size: 8, ang: Math.PI / 2, spread: 0.3 });
    } else {
      if (PL.buf > 0) {
        if (PL.onGround || PL.coyote > 0) { PL.coyote = 0; jump(JUMP_V, false); }
        else if (PL.fresh && PL.air > 0) jump(DBL_V * mods.dblBoost, true);
        PL.fresh = false; PL.buf -= dt;
      }
      if (!PL.onGround) {
        if (PL.vy <= 0) PL.sprung = false;
        let g = GRAVITY; if (PL.vy > 0 && !PL.held && !PL.sprung) g *= RISE_CUT; if (input.down && PL.vy < 0) g *= 1.8;
        const prev = PL.alt; PL.vy -= g * dt; PL.alt += PL.vy * dt;
        if (PL.vy < 0 && PL.drop <= 0) for (const p of arena().surfaces) { // plateformes traversables par-dessous
          if (prev >= p.alt && PL.alt <= p.alt && Math.abs(PL.x - p.x) < p.w / 2) { PL.alt = p.alt; if (p.bounce) springUp(p); else { PL.plat = p; landP(); } break; }
        }
        if (PL.alt <= 0) { PL.alt = 0; PL.plat = null; landP(); }
      } else if (PL.plat && Math.abs(PL.x - PL.plat.x) > PL.plat.w / 2) { PL.onGround = false; PL.plat = null; PL.vy = 0; PL.coyote = 0.1; PL.air = G.mods.airJumps; }
    }
    if (PL.spin > 0) PL.spin = Math.max(0, PL.spin - dt / 0.38);
    PL.squash += (0 - PL.squash) * Math.min(1, dt * 12);
    PL.runT += dt * 10 * Math.min(1.5, Math.abs(PL.vx) / 200);
    if (PL.atkT > 0) PL.atkT -= dt;
    if (vodyBusy(PL)) PL.atkBuf = 0; // les mains sont prises (canette) ou le héros est plié en deux
    else if (!melee() && W.weapon.charge) chargeTick(dt);
    else if (input.attack || PL.atkBuf > 0) attack();
    if (PL.atkBuf > 0) PL.atkBuf -= dt;
    if (PL.rk) rookyTick(PL.rk, dt);
  }
  // Champignon : rebond haut, quel que soit le bouton tenu ; les sauts en l'air sont rendus.
  const BOUNCE_V = 1010;
  function springUp(p) {
    PL.vy = BOUNCE_V; PL.sprung = true; PL.onGround = false; PL.plat = null; PL.air = G.mods.airJumps; PL.squash = -0.35;
    W.sprang[p.i] = W.t; E.sfx('bounce');
    E.emit(p.x, E.GY - p.alt, 10, { c: '#f1e6c8', sp: 160, life: 0.35, size: 6 });
  }
  function landP() { const imp = -PL.vy; PL.vy = 0; PL.onGround = true; PL.air = G.mods.airJumps; PL.squash = Math.min(0.4, imp / 2400); if (imp > 520) { E.sfx('land'); E.emit(PL.x, E.GY - PL.alt - 1, 5, { c: '#ffffff', sp: 120, life: 0.25, size: 5, ang: -Math.PI / 2, spread: 1.4 }); } }

  // ───────────── Attaques ─────────────
  const dmgMul = () => G.mods.dmg * G.boost.dmg * Status.mods(PL.fx).dmg * (PL.rushT > 0 ? 1.25 : 1) * (XD.k(G.boost, 'bond') && mateNear() ? 1 + XD.k(G.boost, 'bond') : 1);
  // Critique : ×2, ou plus avec l'atout Frappe fatale ; synergie Exécution : ×1,3 en plus pendant un combat de boss.
  const crit = () => (Math.random() < G.boost.crit ? XD.k(G.boost, 'critMul') * (W.boss && XD.hasSyn(G.boost, 'execution') ? 1.3 : 1) : 1);
  // Visée automatique (clavier et tactile, 4.4.1) : cible la plus proche, même derrière, verrouillée tant qu'aucune autre n'est nettement plus proche.
  // On peut donc s'éloigner d'un ennemi tout en le visant. Au clavier, rien ne change.
  // Visée assistée : réglage de l'appareil du joueur (pour l'allié de la coop, celui de l'appareil de l'ami).
  // 4.4.1 : visée automatique au clavier comme au tactile (réglage « Visée automatique », activé par défaut).
  const assisted = () => (PL && PL.ally ? !!PL.assist : !(save().opts && save().opts.assist === false));
  // Cible verrouillée : l'ennemi visible le plus proche à portée, devant OU derrière (léger avantage à celui de devant).
  // On la garde tant qu'elle reste valable, sauf si un autre ennemi devient nettement plus proche : pas de cible qui saute sans cesse.
  const AIM = { reach: 560, meleeReach: 140, keep: 1.15, swap: 0.6, behind: 1.15, stuck: 1.5 };
  function pickTarget() {
    const reach = melee() ? AIM.meleeReach : AIM.reach, list = [];
    const add = (o, x, a) => { const d = Math.hypot(x - PL.x, a - PL.alt - 26); if (d < reach * AIM.keep && onScreen(x, 0)) list.push({ o, x, a, d, s: d * ((x - PL.x) * PL.facing < -10 ? AIM.behind : 1) }); };
    for (const e of W.enemies) if (!e.dead && !(e.portal && e.born > 0) && e.type !== 'goldbat') add(e, e.x, e.alt + (e.def.fly ? 0 : e.h / 2));
    if (W.boss && W.boss.state === 'fight') { const c = B.center(W.boss); add(W.boss, c.x, c.a); }
    // Une cible tenue sous le feu sans être touchée (cachée, invulnérable, hors ligne de tir) est laissée de côté 2 s.
    if (W.t - (PL.shotAt || -9) > 0.6) PL.tgtAt = W.t; // nouvel engagement
    PL.shotAt = W.t;
    let cur = PL.tgt && list.find(c => c.o === PL.tgt);
    if (cur && W.t - Math.max(PL.tgtAt || 0, cur.o.lastHit || 0) > AIM.stuck) { PL.skip = cur.o; PL.skipEnd = W.t + 2; cur = null; }
    const pool = list.filter(c => c.d < reach && !(c.o === PL.skip && W.t < PL.skipEnd)), best = (pool.length ? pool : list.filter(c => c.d < reach)).sort((p, q) => p.s - q.s)[0];
    const pick = cur && !(best && best.o !== cur.o && best.d < cur.d * AIM.swap) ? cur : best || null;
    if ((pick && pick.o) !== PL.tgt) PL.tgtAt = W.t;
    PL.tgt = pick ? pick.o : null;
    return pick;
  }
  Bt.target = () => (PL && PL.tgt) || null;
  // Au moment de tirer : se tourner vers la cible (même derrière) ; le regard reste tenu le temps du tir.
  function assistFacing() {
    if (!assisted()) { PL.tgt = null; return null; }
    const t = pickTarget(); if (!t) return null;
    const dir = Math.sign(t.x - PL.x); if (dir && Math.abs(t.x - PL.x) > 6 && dir !== PL.facing) PL.facing = dir;
    PL.aimT = 0.28; return t;
  }
  // Bout du canon, là où l'arme est dessinée (le héros la tient plus haut) : les tirs en sortent visuellement.
  const gripOf = () => ((W.director && W.director.hero && LR.Hero) || (G.mods.ch && G.mods.ch.kind === 'hero') ? heroGrip('attack', 0, 0) : { x: 15, y: 20, s: 22 });
  // Bout du canon, l'arme pivotée de `ang` autour de la poignée (ang > 0 : vers le haut), comme elle est dessinée.
  function muzzle(ang = 0) {
    if (melee()) return { x: PL.x, a: PL.alt + 26 };
    const hp = gripOf(), m = LR.VFX ? LR.VFX.muzzleOf(W.weapon.id, hp.s + 6) : [18, 0], c = Math.cos(ang), s = Math.sin(ang);
    return { x: PL.x + PL.facing * (hp.x + m[0] * c + m[1] * s), a: PL.alt + hp.y + m[0] * s - m[1] * c };
  }
  // Angle de l'arme vers la cible, mesuré depuis la poignée : jusqu'à 55° vers le haut, et un peu au-delà de la verticale
  // vers le bas (un ennemi juste sous les pieds, en contrebas d'une plateforme, est atteint).
  function aimFromGrip(t) {
    const hp = gripOf(), dx = (t.x - PL.x - PL.facing * hp.x) * PL.facing, da = t.a - PL.alt - hp.y;
    if (Math.abs(t.x - PL.x) < 24 && da > -60) return 0; // ennemi au contact : tir droit (le trajet part du corps et le touche), pas dans le sol
    return clamp(Math.atan2(da, dx), -1.75, 0.96);
  }
  Bt.muzzle = () => muzzle(PL.aimAng || 0);
  // Canon à charge : la charge monte tant que l'attaque est tenue (la cadence l'accélère), le tir part au relâchement.
  function chargeTick(dt) {
    if (PL.dead) { PL.chg = 0; return; }
    if (input.attack && PL.atkCd <= 0) {
      const was = PL.chg || 0, rateK = G.boost.rate * (G.mods.rate || 1) * (W.ammo > 0 ? 1.6 : 1);
      PL.chg = Math.min(1, was + (dt * rateK) / W.weapon.charge); PL.charging = true;
      if (was < 1 && PL.chg >= 1) E.sfx('chargeFull');
    } else if (PL.charging || (PL.atkBuf > 0 && PL.atkCd <= 0)) { attack(); PL.charging = false; PL.chg = 0; }
  }
  // Rayon prisme : chaque coup sur la même cible renforce le suivant (jusqu'à x2) ; une autre cible ou une pause remet à zéro.
  function focusK(target) {
    const f = W.focus, same = f && f.t === target && W.t - f.at < 0.6, n = same ? Math.min(4, f.n + 1) : 0;
    if (n === 4 && f.n === 3) E.floatText('FOCUS ×2', target.x, E.GY - (target.alt || 0) - 60, GOLD, 16);
    W.focus = { t: target, n, at: W.t };
    return 1 + 0.25 * n;
  }
  function attack() {
    if (PL.atkCd > 0 || PL.dead) return;
    PL.atkBuf = 0;
    const tgt = assistFacing(), ang = tgt && !melee() ? aimFromGrip(tgt) : null;
    PL.aimAng = ang; PL.aimFrom = muzzle(ang || 0); PL.aimAt = tgt;
    if (ang !== null) { PL.aimRot = ang; PL.aimHold = 0.35; }
    const rateK = G.boost.rate * (G.mods.rate || 1) * (W.ammo > 0 ? 1.6 : 1);
    if (melee()) {
      PL.combo = PL.comboT > 0 ? (PL.combo + 1) % 3 : 0; PL.comboT = 0.7;
      const big = PL.combo === 2 && G.mods.ch.perk.id === 'blade';
      PL.atkT = 0.32; PL.atkCd = 0.34 / rateK; W.swing++;
      const sw = { id: W.swing, t: 0, dmg: 26 * dmgMul() * G.mods.melee * (big ? 1.6 : 1), range: big ? 96 : 78 };
      W.slash = sw; E.sfx('slash');
    } else {
      const w = W.weapon, m = G.mods; PL.atkT = 0.12; PL.atkCd = w.rate / rateK;
      if (w.mine) { layMine(w, m); return; }
      // Marteau sismique : onde au sol, sauf si la cible la plus proche vole : tir direct, sans étourdir.
      const aimA = aimAngle(), air = w.quake && aimA > 0.35, n = w.pellets || 1, aim = w.quake && !air ? 0 : aimA, k = w.charge ? PL.chg || 0 : 0;
      for (let i = 0; i < n; i++) {
        const a = aim + (n > 1 ? (i / (n - 1) - 0.5) * w.spread : 0) + (w.spread && n === 1 ? rand(-w.spread, w.spread) : 0);
        const mz = PL.aimFrom || muzzle();
        // Le tir part du bout du canon ; sa première image est tracée depuis le centre du corps (sx, sa) : un ennemi collé au joueur est toujours touché.
        const close = PL.aimAt && Math.abs(PL.aimAt.x - PL.x) < 24 && Math.abs(PL.aimAt.a - PL.alt - 26) < 40; // cible au contact : le trajet part du corps à sa hauteur (petit ennemi collé)
        const shot = { x: mz.x, a: mz.a, sx: close ? PL.x - PL.facing * 6 : PL.x + PL.facing * 4, sa: close ? PL.aimAt.a : PL.alt + 26, vx: Math.cos(a) * w.speed * PL.facing, va: Math.sin(a) * w.speed, dmg: w.dmg * dmgMul() * (m.weaponDmg || 1) * crit(), pierce: w.pierce || 0, splash: (w.splash || 0) * (m.splashK || 1), life: 1.2, hit: new Set(), // part du centre : touche aussi un ennemi au contact
          kind: w.shot || w.id, col: w.col || (LR.VFX ? LR.VFX.col(w.id) : null), lv: wlv(), t: 0, chain: w.chain ? w.chain + (m.chainBonus || 0) : 0, slow: w.slow ? w.slow + (m.slowBonus || 0) : 0, boomer: w.boomer || 0, back: false, g: 0 };
        if (w.lob) Object.assign(shot, lobShot(w), { g: w.lob, life: 2.2 });
        if (w.charge) Object.assign(shot, { dmg: shot.dmg * (1 + 3.5 * k), pierce: k >= 1 ? 99 : 0, big: k });
        if (w.quake && !air) Object.assign(shot, { a: groundUnder() + 6, va: 0, life: 1.1, stun: w.quake + (m.stunBonus || 0) });
        if (w.focus) shot.focus = 1;
        if (w.sigil) Object.assign(shot, { sigil: w.sigil, shards: w.shards, life: 1.6 });
        if (w.boomer) shot.life = 2.4;
        W.bullets.push(shot);
        if (i === 0 && LR.VFX) LR.VFX.muzzle(w.id, mz.x, E.GY - mz.a, PL.facing, shot.lv);
      }
      PL.recoil = w.charge ? 0.1 + 0.2 * k : 0.1;
      E.sfx(w.sigil ? 'comet' : w.lob ? 'dash' : w.chain ? 'laser' : w.charge ? (k >= 1 ? 'chargeShot' : 'shoot') : w.quake ? 'quake' : w.focus ? 'prism' : 'shoot');
      E.emit(PL.x + PL.facing * 22, E.GY - PL.alt - 26, 3, { c: G.pal(E.clock).glow, sp: 120, life: 0.15, size: 8 });
    }
  }
  // Hauteur du sol sous le joueur (sol ou dessus d'un bloc) : les mines et l'onde sismique y courent.
  function groundUnder() {
    if (PL.onGround) return PL.alt;
    const b = blockAt(PL.x, 0); return b && b.alt <= PL.alt ? b.alt : 0;
  }
  // Semeur de mines : la mine est lancée sous l'ennemi au sol le plus proche devant soi (sinon un ennemi qui tire
  // à distance n'y marcherait jamais) ; la plus ancienne disparaît quand le maximum est atteint.
  function layMine(w, m) {
    const mines = W.bullets.filter(b => b.kind === 'mine'), max = w.mine + (m.mineBonus || 0);
    if (mines.length >= max) W.bullets.splice(W.bullets.indexOf(mines[0]), 1);
    // Ennemi au sol ou sur une plateforme : la mine atterrit sous ses pieds, à sa hauteur (un tireur posté en hauteur ne descendrait jamais).
    let x = PL.x + PL.facing * 40, best = 340, floor = null;
    for (const e of W.enemies) { const d = (e.x - PL.x) * PL.facing; if (!e.dead && !e.def.fly && !e.leap && d > 0 && d < best) { best = d; x = e.x; floor = e.alt; } }
    // Aucun ennemi au sol à portée : sous le volant le plus proche (un drone qui plane ne passerait jamais au-dessus).
    if (best === 340) for (const e of W.enemies) { const d = (e.x - PL.x) * PL.facing; if (!e.dead && e.def.fly && d > -20 && d < best && e.alt - PL.alt < 300) { best = d; x = e.x; } }
    if (W.boss && W.boss.state === 'fight') { const c = B.center(W.boss), d = (c.x - PL.x) * PL.facing; if (d > -20 && d < 320 && d < best) x = c.x; }
    x = inArena(x, 10);
    if (Math.abs(x - PL.x) > 60) E.emit(x, E.GY - PL.alt - 10, 6, { c: w.col, sp: 120, life: 0.3, size: 6 });
    W.bullets.push({ x, a: (floor !== null ? floor : groundUnder()) + 4, vx: 0, va: 0, dmg: w.dmg * dmgMul() * (m.weaponDmg || 1) * crit(), splash: w.splash * (m.splashK || 1), life: 30, hit: new Set(), kind: 'mine', col: w.col, t: 0, arm: 0.45, pierce: 0 });
    E.sfx('minePlace');
  }
  // Visée assistée : vise la cible la plus proche devant soi, jusqu'à 55° vers le haut et à la verticale vers le bas.
  function aimAngle() {
    // Cible verrouillée : angle exact depuis le bout du canon (le regard est déjà tourné vers elle).
    if (PL.aimAng != null) return PL.aimAng;
    let best = null, bd = 700;
    const consider = (x, a) => { const dx = (x - PL.x) * PL.facing, d = Math.hypot(dx, a - PL.alt - 26); if (dx > -10 && d < bd) { bd = d; best = [Math.max(1, dx), a - PL.alt - 26]; } };
    for (const e of W.enemies) if (!e.dead && onScreen(e.x)) consider(e.x, e.alt + (e.def.fly ? 0 : e.h / 2));
    if (W.boss && W.boss.state === 'fight') { const c = B.center(W.boss); consider(c.x, c.a); }
    return best ? clamp(Math.atan2(best[1], best[0]), -Math.PI / 2, 0.96) : 0;
  }
  // Tir en cloche : la trajectoire est calculée pour retomber sur la cible la plus proche devant soi, même en contrebas.
  function lobShot(w) {
    let best = null, bd = 760;
    const consider = (x, a) => { const dx = (x - PL.x) * PL.facing, d = Math.hypot(dx, a - PL.alt - 26); if (dx > -10 && d < bd) { bd = d; best = [x, a]; } };
    for (const e of W.enemies) if (!e.dead && onScreen(e.x)) consider(e.x, e.alt + (e.def.fly ? 0 : e.h / 2));
    if (W.boss && W.boss.state === 'fight') { const c = B.center(W.boss); consider(c.x, c.a); }
    if (PL.aimAt) { best = [PL.aimAt.x, PL.aimAt.a]; bd = Math.hypot(PL.aimAt.x - PL.x, PL.aimAt.a - PL.alt - 26); } // cible verrouillée (même derrière)
    if (!best) return { vx: PL.facing * w.speed * 0.8, va: 320 };
    const T = clamp(bd / w.speed, 0.4, 0.85), o = PL.aimFrom || { x: PL.x + PL.facing * 4, a: PL.alt + 26 }; // départ : le bout du canon
    return { vx: (best[0] - o.x) / T, va: (best[1] - o.a + 0.5 * w.lob * T * T) / T };
  }
  // Foudre : rebondit de proche en proche sur les ennemis pas encore touchés par ce tir.
  function chainFrom(shot, from) {
    let src = from;
    for (let k = 0; k < shot.chain; k++) {
      let next = null, best = 170;
      for (const o of W.enemies) if (!o.dead && !shot.hit.has(o)) { const d = Math.hypot(o.x - src.x, o.alt - src.alt); if (d < best) { best = d; next = o; } }
      if (!next) return;
      shot.hit.add(next); W.arcs.push({ x0: src.x, a0: src.alt + src.h / 2, x1: next.x, a1: next.alt + next.h / 2, t: 0.16, col: shot.col });
      hurtEnemy(next, shot.dmg * 0.6, Math.sign(next.x - src.x) || 1);
      src = next;
    }
  }
  function blast(x, a, radius, dmg, skip, col) {
    for (const o of W.enemies) if (!o.dead && o !== skip && Math.hypot(o.x - x, o.alt + (o.def.fly ? 0 : o.h / 2) - a) < radius) hurtEnemy(o, dmg, Math.sign(o.x - x) || 1);
    if (LR.VFX) LR.VFX.explosion(x, E.GY - a, radius, col || HZ2); else { E.emit(x, E.GY - a, 1, { c: col || HZ2, life: 0.35, size: radius, kind: 2 }); E.emit(x, E.GY - a, 14, { c: col || HZ2, sp: 300, life: 0.45, size: 9 }); }
    E.sfx('boom'); E.shake(4, 0.15);
  }
  // ───────────── 4.6 : ROOKY, le compagnon légendaire ─────────────
  // Il suit son joueur (derrière lui, à sa hauteur), s'assoit quand tout est calme et, rechargé, lance une onde de choc
  // circulaire autour du joueur dès qu'un ennemi est à portée : dégâts, recul, court étourdissement. Le boss subit les
  // dégâts sans recul. État en nombres simples : il part tel quel vers l'ami en coop.
  function newRooky(p, lv) {
    const r = Math.max(0, Math.min(D.ROOKY.max, Math.floor(+lv.r) || 0)), d = Math.max(0, Math.min(D.ROOKY.max, Math.floor(+lv.d) || 0));
    return { x: p.x - 40, alt: 0, vy: 0, facing: 1, walkT: 0, moving: false, cd: 2.5, castT: -1, ringT: -1, r, d, stage: D.ROOKY.stage(r, d),
      radius: D.ROOKY.radius(r), dmg: D.ROOKY.dmg(d), push: D.ROOKY.push(d) };
  }
  Bt.rooky = () => (PL && PL.rk) || null;
  // Compte à rebours affiché : la recharge (D.ROOKY.cd) ne s'écoule qu'une fois l'animation d'attaque finie, comme dans rookyTick.
  Bt.rookyTimer = () => { const k = PL && PL.rk; return !k ? null : k.castT >= 0 ? { fire: true, left: 0 } : { fire: false, left: Math.max(0, k.cd), stage: D.ROOKY.stage(k.r, k.d) }; };
  function rookyTick(k, dt) {
    const tx = PL.x - PL.facing * 42, dx = tx - k.x;
    k.moving = Math.abs(dx) > 6;
    if (k.moving) { k.x += Math.sign(dx) * Math.min(Math.abs(dx), (140 + Math.abs(dx) * 4) * dt); k.facing = Math.sign(dx); k.walkT += dt * (6 + Math.abs(dx) / 20); }
    else k.facing = PL.facing;
    k.alt += (PL.alt - k.alt) * Math.min(1, dt * 8); // il saute sur la même plateforme que son joueur
    if (k.ringT >= 0 && (k.ringT += dt) > 0.55) k.ringT = -1;
    if (k.hits) { for (const h of k.hits) h.t += dt; k.hits = k.hits.filter(h => h.t < 0.4); } // arcs électriques sur les ennemis touchés
    if (k.castT >= 0) {
      const was = k.castT; k.castT += dt;
      if (was < 0.15 && k.castT >= 0.15) rookyWave(k);
      if (k.castT > 0.5) k.castT = -1;
      return;
    }
    if (k.cd > 0) { k.cd -= dt; return; }
    const cx = PL.x, ca = PL.alt + 24, near = W.enemies.some(e => !e.dead && Math.hypot(e.x - cx, e.alt - ca) < k.radius) || (W.boss && W.boss.state === 'fight' && Math.abs(W.boss.x - cx) < k.radius + 40);
    if (near) { k.castT = 0; E.sfx('meow'); E.sfx('rookyCharge'); }
  }
  function rookyWave(k) {
    k.cd = D.ROOKY.cd; k.ringT = 0;
    const cx = PL.x, ca = PL.alt + 24;
    for (const e of W.enemies) {
      if (e.dead) continue;
      const dist = Math.hypot(e.x - cx, e.alt - ca); if (dist >= k.radius) continue;
      const dir = Math.sign(e.x - cx) || 1;
      hurtEnemy(e, k.dmg * dmgMul(), dir);
      rookyHit(k, e.id, e.x, E.GY - e.alt - (e.def.fly ? 0 : e.h / 2));
      if (!e.def.boss) { e.push = (e.push || 0) + dir * k.push * (1 - dist / k.radius * 0.5); e.stunT = Math.max(e.stunT || 0, 0.4); }
    }
    if (W.boss && W.boss.state === 'fight' && Math.abs(W.boss.x - cx) < k.radius + 40) { hitBoss(k.dmg * dmgMul()); const c = B.center(W.boss); rookyHit(k, 'boss', c.x, E.GY - c.a); }
    E.sfx('rookyWave'); E.sfx('rookyZap'); E.shake(3, 0.15);
    E.emit(cx, E.GY - ca, 1, { c: k.stage >= 2 ? '#7df9ff' : '#ffb15c', life: 0.4, size: k.radius * 2, kind: 2 });
    if (LR.VFX && LR.VFX.level() > 0) E.emit(cx, E.GY - ca, 16, { c: k.stage >= 3 ? '#ffd34d' : '#ffd29a', sp: k.radius * 2.4, life: 0.4, size: 6, kind: 1 });
  }
  // Impact sur un ennemi : éclair, étincelles, et arcs électriques qui l'enveloppent 0,4 s (6 au plus : lisible et léger sur mobile).
  const rookyCol = k => (D.ROOKY.stage(k.r, k.d) >= 2 ? '#7df9ff' : '#ffd34d');
  function rookyHit(k, id, x, y) {
    k.hits = k.hits || [];
    if (k.hits.length < 6) k.hits.push({ id, t: 0 });
    E.emit(x, y, 1, { c: '#ffffff', life: 0.12, size: 26, kind: 2 });
    if (LR.VFX && LR.VFX.level() > 0) E.emit(x, y, LR.VFX.level() === 2 ? 7 : 3, { c: rookyCol(k), sp: 260, life: 0.3, size: 5, kind: 1 });
  }
  // Trait brisé qui change à chaque image : l'électricité « vibre » sans rien garder en mémoire.
  function zigzag(g, x0, y0, x1, y1, n, amp) {
    const L = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / L, ny = (x1 - x0) / L; // écart perpendiculaire au trait
    g.beginPath(); g.moveTo(x0, y0);
    for (let i = 1; i < n; i++) { const u = i / n, j = (Math.random() - 0.5) * 2 * amp; g.lineTo(x0 + (x1 - x0) * u + nx * j, y0 + (y1 - y0) * u + ny * j); }
    g.lineTo(x1, y1); g.stroke();
  }
  function drawRookyFx(g, k) {
    const col = rookyCol(k);
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    // Charge (avant l'onde) : étincelles qui tournent autour de ROOKY et halo qui grossit.
    if (k.castT >= 0 && k.castT < 0.15) {
      const u = k.castT / 0.15, cy = E.GY - k.alt - 18;
      glowAt(g, col, k.x, cy, 14 + 22 * u, 0.5 + 0.4 * u);
      g.strokeStyle = col; g.lineWidth = 2;
      for (let i = 0; i < 3; i++) { const a = E.clock * 18 + i * 2.1, r = 22 - 8 * u; zigzag(g, k.x + Math.cos(a) * r, cy + Math.sin(a) * r * 0.7, k.x + Math.cos(a + 0.9) * r, cy + Math.sin(a + 0.9) * r * 0.7, 3, 3); }
    }
    // Arcs sur chaque ennemi touché, qui s'éteignent en 0,4 s.
    for (const h of k.hits || []) {
      const e = h.id === 'boss' ? W.boss && Object.assign({}, B.center(W.boss), { w: 60 }) : W.enemies.find(o => o.id === h.id);
      if (!e) continue;
      const x = e.x, y = h.id === 'boss' ? E.GY - e.a : E.GY - e.alt - (e.def.fly ? 0 : e.h / 2), r = Math.max(18, (e.w || 30) * 0.8), a = Math.min(1, (0.4 - h.t) / 0.2); // pleine intensité, puis fondu
      g.globalAlpha = a; glowAt(g, col, x, y, r * 1.6, 0.45);
      // Chaque arc : halo coloré épais puis cœur blanc (lisible sur tous les décors, sans flou coûteux sur mobile).
      for (let i = 0; i < 3; i++) {
        const t0 = Math.random() * 6.28, t1 = t0 + 1.4 + Math.random() * 1.4, x0 = x + Math.cos(t0) * r, y0 = y + Math.sin(t0) * r, x1 = x + Math.cos(t1) * r, y1 = y + Math.sin(t1) * r;
        g.strokeStyle = col; g.lineWidth = 5; zigzag(g, x0, y0, x1, y1, 5, 6); g.strokeStyle = '#ffffff'; g.lineWidth = 1.8; zigzag(g, x0, y0, x1, y1, 5, 3);
      }
    }
    g.restore();
  }
  // Dessin : l'image de son stade, la marche, l'assise au calme et l'anneau de l'onde (qui s'élargit jusqu'à sa portée).
  function drawRooky(g, k, clock) {
    if (!LR.Rooky || !LR.Pixel) return;
    const y = E.GY - k.alt, st = D.ROOKY.stage(k.r, k.d), sc = LR.Rooky.STAGES[st].scale;
    if (k.ringT >= 0) {
      const u = k.ringT / 0.55, R = k.radius * (0.25 + 0.75 * Math.sqrt(u)), cy = E.GY - PL.alt - 24;
      g.save(); g.globalAlpha = 1 - u; g.strokeStyle = st >= 2 ? '#7df9ff' : '#ffb15c'; g.lineWidth = 6 * (1 - u) + 2;
      g.beginPath(); g.ellipse(PL.x, cy, R, R * 0.8, 0, 0, Math.PI * 2); g.stroke();
      // Anneau électrique brisé par-dessus l'onde (16 segments, redessinés à chaque image).
      g.strokeStyle = '#ffffff'; g.lineWidth = 1.6; g.beginPath();
      for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI * 2, j = i % 16 ? 1 + (Math.random() - 0.5) * 0.14 : 1; g.lineTo(PL.x + Math.cos(a) * R * 0.86 * j, cy + Math.sin(a) * R * 0.69 * j); }
      g.stroke(); g.restore();
    }
    const pose = k.castT >= 0 ? 'cast' : k.moving ? 'walk' + (Math.floor(k.walkT) % 4) : 'sit';
    const img = LR.Pixel.image('rooky:' + pose + st, () => LR.Rooky.side(pose, st));
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(k.x, E.GY + 2, 14 * sc, 3, 0, 0, Math.PI * 2); g.fill();
    if (st >= 3) glowAt(g, '#ffd34d', k.x, y - 18, 30, 0.35); else if (st >= 2) glowAt(g, '#7df9ff', k.x, y - 16, 24, 0.25);
    // Attaque lisible : ROOKY se ramasse pendant la charge puis bondit au moment de l'onde.
    const ready = k.cd <= 0 && k.castT < 0, bob = pose === 'sit' ? Math.sin(clock * 2) * 0.4 : k.castT >= 0.15 ? -Math.sin(Math.min(1, (k.castT - 0.15) / 0.35) * Math.PI) * 10 : k.castT >= 0 ? 2 : 0;
    LR.Pixel.draw(g, img, k.x, y + 2 + bob, 0.8 * sc, { flip: k.facing < 0 });
    if (ready && st >= 1) glowAt(g, st >= 2 ? '#7df9ff' : '#ffd34d', k.x + k.facing * 14 * sc, y - 30 * sc, 8, 0.6 + Math.sin(clock * 6) * 0.2); // prêt : son médaillon brille
    drawRookyFx(g, k);
  }
  // ───────────── 4.6 : Comète du Créateur — sceau, nova et éclats chercheurs ─────────────
  const COMET = { nova: 0.5, shard: 0.25, radius: 72, shardSpeed: 620 };
  function brand(e, b) { e.sigil = { t: b.sigil, max: b.sigil, dmg: b.dmg, n: b.shards || 0, col: b.col, lv: b.lv || 0 }; E.sfx('chargeFull'); }
  const centerOf = e => (e === W.boss ? B.center(e) : { x: e.x, a: e.alt + (e.def.fly ? 0 : e.h / 2) });
  function detonate(e) {
    const s = e.sigil; e.sigil = null;
    const c = centerOf(e), dmg = s.dmg * COMET.nova;
    if (e === W.boss) { if (W.boss.state === 'fight') hitBoss(dmg); blast(c.x, c.a, COMET.radius, dmg, null, s.col); }
    else { if (!e.dead) hurtEnemy(e, dmg, 1); blast(c.x, c.a, COMET.radius, dmg, e, s.col); }
    if (LR.VFX) LR.VFX.cometNova(c.x, E.GY - c.a, COMET.radius, s.col);
    E.sfx('nova');
    // Éclats : chacun vers un ennemi différent (jamais la cible marquée) ; sans autre cible, ils se dispersent.
    const others = W.enemies.filter(o => !o.dead && o !== e).sort((p, q) => Math.hypot(p.x - c.x, p.alt - c.a) - Math.hypot(q.x - c.x, q.alt - c.a));
    for (let i = 0; i < s.n; i++) {
      const tg = others[i % Math.max(1, others.length)], a = -Math.PI / 2 + (i - (s.n - 1) / 2) * 0.9;
      W.bullets.push({ x: c.x, a: c.a, vx: Math.cos(a) * 260, va: -Math.sin(a) * 260, dmg: s.dmg * COMET.shard, pierce: 0, splash: 0, kind: 'shard', col: s.col, lv: s.lv, t: 0, life: tg ? 1.4 : 0.45,
        home: tg ? tg.id : -1, chain: 0, slow: 0, boomer: 0, back: false, g: 0, hit: new Set(e === W.boss ? [] : [e]), bossHit: e === W.boss }); // jamais la cible d'origine
    }
  }
  function homeIn(b, dt) {
    const tg = b.home >= 0 && W.enemies.find(o => o.id === b.home && !o.dead);
    if (!tg) return;
    const c = centerOf(tg), dx = c.x - b.x, da = c.a - b.a, d = Math.hypot(dx, da) || 1, k = Math.min(1, dt * (3 + b.t * 10));
    b.vx += ((dx / d) * COMET.shardSpeed - b.vx) * k; b.va += ((da / d) * COMET.shardSpeed - b.va) * k;
  }
  function tickSigils(dt) {
    for (const e of W.enemies) if (e.sigil && (e.sigil.t -= dt) <= 0) detonate(e);
    if (W.boss && W.boss.sigil && (W.boss.sigil.t -= dt) <= 0) detonate(W.boss);
  }
  // Un projectile du joueur, une image. Renvoie true quand il disparaît.
  function stepShot(b, dt) {
    b.t += dt; b.life -= dt;
    if (b.kind === 'mine') { // déclenchée par un ennemi proche du sol (ou un boss), une fois armée
      if (b.life <= 0) return true;
      if (b.t < b.arm) return false;
      // Au sol : un ennemi qui marche dessus. Volant : la mine bondit vers lui s'il passe au-dessus (sinon une partie aux mines se bloquerait).
      const near = W.enemies.find(e => !e.dead && (e.def.fly ? Math.abs(e.x - b.x) < 40 + e.w / 2 && e.alt - b.a < 320 && e.alt >= b.a - 10 : Math.abs(e.x - b.x) < 26 + e.w / 2 && e.alt - b.a < 40 && e.alt + e.h > b.a - 10));
      const bb = W.boss && W.boss.state === 'fight' && B.box(W.boss), onBoss = bb && b.x > bb.x - 20 && b.x < bb.x + bb.w + 20 && bb.y < b.a + 320;
      if (!near && !onBoss) return false;
      const ba = near ? (near.def.fly ? near.alt + near.h / 2 : b.a + 10) : Math.max(b.a + 10, bb.y + 20);
      if (ba > b.a + 30) E.emit(b.x, E.GY - b.a, 8, { c: b.col, sp: 160, life: 0.3, size: 6, ang: -Math.PI / 2, spread: 0.3 });
      blast(b.x, ba, b.splash, b.dmg, null, b.col);
      if (onBoss) hitBoss(b.dmg);
      return true;
    }
    if (b.boomer) {
      if (!b.back && b.t >= b.boomer) { b.back = true; b.hit = new Set(); b.bossHit = false; }
      if (b.back) { // retour vers le joueur : accélère vers sa position actuelle
        const dx = PL.x - b.x, da = PL.alt + 26 - b.a, d = Math.hypot(dx, da) || 1;
        b.vx += ((dx / d) * 900 - b.vx) * Math.min(1, dt * 7); b.va += ((da / d) * 900 - b.va) * Math.min(1, dt * 7);
        if (d < 26) return true;
      }
    }
    if (b.home != null) homeIn(b, dt);
    if (b.g) b.va -= b.g * dt;
    const px = b.sx != null ? b.sx : b.x, pa = b.sa != null ? b.sa : b.a; // trajet de l'image : un tir rapide ne traverse plus un ennemi sans le toucher
    b.sx = b.sa = null;
    b.x += b.vx * dt; b.a += b.va * dt;
    const x0 = Math.min(px, b.x), x1 = Math.max(px, b.x), a0 = Math.min(pa, b.a), a1 = Math.max(pa, b.a);
    const crosses = r => x1 > r.x && x0 < r.x + r.w && a1 > r.y && a0 < r.y + r.h;
    if (b.g && b.a <= 6) { blast(b.x, 8, b.splash, b.dmg * 0.8, null, b.col); if (W.boss && W.boss.state === 'fight' && Math.hypot(W.boss.x - b.x, B.center(W.boss).a - 8) < b.splash) hitBoss(b.dmg * 0.8); return true; }
    if (b.life <= 0) return true;
    // Sorti de l'écran ou arrivé au sol : on vérifie quand même ce que le trajet de cette image a touché (tir vers le bas, ennemi au contact).
    const gone = !b.boomer && !b.g && (!onScreen(b.x, 20) || b.a < 0);
    for (const e of W.enemies) {
      if (e.dead || b.hit.has(e) || (b.home != null && e.id !== b.home)) continue; // un éclat ne touche que sa proie
      if (!crosses(ebox(e))) continue;
      if (b.stun && e.def.fly) continue; // l'onde reste au sol
      b.hit.add(e);
      if (LR.VFX) LR.VFX.impact(b, e.x, E.GY - e.alt - (e.def.fly ? 0 : e.h / 2));
      if (b.stun) { e.stunT = Math.max(e.stunT || 0, b.stun); E.emit(e.x, E.GY - e.alt - e.h, 6, { c: b.col, sp: 120, life: 0.4, size: 6 }); }
      if (b.focus) { hurtEnemy(e, b.dmg * focusK(e), Math.sign(b.vx) || 1); return true; }
      if (b.sigil) { hurtEnemy(e, b.dmg, Math.sign(b.vx) || 1); brand(e, b); return true; }
      if (b.home != null) { hurtEnemy(e, b.dmg, Math.sign(b.vx) || 1); return true; }
      if (b.slow) { e.slowT = b.slow; E.emit(e.x, E.GY - e.alt - e.h / 2, 5, { c: b.col, sp: 90, life: 0.5, size: 6 }); }
      hurtEnemy(e, b.dmg, Math.sign(b.vx) || 1);
      if (b.chain) chainFrom(b, e);
      if (b.splash) blast(b.x, b.a, b.splash, b.dmg * 0.6, e, b.col);
      if (b.pierce-- <= 0) return true;
    }
    if (W.boss && W.boss.state === 'fight' && !b.bossHit) {
      const bb = B.box(W.boss);
      if (crosses(bb)) { if (LR.VFX) LR.VFX.impact(b, b.x, E.GY - b.a); hitBoss(b.focus ? b.dmg * focusK(W.boss) : b.dmg); if (b.sigil) brand(W.boss, b); if (!b.boomer && !b.stun) return true; b.bossHit = true; }
    }
    return gone;
  }

  function slashTick(dt) {
    const s = W.slash; if (!s) return;
    s.t += dt;
    if (s.t > 0.2) { W.slash = null; return; }
    if (s.t < 0.04) return;
    const x0 = PL.facing > 0 ? PL.x : PL.x - s.range, hb = { x: x0, y: PL.alt - 6, w: s.range, h: 66 };
    for (const e of W.enemies) if (!e.dead && !e.swings.has(s.id) && D.overlap(hb, ebox(e))) { e.swings.add(s.id); hurtEnemy(e, s.dmg * crit(), PL.facing); }
    if (W.boss && W.boss.state === 'fight' && !W.boss['s' + s.id] && D.overlap(hb, B.box(W.boss))) { W.boss['s' + s.id] = 1; hitBoss(s.dmg); }
  }
  function hitBoss(n) {
    const b = W.boss; if (!b) return;
    b.lastHit = W.t;
    if (b.def.extreme && LR.X && b.state === 'fight') { n = LR.X.onHit(b, n, bossCtx()); if (n <= 0) return; } // bouclier, miroir, invulnérabilité
    n *= XD.k(G.boost, 'boss'); // Tueur de titans
    E.floatText(Math.round(n), b.x + rand(-20, 20), E.GY - b.alt - 30, '#ffffff', 15); E.sfx('hit');
    if (b.state === 'fight') LR.Build.logDeal(W.log, n);
    if (B.damage(b, n)) bossDefeated();
  }

  // ───────────── Ennemis ─────────────
  function spawnEnemy(type, opts = {}) {
    const def = ENEMIES[type], scale = D.enemyScale(W.wave), VW = E.VW, m = arena();
    // Les ennemis entrent juste hors de la vue, sans sortir du niveau.
    let side = opts.x != null ? opts.x : Math.random() < 0.5 ? camX() - 30 : camX() + VW + 30, portal = false;
    // Certaines maps ouvrent des portails dans l'arène, jamais près du joueur, avec un délai d'avertissement.
    if (opts.x == null && !def.fly && Math.random() < 0.35) {
      const free = m.portals.filter(x => Math.abs(x - PL.x) > 200);
      if (free.length) { side = free[Math.floor(Math.random() * free.length)]; portal = true; }
    }
    // Nuit de la faille (vague 75 et après) : plus d'élites, et des ennemis plus rapides (D.nightSpeed).
    const elite = !opts.mini && type !== 'goldbat' && Math.random() < D.eliteChance(W.wave);
    const hp = def.hp * scale * (elite ? 2.4 : 1);
    const e = { id: (W.eid = (W.eid || 0) + 1), type, def, x: side, alt: def.fly ? flyAlt() : 0, vx: 0, va: 0, hp, maxHp: hp, facing: side < midView() ? 1 : -1, t: rand(0, 3),
      atkT: rand(1, 2.5), state: 'move', stT: 0, elite, mini: opts.mini || null, sc: opts.scale || 1, hitT: 0, dead: false, deadT: 0, swings: new Set(), life: type === 'goldbat' ? 9 : 1e9,
      speed: def.speed * (elite ? 1.25 : 1) * (opts.speedK || 1) * D.nightSpeed(W.wave), w: def.w * (opts.scale || 1), h: def.h * (opts.scale || 1) };
    e.born = portal ? 0.9 : 0.3; e.portal = portal;
    E.emit(clamp(e.x, camX() + 14, camX() + VW - 14), E.GY - e.alt - e.h / 2, 1, { c: elite ? GOLD : '#b44dff', life: 0.3, size: 26 * e.sc, kind: 2 }); // portail d'arrivée
    if (type === 'turret') {
      const pick = list => list[Math.floor(Math.random() * list.length)];
      // Emplacement libre : loin du joueur, hors blocs et dangers, jamais sur un autre pylône (empilés, on n'en verrait qu'un).
      const gap = x => Math.min(1e9, ...W.enemies.filter(o => o.type === 'turret' && !o.dead).map(o => Math.abs(o.x - x)));
      let spots = m.turrets.filter(x => Math.abs(x - PL.x) > 150 && gap(x) >= 60);
      // Écran étroit : on accepte d'abord un pylône un peu plus près du joueur (70 au lieu de 120) plutôt que de les serrer.
      for (const away of [120, 70]) {
        if (spots.length) break;
        const open = [];
        for (let x = E.safeL + 40; x <= levelW() - E.safeR - 40; x += 8) if (Math.abs(x - PL.x) >= away && !blockAt(x, 20) && !m.hazards.some(h => Math.abs(x - h.x) < h.w / 2 + 20)) open.push(x);
        spots = open.filter(x => gap(x) >= 60);
        if (!spots.length && away === 70) { const best = Math.max(0, ...open.map(gap)); spots = open.filter(x => gap(x) === best); }
      }
      e.x = spots.length ? pick(spots) : rand(80 + E.safeL, levelW() - 80 - E.safeR);
      e.alt = 0; e.facing = e.x < PL.x ? 1 : -1; E.emit(e.x, E.GY, 20, { c: HZ, sp: 200, life: 0.5, size: 10, ang: -Math.PI / 2, spread: 1 }); }
    if (opts.mini) { const mb = MINIBOSSES[opts.mini]; e.hp = e.maxHp = mb.hp * D.enemyScale(W.wave); e.speed = mb.speed; e.name = mb.name; e.mcoins = mb.coins; e.mscore = mb.score; e.summonT = 6; }
    W.enemies.push(e);
    return e;
  }
  const CORPSE = 0.9; // durée d'affichage d'un ennemi vaincu (animation de chute puis fondu)
  // Une fois entré dans l'arène, un ennemi ne peut plus en sortir : il reste visible et touchable.
  function keepInside(e) {
    const m = e.w / 2;
    if (!e.inside) e.inside = e.x === inArena(e.x, m);
    else e.x = inArena(e.x, m);
  }
  // Dangers du terrain : ils ne blessent que le joueur.
  function stepMapHazards() {
    for (const hz of arena().hazards) {
      if (Math.abs(PL.x - hz.x) > hz.w / 2 + 8) continue;
      const cyclic = CYCLIC.includes(hz.kind);
      if (!cyclic ? PL.alt < 8 : Maps.arcState(hz, W.t) === 'on' && PL.alt < (HZ_H[hz.kind] || ARC_H)) hurtPlayer(1, hz.fx);
    }
  }
  const ARC_H = 120, SPORE_H = 100, MAX_TURRETS = 3;
  // Pièges cycliques (repos, alerte, actif) et hauteur qu'ils couvrent : les stalactites tombent de haut.
  const CYCLIC = ['arc', 'spore', 'geyser', 'icicle', 'chandelier'], HZ_H = { spore: SPORE_H, geyser: 125, icicle: 300, chandelier: 300 }; // au-delà, un petit écran n'a plus la place de les séparer
  const ebox = e => ({ x: e.x - e.w / 2, y: e.alt + (e.def.fly ? -e.h / 2 : 0), w: e.w, h: e.h });
  function hurtEnemy(e, n, dir) {
    if (e.dead) return;
    e.lastHit = W.t; // la visée sait que sa cible est touchable
    if (e.guard && e.def.armor) n *= e.def.armor; // carapace fermée (Obsidien), pierre (Gargouille)
    if (e.def.front && dir === -e.facing) n *= e.def.front; // bouclier tourné vers le coup (Armure hantée)
    if (W.bannerE && !W.bannerE.dead && e !== W.bannerE) n *= 0.5; // règle « Cible prioritaire » : le porte-étendard protège les autres
    LR.Build.logDeal(W.log, Math.min(n, e.hp)); if (e.hitAt === undefined) e.hitAt = W.t; e.hp -= n; e.hitT = 0.12;
    // Le pylône est fixé au sol et un bond en cours garde sa trajectoire : le recul ne les déplace pas.
    if (!e.mini && e.type !== 'golem' && e.type !== 'turret' && !e.def.heavy && !e.def.fixed && !e.leap) { e.vx = dir * 160; if (!e.def.fly) e.va = 120; }
    E.floatText(Math.round(n), e.x + rand(-10, 10), E.GY - e.alt - e.h - 6, n >= 40 ? GOLD : '#ffffff', n >= 40 ? 17 : 13);
    E.emit(e.x, E.GY - e.alt - e.h / 2, 5, { c: e.elite ? GOLD : HZ, sp: 200, life: 0.3, size: 7 });
    E.sfx('hit');
    if (!W.chain && n > 0) atoutHit(e, n);
    if (e.hp <= 0 && !e.dead) killEnemy(e);
  }
  // Atouts offensifs : arc électrique vers un ennemi proche, onde de choc tous les 8 coups. Jamais en chaîne.
  function atoutHit(e, n) {
    const v = XD.k(G.boost, 'volt'), r = XD.k(G.boost, 'blastR');
    if (!v && !r) return;
    W.chain = true;
    try {
      if (v && Math.random() < v) {
        const o = W.enemies.find(o => o !== e && !o.dead && Math.abs(o.x - e.x) < 220 && Math.abs(o.alt - e.alt) < 160);
        if (o) { W.arcs.push({ x0: e.x, a0: e.alt + e.h / 2, x1: o.x, a1: o.alt + o.h / 2, t: 0.16, col: '#7df9ff' }); hurtEnemy(o, n * 0.4 * (XD.hasSyn(G.boost, 'storm') ? crit() : 1), Math.sign(o.x - e.x) || 1); }
      }
      if (r && PL && (PL.blastN = (PL.blastN || 0) + 1) % 8 === 0) {
        E.emit(e.x, E.GY - e.alt - e.h / 2, 1, { c: '#ffb13e', life: 0.35, size: r, kind: 2 });
        for (const o of W.enemies) if (o !== e && !o.dead && Math.hypot(o.x - e.x, o.alt - e.alt) < r) hurtEnemy(o, n * 0.6, Math.sign(o.x - e.x) || 1);
      }
    } finally { W.chain = false; }
  }
  function killEnemy(e) {
    e.dead = true; e.deadT = 0;
    if (e.hitAt !== undefined) LR.Build.logKill(W.log, W.t - e.hitAt);
    const GY = E.GY, cy = GY - e.alt - e.h / 2;
    if (LR.VFX) LR.VFX.defeat(e.x, cy, e.w * (e.sc || 1), e.elite ? GOLD : HZ); else E.emit(e.x, cy, 18, { c: e.elite ? GOLD : HZ, sp: 320, life: 0.6, size: 10, g: 500 });
    if (e.type === 'bomber') explode(e.x, e.alt + 15, 1);
    // 4.9 finition : retour des pièces au sol. Le montant est partagé exactement entre les pièces (aucun arrondi gonflé) ;
    // elles volent vers le joueur après un court instant, et celles qui restent sont créditées en fin de vague ou de partie.
    const coins = Math.round((e.mcoins || e.def.coins) * (e.elite ? 4 : 1) * rand(0.8, 1.2)), n = Math.min(8, coins);
    for (let i = 0; i < n; i++) W.drops.push({ k: 'coin', v: Math.floor(coins / n) + (i < coins % n ? 1 : 0), x: e.x + rand(-14, 14), alt: e.alt + e.h / 2, vx: rand(-120, 120), va: rand(200, 420), t: 0 });
    if (coins > 0 && (e.mini || e.elite || coins >= 20)) E.floatText(`+${coins} ◆`, e.x, cy - 30, GOLD, 14);
    const r = Math.random();
    if (e.elite || e.mini) W.drops.push({ k: 'medkit', x: e.x, alt: e.alt + 20, vx: 0, va: 300, t: 0 });
    else if (r < 0.07 * ((W.rules || {}).drops || 1)) W.drops.push({ k: 'heart', x: e.x, alt: e.alt + 20, vx: 0, va: 300, t: 0 });
    else if (r < 0.12) W.drops.push({ k: 'ammo', x: e.x, alt: e.alt + 20, vx: 0, va: 300, t: 0 });
    else if (r < 0.16) W.drops.push({ k: 'battery', x: e.x, alt: e.alt + 20, vx: 0, va: 300, t: 0 });
    // Série : éliminations enchaînées en moins de 2,5 s, jusqu'à +50 % de score.
    W.streak = W.streakT > 0 ? W.streak + 1 : 1; W.streakT = 2.5; W.bestStreak = Math.max(W.bestStreak, W.streak);
    if (W.streak >= 5 && W.streak % 5 === 0) { E.floatText(`SÉRIE x${W.streak}`, PL.x, E.GY - PL.alt - 96, '#ff9df5', 20); E.sfx('power'); }
    W.score += Math.round((e.mscore || e.def.score) * (e.elite ? 3 : 1) * (1 + 0.1 * W.wave) * (1 + Math.min(0.5, 0.05 * (W.streak - 1))));
    Status.onSourceGone(PL.fx, e);
    W.kills++; P.stat('kills');
    if (e === W.bannerE) { W.bannerE = null; E.floatText('PORTE-ÉTENDARD ABATTU', e.x, E.GY - e.alt - 60, GOLD, 18); }
    const bat = PL === PLS[0] ? XD.k(G.boost, 'battery') : 0; // Batterie : recharges du joueur local (l'allié gère les siennes sur son appareil)
    if (bat && W.kills % 15 === 0 && G.refreshCooldowns) { G.refreshCooldowns(1 - bat); E.floatText('BATTERIE', PL.x, E.GY - PL.alt - 84, '#7df9ff', 15); }
    if (e.elite || e.mini) hitStop(0.06);
    if (e.elite) { P.stat('elites'); E.floatText('ÉLITE !', e.x, cy - 30, GOLD, 18); if (Math.random() < 0.12) P.reward({ loot: 'rare' }, `elite:${gameId()}:${W.kills}`, 'Élite vaincue'); }
    if (e.type === 'goldbat') { E.sfx('rare'); E.floatText('JACKPOT !', e.x, cy - 30, GOLD, 20); }
    if (G.boost.leech && W.kills % 20 === 0 && PL.hp < PL.maxHp && heal(1)) E.floatText('+1 PV', PL.x, E.GY - PL.alt - 70, '#ff3e8a', 16);
    E.sfx('smash');
  }
  // Bref arrêt sur image sur les coups marquants (désactivé si l'appareil demande moins d'animations).
  const hitStop = s => { if (!E.reduced) W.freeze = Math.max(W.freeze, s); };
  function explode(x, alt, fromEnemy) {
    E.sfx('boom'); E.shake(8, 0.3);
    E.emit(x, E.GY - alt, 30, { c: HZ2, sp: 420, life: 0.6, size: 12 }); E.emit(x, E.GY - alt, 1, { c: HZ2, life: 0.4, size: 90, kind: 2 });
    if (Math.hypot(PL.x - x, PL.alt + 22 - alt) < 90) hurtPlayer(2, null, { type: 'bomber' }); // seul le kamikaze explose
    if (fromEnemy) for (const o of W.enemies) if (!o.dead && Math.hypot(o.x - x, o.alt - alt) < 90) hurtEnemy(o, 40, Math.sign(o.x - x) || 1);
  }
  function enemyAI(e, dt) {
    const GY = E.GY, dx = PL.x - e.x, adx = Math.abs(dx), dir = Math.sign(dx) || 1, d = e.def;
    e.t += dt; if (e.hitT > 0) e.hitT -= dt; e.stT += dt;
    if ((e.life -= dt) <= 0) { e.dead = true; e.deadT = 1; return; }
    // Le regard est verrouillé pendant une attaque ou un bond, et ne tremble pas quand le joueur est au même endroit.
    // ownFacing : l'ennemi gère son regard lui-même (l'Armure hantée se retourne lentement, son bouclier en dépend).
    if (e.type !== 'turret' && !d.ownFacing && !['charge', 'atk', 'crouch'].includes(e.state) && !e.leap && adx > 6) e.facing = dir;
    const kind = LR.Worlds && LR.Worlds.kinds[e.type];
    if (kind) { kind.ai(e, dt, API); return; }
    if (d.fly) {
      let tx = PL.x, ta = PL.alt + 70;
      if (e.type === 'drone') {
        tx = PL.x - dir * 220; ta = 190;
        if (tx !== inArena(tx, e.w)) tx = PL.x + dir * 220; // pas de place de ce côté : il passe de l'autre
      }
      if (e.type === 'goldbat') { tx = PL.x - dir * 400; ta = 200 + Math.sin(e.t * 2) * 60; }
      if (e.type === 'bat' && e.state === 'dive') { tx = e.dx; ta = e.da; if (e.stT > 0.8) e.state = 'move'; }
      else if (e.type === 'bat' && (e.atkT -= dt) <= 0) { e.state = 'dive'; e.stT = 0; e.dx = PL.x; e.da = PL.alt + 20; e.atkT = rand(2, 3.5); }
      flyTo(e, dt, tx, ta, e.speed * (e.state === 'dive' ? 3 : 1));
      if (e.type === 'drone' && e.inside && (e.atkT -= dt) <= 0) { e.atkT = rand(2, 2.8) / (1 + W.wave * 0.03); const ax = PL.x - e.x, aa = PL.alt + 22 - e.alt, dd = Math.hypot(ax, aa) || 1; B.orb(e.x, e.alt, (ax / dd) * 300, (aa / dd) * 300, { col: HZ, r: 7, life: 3 }); E.sfx('shoot'); }
      return;
    }
    // Ennemis au sol
    groundPhysics(e, dt);
    if (e.type === 'turret') {
      if ((e.atkT -= dt) <= 0) {
        e.atkT = 3.6; e.facing = dir;
        const base = PL.onGround ? PL.alt : 0; // vise l'étage où se tient le joueur : une plateforme n'abrite plus
        B.beam(base + 6, base + 36, 1.0, 0.3, HZ, e.facing > 0 ? e.x : -40, e.facing > 0 ? levelW() + 40 : e.x);
      }
      return;
    }
    if (e.leap) return; // en plein bond
    const above = PL.alt - e.alt; // hauteur du joueur par rapport à cet ennemi
    if (e.type !== 'golem' && perch(e, dt, dx)) return;
    dropDown(e, dx);
    if (e.type === 'bomber' && adx < 70 && Math.abs(above) < 80 && e.state !== 'fuse') { e.state = 'fuse'; e.stT = 0; }
    if (e.state === 'fuse') { if (e.stT > 0.7) { e.dead = true; e.deadT = 0; explode(e.x, e.alt + 15, 0); } return; }
    // Le golem est trop lourd pour bondir : il lance un rocher en cloche vers le joueur perché.
    if (e.type === 'golem' && e.state === 'move' && e.inside && above > 70 && (e.rockT = (e.rockT == null ? 1.2 : e.rockT) - dt) <= 0) { e.state = 'throw'; e.stT = 0; }
    if (e.state === 'throw') {
      if (e.stT > 0.7) {
        const T = 0.95, from = e.alt + e.h;
        B.orb(e.x, from, (PL.x - e.x) / T, (PL.alt + 22 - from) / T + 700 * T, { g: 1400, r: 13, col: '#ffb13e', life: 2 });
        E.sfx('smash'); e.state = 'move'; e.rockT = rand(2.4, 3.4);
      }
      return;
    }
    if ((e.type === 'golem') && e.state === 'move' && adx < 320 && Math.abs(above) < 40 && (e.atkT -= dt) <= 0) { e.state = 'wind'; e.stT = 0; e.cdir = dir; }
    if (e.state === 'wind') { if (e.stT > 0.6) { e.state = 'charge'; e.stT = 0; } return; }
    if (e.state === 'charge') { e.x += e.cdir * 460 * dt; e.facing = e.cdir; if (e.stT > 0.8 || e.x < 20 || e.x > levelW() - 20 || blockAt(e.x, e.w / 2)) { e.state = 'move'; e.atkT = rand(2.5, 4); if (e.mini === 'alpha') { B.wave(e.x, -1, 340, 28, '#ffb13e', false); B.wave(e.x, 1, 340, 28, '#ffb13e', false); E.shake(8, 0.3); } } return; }
    if (e.type === 'skel') {
      if (e.state === 'atk') { if (e.stT > 0.45 && !e.struck) { e.struck = true; const hb = { x: e.facing > 0 ? e.x : e.x - 50 * e.sc, y: e.alt, w: 50 * e.sc, h: 46 * e.sc }; if (D.overlap(hb, pbox())) hurtPlayer(e.mini ? 2 : 1); } if (e.stT > 0.8) { e.state = 'move'; e.atkT = 1.2; } return; }
      if (adx < 44 * e.sc && Math.abs(above) < 50 && e.inside && (e.atkT -= dt) <= 0) { e.state = 'atk'; e.stT = 0; e.struck = false; return; }
      if (e.mini && (e.summonT -= dt) <= 0) { e.summonT = 8; spawnEnemy('skel', { x: e.x - 40 }); spawnEnemy('skel', { x: e.x + 40 }); E.sfx('alarm'); }
      if (e.mini && Math.random() < dt * 0.4) { const T = 1, vx = (PL.x - e.x) / T; B.orb(e.x, 80, vx, 0.5 * 1400 * T - 80 / T, { g: 1400, r: 10, bone: true, col: '#e8e0c8' }); }
    }
    walk(e, dt, e.type === 'skel' ? 28 * e.sc : 8, dx);
  }
  function flyTo(e, dt, tx, ta, speed) {
    const x = inArena(tx, e.w / 2), vx = clamp(x - e.x, -speed, speed), va = clamp(ta + Math.sin(e.t * 4) * 20 - e.alt, -speed, speed);
    e.x += (vx + e.vx) * dt; e.alt = clamp(e.alt + va * dt, 30, E.GY - 20); e.vx *= 0.9;
  }
  // Gravité, plateformes et élan de recul.
  function groundPhysics(e, dt) {
    fall(e, dt);
    e.x += e.vx * dt; if (!e.leap) e.vx *= Math.pow(0.02, dt);
  }
  // Joueur posé plus haut : l'ennemi se ramasse (signal visible), puis bondit sur sa plateforme. true : il est occupé.
  // dx : écart au joueur ; l'IA d'origine passe celui mesuré avant le recul de l'image en cours.
  function perch(e, dt, dx = PL.x - e.x) {
    const above = PL.alt - e.alt;
    if (e.leapCd > 0) e.leapCd -= dt;
    if (e.state === 'crouch') {
      if (e.stT > 0.45) {
        e.state = 'move'; e.leapCd = 1.4;
        const s = PL.plat;
        if (s) leap(e, clamp(PL.x, s.x - s.w / 2 + 12, s.x + s.w / 2 - 12), s.alt, s.alt + 40);
      }
      return true;
    }
    if (e.state === 'move' && PL.onGround && PL.plat && above > 40 && Math.abs(dx) < 260 && e.inside && !(e.leapCd > 0) && (e.alt === 0 || e.plat)) { e.state = 'crouch'; e.stT = 0; E.sfx('shoot'); return true; }
    return false;
  }
  // Joueur plus bas : l'ennemi redescend de sa plateforme.
  function dropDown(e, dx = PL.x - e.x) {
    if (e.plat && !e.plat.solid && PL.alt - e.alt < -40 && Math.abs(dx) < e.plat.w) { e.plat = null; e.drop = 0.35; }
  }
  // Marche vers le joueur jusqu'à la distance stop, en sautant les blocs et en redescendant de ceux où il est monté.
  function walk(e, dt, stop, dx = PL.x - e.x) {
    const above = PL.alt - e.alt;
    if (e.state === 'move' && e.plat && e.plat.solid && above < -40) {
      const off = Math.sign(PL.x - e.plat.x) || 1;
      e.walking = true; e.facing = off; e.x += off * e.speed * dt;
      return;
    }
    // Tant qu'il n'est pas entré dans le niveau, il avance : sinon il resterait hors champ, intouchable, et la vague ne finirait pas.
    e.walking = e.state === 'move' && (!e.inside || Math.abs(dx) > stop);
    if (!e.walking) return;
    const way = e.inside ? Math.sign(dx) || 1 : e.x < levelW() / 2 ? 1 : -1, step = e.speed * dt;
    // Un bloc devant : on saute par-dessus, donc personne ne reste coincé contre lui.
    const wall = blockAt(e.x + way * (e.w / 2 + 10), 0);
    if (wall && e.alt < wall.alt - 4 && (e.alt === 0 || e.plat)) {
      const over = wall.x + way * (wall.w / 2 + e.w / 2 + 14);
      leap(e, over, 0, wall.alt + 34);
      return;
    }
    e.x += way * step;
  }
  // Bond en cloche vers (tx, ta) avec un sommet à l'altitude demandée.
  function leap(e, tx, ta, apex) {
    const top = Math.max(apex, e.alt + 20, ta + 20), va = Math.sqrt(2 * GRAVITY * (top - e.alt));
    const air = va / GRAVITY + Math.sqrt((2 * (top - ta)) / GRAVITY);
    e.va = va; e.vx = (tx - e.x) / air; e.leap = true; e.plat = null;
  }
  // Gravité des ennemis au sol : mêmes plateformes que le joueur, traversées en montant, solides en descendant.
  function fall(e, dt) {
    if (e.drop > 0) e.drop -= dt;
    if (e.plat) {
      if (e.va > 0 || Math.abs(e.x - e.plat.x) > e.plat.w / 2 || !arena().surfaces.includes(e.plat)) e.plat = null;
      else return;
    }
    if (!e.va && e.alt <= 0) return;
    const prev = e.alt;
    e.va -= GRAVITY * dt; e.alt += e.va * dt;
    if (e.va < 0 && !(e.drop > 0)) for (const s of arena().surfaces) {
      if (prev >= s.alt && e.alt <= s.alt && Math.abs(e.x - s.x) < s.w / 2) { e.alt = s.alt; e.plat = s; e.va = 0; if (e.leap) { e.leap = false; e.vx = 0; } return; }
    }
    if (e.alt <= 0) { e.alt = 0; e.va = 0; if (e.leap) { e.leap = false; e.vx = 0; } }
  }


  Bt.spawnForTest = (type, x) => spawnEnemy(type, { x });
  Bt.hurtForTest = (e, n) => hurtEnemy(e, n, 1);
  Bt.drawTagForTest = (g, p) => drawTag(g, p); // scénarios de test : un coup porté à un ennemi
  // Ce que les ennemis des mondes (js/worlds/) et le metteur en scène de l'Aventure peuvent utiliser.
  const API = {
    get world() { return W; }, get player() { return PL; }, E, B, arena, inArena,
    spawn: (type, opts) => spawnEnemy(type, opts), boss: def => startBoss(def), level: (level) => setMap(-1, level),
    hurt: (damage, effect, source) => hurtPlayer(damage, effect, source), affect: (id, source) => Bt.affect(id, source),
    strike: box => D.overlap(box, pbox()), onScreen: (x, margin) => onScreen(x, margin == null ? 0 : margin), pinned: () => !Status.mods(PL.fx).walk, physics: groundPhysics, perch, dropDown, walk, fly: flyTo, leap,
  };
  // Les ennemis au sol se repoussent doucement : une file reste lisible au lieu d'un seul tas.
  function separate(dt) {
    const g = W.enemies.filter(e => !e.dead && !e.def.fly && e.type !== 'turret' && !e.def.fixed);
    for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) {
      const a = g[i], b = g[j], min = (a.w + b.w) * 0.42, dx = b.x - a.x;
      if (Math.abs(dx) >= min || Math.abs(a.alt - b.alt) > 20) continue;
      const push = (min - Math.abs(dx)) * Math.min(1, dt * 6) * (dx < 0 ? -1 : 1);
      if (a.state !== 'charge') a.x -= push / 2;
      if (b.state !== 'charge') b.x += push / 2;
    }
  }
  // Rotation du téléphone ou redimensionnement : tout reste dans l'arène.
  Bt.fit = function () {
    if (!W || !PL) return;
    B.span = levelW(); PL.x = inArena(PL.x, 16); PL.alt = Math.min(PL.alt, E.GY - 30);
    Camera.snap(W.cam, PL.x, E.VW, levelW());
    if (PL.plat) { PL.plat = null; PL.onGround = false; }
    const wall = blockAt(PL.x, 12); if (wall && PL.alt < wall.alt) { PL.alt = wall.alt; PL.onGround = false; }
    for (const e of W.enemies) { e.plat = null; if (e.inside) e.x = inArena(e.x, e.w / 2); }
    for (const e of W.enemies) { if (e.type === 'turret') e.x = inArena(e.x, 60); if (e.def.fly) e.alt = Math.min(e.alt, E.GY - 30); }
  };
  // Scène figée pour l'éditeur de commandes : le joueur voit où se placent ses boutons par rapport à l'action.
  Bt.preview = function () {
    Bt.start(); PL.inv = 0; W.phase = 'preview';
    spawnEnemy('scarab', { x: E.VW * 0.66 }); spawnEnemy('skel', { x: E.VW * 0.82 }); spawnEnemy('drone', { x: E.VW * 0.58 });
    for (const e of W.enemies) { e.elite = false; e.hp = e.maxHp; }
  };

  // Rollback : Luckenson « restaure sa dernière sauvegarde ». Temps suspendu, écran qui se recompile, onde de choc qui
  // repousse et blesse les ennemis proches, tirs effacés, 60 % des PV et 3 s d'invulnérabilité. Une seule fois par partie.
  function rollback() {
    PL.rollbackUsed = true; PL.hp = Math.max(2, Math.ceil(PL.maxHp * 0.6)); PL.inv = 3; PL.hurtT = 0; PL.fx = Status.create();
    const x = PL.x, a = PL.alt + 24, dmg = 60 * dmgMul();
    for (const e of W.enemies) if (!e.dead && Math.hypot(e.x - x, e.alt - a) < 240) { hurtEnemy(e, dmg, Math.sign(e.x - x) || 1); e.x += Math.sign(e.x - x || 1) * 90; e.stunT = Math.max(e.stunT || 0, 1); }
    if (W.boss && W.boss.state === 'fight' && Math.abs(W.boss.x - x) < 280) hitBoss(dmg);
    B.hz.length = 0; hitStop(0.35); E.flash = 1; E.shake(16, 0.6); E.sfx('rare');
    if (LR.VFX) LR.VFX.rollback(x, E.GY - a);
    LR.UI.banner('ROLLBACK !', (PL.name || 'Luckenson') + ' restaure sa dernière sauvegarde', '#4dffb8');
  }
  Bt.rollback = () => rollback();
  // ───────────── Dégâts au joueur ─────────────
  function hurtPlayer(n, effect, source) {
    if (PL.dead || PL.inv > 0 || W.hyper > 0 || PL.dashT > 0) return;
    if (W.shield > 0) { E.sfx('shield'); E.emit(PL.x, E.GY - PL.alt - 24, 12, { c: '#7df9ff', sp: 200, life: 0.4, size: 8 }); PL.inv = 0.4; return; }
    // Pare-feu (Luckenson) : un coup bloqué, puis il se recharge.
    if (G.mods.firewall && !(PL.fwT > 0)) { PL.fwT = G.mods.firewall; PL.inv = 0.6; E.sfx('shield'); E.floatText('PARE-FEU', PL.x, E.GY - PL.alt - 70, '#4dffb8', 16); if (LR.VFX) LR.VFX.firewallPop(PL.x, E.GY - PL.alt - 24); return; }
    // Atouts défensifs : Égide (un coup bloqué, puis recharge), Armure (esquive), Protecteur (le partenaire proche pare le coup).
    if (XD.k(G.boost, 'aegis') && !(PL.aegisT > 0)) {
      PL.aegisT = XD.k(G.boost, 'aegis'); PL.inv = 0.6; E.sfx('shield'); E.floatText('ÉGIDE', PL.x, E.GY - PL.alt - 70, '#ffd34d', 16);
      if (XD.hasSyn(G.boost, 'rupture')) { E.emit(PL.x, E.GY - PL.alt - 24, 1, { c: '#ffb13e', life: 0.35, size: 150, kind: 2 }); for (const e of W.enemies) if (!e.dead && Math.hypot(e.x - PL.x, e.alt - PL.alt) < 150) hurtEnemy(e, 40 * dmgMul(), Math.sign(e.x - PL.x) || 1); }
      return;
    }
    // Aucun tirage au sort sans l'atout : les parties de test restent rejouables à l'identique.
    if (XD.k(G.boost, 'armor') && Math.random() < XD.k(G.boost, 'armor')) { PL.inv = 0.4; E.sfx('shield'); E.floatText('PARÉ', PL.x, E.GY - PL.alt - 70, '#c7ccd4', 15); return; }
    const mate = PLS.length > 1 ? mateNear() : null;
    if (mate && XD.k(boostOf(mate), 'ward') && Math.random() < XD.k(boostOf(mate), 'ward')) { PL.inv = 0.4; E.sfx('shield'); E.floatText('PROTÉGÉ', PL.x, E.GY - PL.alt - 70, '#ffb13e', 15); return; }
    if (W.boss) W.bossHit = true;
    n += D.damageBonus(W.wave) + (W.enraged ? 1 : 0); // + règle « Contre la montre » dépassée // les ennemis frappent plus fort à partir des vagues 15 puis 29
    W.waveHit = true; W.streakT = 0; W.streak = 0;
    LR.Build.logHurt(W.log, Math.min(n, PL.hp), source && source.type ? source.type : W.boss ? 'boss:' + W.bossName : effect ? 'piege' : 'coup');
    PL.hp -= n; PL.inv = 1.0; PL.hurtT = 0.3; E.flash = 0.3; E.shake(8, 0.25); E.sfx('hurt'); E.buzz(60);
    if (effect && PL.hp > 0) Bt.affect(effect, source);
    PL.vx = -PL.facing * 260; if (PL.onGround) { PL.vy = 300; PL.onGround = false; PL.plat = null; }
    if (PL.hp <= 0) {
      if (XD.level(G.boost, 'phoenix') && !G.boost.phx) { // Phénix : une fois par partie (gardé dans le point de reprise)
        G.boost.phx = true; PL.hp = PL.maxHp; PL.inv = 2.5 + XD.k(G.boost, 'guard'); E.flash = 0.8; E.sfx('rare');
        E.emit(PL.x, E.GY - PL.alt - 24, 50, { c: '#ff3e8a', sp: 420, life: 0.9, size: 12 }); E.floatText('PHÉNIX !', PL.x, E.GY - PL.alt - 80, '#ff3e8a', 22); return;
      }
      if (G.mods.rollback && !PL.rollbackUsed) { rollback(); return; } // seconde vie de Luckenson (aussi en coop)
      if (!PL.ally && G.trySecond()) { PL.hp = Math.max(2, Math.ceil(PL.maxHp / 2)); PL.inv = 2.2 + XD.k(G.boost, 'guard'); E.flash = 0.8; E.floatText('SECONDE CHANCE !', PL.x, E.GY - PL.alt - 80, '#ff3e8a', 20); B.hz.length = 0; return; }
      PL.hp = 0; die();
    }
  }
  function die() {
    PL.dead = true; PL.deadT = 0; PL.reviveT = 0; E.sfx('death'); E.shake(14, 0.5); E.flash = 0.6;
    E.emit(PL.x, E.GY - PL.alt - 24, 40, { c: G.pal(E.clock).glow, sp: 480, life: 1, size: 12, g: 500 });
    if (!PL.ally) Bt.releaseAll();
    // Coop : la partie continue tant qu'un joueur tient debout ; le mort attend et revient à la vague suivante.
    if (PLS.length > 1 && LR.UI.coopDeath) LR.UI.coopDeath(PL.name || 'Ton ami', !PL.ally);
    if (!living().length) { sweepCoins(); LR.UI.onDeath(); }
  }
  // Coop : un joueur mort revient de lui-même à la fin de la vague (waveCleared), une seule fois, avec ses PV au complet.
  function revive(p, why) {
    if (!p.dead) return;
    Object.assign(p, { dead: false, deadT: 0, reviveT: 0, hp: p.maxHp, inv: 2 + XD.k(boostOf(p), 'guard'), hurtT: 0, fx: Status.create() });
    E.floatText(why, p.x, E.GY - p.alt - 80, '#4dffb8', 20); E.sfx('rare');
  }
  Bt.revive = revive;
  Bt.api = API; // outils et scénarios de test : mêmes accès que les mondes (blesser le joueur courant, etc.)

  // ───────────── Vagues et boss ─────────────
  function nextWave() {
    // Point de reprise écrit AVANT que la vague commence (pas dans la salle cachée).
    if (!W.secret && P.checkpoint) P.checkpoint(Bt.snapshot(W.wave + 1));
    W.wave++; W.waveHit = false; W.waveTotal = 0;
    // 4.8 : vagues 101 à 150 — règle annoncée sur les vagues impaires, boss sur les vagues paires.
    W.ruleIds = XD.rulesFor(W.wave); W.rules = XD.ruleMods(W.wave); W.ruleT = W.rules.timer || 0; W.ruleZT = 2.5; W.enraged = false; W.bannerE = null; W.palier = null; W.palT = 0;
    const VW = E.VW;
    if (W.secret) { W.phase = 'boss'; startBoss(D.byId(D.BOSSES, 'neant')); return; }
    P.stat('wave', W.wave, true);
    const spot = levelFor(W.wave), world = spot.world;
    if (spot.index !== W.mapIndex || spot.level !== W.level) {
      setMap(spot.index, spot.level);
      E.floatText('NOUVELLE ZONE : ' + arena().name, midView(), E.GY - (E.H > E.W ? 200 : 260), '#4dffb8', 20); // portrait : sous la bannière de vague (4.7), paysage inchangé E.flash = 0.5;
      if (world && world.cycle && W.wave === world.from) E.floatText(`CYCLE ${world.cycle + 1} · RENFORCÉ`, midView(), E.GY - 232, '#ff5df0', 18);
    }
    const ev = D.WAVE_EVENTS[W.wave], xb = XD.isBossWave(W.wave) ? XD.bossFor(W.wave) : null, extreme = W.wave > XD.FROM && W.wave <= XD.LAST;
    if (extreme && LR.X) E.music.world = LR.X.EXTREME_SONG;
    if (ev && !ev.cine) { LR.UI.banner(ev.title, ev.sub, '#ff5df0'); E.sfx('alarm'); }
    if (extreme && world && world.bossWave === W.wave && D.byId(D.BOSSES, world.boss)) { // 4.9 : boss du monde 11 (vague 125), à la place de la règle du jour
      if (world.music) E.music.world = world.music; // sa propre musique pendant le combat ; celle de l'EXTRÊME revient après la victoire
      W.phase = 'boss'; startBoss(D.byId(D.BOSSES, world.boss)); return;
    }
    if (xb) { // boss du mode EXTRÊME : nom, puis sa mécanique annoncée avant le combat
      W.phase = 'cine';
      W.cine = { lines: [`VAGUE ${W.wave} · ${xb.name}`, xb.title, 'MÉCANIQUE : ' + xb.mech], t: 0.4, ev: { boss: 'x_' + xb.id, hp: 1, aggr: 1 + (W.wave - XD.FROM) * 0.006 } };
      return;
    }
    if (D.damageBonus(W.wave) > D.damageBonus(W.wave - 1)) LR.UI.banner('MENACE ACCRUE', 'Les ennemis frappent plus fort', '#ff2e4c');
    if (W.wave % 5 === 0 && !extreme) {
      W.phase = 'boss';
      if (ev && ev.boss) { // événement : boss imposé, précédé d'une courte cinématique à la vague 100
        if (ev.cine) { W.phase = 'cine'; W.cine = { lines: ev.cine.slice(), t: 0.4, ev }; return; }
        startBoss(D.byId(D.BOSSES, ev.boss), false, ev); return;
      }
      const main = world && W.wave === (world.bossWave || world.to), pal = ev && ev.palier ? ev : null; // 4.9 : boss de monde possible avant la fin (Cieux : 95)
      startBoss(main ? D.byId(D.BOSSES, world.boss) : D.pickBoss(save(), Math.random), !main && D.isLesserBossWave(W.wave), pal || undefined);
      if (pal) { // palier (Lot 3) : escorte, colonnes d'énergie, chrono — tout passe par l'état de l'hôte en coop
        W.palier = pal; W.palT = pal.chrono || 0; W.ruleZT = 2.5;
        const minis = world ? Object.values(world.minis || {}) : [], pool = world ? world.enemies.filter(t => !(D.ENEMIES[t] || {}).fly) : [];
        for (let i = 0; pal.escort && i < pal.escort.n; i++) {
          const x = i % 2 ? camX() - 30 : camX() + VW + 40;
          if (pal.escort.kind === 'mini' && minis.length) { const m = MINIBOSSES[minis[i % minis.length]]; spawnEnemy(m.base, { mini: minis[i % minis.length], scale: m.scale, x }); }
          else if (pal.escort.kind === 'elite' && pool.length) { const e = spawnEnemy(pool[i % pool.length], { x }); e.elite = true; e.hp = e.maxHp = e.maxHp * 3; }
        }
      }
      // Faille instable : l'ancien boss arrive avec deux ennemis du monde en escorte.
      if (ev && ev.id === 'faille' && world) for (let i = 0; i < 2; i++) spawnEnemy(world.enemies[i % world.enemies.length], { x: i ? camX() - 30 : camX() + VW + 30 });
      return;
    }
    W.queue = D.waveList(W.wave, Math.random, world ? world.enemies : null);
    const mb = world ? (world.minis || {})[W.wave] : D.miniBossFor(W.wave);
    W.waveTotal = W.queue.filter(k => k !== 'goldbat').length + (mb ? 1 : 0);
    if (mb) { const m = MINIBOSSES[mb]; spawnEnemy(m.base, { mini: mb, scale: m.scale, x: camX() + VW + 40 }); LR.UI.banner(`VAGUE ${W.wave}`, 'Mini-boss : ' + m.name, '#ffb13e'); E.sfx('alarm'); }
    else if (W.ruleIds.length) { const rs = W.ruleIds.map(id => XD.RULES[id]); LR.UI.banner(`VAGUE ${W.wave} · ${rs.map(r => r.name).join(' + ')}`, rs.map(r => r.text).join(' · '), '#ffb13e'); E.sfx('alarm'); }
    else LR.UI.banner(`VAGUE ${W.wave}`, W.queue.length + ' ennemis', E.accentHex());
    if (W.rules.banner) { // Cible prioritaire : un porte-étendard d'élite, à abattre en premier
      const pool = world ? world.enemies : W.queue.filter(k => k !== 'goldbat');
      const k = pool.find(t => !(D.ENEMIES[t] || {}).fly && t !== 'turret') || pool[0];
      if (k) { const e = spawnEnemy(k, { x: camX() + E.VW + 40 }); e.elite = true; e.hp = e.maxHp = e.maxHp * 3; e.name = 'PORTE-ÉTENDARD'; W.bannerE = e; W.waveTotal++; }
    }
    W.phase = 'fight'; W.spawnT = 0.6;
    E.setZone(W.wave - 1);
  }
  // boost : renfort d'un événement (PV et agressivité multipliés).
  function startBoss(def, lesser, boost) {
    // Salle cachée : le Néant garde sa difficulté de base, quel que soit le niveau du joueur, avec moins de PV.
    const enc = W.director ? W.bossCount : D.bossEncounters(W.wave, W.bossCount); // 4.9 : selon la vague atteinte (accélération comprise)
    const s = save(), scale = (W.secret ? D.SECRET_BOSS.scale : D.battleBossScale(enc, P.level().level, W.director ? 0 : W.wave)) * (def.extreme && PLS.length > 1 ? 1.4 : 1); // 4.8 : deux joueurs, +40 % de PV
    const aggr = W.secret ? D.SECRET_BOSS.aggr : D.bossAggression(W.bossCount, P.level().level); // cadence inchangée : seuls les PV suivent la vague
    W.bossName = def.name; W.boss = B.create(def, 'battle', scale * (lesser ? D.LESSER_BOSS.hp : 1) * ((boost && boost.hp) || 1), aggr * (lesser ? D.LESSER_BOSS.aggr : 1) * ((boost && boost.aggr) || 1)); W.boss.lesser = !!lesser; W.bossHit = false;
    s.bosses[def.id] = s.bosses[def.id] || { kills: 0, seen: 0 }; s.bosses[def.id].seen++;
    E.music.boss = true; E.sfx('alarm'); E.shake(10, 0.6);
    if (def.extreme === 'roi' && LR.X) { W.prevSong = E.music.world; E.music.world = LR.X.ROI_SONG; } // musique propre au Roi
    const cine = !lesser && !W.secret && !W.director && isSpecial(def);
    if (!cine) LR.UI.banner('⚠ ' + def.name, lesser ? 'Mini-boss' : def.title + (W.secret ? ' · salle cachée' : ''), def.col); // sinon : la cinématique le présente
    LR.UI.bossBar(W.boss);
    W.bossFx = { intro: lesser ? 9 : 0, phase: 0, landed: false }; // mise en scène (js/vfx.js) : la partie ne s'arrête pas
    if (cine) startCinematic(def);
  }
  // 4.9 finition : vraie cinématique d'entrée des boss spéciaux — les 11 boss de monde, le Roi du Néant (100) et l'Œil (150).
  // L'action est figée (personne ne peut être touché), 3,6 s la première fois, 2 s ensuite, 1,2 s avec les effets au minimum ;
  // un toucher ou une touche la passe. En coop, l'hôte la joue et l'ami la voit.
  const SPECIAL = new Set(['roi', 'x_oeil']);
  function isSpecial(def) { return SPECIAL.has(def.id) || !!(LR.Worlds && LR.Worlds.list().some(w => w.boss === def.id)); }
  function startCinematic(def) {
    const s = save(), key = 'cine_' + def.id, first = !s.flags[key], lvl = LR.VFX ? LR.VFX.level() : 2;
    s.flags[key] = true;
    const list = LR.Worlds ? LR.Worlds.list() : [], wi = list.findIndex(w => w.boss === def.id);
    W.cin = { id: def.id, t: 0, dur: lvl === 0 ? 1.2 : first ? 3.6 : 2, where: wi >= 0 ? `MONDE ${wi + 1} · ${(LR.T || String)(list[wi].name).toUpperCase()}` : `VAGUE ${W.wave}`, hit: false };
    W.bossFx.intro = 9; // la carte de nom de la cinématique remplace l'ancienne
    E.sfx('alarm');
  }
  Bt.cinematic = () => !!(W && W.cin);
  Bt.skipCinematic = () => { if (W && W.cin && W.cin.t > 0.4 && !Bt.mirror) W.cin.t = Math.max(W.cin.t, W.cin.dur - 0.3); };
  function cinematicStep(dt) {
    const c = W.cin, b = W.boss; c.t += dt; E.bgX += 18 * dt;
    if (b && b.state === 'enter') B.update(b, dt, bossCtx()); // seul le boss bouge : il entre en scène
    if (!c.hit && b && c.t >= c.dur * 0.45) { c.hit = true; E.shake(12, 0.5); E.flash = Math.max(E.flash || 0, 0.35); E.sfx('boom'); if (LR.VFX) LR.VFX.bossLand(b, E.GY); W.bossFx.landed = true; }
    E.stepFx(dt, 0);
    if (c.t >= c.dur || !b) W.cin = null;
  }
  function bossCtx() {
    return { mode: 'battle', px: PL.x, pa: PL.alt + 22, pv: PL.vx, speed: 0, summon: (type, x) => spawnEnemy(type === 'droneLo' ? 'drone' : type, { x: x + rand(-40, 40) }),
      minions: id => W.enemies.filter(e => !e.dead && e.lich === id).length, say: (t, c) => W.boss && E.floatText(t, W.boss.x, E.GY - W.boss.alt - 160, c, 18) };
  }
  Bt.nearestTo = x => (W ? nearest(x) : null);
  Bt.hitBoss = n => hitBoss(n); // scénarios de test : un coup porté au boss par le joueur courant
  // Aventure et coop ne comptent pas de partie (P.game vide) : identifiant propre à cette partie pour ne jamais payer deux fois.
  const gameId = () => (P.game && !P.game.ended && !W.director && PLS.length < 2 ? P.game.id : (W.gid = W.gid || 'hors-' + Date.now().toString(36)));
  function bossDefeated() {
    const b = W.boss, s = save();
    E.sfx('boom'); E.shake(16, 0.8); E.flash = 0.7;
    E.emit(b.x, E.GY - b.alt, 60, { c: b.def.col, sp: 600, life: 1.2, size: 14 });
    LR.UI.banner('VICTOIRE !', b.def.name + ' vaincu', '#4dffb8');
    const bundle = D.bossReward(b.def, s, W.bossCount, W.wave); // calculé avant le compteur : la récompense de premier kill en dépend
    s.bosses[b.id].kills++;
    if (!W.bossHit) s.flags.bossNoHit = true;
    if (W.secret) { s.flags.room = true; s.stats.secrets++; }
    P.stat('bosses');
    P.reward(bundle, `boss:${gameId()}:b${W.bossCount}`, 'Boss vaincu : ' + b.def.name);
    W.score += 8000; W.bossCount++; W.bossWonT = 2; PL.victoryT = 1.8; hitStop(0.14);
    for (const e of W.enemies) if (!e.dead) killEnemy(e);
    E.music.boss = false;
    if (b.def.extreme === 'roi') { // victoire mémorable : la couronne tombe, l'arène s'illumine, le mode EXTRÊME s'ouvre
      E.flash = 1; E.shake(22, 1.2); E.sfx('rare');
      E.emit(b.x, E.GY - b.alt - 90, 1, { c: '#ffd34d', life: 1.2, size: 260, kind: 2 }); E.emit(b.x, E.GY - b.alt - 90, 90, { c: '#ffd34d', sp: 700, life: 1.6, size: 10 });
      LR.UI.banner('LE ROI DU NÉANT EST TOMBÉ', 'Tu es une LÉGENDE DE LUMA · le mode EXTRÊME commence (vagues 101 à 150)', '#ffd34d');
      if (PLS.length > 1) s.flags.roiCoop = true;
      if (LR.X) E.music.world = LR.X.EXTREME_SONG;
    } else if (b.def.extreme === 'oeil') {
      E.flash = 1; E.shake(22, 1.2); E.sfx('rare');
      LR.UI.banner('LA FAILLE SE REFERME', 'L’Œil est vaincu · vague 150 : tu es allé au bout', '#ffd34d');
    }
    P.persist(); // victoire et récompense enregistrées tout de suite (fermeture du jeu juste après)
  }
  function zoneStrike() { const L = living(), p = L[Math.floor(Math.random() * L.length)]; if (p) B.strike(inArena(p.x + rand(-70, 70), 30), 56, 1.0, 0.35, B.DANGER).sfx = 'bossStrike'; }
  function waveCleared() {
    W.phase = 'break'; W.phaseT = 1.2;
    const bonus = 15 + 5 * W.wave;
    W.coins += bonus; P.stat('coins', bonus); P.stat('wavesCleared');
    LR.Build.logClose(W.log, W.wave);
    for (const p of PLS) if (p.dead && !p.away) revive(p, 'DE RETOUR !'); // coop : retour automatique à la vague suivante
    PL.fx = Status.create(); // une vague gagnée efface les effets
    if (PL.hp < PL.maxHp && !(W.rules && W.rules.noHeal)) PL.hp++; // règle « Disette » : pas de soin
    W.enraged = false; W.ruleT = 0; W.bannerE = null;
    if (W.wave >= XD.LAST && PLS.length > 1) save().flags.duo150 = true;
    sweepCoins();
    E.floatText(`VAGUE ${W.wave} TERMINÉE · +${bonus} ◆`, midView(), E.GY - 200, '#4dffb8', 20); E.sfx('mission');
    if (W.secret) { W.phase = 'done'; LR.UI.onDeath(true); return; }
    if (!W.waveHit) { // performance récompensée : aucun coup reçu pendant la vague
      const extra = D.perfectBonus(W.wave) * ((W.palier && W.palier.perfectX) || 1); W.perfect++; W.coins += extra; P.stat('coins', extra);
      E.floatText(`VAGUE PARFAITE ! +${extra} ◆`, midView(), E.GY - 236, GOLD, 20); E.sfx('rare');
    }
    if (W.palier && W.palier.chrono && W.palT > 0) { // palier « Contre la montre » réussi
      W.coins += W.palier.bonus; P.stat('coins', W.palier.bonus); E.floatText(`CHRONO RÉUSSI ! +${W.palier.bonus} ◆`, midView(), E.GY - 272, GOLD, 20); E.sfx('rare');
    }
    const reward = D.milestone(save(), W.wave);
    if (reward) { P.reward(reward, 'palier:' + W.wave, `Palier : vague ${W.wave}`); P.persist(); LR.UI.flushReveals(); }
  }
  // Choix d'un bonus entre deux vagues (appelé par l'interface).
  const boostState = () => ({ boost: G.boost, hp: PL.hp, maxHp: PL.maxHp, baseHp: G.mods.hp });
  // 4.8 : à partir de la fin de la vague 100, trois atouts (rareté, niveaux) au lieu des bonus classiques.
  Bt.extreme = () => !!W && W.wave >= XD.FROM;
  Bt.offerBoosts = () => (Bt.extreme() ? XD.offer(G.boost, { wave: W.wave + 1, coop: PLS.length > 1, mythicOpen: !!save().flags.palier130 }, Math.random).map(a => ({ id: 'at:' + a.id, at: a })) : D.offerBoosts(boostState(), Math.random));
  Bt.cdRule = () => (W && W.phase === 'fight' ? XD.ruleMods(W.wave).cd || 1 : 1); // règle « Surcharge »
  // État du build pour les recommandations (js/build.js).
  Bt.log = () => W.log;
  Bt.buildState = () => ({ ...boostState(), boost: { ...G.boost }, charId: G.charId, mods: G.mods, weapon: W.weapon, skills: (G.slots || []).filter(Boolean).map(s => s.id), wave: W.wave });
  // Coop : chaque joueur choisit SON bonus parmi les mêmes propositions ; il ne s'applique qu'à lui, une seule fois par vague.
  function applyBoostTo(p, id) {
    const at = XD.idOf(id);
    if (!p || !(at ? XD.byId(at) : D.WAVE_BOOSTS.some(b => b.id === id))) return false;
    p.boostWave = W.wave;
    as(p, () => {
      if (p === PLS[0]) W.picks.push(id);
      if (at) { XD.apply(G.boost, at); return; }
      const next = D.applyBoost(id, boostState()); PL.hp = next.hp; PL.maxHp = next.maxHp;
    });
    return true;
  }
  // Choix reçu d'un autre joueur (coop) : jamais deux fois pour la même vague, même si le message arrive en double.
  Bt.pickBoostFor = (p, id) => (p && p.boostWave === W.wave ? false : applyBoostTo(p, id));
  Bt.boostDone = () => { if (W.phase === 'break') { W.phase = 'intro'; W.phaseT = 1.2; } };
  // Solo (et hôte, qui attend ensuite l'ami) : le bonus du joueur, puis la vague suivante.
  Bt.pickBoost = function (id, hold) { applyBoostTo(PL, id); if (!hold) Bt.boostDone(); };
  Bt.needsBoost = () => W && W.phase === 'break' && W.phaseT <= 0;

  // ───────────── Compétences ─────────────
  Bt.useSkill = function (i) {
    if (!W || PL.dead) return;
    // Coop, côté ami : la recharge est gérée ici, l'effet est joué par l'hôte (sur le personnage de l'ami).
    if (Bt.mirror) { G.use(i, (id, sl) => { netOut.sn++; netOut.sk = id; netOut.sd = sl.dur; }); return; }
    G.use(i, applySkill);
  };
  // Effet d'une compétence pour le joueur courant (PL) : le sien, ou celui de l'allié en coop (as).
  // Bouclier, hypervitesse, aimant et drone protègent toute l'équipe ; laser, givre, tourbillon partent du joueur.
  function applySkill(id, sl) {
    {
      if (id === 'jetpack') { PL.jet = sl.dur; PL.vy = 200; }
      else if (id === 'shield') W.shield = sl.dur;
      else if (id === 'hyper') W.hyper = sl.dur;
      else if (id === 'magnet') W.magnet = sl.dur;
      else if (id === 'drone') W.drone = sl.dur;
      else if (id === 'laser') { PL.laser = sl.dur; E.sfx('laser'); }
      else if (id === 'cryo') cryoWave(sl.dur);
      else if (id === 'vortex') { const x = inArena(PL.x + PL.facing * 170, 30); W.vortices = (W.vortices || []).concat([{ x, t: sl.dur, dur: sl.dur, k: G.mods.laser }]); E.sfx('windup'); }
      else if (id === 'bomb') {
        const dmg = 90 * G.mods.laser, x = PL.x, a = PL.alt + 22;
        E.sfx('boom'); E.shake(10, 0.4); E.flash = 0.3;
        E.emit(x, E.GY - a, 1, { c: '#ff9f1c', life: 0.5, size: 180, kind: 2 }); E.emit(x, E.GY - a, 40, { c: '#ff9f1c', sp: 500, life: 0.6, size: 12 });
        for (const e of W.enemies) if (!e.dead && Math.hypot(e.x - x, e.alt - a) < 180) hurtEnemy(e, dmg, Math.sign(e.x - x) || 1);
        if (W.boss && Math.hypot(W.boss.x - x, B.center(W.boss).a - a) < 220) hitBoss(dmg);
        for (let k = B.hz.length - 1; k >= 0; k--) if (B.hz[k].k === 'orb') B.hz.splice(k, 1);
      }
      PL.atkT = 0.25;
      if (LR.VFX) LR.VFX.skillCast(id, PL.x, E.GY - PL.alt - 24, PL.facing);
    }
  }
  Bt.applySkill = applySkill;
  // Onde de givre : ennemis proches figés (comme l'onde sismique), puis ralentis ; tirs ennemis effacés ; un boss perd du temps.
  const CRYO_R = 300;
  function cryoWave(dur) {
    const x = PL.x, a = PL.alt + 22;
    E.sfx('power'); E.shake(6, 0.3);
    E.emit(x, E.GY - a, 1, { c: '#9fe6ff', life: 0.5, size: CRYO_R, kind: 2 }); E.emit(x, E.GY - a, 36, { c: '#e6fbff', sp: 420, life: 0.7, size: 8 });
    for (const e of W.enemies) if (!e.dead && Math.hypot(e.x - x, e.alt - a) < CRYO_R) { e.stunT = Math.max(e.stunT || 0, dur); e.slowT = Math.max(e.slowT || 0, dur + 2); }
    for (let k = B.hz.length - 1; k >= 0; k--) { const h = B.hz[k]; if (h.k === 'orb' && Math.hypot(h.x - x, h.a - a) < CRYO_R) B.hz.splice(k, 1); }
    if (W.boss && W.boss.state === 'fight' && Math.abs(W.boss.x - x) < CRYO_R + 80) { W.boss.atkT += 1.5; W.boss.hurt = 0.2; }
  }
  // Puits gravitationnel : attire les ennemis au sol vers son centre et les blesse (dégâts de compétence, améliorés par le cristal).
  function vortexTick(dt) {
    if (!W.vortices || !W.vortices.length) return;
    for (const v of W.vortices) {
      v.t -= dt; v.hitT = (v.hitT || 0) - dt;
      const hit = v.hitT <= 0; if (hit) v.hitT = 0.25;
      for (const e of W.enemies) {
        if (e.dead || e.def.fixed || e.type === 'turret' || Math.abs(e.x - v.x) > 260 || e.alt > 140) continue;
        e.x += Math.sign(v.x - e.x) * Math.min(Math.abs(v.x - e.x), 210 * dt);
        if (hit) hurtEnemy(e, 9 * v.k, Math.sign(v.x - e.x) || 1);
      }
      if (hit && W.boss && W.boss.state === 'fight' && Math.abs(W.boss.x - v.x) < 120) hitBoss(9 * v.k);
      if (Math.random() < dt * 30) E.emit(v.x + rand(-60, 60), E.GY - rand(10, 90), 1, { c: '#b44dff', sp: 80, life: 0.4, size: 6 });
    }
    W.vortices = W.vortices.filter(v => v.t > 0);
  }
  // Laser d'un joueur (le sien en coop) : rayon droit devant lui pendant sa durée.
  function laserTick(dt) {
    if (!(PL.laser > 0)) return;
    PL.laser -= dt;
    const dps = 130 * G.mods.laser, a0 = PL.alt, a1 = PL.alt + 50;
    for (const e of W.enemies) { const b = ebox(e); if (!e.dead && b.y < a1 && b.y + b.h > a0 && onScreen(e.x) && (PL.facing > 0 ? e.x > PL.x : e.x < PL.x)) { e.laserAcc = (e.laserAcc || 0) + dps * dt; if (e.laserAcc > 10) { hurtEnemy(e, e.laserAcc, PL.facing); e.laserAcc = 0; } } }
    if (W.boss && W.boss.state === 'fight') { const b = B.box(W.boss); if (b.y < a1 && b.y + b.h > a0 && (PL.facing > 0 ? W.boss.x > PL.x : W.boss.x < PL.x)) { W.bAcc = (W.bAcc || 0) + dps * dt; if (W.bAcc > 20) { hitBoss(W.bAcc); W.bAcc = 0; } } }
  }
  function skillTicks(dt) {
    vortexTick(dt);
    const shieldOn = W.shield > 0;
    for (const k of ['shield', 'hyper', 'magnet', 'drone', 'ammo']) if (W[k] > 0) W[k] -= dt;
    if (shieldOn && W.shield <= 0 && LR.VFX) LR.VFX.shieldPop(PL.x, E.GY - PL.alt - 24); // le bouclier éclate à la fin
    for (const p of living()) as(p, () => laserTick(dt));
    if (W.hyper > 0) for (const e of W.enemies) if (!e.dead && D.overlap(pbox(), ebox(e)) && !(e.hyT > 0)) { e.hyT = 0.4; hurtEnemy(e, 40 * dmgMul(), PL.facing); }
    for (const e of W.enemies) if (e.hyT > 0) e.hyT -= dt;
    if (W.drone > 0 || G.mods.permaDrone) {
      if ((W.droneT -= dt * G.mods.droneRate * (W.drone > 0 ? 1 : 0.5)) <= 0) {
        W.droneT = 0.55;
        let tgt = null, best = 1e9;
        for (const e of W.enemies) { if (e.dead) continue; const d = Math.hypot(e.x - PL.x, e.alt - PL.alt); if (d < best && d < 420) { best = d; tgt = e; } }
        const dxp = PL.x - PL.facing * 20, dap = PL.alt + 64;
        const tx = tgt ? tgt.x : W.boss && W.boss.state === 'fight' ? W.boss.x : null, ta = tgt ? tgt.alt + tgt.h / 2 : W.boss ? B.center(W.boss).a : 0;
        if (tx != null) { const ax = tx - dxp, aa = ta - dap, d = Math.hypot(ax, aa) || 1; W.bullets.push({ x: dxp, a: dap, vx: (ax / d) * 900, va: (aa / d) * 900, dmg: 10 * G.mods.droneRate, pierce: 0, splash: 0, life: 1, hit: new Set(), drone: true }); }
      }
    }
  }

  // ───────────── Mise à jour ─────────────
  // ───────────── Coop en réseau : l'hôte simule, l'ami affiche ─────────────
  // Ce qui ne voyage pas : fonctions, ensembles, références croisées (cible d'une malédiction), objets du décor.
  const SKIP = new Set(['def', 'swings', 'hit', 'source', 'input', 'mods', 'pal', 'weapon', 'weapons', 'wlvs', 'plat', 'queue', 'slash', 'later', 'track']);
  let ARTS = null; // dessins d'attaque nommés : la fonction ne voyage pas, son nom si
  const artName = fn => { if (!ARTS) { ARTS = new Map(); for (const k of ['ForetArt', 'VolcanArt', 'GlaceArt', 'ManoirArt']) for (const [n, f] of Object.entries(LR[k] || {})) if (typeof f === 'function') ARTS.set(f, k + '.' + n); } return ARTS.get(fn) || null; };
  const artFn = name => { if (!name) return undefined; const [k, n] = name.split('.'); return LR[k] && LR[k][n]; };
  const replacer = (k, v) => (SKIP.has(k) || typeof v === 'function' || v instanceof Set ? (k === 'art' && typeof v === 'function' ? artName(v) : undefined) : v);
  const fxq = []; // effets (sons, textes, particules, bandeaux) joués chez l'hôte, rejoués chez l'ami
  let netHost = false;
  Bt.netHost = on => {
    if (on && !Bt.netHost.wrapped) { // une seule fois : on note les effets pendant que l'hôte joue
      Bt.netHost.wrapped = true;
      for (const n of ['sfx', 'floatText', 'emit']) { const f = E[n]; E[n] = (...a) => { if (netHost && fxq.length < 120) fxq.push([n, a]); return f(...a); }; }
      const ban = LR.UI.banner; LR.UI.banner = (...a) => { if (netHost) fxq.push(['banner', a]); return ban(...a); };
    }
    netHost = !!on; fxq.length = 0;
  };
  // État complet de la partie, côté hôte, pour l'ami.
  Bt.netState = () => {
    const out = JSON.stringify({ t: 'etat', wave: W.wave, phase: W.phase, cin: W.cin, score: W.score, coins: W.coins, kills: W.kills, wt: W.t,
      enemies: W.enemies, bullets: W.bullets, drops: W.drops, arcs: W.arcs, vortices: W.vortices || [], shield: W.shield, boss: W.boss && Object.assign({}, W.boss, { id: W.boss.def.id }),
      hz: B.hz, players: PLS.map(p => Object.assign({}, p, { boost: p.boost || (p === PLS[0] ? G.boost : undefined), weaponId: (p.weapon || W.weapon).id, char: p.char || G.charId, skin: p.skin || (p === PLS[0] ? G.skin : null) || null, slashS: p === PL ? W.slash : p.slash })), fx: fxq.splice(0) }, replacer);
    return out;
  };
  // Côté ami : on remplace l'état par celui de l'hôte (positions lissées entre deux envois).
  Bt.mirror = false;
  Bt.applyNet = function (snap, me) {
    if (!W) return;
    Bt.mirror = true;
    const spot = levelFor(Math.max(1, snap.wave));
    if (snap.wave && (spot.index !== W.mapIndex || spot.level !== W.level)) setMap(spot.index, spot.level);
    const byId = new Map(W.enemies.map(e => [e.id, e]));
    W.enemies = snap.enemies.map(o => { const old = byId.get(o.id); const e = Object.assign(old || {}, o, { def: D.ENEMIES[o.type] || D.ENEMIES.scarab, tx: o.x, ta: o.alt }); if (old) { e.x = old.x; e.alt = old.alt; } return e; });
    const sc = snap.cin; W.cin = sc && typeof sc === 'object' ? { id: String(sc.id || ''), t: +sc.t || 0, dur: Math.min(5, +sc.dur || 0), where: String(sc.where || '').slice(0, 60), hit: !!sc.hit } : null; // donnée de l'hôte : bornée
    Object.assign(W, { wave: snap.wave, phase: snap.phase, score: snap.score, coins: snap.coins, kills: snap.kills, bullets: snap.bullets, drops: snap.drops, arcs: snap.arcs, vortices: Array.isArray(snap.vortices) ? snap.vortices : [], shield: +snap.shield || 0 });
    const hadBoss = !!W.boss;
    const newBoss = snap.boss && !(W.boss && W.boss.id === snap.boss.id);
    W.boss = snap.boss ? Object.assign(W.boss && W.boss.id === snap.boss.id ? W.boss : {}, snap.boss, { def: D.byId(D.BOSSES, snap.boss.id), queue: [] }) : null;
    if (newBoss) W.bossFx = { intro: snap.boss.state === 'enter' ? 0 : 9, phase: snap.boss.phase || 0, landed: snap.boss.state !== 'enter' };
    if (!!W.boss !== hadBoss || W.boss) LR.UI.bossBar(W.boss);
    B.hz.length = 0; for (const h of snap.hz) { if (h.art) h.art = artFn(h.art); B.hz.push(h); }
    // Joueurs : moi d'abord (index me), l'autre ensuite ; mêmes objets d'une fois sur l'autre pour lisser.
    const wasDead = PLS.map(p => !!p.dead);
    PLS = snap.players.map((o, i) => { const old = PLS[i]; const p = Object.assign(old || {}, o, { tx: o.x, ta: o.alt, weapon: D.byId(D.WEAPONS, o.weaponId) || D.WEAPONS[0], fx: o.fx || Status.create() }); if (old && old.x != null) { p.x = old.x; p.alt = old.alt; } else { p.x = o.x; p.alt = o.alt; } return p; });
    PL = PLS[me]; W.weapon = PL.weapon; W.slash = PL.slashS || null; if (PL.boost) G.boost = Object.assign({}, D.newBoost(), PL.boost); // l'ami voit ses propres bonus
    PLS.forEach((p, i) => { if (p.dead && !wasDead[i] && LR.UI.coopDeath) LR.UI.coopDeath(p.name || 'Ton ami', i === me); }); // l'ami voit les morts comme l'hôte
    for (const p of PLS) if (p !== PL) { p.ally = true; p.char = p.char || 'luma'; p.pal = t => E.palette(p.char, p.skin || null, t); p.mods = { ch: D.byId(D.CHARACTERS, p.char) || D.CHARACTERS[0] }; p.slash = p.slashS || null; }
    for (const [n, a] of snap.fx || []) { if (n === 'banner') LR.UI.banner(...a); else E[n](...a); }
  };
  // L'ami, entre deux envois : rapprocher les positions, faire suivre la caméra, animer les effets.
  // Mise en scène du boss (hôte et ami : chacun la joue d'après l'état du boss, rien de plus ne transite).
  function bossFxStep(dt) {
    const b = W.boss; if (!b || !LR.VFX) return;
    const fx = W.bossFx || (W.bossFx = { intro: 9, phase: b.phase, landed: b.state !== 'enter' }), cyB = E.GY - b.alt - b.h / 2;
    fx.intro += dt;
    if (!fx.landed && b.state === 'fight') { fx.landed = true; LR.VFX.bossLand(b, E.GY); }
    if (b.phase > fx.phase && b.state === 'fight') { fx.phase = b.phase; LR.VFX.bossPhase(b, cyB); if (!Bt.mirror) hitStop(0.07); }
    if (b.state === 'dead' && LR.VFX.bossDeath(b, cyB, fx) && !Bt.mirror) hitStop(0.12);
  }
  function mirrorStep(dt) {
    bossFxStep(dt);
    const k = Math.min(1, dt * 18), glide = o => { if (o.tx != null) { o.x += (o.tx - o.x) * k; o.alt += (o.ta - o.alt) * k; } };
    W.enemies.forEach(glide); PLS.forEach(glide);
    W.t += dt;
    if (levelW() > E.VW) Camera.follow(W.cam, PL.x, E.VW, levelW(), dt, Camera.look(W.cam, dt, { x: PL.x, vx: PL.vx || 0, viewW: E.VW, threats: [] })); else W.cam.x = 0;
    E.stepFx(dt, 0);
  }
  // Commandes de l'ami, côté ami : ce qui part vers l'hôte.
  const netOut = { jp: 0, dp: 0, jh: false, dn: false, sn: 0, sk: null, sd: 0, sw: 0, vd: 0 };
  Bt.netInput = () => ({ t: 'in', as: !(save().opts && save().opts.assist === false), ax: input.ax, ay: input.ay, l: input.left, r: input.right, at: input.attack, jh: netOut.jh, jp: netOut.jp, dp: netOut.dp, dn: input.down, sn: netOut.sn, sk: netOut.sk, sd: netOut.sd, sw: netOut.sw, vd: netOut.vd });
  // Côté hôte : les commandes reçues pilotent le personnage de l'allié (appuis comptés : un saut n'est jamais perdu).
  Bt.applyAllyInput = function (ally, m) {
    if (!ally || !m) return;
    const n = v => (Number.isFinite(+v) ? Math.max(-1, Math.min(1, +v)) : 0), last = ally.netLast || { jp: 0, dp: 0, jh: false, dn: false };
    Object.assign(ally.input, { ax: n(m.ax), ay: n(m.ay), left: !!m.l, right: !!m.r, attack: !!m.at }); ally.assist = !!m.as;
    as(ally, () => {
      if (m.at) PL.atkBuf = Math.max(PL.atkBuf || 0, 0.05);
      if (+m.jp > last.jp) Bt.pressJump(); else if (!m.jh && last.jh) Bt.releaseJump();
      if (+m.dp > last.dp) Bt.dash();
      if (+m.sw > (last.sw || 0)) Bt.swapWeapon(); // changement d'arme de l'ami (une fois par appui)
      if (+m.vd > (last.vd || 0)) Bt.vody(); // canette de l'ami Luckenson
      if (m.dn && !last.dn) Bt.pressDown(); else if (!m.dn && last.dn) Bt.releaseDown();
      // Compétence de l'ami : une seule fois par appui, uniquement une compétence connue, durée bornée.
      if (+m.sn > (last.sn || 0) && !PL.dead && D.byId(D.SKILLS, m.sk) && !D.byId(D.SKILLS, m.sk).passive) { E.sfx('skill'); applySkill(m.sk, { dur: Math.max(0, Math.min(15, +m.sd || 0)) }); }
    });
    ally.netLast = { jp: +m.jp || 0, dp: +m.dp || 0, jh: !!m.jh, dn: !!m.dn, sn: +m.sn || 0, sw: +m.sw || 0, vd: +m.vd || 0 };
  };
  Bt.update = function (dt) {
    if (Bt.mirror) { mirrorStep(dt); return; } // coop, côté ami : l'hôte fait le jeu
    const GY = E.GY;
    if (W.freeze > 0) { W.freeze -= dt; return; }
    W.t += dt; E.bgX += 18 * dt;
    if (W.streakT > 0) W.streakT -= dt;
    for (const p of PLS) { if (p.swapT > 0) p.swapT -= dt; if (p.recoil > 0) p.recoil -= dt; if (p.dead) p.deadT += dt; if (p.aimHold > 0) p.aimHold -= dt; else if (p.aimRot) p.aimRot *= Math.exp(-dt * 10); } // l'arme revient à l'horizontale après le tir
    if (!living().length) { E.stepFx(dt, 0); return; } // tout le monde est à terre : la partie s'arrête
    if (W.cin && !W.boss) W.cin = null;
    if (W.cin) { cinematicStep(dt); return; } // cinématique d'un boss spécial : tout est figé sauf son entrée
    G.step(dt);
    if (W.director) { if (W.director.update) W.director.update(dt, API); } // l'Aventure remplace les vagues
    else if (W.phase === 'intro' && (W.phaseT -= dt) <= 0) nextWave();
    if (W.phase === 'cine' && (W.cine.t -= dt) <= 0) { // cinématique de la vague 100 : trois annonces, puis le combat
      if (W.cine.lines.length) { LR.UI.banner(W.cine.lines.shift(), '', '#ff5df0'); W.cine.t = 2; E.sfx('alarm'); E.shake(6, 0.4); E.flash = 0.4; }
      else { const ev = W.cine.ev; W.cine = null; W.phase = 'boss'; startBoss(D.byId(D.BOSSES, ev.boss), false, ev); }
    }
    if (W.phase === 'break') W.phaseT -= dt;
    if (W.phase === 'fight') {
      if (W.queue.length && (W.spawnT -= dt) <= 0) {
        const alive = W.enemies.filter(e => !e.dead && e.type !== 'goldbat').length;
        const full = W.queue[0] === 'turret' && W.enemies.filter(e => e.type === 'turret' && !e.dead).length >= MAX_TURRETS;
        if (full && W.queue.some(k => k !== 'turret')) W.queue.push(W.queue.shift()); // le pylône passe son tour
        else if (!full && alive < D.aliveCap(W.wave)) {
          // Pas plus de la moitié de volants à l'écran : un volant passe son tour s'il reste des terrestres à faire venir.
          const air = W.enemies.filter(e => !e.dead && e.def && e.def.fly).length, isFly = k => (D.ENEMIES[k] || {}).fly;
          if (isFly(W.queue[0]) && air >= Math.ceil(D.aliveCap(W.wave) / 2)) { const g = W.queue.findIndex(k => !isFly(k)); if (g > 0) W.queue.unshift(W.queue.splice(g, 1)[0]); }
          spawnEnemy(W.queue.shift()); W.spawnT = rand(0.5, 1.2) / (1 + W.wave * 0.04);
        }
        else W.spawnT = 0.4;
      }
      if (W.rules && W.rules.zones && (W.ruleZT -= dt) <= 0) { // règle « Sol instable » : colonnes annoncées près d'un joueur
        W.ruleZT = W.rules.zones; zoneStrike();
      }
      if (W.ruleT > 0) { // règle « Contre la montre »
        const was = W.ruleT; W.ruleT -= dt;
        for (const m of [30, 10]) if (was > m && W.ruleT <= m) E.floatText(`${m} s !`, midView(), E.GY - 240, '#ffb13e', 22);
        if (W.ruleT <= 0) { W.enraged = true; LR.UI.banner('TEMPS ÉCOULÉ', 'Les ennemis enragent : +1 dégât', '#ff2e4c'); E.sfx('alarm'); }
      }
      if (W.phase === 'fight' && !W.queue.length && !W.enemies.some(e => !e.dead && e.type !== 'goldbat')) waveCleared();
    }
    if (W.phase === 'boss' && W.palier && W.boss && W.boss.state === 'fight') { // palier (Lot 3)
      if (W.palier.zones && (W.ruleZT -= dt) <= 0) { W.ruleZT = W.palier.zones; zoneStrike(); }
      if (W.palT > 0) { const was = W.palT; W.palT -= dt; for (const m of [30, 10]) if (was > m && W.palT <= m) E.floatText(`${m} s !`, midView(), E.GY - 240, '#ffb13e', 22); }
    }
    if (W.boss) {
      const b = W.boss; as(nearest(b.x, b.alt), () => B.update(b, dt, bossCtx()));
      bossFxStep(dt);
      if (W.boss.state === 'dead' && (W.bossWonT -= dt) <= 0) {
        W.boss = null; LR.UI.bossBar(null);
        if (!W.director) waveCleared(); else if (W.director.onBossDown) W.director.onBossDown(API);
        LR.UI.flushReveals();
      }
    }
    for (const p of living()) as(p, () => updatePlayer(dt));
    // La caméra suit le joueur local, ou son allié s'il est à terre.
    const eye = !PL.dead || PLS.length < 2 ? PL : nearest(PL.x);
    if (levelW() > E.VW) Camera.follow(W.cam, eye.x, E.VW, levelW(), dt, Camera.look(W.cam, dt, { x: eye.x, vx: eye.vx, viewW: E.VW, threats: W.enemies.filter(e => !e.dead && e.type !== 'goldbat').map(e => e.x) }));
    else W.cam.x = 0;
    for (const z of arena().triggers) if (!W.fired[z.id] && Math.abs(PL.x - z.x) < z.w / 2) { W.fired[z.id] = true; if (W.director && W.director.onTrigger) W.director.onTrigger(z.id, API); }
    LR.Build.logTick(W.log, dt, W.boss ? W.boss.state === 'fight' : W.enemies.some(e => !e.dead && e.type !== 'goldbat'), Math.abs(PL.vx) > 40);
    for (const p of living()) as(p, () => {
    const dot = Status.step(PL.fx, dt, PL.hp);
    if (dot) { if (!PL.ally) LR.Build.logHurt(W.log, dot, 'effet'); PL.hp -= dot; PL.hurtT = 0.3; E.flash = 0.2; E.sfx('hurt'); W.waveHit = true; E.floatText('−' + dot + ' PV', PL.x, E.GY - PL.alt - 70, '#ff8a3e', 16); }
    });
    skillTicks(dt);
    for (const p of living()) as(p, () => slashTick(dt));
    for (const e of W.enemies) {
      if (e.dead) { e.deadT += dt; continue; }
      // Givre : tout ce que fait l'ennemi ralentit (marche, élan, préparation de ses attaques).
      if (e.slowT > 0) e.slowT -= dt;
      if (e.born > 0) e.born -= dt;
      e.age = (e.age || 0) + dt;
      if (e.portal && e.born > 0) continue; // portail intérieur : ni action ni contact avant la fin de l'avertissement
      if (e.push) { const m = e.push * Math.min(1, dt * 9); e.x += m; e.push = Math.abs(e.push - m) < 1 ? 0 : e.push - m; } // recul (onde de ROOKY)
      if (e.stunT > 0) e.stunT -= dt; // étourdi (onde sismique) : ni action ni contact
      else as(nearest(e.x, e.alt), () => enemyAI(e, e.slowT > 0 ? dt * 0.55 : dt));
      keepInside(e);
      if (e.stunT > 0) continue;
      // Contact : hitbox réduite de 15 % par rapport au dessin, pour ne pas être touché « de peu ».
      const hb = ebox(e), inset = hb.w * 0.075;
      hb.x += inset; hb.w -= inset * 2;
      if (e.type !== 'goldbat' && W.hyper <= 0) for (const p of living()) as(p, () => { if (D.overlap(pbox(), hb)) hurtPlayer(e.mini ? 2 : e.def.dmg, e.touchFx !== undefined ? e.touchFx : e.def.touchFx, e); }); // effet du moment (attaque en cours), sinon celui de l'espèce
    }
    separate(dt);
    for (const e of W.enemies) if (!e.dead && e.inside) e.x = inArena(e.x, e.w / 2);
    for (const p of living()) as(p, () => stepMapHazards());
    W.enemies = W.enemies.filter(e => !e.dead || e.deadT < CORPSE);
    // Projectiles du joueur
    for (let i = W.bullets.length - 1; i >= 0; i--) if (stepShot(W.bullets[i], dt)) W.bullets.splice(i, 1);
    tickSigils(dt);
    for (let i = W.arcs.length - 1; i >= 0; i--) if ((W.arcs[i].t -= dt) <= 0) W.arcs.splice(i, 1);
    // Butin au sol
    const magR = W.magnet > 0 ? G.mods.magnetR + 120 : 90;
    for (let i = W.drops.length - 1; i >= 0; i--) {
      const d = W.drops[i]; d.t += dt;
      const taken = as(nearest(d.x, d.alt), () => {
      const dist = Math.hypot(PL.x - d.x, PL.alt + 22 - d.alt);
      if ((d.k === 'coin' || W.magnet > 0) && (dist < magR || (d.k === 'coin' && d.t > 1.2)) && d.t > 0.3) { d.x += (PL.x - d.x) * Math.min(1, dt * 10); d.alt += (PL.alt + 22 - d.alt) * Math.min(1, dt * 10); }
      else { d.va -= 1400 * dt; d.x = inArena(d.x + d.vx * dt, 10); const under = blockAt(d.x, 4), floor = (under ? under.alt : 0) + 8; d.alt = Math.max(floor, d.alt + d.va * dt); if (d.alt <= floor) { d.va = 0; d.vx *= 0.8; } }
      if (dist < 30 && d.t > 0.2 && !((d.k === 'heart' || d.k === 'medkit') && !Status.mods(PL.fx).heal)) { W.drops.splice(i, 1); pickup(d); return true; }
      return false;
      });
      if (taken) continue;
      if (d.t > 14) { W.drops.splice(i, 1); if (d.k === 'coin') { W.coins += d.v; P.stat('coins', d.v); } } // une pièce n'est jamais perdue
    }
    B.stepHazards(dt, 0, 'battle');
    for (const p of living()) as(p, () => {
      const pv = B.pullAt(PL.x); if (pv && !PL.dashT) PL.x = inArena(PL.x + pv * dt, 20); // aspiration (Dévoreur, Méduse, Sirène, Roi)
      const soft = B.softAt(pbox()); if (soft) Bt.affect(soft.fx); // gel ou ralentissement au sol
      const h = B.hitTest(pbox()); if (h) { hurtPlayer((h.k === 'strike' || h.r > 15) && !(W.boss && W.boss.lesser) ? 2 : 1, h.fx, h.source); if (h.k === 'orb') h.life = 0; }
      if (W.boss && !(W.boss.gone > 0) && B.bodyHits(W.boss, pbox())) hurtPlayer(W.boss.lesser ? 1 : 2);
    });
    // 4.8 : coop — rester près d'un partenaire à terre le réanime (3 s, moins avec Secouriste), à moitié de ses PV.
    if (PLS.length > 1) for (const d of PLS) {
      if (!d.dead || d.away) continue;
      const h = living().find(q => Math.abs(q.x - d.x) < 70 && Math.abs(q.alt - d.alt) < 90);
      if (!h) { d.reviveT = Math.max(0, (d.reviveT || 0) - dt); continue; }
      d.reviveT = (d.reviveT || 0) + dt; d.reviveNeed = 3 * XD.k(boostOf(h), 'medic');
      if (d.reviveT >= d.reviveNeed) {
        revive(d, 'RÉANIMÉ !'); d.hp = Math.max(1, Math.ceil(d.maxHp / 2));
        if (XD.hasSyn(boostOf(h), 'duo')) { d.inv = Math.max(d.inv, 3); h.inv = Math.max(h.inv, 3); }
      }
    }
    E.stepFx(dt, 0);
  };
  function sweepCoins() { for (const d of W.drops) if (d.k === 'coin') { W.coins += d.v; P.stat('coins', d.v); } W.drops = W.drops.filter(d => d.k !== 'coin'); }
  Bt.sweepCoins = sweepCoins;
  function pickup(d) {
    if (d.k === 'coin') { W.coins += d.v; P.stat('coins', d.v); E.sfx('coin', 2); return; }
    E.sfx('power');
    if (d.k === 'heart' && heal(1)) { E.floatText('+1 PV', PL.x, E.GY - PL.alt - 70, '#ff3e8a', 16); }
    if (d.k === 'medkit' && heal(PL.maxHp)) { E.floatText('SOIN COMPLET', PL.x, E.GY - PL.alt - 70, '#4dffb8', 16); }
    if (d.k === 'ammo') { W.ammo = 8; E.floatText('MUNITIONS +60 %', PL.x, E.GY - PL.alt - 70, GOLD, 16); }
    if (d.k === 'battery') { G.refreshCooldowns(0.5); E.floatText('RECHARGE !', PL.x, E.GY - PL.alt - 70, '#3ef2ff', 16); }
  }
  Bt.summary = () => ({ mode: 'battle', perfect: W.perfect, bestStreak: W.bestStreak, score: W.score, wave: W.wave, kills: W.kills, coins: W.coins, greed: G.boost.greed, bosses: W.bossCount, rankStart: D.rankFor(save().completed) });
  Bt.hud = () => ({ streak: W.streakT > 0 ? W.streak : 0, waveTotal: W.waveTotal, hp: PL.hp, maxHp: PL.maxHp, wave: W.wave, left: W.queue.length + W.enemies.filter(e => !e.dead && e.type !== 'goldbat').length, score: W.score, coins: W.coins, boss: W.boss, shield: W.shield, weapon: W.weapon, melee: melee(),
    fx: Status.list(PL.fx).map(f => ({ id: f.id, name: f.def.name, col: f.def.col, left: f.left, part: f.part })) });

  // ───────────── Rendu ─────────────
  const DROP_ICON = { heart: 'gun:0,0', medkit: 'gun:2,1', ammo: 'gun:0,3', battery: 'gun:1,5' };
  Bt.render = function (g) {
    const GY = E.GY, clock = E.clock, ac = E.accentHex();
    E.beginFrame(g);
    const cx = camX();
    const art = arena().art, view = { VW: E.VW, VH: E.VH, GY, low: E.low() === true };
    if (art) art.backdrop(g, cx, E.bgX, clock, view);
    else { E.drawBackdrop(g, E.bgX + cx, clock); E.drawAmbient(g, clock, 20); } // le décor lointain défile moins vite : profondeur
    g.save(); g.translate(-cx, 0); // à partir d'ici : coordonnées du niveau
    if (LR.X && ((W.boss && W.boss.def.extreme === 'roi') || (W.cine && W.cine.ev && W.cine.ev.roi))) LR.X.drawArena(g, W.boss && W.boss.def.extreme === 'roi' ? W.boss : null, clock); // arène du Roi
    drawTerrain(g, clock, ac);
    for (const p of arena().platforms) {
      if (art) { art.platform(g, p, GY); continue; }
      const y = GY - p.alt; // plateforme néon
      glowAt(g, ac, p.x, y, p.w * 0.6, 0.25);
      rr(g, p.x - p.w / 2, y, p.w, 10, 4); g.fillStyle = 'rgba(10,4,30,0.85)'; g.fill(); g.strokeStyle = ac; g.lineWidth = 2; g.stroke();
      g.fillStyle = rgba(ac, 0.5); for (let x = p.x - p.w / 2 + 10; x < p.x + p.w / 2 - 10; x += 22) g.fillRect(x, y + 4, 10, 2);
    }
    for (const d of W.drops) {
      const y = GY - d.alt;
      if (d.k === 'coin') { const k = Math.cos(d.t * 6), sw = 6 * Math.max(0.2, Math.abs(k)); glowAt(g, GOLD, d.x, y, 14, 0.5); g.beginPath(); g.moveTo(d.x, y - 8); g.lineTo(d.x + sw, y); g.lineTo(d.x, y + 8); g.lineTo(d.x - sw, y); g.closePath(); g.fillStyle = k > 0 ? '#fff3b0' : '#ffc23d'; g.fill(); }
      else { glowAt(g, GOLD, d.x, y - 6, 22, 0.5 + 0.2 * Math.sin(d.t * 6)); E.drawIcon(g, DROP_ICON[d.k], d.x, y - 6 + Math.sin(d.t * 4) * 3, 22); }
    }
    for (const e of W.enemies) drawEnemy(g, e, clock);
    if (W.boss && W.boss.sigil && LR.VFX) { const c = B.center(W.boss); LR.VFX.drawSigil(g, c.x, E.GY - c.a, W.boss.sigil.t, W.boss.sigil.max || 0.5, clock); }
    if (W.director && W.director.draw) W.director.draw(g, API, clock); // Aventure : objets de mission (fragments)
    if (W.boss) B.draw(g, W.boss, clock);
    if (W.boss && W.boss.def.extreme && LR.X) LR.X.drawOver(g, W.boss, clock); // leurres, bouclier, passage libre
    B.drawHazards(g, clock);
    for (const p of PLS) if (p.dead && p.reviveT > 0 && p.reviveNeed) { // anneau de réanimation
      g.strokeStyle = '#4dffb8'; g.lineWidth = 4; g.beginPath(); g.arc(p.x, GY - p.alt - 30, 30, -Math.PI / 2, -Math.PI / 2 + Math.min(1, p.reviveT / p.reviveNeed) * Math.PI * 2); g.stroke();
    }
    for (const b of W.bullets) drawShot(g, b, GY - b.a, clock);
    drawCharge(g, GY);
    for (const a of W.arcs) { // éclair en zigzag entre deux cibles
      g.strokeStyle = a.col; g.lineWidth = 2.5; g.globalAlpha = Math.min(1, a.t / 0.1); g.beginPath(); g.moveTo(a.x0, GY - a.a0);
      for (let i = 1; i < 5; i++) { const k = i / 5; g.lineTo(a.x0 + (a.x1 - a.x0) * k + rand(-7, 7), GY - a.a0 - (a.a1 - a.a0) * k + rand(-7, 7)); }
      g.lineTo(a.x1, GY - a.a1); g.stroke(); g.globalAlpha = 1; glowAt(g, a.col, a.x1, GY - a.a1, 18, 0.9);
    }
    drawPartner(g, clock);
    // Coop : chaque joueur, son pseudo, et l'anneau de réanimation de celui qui est à terre.
    for (const p of PLS) if (p !== PL && !p.away) { as(p, () => drawPlayer(g, clock)); drawTag(g, p); } // l'étiquette hors de as() : PL reste le joueur local
    drawPlayer(g, clock);
    if (PLS.length > 1) drawTag(g, PL);
    if (W.slash) {
      const s = W.slash, k = s.t / 0.2, cx = PL.x + PL.facing * 20, cy = GY - PL.alt - 26;
      g.strokeStyle = rgba(G.pal(clock).glow, 1 - k); g.lineWidth = 6 * (1 - k) + 2;
      g.beginPath(); g.arc(cx, cy, s.range * 0.7, PL.facing > 0 ? -1.2 + k : Math.PI + 1.2 - k, PL.facing > 0 ? 0.9 : Math.PI - 0.9, PL.facing < 0); g.stroke();
    }
    for (const v of W.vortices || []) { // tourbillon : spirale violette au sol
      const k = Math.min(1, v.t / 0.3, (v.dur - v.t) / 0.2 + 0.2);
      g.save(); g.translate(v.x, GY - 40); g.globalAlpha = 0.85 * k; g.strokeStyle = '#b44dff'; g.lineWidth = 3;
      for (let r = 0; r < 3; r++) { g.beginPath(); for (let i = 0; i <= 30; i++) { const a = i * 0.35 + clock * (6 + r) + r * 2, rr = 4 + i * (1.6 + r * 0.4); g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.6); } g.stroke(); }
      glowAt(g, '#b44dff', 0, 0, 70, 0.5 * k); g.restore();
    }
    for (const p of PLS) if (p.laser > 0 && !p.dead) {
      const y = GY - p.alt - 26, x0 = p.x + p.facing * 16, len = p.facing > 0 ? cx + E.VW - x0 + 20 : cx - x0 - 20;
      g.globalCompositeOperation = 'lighter'; g.fillStyle = rgba((p.pal ? p.pal(clock) : G.pal(clock)).glow, 0.35); g.fillRect(x0, y - 12, len, 24);
      g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(x0, y - 2, len, 4); g.globalCompositeOperation = 'source-over';
    }
    E.drawFx(g);
    const night = W.boss && W.boss.dark && W.boss.state === 'fight', blind = Status.mods(PL.fx).dark;
    if (night || blind) {
      // Option « Réduire l'obscurité » : on voit plus loin et l'ombre reste transparente.
      const soft = !!E.opts.softDark, reach = (night ? 300 : 240) + (soft ? 140 : 0), gr = g.createRadialGradient(PL.x, GY - PL.alt - 22, 50, PL.x, GY - PL.alt - 22, reach);
      gr.addColorStop(0, 'rgba(2,0,10,0)'); gr.addColorStop(1, soft ? 'rgba(2,0,10,0.5)' : night ? 'rgba(2,0,10,0.9)' : 'rgba(2,0,10,0.82)'); g.fillStyle = gr; g.fillRect(cx - 20, -20, E.VW + 40, E.VH + 40);
      for (const h of B.hz) if (h.k === 'orb') glowAt(g, h.col, h.x, GY - h.a, 14, 1);
      for (const e of W.enemies) if (!e.dead) glowAt(g, HZ, e.x, GY - e.alt - e.h / 2, 14, 0.8);
    }
    drawStatus(g, clock);
    g.restore();
    if (art && art.front) art.front(g, cx, clock, view);
    E.vignette(g);
    if (W.boss && W.bossFx && LR.VFX) LR.VFX.bossIntro(g, W.bossFx, W.boss.def, E.VW, E.VH, E.safeB || 0);
    if (W.cin && W.boss && LR.VFX) LR.VFX.bossCinematic(g, W.cin, W.boss, E.VW, E.VH, E.GY, W.cam.x, clock);
    if (!PL.dead) Hud.drawArrows(g, Bt.arrows(), clock); // plus de repères une fois la partie perdue
  };
  // Flèches vers les ennemis hors champ (et vers un boss qui entre).
  Bt.arrows = function () {
    const foes = [];
    for (const e of W.enemies) if (!e.dead) foes.push({ x: e.x, alt: e.alt, h: e.h, fly: !!e.def.fly, kind: e.mini ? 'boss' : e.elite || e.type === 'goldbat' ? 'elite' : 'normal', age: e.age });
    if (W.boss && W.boss.state !== 'dead') foes.push({ x: W.boss.x, alt: W.boss.alt, h: W.boss.h, kind: 'boss' });
    return Hud.arrows(foes, { cam: camX(), VW: E.VW, GY: E.GY, S: E.S || 1, W: E.W, H: E.H, safeL: E.safeL, safeR: E.safeR });
  };
  // Effets en cours, sur le joueur : une lueur de leur couleur (et la glace). Noms et durées sont affichés en haut de l'écran.
  function drawStatus(g, clock) {
    const list = Status.list(PL.fx);
    if (!list.length || PL.dead) return;
    const GY = E.GY;
    if (Status.has(PL.fx, 'freeze')) {
      rr(g, PL.x - 21, GY - PL.alt - 52, 42, 54, 8); g.fillStyle = 'rgba(170,230,255,0.35)'; g.fill(); g.strokeStyle = '#d9f6ff'; g.lineWidth = 2; g.stroke();
    }
    for (const f of list) glowAt(g, f.def.col, PL.x, GY - PL.alt - 24, 30, 0.2 + 0.08 * Math.sin(clock * 8));
  }
  // Blocs solides et dangers de la map. Rouge et orange : ce qui blesse.
  function drawTerrain(g, clock, ac) {
    const GY = E.GY, m = arena();
    for (const z of m.slick) { // sol glissant : reflet clair
      g.fillStyle = 'rgba(200,240,255,0.35)'; g.fillRect(z.x - z.w / 2, GY - 2, z.w, 7);
      g.fillStyle = 'rgba(255,255,255,0.8)'; for (let x = z.x - z.w / 2 + 8; x < z.x + z.w / 2 - 8; x += 26) g.fillRect(x, GY, 10, 1.5);
    }
    for (const [i, b] of m.bounce.entries()) {
      const squash = Math.max(0, 1 - (W.t - (W.sprang[i] == null ? -9 : W.sprang[i])) / 0.25);
      if (m.art) m.art.bounce(g, b, GY, clock, squash);
      else { rr(g, b.x - b.w / 2, GY - b.alt + squash * 8, b.w, b.alt - squash * 8, 8); g.fillStyle = rgba(ac, 0.5); g.fill(); }
    }
    for (const b of m.blocks) {
      if (m.art) { m.art.block(g, b, GY); continue; }
      const y = GY - b.alt, x = b.x - b.w / 2;
      rr(g, x, y, b.w, b.alt, 5); g.fillStyle = 'rgba(14,8,36,0.96)'; g.fill(); g.strokeStyle = ac; g.lineWidth = 2; g.stroke();
      g.fillStyle = rgba(ac, 0.8); g.fillRect(x + 3, y + 2, b.w - 6, 3);
      g.strokeStyle = rgba(ac, 0.3); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + 6, y + 10); g.lineTo(x + b.w - 6, GY - 5); g.moveTo(x + b.w - 6, y + 10); g.lineTo(x + 6, GY - 5); g.stroke();
    }
    for (const hz of m.hazards) {
      if (m.art) { m.art.hazard(g, hz, GY, clock, CYCLIC.includes(hz.kind) ? Maps.arcState(hz, W.t) : 'on'); continue; }
      const x = hz.x - hz.w / 2;
      if (hz.kind === 'lava') {
        glowAt(g, HZ2, hz.x, GY, hz.w * 0.8, 0.7);
        g.fillStyle = HZ2; g.fillRect(x, GY - 5, hz.w, 12);
        g.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { const u = (clock * 0.6 + i * 0.27) % 1; g.fillRect(x + ((i + 0.5) * hz.w) / 4 - 2, GY - 5 - u * 14, 4, 4 * (1 - u)); }
        g.strokeStyle = HZ; g.lineWidth = 2; g.strokeRect(x, GY - 5, hz.w, 12);
      } else {
        const state = Maps.arcState(hz, W.t), top = GY - ARC_H;
        g.fillStyle = M2; for (const y of [top - 10, GY - 10]) g.fillRect(x, y, hz.w, 10);
        if (state === 'on') {
          g.globalCompositeOperation = 'lighter'; g.fillStyle = rgba(HZ, 0.4); g.fillRect(x, top, hz.w, ARC_H - 10);
          g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(hz.x, top);
          for (let y = top; y < GY - 10; y += 14) g.lineTo(hz.x + rand(-hz.w / 2, hz.w / 2), y);
          g.lineTo(hz.x, GY - 10); g.stroke(); g.globalCompositeOperation = 'source-over';
        } else { // éteint : le tracé reste visible ; il clignote juste avant de s'allumer
          g.strokeStyle = rgba(HZ, state === 'warn' && Math.floor(clock * 10) % 2 ? 0.95 : 0.25); g.lineWidth = state === 'warn' ? 3 : 1.5;
          g.setLineDash([5, 7]); g.beginPath(); g.moveTo(hz.x, top); g.lineTo(hz.x, GY - 10); g.stroke(); g.setLineDash([]);
        }
        glowAt(g, HZ, hz.x, top - 5, 16, state === 'off' ? 0.35 : 0.9);
      }
    }
    for (const e of W.enemies) if (e.portal && e.born > 0 && !e.dead) { // portail intérieur en train de s'ouvrir
      const k = 1 - e.born / 0.9;
      glowAt(g, '#b44dff', e.x, GY - 28, 34, 0.5 + 0.4 * k);
      g.strokeStyle = '#b44dff'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(e.x, GY - 28, 8 + 12 * k, 14 + 16 * k, 0, 0, Math.PI * 2); g.stroke();
    }
  }
  // Mine posée : grise tant qu'elle s'arme, puis voyant rouge qui clignote.
  function drawMine(g, b, y, clock) {
    const armed = b.t >= b.arm;
    g.fillStyle = '#2a1840'; g.strokeStyle = armed ? b.col : '#8a85a8'; g.lineWidth = 2;
    g.beginPath(); g.ellipse(b.x, y, 11, 5, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    if (armed && Math.sin(clock * 10) > 0) { glowAt(g, b.col, b.x, y - 4, 10, 1); g.fillStyle = '#ff5d8a'; g.fillRect(b.x - 2, y - 6, 4, 3); }
  }
  // Charge en cours : une lueur grandit au bout de l'arme.
  function drawCharge(g, GY) {
    if (!(PL.chg > 0) || PL.dead) return;
    const k = PL.chg, x = PL.x + PL.facing * 18, y = GY - PL.alt - 26;
    glowAt(g, '#7df9ff', x, y, 8 + 18 * k, k >= 1 ? 1 : 0.7);
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 2 + 4 * k, 0, Math.PI * 2); g.fill();
  }
  function drawShot(g, b, y, clock) {
    if (LR.VFX && !b.drone && b.kind !== 'mine' && LR.VFX.drawShot(g, b, y, clock)) return; // identité propre à chaque arme
    if (b.drone || !b.kind) { glowAt(g, b.drone ? '#3ef2ff' : '#ffd34d', b.x, y, b.splash ? 16 : 10, 1); g.fillStyle = '#fff'; g.fillRect(b.x - 3, y - 1.5, 6, 3); return; }
    glowAt(g, b.col, b.x, y, b.kind === 'mortar' ? 20 : 15, 1);
    g.save(); g.translate(b.x, y); g.fillStyle = '#fff'; g.strokeStyle = b.col; g.lineWidth = 2;
    if (b.kind === 'frost') { g.rotate(b.t * 8); g.beginPath(); for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; g.moveTo(-Math.cos(a) * 7, -Math.sin(a) * 7); g.lineTo(Math.cos(a) * 7, Math.sin(a) * 7); } g.stroke(); }
    else if (b.kind === 'volt') { g.rotate(Math.atan2(-b.va, b.vx)); g.beginPath(); g.moveTo(-11, 0); g.lineTo(-3, -4); g.lineTo(1, 3); g.lineTo(11, 0); g.stroke(); }
    else if (b.kind === 'mine') { g.restore(); drawMine(g, b, y, clock); return; }
    else if (b.kind === 'charge') { const L = 10 + 16 * (b.big || 0); g.rotate(Math.atan2(-b.va, b.vx)); g.beginPath(); g.ellipse(0, 0, L, 4 + 4 * (b.big || 0), 0, 0, Math.PI * 2); g.fillStyle = '#e8feff'; g.fill(); g.stroke(); }
    else if (b.kind === 'quake') { const k = Math.min(1, b.t * 4); g.lineWidth = 3; for (let i = 0; i < 3; i++) { g.globalAlpha = 1 - i * 0.3; g.beginPath(); g.arc(-Math.sign(b.vx) * i * 9, 6, 8 + i * 5 + 6 * k, Math.PI, Math.PI * 2); g.stroke(); } }
    else if (b.kind === 'prism') { g.rotate(Math.atan2(-b.va, b.vx)); g.beginPath(); g.moveTo(-9, 0); g.lineTo(0, -3); g.lineTo(9, 0); g.lineTo(0, 3); g.closePath(); g.fill(); g.stroke(); }
    else if (b.kind === 'disc') { g.rotate(b.t * 26); g.beginPath(); g.arc(0, 0, 9, 0, Math.PI * 2); g.stroke(); for (let i = 0; i < 3; i++) { const a = i * 2.094; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 12, Math.sin(a) * 12); g.stroke(); } }
    else { g.beginPath(); g.arc(0, 0, 8, 0, Math.PI * 2); g.fillStyle = '#1a0830'; g.fill(); g.stroke(); g.beginPath(); g.arc(0, 0, 3 + Math.sin(clock * 20), 0, Math.PI * 2); g.fillStyle = b.col; g.fill(); }
    g.restore();
  }
  // La planche du squelette n'a que 4 images par animation : elles sont calées sur les temps du combat
  // (le bras part au moment exact où le coup porte, à 0,45 s), avec recul, élan et chute lisibles.
  function skelPose(e) {
    const pose = (anim, frame, extra) => Object.assign({ anim, frame, dx: 0, rot: 0, sy: 0, slash: false }, extra);
    if (e.dead) return pose('dead', Math.min(3, Math.floor(e.deadT * 8)), { rot: -e.facing * Math.min(1, e.deadT * 2.5) * 0.35 });
    if (e.state === 'atk') {
      if (e.stT < 0.4) return pose('attack', 1, { dx: -e.facing * 4, rot: -e.facing * 0.18 });
      if (e.stT < 0.62) return pose('attack', 2, { dx: e.facing * 9, rot: e.facing * 0.2, slash: true });
      return pose('attack', 3);
    }
    if (e.hitT > 0) return pose('idle', 0, { dx: -e.facing * 3, rot: -e.facing * 0.25 });
    if (e.state === 'crouch') return pose('idle', 1, { sy: -0.22 });
    if (e.leap) return pose('run', 1, { rot: e.facing * 0.12 });
    return e.walking ? pose('run', Math.floor(e.t * 9) % 4) : pose('idle', Math.floor(e.t * 6) % 4);
  }
  Bt.skelPose = skelPose;
  function drawEnemy(g, e, clock) {
    if (e.portal && e.born > 0 && !e.dead) return;
    // La chute se joue en entier à pleine opacité ; le fondu ne vient qu'après.
    const GY = E.GY, yb = GY - e.alt, f = e.dead ? Math.min(1, Math.max(0, (CORPSE - e.deadT) / 0.35)) : 1;
    if (f <= 0) return;
    g.save(); g.globalAlpha = f;
    if (e.born > 0 && !e.dead) { const k = Math.max(0, 1 - e.born / 0.3), cx = e.x, cy = yb - (e.def.fly ? 0 : e.h / 2); g.translate(cx, cy); g.scale(0.4 + 0.6 * k, 0.4 + 0.6 * k); g.translate(-cx, -cy); }
    if (e.slowT > 0 && !e.dead) glowAt(g, '#9fe6ff', e.x, yb - (e.def.fly ? 0 : e.h / 2), e.w * 1.1, 0.75);
    if (e.sigil && !e.dead && LR.VFX) LR.VFX.drawSigil(g, e.x, yb - (e.def.fly ? 0 : e.h / 2), e.sigil.t, e.sigil.max || 0.5, clock); // sceau de la Comète
    if (e.stunT > 0 && !e.dead) { g.fillStyle = '#ffd34d'; for (let i = 0; i < 3; i++) { const a = clock * 6 + i * 2.094; g.fillRect(e.x + Math.cos(a) * 14 - 2, yb - e.h - 10 + Math.sin(a) * 4 - 2, 4, 4); } }
    if (e.elite || e.type === 'goldbat') glowAt(g, GOLD, e.x, yb - e.h / 2, e.w * 1.2, 0.5 + 0.2 * Math.sin(clock * 6));
    else glowAt(g, e.type === 'skel' || e.type === 'bat' ? '#a66bff' : HZ, e.x, yb - (e.def.fly ? 0 : e.h / 2), e.w * 0.9, 0.3); // lisibilité sur le décor
    const flash = e.hitT > 0 ? '#ffffff' : null, tint = e.type === 'goldbat' ? GOLD : e.elite ? '#ffd34d' : null;
    const kind = LR.Worlds && LR.Worlds.kinds[e.type];
    if (kind) kind.draw(g, e, clock);
    else if (e.type === 'skel') {
      const p = skelPose(e);
      E.drawSprite(g, 'skel', p.anim, p.frame, e.x + p.dx * e.sc, yb, { facing: e.facing, scale: e.sc, flash, tint, rot: p.rot, sy: p.sy });
      if (p.slash) { g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 3 * e.sc; g.beginPath(); g.arc(e.x + e.facing * 8 * e.sc, yb - 24 * e.sc, 28 * e.sc, e.facing > 0 ? -1 : Math.PI - 0.9, e.facing > 0 ? 0.9 : Math.PI + 1); g.stroke(); }
    }
    else if (e.type === 'bat' || e.type === 'goldbat') E.drawSprite(g, 'bat', e.dead ? 'dead' : e.state === 'dive' ? 'attack' : 'run', (e.dead ? e.deadT : e.t) * 12, e.x, yb + e.h / 2 + 6, { facing: e.facing, flash, tint });
    else {
      g.translate(e.x, yb); if (e.facing > 0) g.scale(-1, 1); g.scale(e.sc, e.sc);
      if (e.state === 'crouch') g.scale(1.12, 0.78);
      if (flash) g.globalAlpha *= 0.6;
      const t = e.t;
      if (e.type === 'scarab') { const o = { type: 'crawler', d: D.OT.crawler, x: -18, y: 0, w: 36, h: 26, t }; g.translate(0, -GY); LR.Run.drawObstacle(g, o); }
      else if (e.type === 'drone') { const o = { type: 'droneLo', d: D.OT.droneLo, x: -24, y: -13, w: 48, h: 26, t }; g.translate(0, -GY); LR.Run.drawObstacle(g, o); }
      else if (e.type === 'turret') {
        g.translate(0, -GY); LR.Run.drawObstacle(g, { type: 'spike', d: D.OT.spike, x: -15, y: 0, w: 30, h: 44, t });
        if (e.atkT < 1) { g.globalAlpha *= 0.5 + 0.5 * Math.sin(clock * 30); glowAt(g, HZ, 0, GY - 40, 22, 1); }
      } else if (e.type === 'bomber') {
        const blink = e.state === 'fuse' && Math.floor(clock * 14) % 2;
        E.drawIcon(g, 'gun:1,2', 0, -16, 34);
        if (blink) glowAt(g, '#ffffff', 0, -16, 26, 1);
        g.strokeStyle = HZ2; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 3; i++) { const lx = -10 + i * 10; g.moveTo(lx, -4); g.lineTo(lx + Math.sin(t * 30 + i) * 4, 0); } g.stroke();
      } else if (e.type === 'golem') {
        g.translate(0, -GY); const k = e.state === 'wind' ? Math.sin(clock * 40) * 2 : 0; g.translate(k, 0);
        LR.Run.drawCrate(g, -22, GY, 44, 28, t); LR.Run.drawCrate(g, -20, GY - 28, 40, 28, t + 1.5);
        g.fillStyle = M2; g.fillRect(-30, GY - 46, 10, 22); g.fillRect(20, GY - 46, 10, 22);
      }
    }
    g.restore();
    if (!e.dead && (e.state === 'crouch' || e.state === 'throw')) { g.fillStyle = '#ffb13e'; g.font = `900 18px ${FONT}`; g.textAlign = 'center'; g.fillText('!', e.x, yb - e.h - 14); }
    if (!e.dead && (e.hp < e.maxHp || e.mini)) { // barre de vie
      const w = Math.max(30, e.w), y = yb - (e.def.fly ? e.h / 2 + 10 : e.h + 10);
      g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(e.x - w / 2, y, w, 4);
      g.fillStyle = e.mini ? '#ffb13e' : e.elite ? GOLD : HZ; g.fillRect(e.x - w / 2, y, w * Math.max(0, e.hp / e.maxHp), 4);
      if (e.mini) { g.fillStyle = '#ffb13e'; g.font = `800 11px ${FONT}`; g.textAlign = 'center'; g.fillText(e.name, e.x, y - 5); }
    }
  }
  // Poses du héros validé : repos, marche (4 images), surprise quand il est touché. Rien n'est redessiné.
  // Aventure : arme dans la main du héros (plus grand que les coursiers : 58 px × 1,15), devant le buste, à hauteur de la
  // taille ; elle suit la course, se lève pour tirer et en saut. Valeurs en unités du jeu, depuis les pieds.
  const heroGrip = (st, clock, runT) => {
    const bob = st === 'run' ? Math.sin((runT || 0) * 1.6) * 1.5 : st === 'idle' ? Math.sin(clock * 3) * 0.6 : 0;
    if (st === 'attack') return { x: 16, y: 37, r: 0, s: 21, hand: true };
    if (st === 'jump' || st === 'fall') return { x: 13, y: 38, r: -0.25, s: 21, hand: true };
    if (st === 'hurt') return { x: 11, y: 34, r: 0.35, s: 21, hand: true };
    if (st === 'victory') return { x: 10, y: 46, r: -1.1, s: 21, hand: true };
    return { x: 13, y: 34 + bob, r: 0.1, s: 21, hand: true };
  };
  Bt.heroGrip = heroGrip;
  function drawHero(g, pose, y, clock) {
    // mêmes poses que le personnage Luckenson ; 4.9 : avec le skin choisi pour Luckenson (dessin d'origine sinon)
    const P = LR.Pixel, T = E.heroFrame(pose), pal = E.palette('luckenson', (save().skinByChar || {}).luckenson || 'default', clock);
    const img = pal.skinId && LR.Hero.outfit ? P.image(`heros:${T.name}:${pal.body}${pal.body2}${pal.glow}`, () => LR.Hero.outfit(LR.Hero.body(T.name), pal)) : P.image('heros:' + T.name, () => LR.Hero.body(T.name));
    g.save(); g.globalAlpha *= pose.alpha == null ? 1 : pose.alpha;
    P.draw(g, img, PL.x + PL.facing * T.dx, y + 3, 1.15, { flip: PL.facing < 0, rot: (pose.st === 'dead' ? -1.4 * Math.min(1, (pose.t || 0) * 3) : T.rot) * PL.facing, sx: T.sx, sy: T.sy });
    g.restore();
  }
  // Coop : le partenaire, tel que son appareil l'envoie (position, regard, pose), avec son pseudo.
  Bt.partner = null;
  function drawPartner(g, clock) {
    const o = Bt.partner; if (!o || o.seen == null) return;
    const y = E.GY - o.alt, st = ['idle', 'run', 'jump', 'fall', 'slide', 'hurt', 'attack'].includes(o.st) ? o.st : 'idle';
    E.drawChar(g, o.char, o.x, y, { st, t: clock, runT: clock * 10, facing: o.facing, alpha: 0.85 }, E.palette(o.char, null, clock));
    g.fillStyle = '#4dffb8'; g.font = `800 12px ${FONT}`; g.textAlign = 'center'; g.fillText(o.name, o.x, y - 66);
  }
  function drawTag(g, p) {
    const y = E.GY - p.alt;
    g.fillStyle = p.ally ? '#ffb13e' : '#4dffb8'; g.font = `800 12px ${FONT}`; g.textAlign = 'center'; g.fillText(p.name || 'Toi', p.x, y - 66);
    if (p.dead) { g.fillStyle = '#ff3e8a'; g.fillText('EN ATTENTE', p.x, y - 50); return; }
    // 4.9 : vie du partenaire sous son pseudo ; rouge et clignotante quand il est en danger (30 % ou moins).
    if (p !== PL && PLS.length > 1 && p.maxHp > 0) {
      const k = clamp(p.hp / p.maxHp, 0, 1), low = k <= 0.3, w = 44, bx = p.x - w / 2, by = y - 60;
      g.fillStyle = 'rgba(8, 3, 26, .8)'; g.fillRect(bx - 1, by - 1, w + 2, 6);
      g.fillStyle = low ? (Math.floor(W.t * 6) % 2 ? '#ff3e6c' : '#ffb13e') : '#4dffb8'; g.fillRect(bx, by, w * k, 4);
      if (low) { g.fillStyle = '#ff3e6c'; g.fillText('!', p.x + w / 2 + 8, by + 6); }
    }
  }
  // Bulle de dialogue au-dessus du héros (Vody). Le texte du canvas est traduit automatiquement.
  function drawSay(g, x, y, text, col, a) {
    g.save(); g.globalAlpha *= a; g.font = 'bold 13px system-ui, sans-serif';
    const w = g.measureText(text).width + 18, h = 24, bx = clamp(x - w / 2, 6, levelW() - w - 6);
    rr(g, bx, y - h, w, h, 8); g.fillStyle = 'rgba(12,6,28,0.88)'; g.fill(); g.strokeStyle = col; g.lineWidth = 2; g.stroke();
    g.beginPath(); g.moveTo(x - 6, y - 1); g.lineTo(x, y + 8); g.lineTo(x + 6, y - 1); g.closePath(); g.fillStyle = 'rgba(12,6,28,0.88)'; g.fill();
    g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, bx + w / 2, y - h / 2 + 1);
    g.restore();
  }
  function drawPlayer(g, clock) {
    const GY = E.GY, pal = G.pal(clock), y = GY - PL.alt;
    if (PL.rk) drawRooky(g, PL.rk, clock);
    if (PL.vody && PL.vody.puddle) drawPuddle(g, PL.vody);
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(PL.x, GY + 2, 16, 4, 0, 0, Math.PI * 2); g.fill();
    const moving = Math.abs(PL.vx) > 40;
    const st = PL.dead ? 'dead' : PL.hurtT > 0 ? 'hurt' : PL.dashT > 0 || (PL.slideK || 0) > 0.45 ? 'slide' : PL.atkT > 0 ? 'attack' : PL.victoryT > 0 ? 'victory' : !PL.onGround ? (PL.vy > 0 ? 'jump' : 'fall') : moving ? 'run' : 'idle';
    const pose = { st, slideK: PL.slideK || 0, t: st === 'attack' ? 0.32 - PL.atkT : st === 'dead' ? PL.deadT : clock, runT: PL.runT, vy: PL.vy, squash: PL.squash, spin: PL.spin, facing: PL.facing, alpha: PL.inv > 0 && !PL.dead && Math.floor(clock * 18) % 2 ? 0.4 : 1, blink: false, ant: 0.35 };
    const vd = PL.vody; if (vd && !PL.dead) { if (vd.drinkT >= 0) { pose.act = 'drink'; pose.actT = vd.drinkT; pose.flavor = vodyFlavor(vd); } else if (vd.sickT >= 0) { pose.act = 'sick'; pose.actT = vd.sickT; } }
    // Aventure : le héros validé (Luckenson) à la place du coursier, qui lui prête ses capacités.
    const hero = W.director && W.director.hero && LR.Hero, jetId = hero ? 'luckenson' : G.charId;
    if (PL.jet > 0 && LR.VFX && !PL.dead) LR.VFX.drawJetpack(g, jetId, PL.x, y, PL.facing, clock, Math.min(1, 0.6 + Math.max(0, PL.vy) / 500)); // jetpack dans le dos
    if (hero) drawHero(g, pose, y, clock); else E.drawChar(g, G.charId, PL.x, y, pose, pal);
    if (PL.jet > 0 && LR.VFX && !PL.dead) LR.VFX.jetpackStrap(g, jetId, PL.x, y, PL.facing);
    // Arme en main (personnages à distance) : chaque arme se reconnaît, avec son recul au tir.
    if (!melee() && !PL.dead && st !== 'slide' && !pose.act) {
      const w = W.weapon, kick = PL.recoil > 0 ? PL.recoil * 50 : 0, hp = hero || (G.mods.ch && G.mods.ch.kind === 'hero') ? heroGrip(st, clock, PL.runT) : { x: 15, y: 20, r: 0, s: 22 };
      const sw = PL.swapT > 0 ? Math.sin(Math.PI * Math.min(1, PL.swapT / 0.32)) : 0; // changement d'arme : l'arme s'abaisse puis remonte
      g.save(); g.translate(PL.x + PL.facing * (hp.x - kick - sw * 6), y - hp.y + sw * 10); g.scale(PL.facing, 1); g.rotate(hp.r - kick * 0.03 - clamp(PL.aimRot || 0, -1.75, 0.96) + sw * 1.1); // l'arme pointe vers la cible
      if (w.col) glowAt(g, w.col, 0, 0, 14, 0.6);
      if (LR.VFX) LR.VFX.drawWeapon(g, w.id, hp.s + 6, wlv(), clock, PL.chg || 0); else E.drawIcon(g, `gun:${w.icon[0]},${w.icon[1]}`, 0, 0, hp.s);
      if (hp.hand) { g.fillStyle = '#6a4030'; g.beginPath(); g.arc(-hp.s * 0.18, hp.s * 0.2, 2.6, 0, Math.PI * 2); g.fill(); } // la main du héros sur la poignée
      g.restore();
    }
    const cy = y - 24;
    if (PL.sayT > 0 && PL.say && !PL.dead) drawSay(g, PL.x, y - 100, PL.say, PL.sayCol, Math.min(1, PL.sayT * 3));
    if (W.shield > 0) { if (LR.VFX) LR.VFX.drawShield(g, PL.x, cy, W.shield, clock); else { g.beginPath(); g.arc(PL.x, cy, 34, 0, Math.PI * 2); g.strokeStyle = rgba('#7df9ff', 0.85); g.lineWidth = 2; g.stroke(); glowAt(g, '#7df9ff', PL.x, cy, 50, 0.3); } }
    if (G.mods.firewall && LR.VFX) LR.VFX.drawFirewall(g, PL.x, cy, PL.fwT > 0 ? 1 - PL.fwT / G.mods.firewall : 1, clock);
    if (W.hyper > 0) { glowAt(g, '#ff9f1c', PL.x, cy, 60, 0.5); if (LR.VFX) LR.VFX.hyperTrail(g, PL.x, cy, PL.facing, clock); }
    if (W.drone > 0 || G.mods.permaDrone) {
      const x = PL.x - PL.facing * 20, dy = y - 64 + Math.sin(clock * 4) * 4;
      glowAt(g, '#3ef2ff', x, dy, 18, W.drone > 0 ? 0.8 : 0.4); g.fillStyle = M2; g.beginPath(); g.ellipse(x, dy, 11, 6, 0, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#3ef2ff'; g.lineWidth = 1.5; g.stroke();
    }
    // PV au-dessus du joueur en mobile portrait : la barre du HUD reste la référence.
  }
})(window.LR = window.LR || {});
