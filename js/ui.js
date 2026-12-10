/* Luma Rush — interface (menus, boutique, collection…), commandes et boucle principale. */
'use strict';
(function (LR) {
  const Bd = LR.Build, D = LR.D, E = LR.E, P = LR.P, G = LR.G, I = LR.I, C = LR.C, Pr = LR.Pr, Run = LR.Run, Bt = LR.Battle;
  const $ = E.$, fmt = n => E.fmt(n), save = P.save, UI = (LR.UI = {});
  E.clock = 0; E.bgX = 0;
  let shown = null, blurKey = ''; // écran de menu affiché ; filtre CSS du flou de Vody actuellement posé sur le canvas
  let state = 'menu', mode = null, screen = 'hub', prepEasy = false, prepMode = 'run', prepCoop = false, lastOpts = {}, deathT = 0, timeScale = 1, countT = 0, lastCount = 0;
  let overReady = false, overAnim = null, hintT = 0, victory = false, afterReveal = null;
  let isTouch = matchMedia('(pointer: coarse)').matches;
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const RNAME = r => D.RARITY[r].name;

  // ───────────── Bannières, toasts ─────────────
  UI.toast = function (title, right) {
    const t = el('div', 'toast'); t.append(el('span', null, title), el('b', null, right || ''));
    $('toasts').append(t); setTimeout(() => t.remove(), 2800);
    while ($('toasts').children.length > 4) $('toasts').firstChild.remove();
  };
  const bannerQ = []; let bannerT = 0, bannerGap = 0;
  // Coop : un joueur meurt. Chacun reçoit la phrase qui le concerne ; le mort voit un panneau d'attente jusqu'à sa réapparition.
  UI.coopDeath = (name, self) => {
    if (self) { E.sfx('death'); return; } // le panneau « Vous êtes mort » suit l'état du joueur (frame)
    UI.toast(`${name} est mort. Il réapparaîtra à la fin de cette vague.`, '☠');
  };
  UI.banner = (title, sub, color) => { if (bannerQ.length < 4) bannerQ.push({ title, sub, color }); };
  function clearBanner() { bannerQ.length = 0; if (bannerT > 0) bannerT = 0.001; }
  function stepBanner(dt) {
    const b = $('banner');
    const cine = mode === 'battle' && state === 'play' && Bt.cinematic(); document.body.classList.toggle('cine', cine); // notifications masquées, pas perdues
    if (cine) { if (bannerT > 0) { bannerT = 0; b.classList.remove('show'); bannerGap = 0.35; } return; } // 4.9 : rien par-dessus la cinématique
    if (bannerT > 0) { if ((bannerT -= dt) <= 0) { b.classList.remove('show'); bannerGap = 0.35; } return; }
    if (bannerGap > 0) { bannerGap -= dt; return; }
    const n = bannerQ.shift(); if (!n) return;
    $('bTitle').textContent = n.title; $('bSub').textContent = n.sub; b.style.setProperty('--c', n.color); b.classList.add('show'); bannerT = 2.1;
  }
  let bossRef = null, gameNo = 0, rotateTipShown = false, resumed = false, hudCoins = 0;
  UI.bossBar = function (b) {
    bossRef = b; $('bossBar').hidden = !b;
    if (b) { $('bossName').textContent = b.def.name; $('bossTitle').textContent = b.def.title; $('bossBar').style.setProperty('--bc', b.def.col); }
  };

  // ───────────── Écrans ─────────────
  const SCREENS = ['coop', 'adventure', 'cine', 'relics', 'news', 'onboard', 'feedback', 'hub', 'prep', 'shop', 'collection', 'achievements', 'board', 'settings', 'profilePage', 'editprofile', 'keys', 'touchedit', 'pause', 'results', 'boost', 'reveal', 'confirm'];
  function show(id, keep) {
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    shown = id || null;
    if (id && blurKey) { blurKey = ''; E.cvs.style.filter = ''; E.cvs.style.transform = ''; } // un écran de menu : jamais de flou de Vody
    for (const s of SCREENS) { if (keep && keep.includes(s)) continue; const e = $(s), on = s === id; e.classList.toggle('on', on); e.inert = !on; }
    if (['coop', 'adventure', 'relics', 'news', 'onboard', 'feedback', 'hub', 'prep', 'shop', 'collection', 'achievements', 'board', 'settings', 'profilePage', 'editprofile', 'keys', 'touchedit'].includes(id)) screen = id;
  }
  function overlay(id, on) { const e = $(id); e.classList.toggle('on', on); e.inert = !on; }
  function go(id) { E.sfx('click'); RENDER[id] && RENDER[id](); show(id); }
  const RENDER = { profilePage: () => Pr.render(), editprofile: () => Pr.renderEditor(), keys: () => C.renderKeys() };

  // Aperçus de personnages dessinés dans un canvas.
  function charCanvas(charId, skinId, size, pose) {
    const c = E.makeCanvas(size * 2, size * 2), g = c.getContext('2d'), k = (size * 2) / 70;
    c.style.width = c.style.height = size + 'px';
    g.setTransform(k, 0, 0, k, 0, 0);
    g.fillStyle = 'rgba(255,255,255,0.08)'; g.beginPath(); g.ellipse(35, 60, 18, 4, 0, 0, Math.PI * 2); g.fill();
    E.drawChar(g, charId, 35, 60, Object.assign({ st: 'idle', t: 0.4, runT: 0.6, ant: 0.35, facing: 1 }, pose || {}), E.palette(charId, skinId || 'default', 3.75));
    return c;
  }
  function bossCanvas(def, hidden, size) {
    const c = E.makeCanvas(size * 2, size * 2), g = c.getContext('2d');
    c.style.width = c.style.height = size + 'px'; c.setAttribute('aria-label', hidden ? 'Boss inconnu' : def.name);
    const b = LR.B.create(def, 'battle', 1, 1); b.x = 0; b.alt = 0; b.state = 'fight'; b.t = 1.2;
    const k = (size * 2) / (Math.max(b.w, b.h) * 1.75), cy = E.GY - b.alt - (LR.B.box(b).y === b.alt ? b.h / 2 : 0);
    g.setTransform(k, 0, 0, k, size, size - cy * k);
    LR.B.draw(g, b, 1.2);
    if (hidden) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#0b0618'; g.fillRect(0, 0, c.width, c.height); }
    return c;
  }
  const gem = (r, size) => E.gemEl(r, size || 22);
  function card(o) {
    const c = el('button', 'card-it r-' + (o.rarity || 'common') + (o.cls ? ' ' + o.cls : ''));
    const art = el('div', 'art'); if (o.art) art.append(o.art); c.append(art);
    if (o.rarity) c.append(gem(o.rarity, 20));
    if (o.rarity) { const r = el('span', 'rlabel r-' + o.rarity, RNAME(o.rarity)); c.append(r); }
    c.append(el('div', 'nm', o.name));
    if (o.levels != null) { const lv = el('div', 'lv'); for (let i = 0; i < o.levels[1]; i++) lv.append(el('i', i < o.levels[0] ? 'on' : '')); c.append(lv); }
    if (o.desc) c.append(el('div', 'ds', o.desc));
    if (o.perk) c.append(el('div', 'perk', o.perk));
    if (o.status != null) { const st = el('div', 'st'); if (o.price != null) { if (o.priceLabel) st.append(document.createTextNode(o.priceLabel + ' ')); st.append(el('i', 'shard'), document.createTextNode(' ' + fmt(o.price))); } else st.textContent = o.status; c.append(st); }
    if (o.onClick) c.onclick = () => o.onClick(c);
    if (o.preview) { const pv = el('span', 'card-pv', '▶ APERÇU'); pv.setAttribute('role', 'button'); pv.tabIndex = 0; pv.onclick = e => { e.stopPropagation(); o.preview(); }; c.append(pv); }
    return c;
  }
  // ───────────── Aperçu des skins (boutique, collection, personnalisation) ─────────────
  // Le personnage actuel porte le skin et enchaîne ses poses sur un socle ; les skins légendaires et mythiques ont une
  // apparition spéciale (éclair, rayons, étincelles). Flèches : skin précédent / suivant (les secrets non trouvés sont exclus).
  let ssRaf = 0;
  function skinShowcase(id) {
    const list = D.SKINS.filter(s => !(s.secret && !save.skins.includes(s.id))).map(s => s.id);
    let i = Math.max(0, list.indexOf(id)), t0 = performance.now();
    const cv = $('ssArt'), g = cv.getContext('2d'), sparks = [];
    const set = () => {
      const sk = D.byId(D.SKINS, list[i]), r = D.RARITY[sk.rarity];
      $('ssName').textContent = sk.name; $('ssStyle').textContent = 'Style : ' + sk.style;
      const rr = $('ssRar'); rr.textContent = RNAME(sk.rarity); rr.style.color = r ? r.color : '#fff';
      t0 = performance.now(); sparks.length = 0; E.sfx(sk.rarity === 'mythic' || sk.rarity === 'legendary' ? 'rare' : 'click');
    };
    const POSES = ['idle', 'run', 'attack', 'jump', 'victory'];
    const loop = now => {
      ssRaf = requestAnimationFrame(loop);
      const sk = D.byId(D.SKINS, list[i]), col = (D.RARITY[sk.rarity] || {}).color || '#3ef2ff', t = (now - t0) / 1000, rare = sk.rarity === 'legendary' || sk.rarity === 'mythic';
      const W = cv.width, H = cv.height, cx = W / 2, base = H * 0.8;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
      const bg = g.createRadialGradient(cx, base - 60, 10, cx, base - 60, W * 0.7); bg.addColorStop(0, col + '55'); bg.addColorStop(1, '#0b0618'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
      if (rare && !E.reduced) { g.save(); g.translate(cx, base - 70); g.rotate(t * 0.4); g.globalAlpha = 0.18; g.fillStyle = col; for (let k = 0; k < 10; k++) { g.rotate(Math.PI / 5); g.beginPath(); g.moveTo(0, 0); g.lineTo(-18, -W); g.lineTo(18, -W); g.closePath(); g.fill(); } g.restore(); }
      g.fillStyle = 'rgba(255,255,255,0.08)'; g.beginPath(); g.ellipse(cx, base + 4, 70, 14, 0, 0, Math.PI * 2); g.fill(); g.strokeStyle = col; g.lineWidth = 2; g.stroke(); // socle
      const intro = rare ? Math.min(1, t / 0.7) : 1, sc = 2.6 * (rare ? 0.4 + 0.6 * (1 - Math.pow(1 - intro, 3)) : 1);
      if (rare && t < 0.5 && !E.reduced) { g.globalAlpha = 1 - t / 0.5; g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
      const st = POSES[Math.floor(t / 1.6) % POSES.length];
      g.save(); g.translate(cx, base); g.scale(sc, sc); E.drawChar(g, save.char, 0, 0, { st, t, runT: t * 10, facing: 1, menu: true }, E.palette(save.char, list[i], t)); g.restore();
      if (rare && !E.reduced && sparks.length < 40 && Math.random() < 0.5) sparks.push({ x: cx + (Math.random() - 0.5) * 160, y: base - Math.random() * 160, life: 1 });
      for (const s of sparks) { s.life -= 1 / 60; s.y -= 0.6; g.globalAlpha = Math.max(0, s.life); g.fillStyle = sk.rarity === 'mythic' ? `hsl(${(t * 200 + s.x) % 360},100%,75%)` : col; g.fillRect(s.x, s.y, 2.5, 2.5); }
      g.globalAlpha = 1; for (let k = sparks.length - 1; k >= 0; k--) if (sparks[k].life <= 0) sparks.splice(k, 1);
    };
    const close = () => { cancelAnimationFrame(ssRaf); overlay('skinShow', false); E.sfx('click'); };
    $('ssClose').onclick = close;
    $('ssPrev').onclick = () => { i = (i - 1 + list.length) % list.length; set(); };
    $('ssNext').onclick = () => { i = (i + 1) % list.length; set(); };
    set(); cancelAnimationFrame(ssRaf); ssRaf = requestAnimationFrame(loop); overlay('skinShow', true);
  }
  // Arme dans les menus : le dessin du jeu lui-même (js/vfx.js), avec la maîtrise du joueur, pour qu'elle soit identique au combat.
  const wlvOf = id => Math.max(0, Math.min(3, (save.wlv || {})[id] || 0));
  const weaponArt = (w, size) => (LR.VFX ? LR.VFX.weaponEl(w.id, size, wlvOf(w.id)) : E.iconEl(`gun:${w.icon[0]},${w.icon[1]}`, size));
  const refuse = c => { E.sfx('nope'); c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake'); };
  const coinsNow = () => document.querySelectorAll('.coinsNow').forEach(e => { e.textContent = fmt(save.coins); });
  function tabs(host, list, cur, onPick) {
    host.textContent = '';
    for (const [id, label] of list) { const b = el('button', id === cur ? 'on' : '', label); b.onclick = () => { E.sfx('click'); onPick(id); }; host.append(b); }
  }

  // ───────────── Menu principal ─────────────
  let sideTab = 'missions', logoTaps = [];
  RENDER.hub = function () {
    LR.Online.focus(null, false);
    renderResume();
    P.ensureTasks();
    const li = P.level();
    drawAvatar();
    $('pfName').textContent = save.profile.name;
    const lv = $('pfLevel'); lv.textContent = ''; lv.append(E.wingEl(Math.floor((li.level - 1) / 10), 34), document.createTextNode('NIV. ' + li.level));
    $('pfXp').style.width = (li.need ? (li.cur / li.need) * 100 : 100) + '%';
    $('pfXpText').textContent = li.need ? `${fmt(li.cur)} / ${fmt(li.need)} XP · ${D.titleOf(save) || title(li.level)}` : D.titleOf(save) || 'Niveau maximum';
    $('pfCoins').textContent = fmt(save.coins);
    const dif = save.difficulty, best = recordOf(dif);
    $('runBest').textContent = best ? `Record ${D.DIFFICULTIES[dif].name} : ${fmt(best)} pts` : 'Course infinie · boss tous les 10 000 pts';
    $('easyBest').textContent = save.easy.best ? `Sans boss · record ${fmt(save.easy.best)}` : 'Sans boss · plus tranquille';
    $('battleBest').textContent = save.bestWave ? `Meilleure vague : ${save.bestWave}` : 'Vagues d’ennemis · boss toutes les 5 vagues';
    const got = D.ACHIEVEMENTS.filter(a => save.ach[a.id]).length;
    $('achCount').textContent = `${got}/${D.ACHIEVEMENTS.length}`;
    const rank = D.rankFor(save.completed); $('mRank').textContent = rank; $('mMult').textContent = 'x' + rank;
    $('rankPips').querySelectorAll('i').forEach((p, i) => p.classList.toggle('on', i < save.completed % 3));
    tabs($('sideTabs'), [['missions', 'MISSIONS'], ['daily', 'JOUR'], ['weekly', 'SEMAINE']], sideTab, t => { sideTab = t; RENDER.hub(); });
    const body = $('sideBody'); body.textContent = '';
    if (sideTab === 'missions') renderMissions(body, save.missions.map(m => Object.assign({}, m, { cur: m.done ? m.goal : D.byId(D.MISSIONS, m.id).scope === 'run' ? 0 : m.progress })), m => D.byId(D.MISSIONS, m.id).text(m.goal));
    else { const set = sideTab === 'daily' ? save.daily : save.weekly; renderMissions(body, set.tasks.map(t => Object.assign({}, t, { cur: Math.min(t.goal, t.progress) })), D.taskText); }
    const st = P.streakState(), sb = $('streakBtn');
    sb.classList.toggle('ready', st.claimable);
    sb.textContent = st.claimable ? `🎁 Jour de jeu ${st.count} — récupérer +${D.streakReward(st.count).coins} ◆` : `🎁 ${st.count} jour${st.count > 1 ? 's' : ''} de jeu · rien ne se perd si tu t’absentes`;
    sb.disabled = !st.claimable;
    const week = $('streakWeek'); week.textContent = '';
    for (const d7 of D.streakWeek(st.count)) {
      const cell = el('span', (d7.current ? 'now' : d7.past ? 'past' : '') + (d7.current && !st.claimable ? ' past' : ''));
      cell.append(el('small', null, 'J' + d7.day), el('b', null, d7.loot ? '★' : String(d7.coins)));
      cell.title = `Jour ${d7.day} : ${d7.coins} éclats${d7.loot ? ' + un objet rare' : ''}`;
      week.append(cell);
    }
    coinsNow();
  };
  const title = L => (L >= 40 ? 'Légende' : L >= 25 ? 'Maître des failles' : L >= 15 ? 'Vétéran' : L >= 8 ? 'Coursier' : 'Recrue');
  function renderMissions(host, list, text) {
    host.textContent = '';
    for (const m of list) {
      const row = el('div', 'mission' + (m.done ? ' done' : ''));
      row.innerHTML = '<i class="check"></i><div class="m-body"><div class="m-text"></div><div class="bar"><i></i></div></div><div class="m-side"><b></b><small></small></div>';
      row.querySelector('.m-text').textContent = text(m);
      row.querySelector('.bar i').style.width = Math.min(100, (m.cur / m.goal) * 100) + '%';
      row.querySelector('.m-side b').textContent = '+' + m.reward;
      row.querySelector('.m-side small').textContent = `${fmt(Math.min(m.cur, m.goal))}/${fmt(m.goal)}`;
      host.append(row);
    }
  }

  // ───────────── Préparation (personnage, compétences, arme, reliques) ─────────────
  RENDER.prep = function () {
    const easy = prepMode === 'run' && prepEasy;
    $('prepTitle').textContent = easy ? 'EASY MODE' : prepMode === 'run' ? 'RUN MODE' : 'BATTLE MODE';
    $('easyNote').hidden = !easy;
    $('prepDiffBox').hidden = prepMode !== 'run';
    if (prepMode === 'run') {
      diffPicker($('prepDiff'), prepEasy ? 'easy' : save.difficulty, id => { prepEasy = id === 'easy'; save.difficulty = id; P.persist(); RENDER.prep(); });
      $('hardNote').hidden = prepEasy || save.difficulty !== 'hard';
      if (!prepEasy && save.difficulty === 'hard') $('prepTitle').textContent = 'RUN · HARDCORE';
    }
    $('easyLives').textContent = `♥ ${save.lives} vie${save.lives > 1 ? 's' : ''} en réserve · ${D.LIFE_PACK.perGame} utilisables par partie`;
    const chars = $('prepChars'); chars.textContent = '';
    for (const ch of D.CHARACTERS.filter(c => save.chars.includes(c.id))) {
      chars.append(card({ art: charCanvas(ch.id, save.skinByChar[ch.id], 80, { st: 'idle' }), name: ch.name, rarity: ch.rarity, perk: `${D.STYLES[ch.id][0]} · ` + ch.perk.text + (prepMode === 'battle' ? ` · ${ch.attack === 'melee' ? 'Mêlée' : 'Distance'} · ${D.mods(save, ch.id).hp} PV` : ''), cls: save.char === ch.id ? 'eq' : '',
        onClick: () => { save.char = ch.id; P.persist(); E.sfx('click'); RENDER.prep(); } }));
    }
    const slots = D.skillSlots(save), sk = $('prepSkills'); sk.textContent = '';
    const nextSkill = slots < 3 ? ' · 3e au niveau 5' : slots < 4 ? ' · 4e au niveau 20' : slots < 5 ? ' · 5e au niveau 30' : '';
    $('prepSlots').textContent = `${save.loadout.slice(0, slots).filter(Boolean).length}/${slots} équipées${nextSkill} · touche une compétence pour l’équiper ou la retirer`;
    // 4.9 : plus de mode MODIFIER / TERMINÉ — toutes les compétences possédées (10 au plus) sont là, les équipées d'abord ;
    // un toucher équipe (premier emplacement libre) ou retire, sans étape intermédiaire.
    const owned = D.SKILLS.filter(s => save.skills.includes(s.id)).sort((a, b) => (save.loadout.indexOf(a.id) + 1 || 9) - (save.loadout.indexOf(b.id) + 1 || 9));
    for (const s of owned) {
      const idx = save.loadout.slice(0, slots).indexOf(s.id);
      const b = el('button', 'chip' + (idx >= 0 ? ' on' : '')); b.setAttribute('aria-pressed', String(idx >= 0));
      b.append(E.iconEl(s.icon, 26, '#3ef2ff'), el('span', null, s.name));
      b.append(el('span', 'key', idx >= 0 ? (s.passive ? '✓ AUTO' : `✓ [${idx + 1}]`) : '+'));
      b.onclick = () => {
        const lo = save.loadout, i = lo.slice(0, slots).indexOf(s.id);
        if (i >= 0) lo[i] = null;
        else { const free = lo.slice(0, slots).indexOf(null); if (free < 0) { refuse(b); UI.toast(`${slots} emplacements pleins : touche une compétence équipée pour la retirer`, 'ℹ'); return; } lo[free] = s.id; }
        P.persist(); E.sfx('click'); RENDER.prep();
      };
      sk.append(b);
    }
    const ch = D.byId(D.CHARACTERS, save.char), wb = $('prepWeapons'); wb.textContent = '';
    $('prepWeaponBox').hidden = prepMode !== 'battle';
    $('battleWays').hidden = prepMode !== 'battle' || prepCoop;
    $('startBtn').textContent = prepCoop ? 'RETOUR AU SALON' : 'C’EST PARTI';
    if (prepCoop) $('prepTitle').textContent = 'COOP · MON ÉQUIPEMENT';
    $('prepWeaponNote').textContent = ch.attack === 'melee' ? `${ch.name} combat en mêlée : l’arme n’est pas utilisée` : '';
    // 4.6 : au niveau 40, deux armes. Toucher une arme : elle devient l'arme 1 (l'ancienne passe en 2) ;
    // toucher l'arme 1 échange les deux ; toucher l'arme 2 la retire.
    const ws = D.weaponSlots(save);
    $('prepWeaponSlots').textContent = ws >= 2 ? `2 armes · ${C.label(save.keys.battle.swap[0])} ou ⇄ pour changer en partie` : '2e arme au niveau 40';
    for (const w of D.WEAPONS.filter(w => save.weapons.includes(w.id))) {
      const n = save.weapon === w.id ? 1 : ws >= 2 && save.weapon2 === w.id ? 2 : 0, b = el('button', 'chip' + (n ? ' on' : '') + (n === 2 ? ' second' : ''));
      b.append(weaponArt(w, 30), el('span', null, w.name), el('small', null, `${w.dmg} dég.`));
      if (n && ws >= 2) b.append(el('span', 'key', String(n)));
      b.onclick = () => {
        if (ws < 2) save.weapon = w.id;
        else if (n === 1) { if (save.weapon2) [save.weapon, save.weapon2] = [save.weapon2, save.weapon]; }
        else if (n === 2) save.weapon2 = null;
        else { save.weapon2 = save.weapon; save.weapon = w.id; }
        P.persist(); E.sfx('click'); RENDER.prep();
      };
      wb.append(b);
    }
    // 4.9 : la préparation montre seulement les emplacements ; la collection complète (et le choix) est dans GÉRER.
    const rs = D.relicSlots(save), rb = $('prepRelics'); rb.textContent = '';
    $('prepRelicSlots').textContent = save.items.length ? `${save.relics.slice(0, rs).filter(Boolean).length}/${rs} équipée(s) · ${save.items.length} possédée(s)` : 'aucune pour l’instant : bats des boss ou ouvre des capsules';
    for (let i = 0; i < rs; i++) {
      const it = save.relics[i] && D.byId(D.ITEMS, save.relics[i]), b = el('button', 'chip' + (it ? ' on r-' + it.rarity : ''));
      if (it) b.append(E.iconEl('rpg:' + it.idx, 26), el('span', null, it.name), el('small', null, it.effText));
      else b.append(el('span', null, `Emplacement ${i + 1} libre`));
      b.onclick = () => openRelics('prep', it ? it.id : null);
      rb.append(b);
    }
    $('prepHelp').innerHTML = helpHtml(prepMode);
    coinsNow();
  };
  const esc = v => String(v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const kbd = (m, a) => save.keys[m][a].map(c => `<kbd>${esc(C.label(c))}</kbd>`).join(' ');
  const skillKbd = m => ['skill1', 'skill2', 'skill3', 'skill4', 'skill5'].slice(0, D.skillSlots(save)).map(a => `<kbd>${esc(C.label(save.keys[m][a][0]))}</kbd>`).join('');
  function helpHtml(m) {
    if (isTouch) {
      if (m === 'run') return { buttons: 'Bouton <b>SAUT</b> (maintiens = plus haut, 2ᵉ appui en l’air = double saut) · bouton <b>GLISSE</b> (maintiens pour rester au sol ; en l’air = plongeon) · compétences : boutons ronds',
        tap: '<b>Toucher</b> l’écran : sauter (un 2ᵉ toucher en l’air = double saut) · <b>maintenir</b> : glisser · <b>relâcher</b> : se relever · boutons ronds : compétences',
        zones: 'Touche <b>à droite</b> : sauter (maintiens = plus haut, 2ᵉ touche en l’air = double saut) · <b>à gauche</b> : glisser · boutons ronds : compétences',
        swipe: '<b>Glisse le doigt vers le haut</b> : sauter (encore vers le haut en l’air = double saut) · <b>vers le bas</b> : glisser, ou plonger en l’air (garde le doigt posé pour rester au sol) · un simple toucher saute aussi · boutons ronds : compétences' }[save.runControls];
      return '<b>Joystick</b> : se déplacer (la vitesse suit l’inclinaison ; vers le bas = descendre ; en jetpack, vol dans toutes les directions) · SAUT (double saut) · ⚔ : attaquer (maintiens) · ESQUIVE · compétences';
    }
    return m === 'run' ? `${kbd(m, 'jump')} sauter (maintiens = plus haut, encore = double saut) · ${kbd(m, 'slide')} glisser / plonger · ${skillKbd(m)} compétences · ${kbd(m, 'pause')} <kbd>Échap</kbd> pause`
      : `${kbd(m, 'left')} ${kbd(m, 'right')} se déplacer · ${kbd(m, 'jump')} sauter · ${kbd(m, 'attack')} ou clic : attaquer · ${kbd(m, 'dash')} esquive · ${kbd(m, 'down')} descendre · ${skillKbd(m)} compétences · ${kbd(m, 'pause')} <kbd>Échap</kbd> pause`;
  }

  // ───────────── Boutique ─────────────
  let shopTab = 'char';
  const UPICON = { shield: 'rpg:25', jetpack: 'v:jetpack', laser: 'gun:2,3', magnet: 'v:magnet', drone: 'v:drone', coins: 'rpg:40', cd: 'rpg:70' };
  const synergyHint = id => D.WEAPON_SYNERGIES.filter(x => x.weapons.includes(id)).map(x => ` · synergie : ${D.byId(D.CHARACTERS, x.char).name}`).join('');
  function tryBuy(kind, id, c, onOk) {
    const r = D.buy(save, kind, id);
    if (!r.ok) { refuse(c); UI.toast(r.reason, '✕'); return; }
    P.persist(); E.sfx('power');
    if (kind === 'capsule') { P.queue([r.got], 'Capsule de faille'); openReveals(); }
    else if (kind === 'char' || kind === 'skin' || kind === 'weapon' || kind === 'skill' || kind === 'theme') { P.queue([{ kind, id }], 'Achat'); openReveals(); }
    P.checkAch(); P.persist();
    if (onOk) onOk();
    RENDER.shop();
  }
  // 4.6 : ROOKY, compagnon légendaire — son stade (dessin), activation, deux améliorations de son onde de choc.
  const rookyArt = (stage, size, pose = 'sit') => { const c = LR.Pixel.toCanvas(LR.Rooky.side(pose, stage)); c.className = 'pxi rooky-art'; c.style.width = size + 'px'; c.style.height = Math.round(size * c.height / c.width) + 'px'; return c; };
  function renderRookyShop(grid) {
    const R = D.ROOKY, open = D.reqMet(save, R.req), rk = save.rooky, st = R.stage(rk.r, rk.d), stage = LR.Rooky.STAGES[st];
    if (!open) { grid.append(card({ art: rookyArt(0, 96), name: 'ROOKY', rarity: 'legendary', desc: 'Le chat du créateur. Il te suit en partie et repousse les ennemis d’une onde de choc.', cls: 'locked', status: D.reqText(R.req), onClick: c => refuse(c) })); return; }
    const evo = el('div', 'rooky-evo'); LR.Rooky.STAGES.forEach((x, i) => { const a = rookyArt(i, 44, i === st ? 'cast' : 'sit'); if (i > st) a.classList.add('dim'); evo.append(a); });
    const next = LR.Rooky.STAGES[st + 1], need = st === 0 ? 2 : st === 1 ? 4 : 7;
    grid.append(card({ art: evo, name: `ROOKY · ${stage.name}`, rarity: 'legendary', desc: next ? `Stade suivant (${next.name}) à ${need} améliorations au total.` : 'Stade ultime atteint : ailes de lumière et auréole.',
      perk: `Onde : ${R.radius(rk.r)} de portée · ${R.dmg(rk.d)} dégâts · toutes les ${R.cd} s`, cls: rk.on ? 'eq' : '', status: rk.on ? 'ACTIVÉ' : 'DÉSACTIVÉ',
      onClick: () => { rk.on = !rk.on; P.persist(); E.sfx(rk.on ? 'meow' : 'click'); RENDER.shop(); } }));
    for (const [id, name, desc, now, nxt] of [['r', 'Portée de l’onde', 'L’onde de choc va plus loin autour de toi.', R.radius(rk.r), R.radius(rk.r + 1)], ['d', 'Puissance de l’onde', 'Plus de dégâts et un recul plus fort.', R.dmg(rk.d), R.dmg(rk.d + 1)]]) {
      const lv = rk[id], price = D.priceOf(save, 'rooky', id);
      grid.append(card({ art: E.iconEl(id === 'r' ? 'v:cryo' : 'rpg:61', 52, '#ffb15c'), name, desc, perk: price == null ? `${now} (max)` : `${now} → ${nxt}`, levels: [lv, R.max],
        cls: price != null && save.coins >= price ? 'buyable' : lv >= R.max ? 'eq' : '', status: price == null ? 'NIVEAU MAX' : 'AMÉLIORER', price,
        onClick: c => (price == null ? refuse(c) : tryBuy('rooky', id, c, () => { const ns = R.stage(rk.r, rk.d); if (ns > st) { E.sfx('rare'); UI.toast(`ROOKY évolue : ${LR.Rooky.STAGES[ns].name} !`, '★'); } })) }));
    }
  }
  RENDER.shop = function () {
    tabs($('shopTabs'), [['life', 'VIES & BOOSTS'], ['char', 'PERSONNAGES'], ['skill', 'COMPÉTENCES'], ['upgrade', 'AMÉLIORATIONS'], ['weapon', 'ARMES'], ['skin', 'SKINS'], ['theme', 'THÈMES'], ['capsule', 'CAPSULES'], ['rooky', 'ROOKY']], shopTab, t => { shopTab = t; RENDER.shop(); });
    const grid = $('shopGrid'); grid.textContent = '';
    const status = (kind, def) => { const owned = D.owns(save, kind, def.id), price = D.priceOf(save, kind, def.id), met = D.reqMet(save, def.req); return { owned, price, met, text: owned ? 'POSSÉDÉ' : !met ? D.reqText(def.req) : price == null ? D.reqText(def.req) || 'Récompense' : null }; };
    if (shopTab === 'char') for (const ch of D.CHARACTERS) {
      if (ch.secret && !save.chars.includes(ch.id)) continue;
      const s = status('char', ch);
      grid.append(card({ art: charCanvas(ch.id, null, 96, { st: 'idle' }), name: ch.name, rarity: ch.rarity, desc: ch.desc, perk: ch.perk.text, cls: s.owned ? 'eq' : !s.met ? 'locked' : s.price != null && save.coins >= s.price ? 'buyable' : '',
        status: s.text || 'ACHETER', price: s.text ? null : s.price, onClick: c => (s.owned || s.text ? refuse(c) : tryBuy('char', ch.id, c)) }));
    }
    if (shopTab === 'skill') for (const sk of D.SKILLS) {
      const s = status('skill', sk), st = D.skillStats(save, sk.id, D.mods(save, save.char));
      const info = sk.passive ? '1 utilisation par partie (automatique)' : `${st.dur ? st.dur.toFixed(1) + ' s · ' : ''}recharge ${Math.round(st.cd)} s`;
      grid.append(card({ art: E.iconEl(sk.icon, 56, '#3ef2ff'), name: sk.name, desc: sk.desc, perk: info, cls: s.owned ? 'eq' : s.price != null && save.coins >= s.price ? 'buyable' : '',
        status: s.text || 'ACHETER', price: s.text ? null : s.price, onClick: c => (s.owned || s.text ? refuse(c) : tryBuy('skill', sk.id, c)) }));
    }
    if (shopTab === 'rooky') renderRookyShop(grid);
    if (shopTab === 'upgrade') for (const u of D.UPGRADES) {
      const lv = save.upgrades[u.id] || 0, price = D.upgradePrice(u.id, lv);
      grid.append(card({ art: E.iconEl(UPICON[u.id], 52, '#3ef2ff'), name: u.name, desc: u.desc, levels: [lv, u.max], cls: price != null && save.coins >= price ? 'buyable' : lv >= u.max ? 'eq' : '',
        status: price == null ? 'NIVEAU MAX' : 'AMÉLIORER', price, onClick: c => (price == null ? refuse(c) : tryBuy('upgrade', u.id, c)) }));
    }
    if (shopTab === 'weapon') for (const w of D.WEAPONS) {
      const s = status('weapon', w), lv = (save.wlv || {})[w.id] || 0, mp = s.owned ? D.priceOf(save, 'mastery', w.id) : null;
      const perk = `${w.pellets ? w.pellets + '×' : ''}${w.dmg} dégâts · ${(1 / w.rate).toFixed(1)} tirs/s${w.pierce && !w.boomer && !w.quake ? ' · perforant' : ''}${w.splash ? ' · zone' : ''}${synergyHint(w.id)}`;
      // Arme possédée : la carte sert à acheter sa maîtrise (+8 % de dégâts de l'arme par niveau).
      grid.append(card({ art: weaponArt(w, 72), name: w.name, rarity: w.rarity, desc: w.desc, perk: s.owned ? `${perk} · maîtrise +${Math.round(lv * D.MASTERY.step * 100)} %` : perk,
        levels: s.owned ? [lv, D.MASTERY.max] : null,
        cls: s.owned ? (mp != null && save.coins >= mp ? 'buyable' : 'eq') : s.price != null && save.coins >= s.price ? 'buyable' : '',
        status: s.owned ? (mp == null ? 'MAÎTRISE MAX' : 'MAÎTRISE') : s.text || 'ACHETER', priceLabel: s.owned ? 'MAÎTRISE' : null, price: s.owned ? mp : s.text ? null : s.price,
        onClick: c => (s.owned ? (mp == null ? refuse(c) : tryBuy('mastery', w.id, c)) : s.text ? refuse(c) : tryBuy('weapon', w.id, c)) }));
    }
    if (shopTab === 'skin') for (const sk of D.SKINS) {
      if (sk.boss || (sk.secret && !save.skins.includes(sk.id))) continue;
      const s = status('skin', sk);
      grid.append(card({ preview: () => skinShowcase(sk.id), art: charCanvas(save.char, sk.id, 96, { st: 'idle' }), name: sk.name, rarity: sk.rarity, desc: 'Style : ' + sk.style + ' · cosmétique', cls: s.owned ? 'eq' : !s.met ? 'locked' : s.price != null && save.coins >= s.price ? 'buyable' : '',
        status: s.text || 'ACHETER', price: s.text ? null : s.price, onClick: c => (s.owned || s.text ? refuse(c) : tryBuy('skin', sk.id, c)) }));
    }
    if (shopTab === 'theme') for (const t of D.THEMES) grid.append(themeCard(t, true));
    if (shopTab === 'life') {
      const P7 = D.LIFE_PACK, packs = Math.ceil(save.lives / P7.lives), full = save.lives + P7.lives > P7.max;
      grid.append(card({ art: E.iconEl('gun:0,0', 64), name: 'Pack 7 vies', rarity: 'rare',
        desc: `Donne ${P7.lives} vies supplémentaires pour le mode EASY : au lieu de perdre, tu repars. ${P7.perGame} vies maximum par partie.`,
        perk: `Prix : ${P7.price} éclats · Tes vies : ${save.lives} / ${P7.max} · Packs disponibles en réserve : ${packs} / ${P7.max / P7.lives}`,
        cls: full ? 'eq' : save.coins >= P7.price ? 'buyable' : '', status: full ? 'RÉSERVE PLEINE' : 'ACHETER', price: full ? null : P7.price, // la carte montre le prix ou l'état
        onClick: c => {
          if (full || save.coins < P7.price) { refuse(c); UI.toast(full ? 'Réserve de vies pleine' : 'Pas assez d’éclats', '✕'); return; }
          // Confirmation : un double appui ou un appui par erreur n'achète rien.
          confirmBox('Acheter un Pack 7 vies ?', `${P7.price} éclats gagnés en jouant (aucun argent réel). Tu auras ${save.lives + P7.lives} vies.`, null, () => tryBuy('lifepack', null, c));
        } }));
      const maxed = save.boosts >= D.BOOST.max;
      grid.append(card({ art: E.iconEl('rpg:40', 64), name: 'Jeton x2 éclats', rarity: 'rare', desc: 'À la fin de la partie de ton choix, double les éclats gagnés. Ne change ni le score ni les classements.',
        perk: `Tes jetons : ${save.boosts} / ${D.BOOST.max} · rentable au-delà de ${D.BOOST.price} éclats gagnés`, cls: maxed ? 'eq' : save.coins >= D.BOOST.price ? 'buyable' : '',
        status: maxed ? 'RÉSERVE PLEINE' : 'ACHETER', price: maxed ? null : D.BOOST.price, onClick: c => (maxed ? refuse(c) : tryBuy('boost', null, c)) }));
    }
    if (shopTab === 'capsule') {
      const odds = D.LOOT_TABLES.capsule, txt = D.RARITIES.map(r => `${RNAME(r)} ${odds[r]} %`).join(' · ');
      grid.append(card({ art: E.iconEl('rpg:71', 64), name: 'Capsule de faille', rarity: 'epic', desc: 'Un objet aléatoire jamais en double. Si toute la rareté tirée est déjà possédée : éclats en compensation.', perk: txt,
        cls: save.coins >= 450 ? 'buyable' : '', status: 'OUVRIR', price: 450, onClick: c => tryBuy('capsule', null, c) }));
      const owned = save.items.length;
      grid.append(card({ art: E.iconEl('rpg:38', 56), name: 'Ta collection', desc: `${owned}/${D.ITEMS.length} objets. Les boss garantissent un objet Rare ou mieux.`, status: 'VOIR', onClick: () => { colTab = 'item'; go('collection'); } }));
    }
    coinsNow();
  };
  function themeCard(t, shop) {
    const owned = save.themes.includes(t.id), price = t.price, met = D.reqMet(save, t.req);
    const sw = el('div'); sw.style.cssText = `width:96px;height:96px;border-radius:16px;background:linear-gradient(180deg,${t.zones[0][1]},${t.zones[0][2]} 55%,${t.zones[0][3]} 70%,${t.zones[0][4]} 72%);box-shadow:inset 0 -26px 0 -24px ${t.zones[0][5]}, 0 0 20px -6px ${t.accent}`;
    const cls = save.theme === t.id ? 'eq' : owned ? '' : !met ? 'locked' : price != null && save.coins >= price ? 'buyable' : '';
    return card({ art: sw, name: t.name, desc: t.desc, cls, status: save.theme === t.id ? 'ÉQUIPÉ' : owned ? 'CHOISIR' : price == null || !met ? D.reqText(t.req) : 'ACHETER', price: !owned && met && price != null ? price : null,
      onClick: c => {
        if (owned) { save.theme = t.id; E.setTheme(t.id); P.persist(); E.sfx('click'); shop ? RENDER.shop() : RENDER.collection(); return; }
        if (price == null || !met) { refuse(c); return; }
        tryBuy('theme', t.id, c, () => { save.theme = t.id; E.setTheme(t.id); P.persist(); }); if (!shop) RENDER.collection();
      } });
  }

  // ───────────── Collection ─────────────
  let colTab = 'char';
  RENDER.collection = function () {
    tabs($('colTabs'), [['char', 'PERSONNAGES'], ['skin', 'SKINS'], ['theme', 'THÈMES'], ['item', 'OBJETS'], ['boss', 'BESTIAIRE']], colTab, t => { colTab = t; RENDER.collection(); });
    const grid = $('colGrid'); grid.textContent = '';
    let n = 0, tot = 0;
    if (colTab === 'char') for (const ch of D.CHARACTERS) {
      const own = save.chars.includes(ch.id); tot++; if (own) n++;
      const hidden = ch.secret && !own;
      grid.append(card({ art: charCanvas(hidden ? 'luma' : ch.id, null, 96, { st: own ? 'victory' : 'idle', t: 0.2 }), name: hidden ? '???' : ch.name, rarity: ch.rarity, desc: hidden ? 'Un personnage secret…' : ch.desc, perk: hidden ? '' : ch.perk.text,
        cls: own ? (save.char === ch.id ? 'eq' : '') : 'locked', status: own ? (save.char === ch.id ? 'SÉLECTIONNÉ' : 'CHOISIR') : hidden ? 'SECRET' : ch.price != null ? `Boutique · ${fmt(ch.price)} ◆${ch.req ? ' · ' + D.reqText(ch.req) : ''}` : D.reqText(ch.req),
        onClick: c => { if (!own) return refuse(c); save.char = ch.id; P.persist(); E.sfx('click'); RENDER.collection(); } }));
    }
    if (colTab === 'theme') for (const t of D.THEMES) { tot++; if (save.themes.includes(t.id)) n++; grid.append(themeCard(t, false)); } // 4.9 : ex-écran PERSONNALISATION
    if (colTab === 'skin') for (const sk of D.SKINS) {
      const own = save.skins.includes(sk.id); tot++; if (own) n++;
      const hidden = sk.secret && !own;
      const how = sk.boss ? `Exclusif : ${D.byId(D.BOSSES, sk.boss).name} (50 %)` : sk.price != null ? `Boutique · ${fmt(sk.price)} ◆` : D.reqText(sk.req);
      grid.append(card({ preview: hidden ? null : () => skinShowcase(sk.id), art: charCanvas(save.char, hidden ? 'default' : sk.id, 96), name: hidden ? '???' : sk.name, rarity: sk.rarity, desc: hidden ? 'Skin secret' : `Style : ${sk.style}`, cls: own ? (save.skinByChar[save.char] === sk.id || (!save.skinByChar[save.char] && sk.id === 'default') ? 'eq' : '') : 'locked',
        status: own ? 'ÉQUIPER' : hidden ? 'SECRET' : how, onClick: c => { if (!own) return refuse(c); save.skinByChar[save.char] = sk.id; P.persist(); E.sfx('click'); RENDER.collection(); } }));
    }
    if (colTab === 'item') for (const it of D.ITEMS) {
      const own = save.items.includes(it.id); tot++; if (own) n++;
      grid.append(card({ art: E.iconEl('rpg:' + it.idx, 56), name: own ? it.name : '???', rarity: it.rarity, desc: own ? 'Relique : ' + it.effText : 'Butin de boss, capsules, élites, succès', cls: own ? (save.relics.includes(it.id) ? 'eq' : '') : 'locked',
        status: own ? (save.relics.includes(it.id) ? 'ÉQUIPÉE' : 'VOIR LA FICHE') : 'NON TROUVÉ', onClick: c => (own ? openRelics('collection', it.id) : refuse(c)) }));
    }
    if (colTab === 'boss') for (const b of D.BOSSES) {
      const st = save.bosses[b.id] || { kills: 0, seen: 0 }; tot++; if (st.kills) n++;
      const art = bossCanvas(b, !st.seen, 96);
      grid.append(card({ art, name: st.seen ? b.name : '???', rarity: b.secret ? 'mythic' : b.rare ? 'legendary' : 'epic', desc: st.seen ? b.lore : b.secret ? 'On dit qu’une salle cachée existe…' : 'Pas encore rencontré.',
        perk: st.seen ? `Rencontré ${st.seen}× · vaincu ${st.kills}×` : '', cls: st.kills ? '' : 'locked', status: st.kills ? 'VAINCU' : st.seen ? 'À VAINCRE' : 'INCONNU' }));
    }
    $('colCount').textContent = `${n}/${tot}`;
  };

  // ───────────── Personnalisation ─────────────

  // ───────────── Succès ─────────────
  const rewardText = r => [r.coins ? `+${fmt(r.coins)} ◆` : '', r.loot ? `objet ${RNAME(r.loot === 'boss' ? 'rare' : r.loot)}+` : '', r.skin ? 'skin' : '', r.char ? 'personnage' : '', r.theme ? 'thème' : '', r.xp ? `+${r.xp} XP` : ''].filter(Boolean).join(' · ');
  const TIER = { bronze: 'BRONZE', silver: 'ARGENT', gold: 'OR' };
  RENDER.achievements = function () {
    const host = $('achList'); host.textContent = '';
    let n = 0;
    for (const [cat, catName] of D.ACH_CATEGORIES) {
      const list = D.ACHIEVEMENTS.map(a => [a, D.achInfo(a, save)]).filter(x => x[1].cat === cat);
      host.append(el('h3', null, `${catName} · ${list.filter(x => x[1].done).length}/${list.length}`));
      list.sort((x, y) => x[1].done - y[1].done || y[1].cur / y[1].goal - x[1].cur / x[1].goal); // les plus proches d'abord
      for (const [a, info] of list) {
        const done = info.done, hidden = a.secret && !done; if (done) n++;
        const row = el('div', 'ach tier-' + info.tier + (done ? ' done' : '')), m = el('div', 'medal');
        m.append(E.wingEl({ bronze: 0, silver: 1, gold: 3 }[info.tier], 54));
        const body = el('div'); body.append(el('b', null, hidden ? '???' : a.name), el('small', null, hidden ? `Secret · Indice : ${D.HINTS[a.id]}` : a.desc));
        if (!hidden) body.append(el('small', 'ach-title', `Titre : ${D.TITLES[a.id]}`));
        if (!done && !hidden && info.goal > 1) { const bar = el('div', 'bar'), fill = el('i'); fill.style.width = (info.cur / info.goal) * 100 + '%'; bar.append(fill); body.append(bar, el('small', 'ach-count', `${fmt(info.cur)} / ${fmt(info.goal)}`)); }
        const rw = el('div', 'rw'); rw.append(el('span', 'tier', TIER[info.tier]), el('span', null, done ? '✓ OBTENU' : hidden ? '???' : rewardText(a.reward)));
        row.append(m, body, rw);
        host.append(row);
      }
    }
    $('achTotal').textContent = `${n}/${D.ACHIEVEMENTS.length}`;
  };

  // ───────────── Classement ─────────────
  let boardTab = 'run', boardView = null;
  function showBoardView() {
    if (!boardView) boardView = LR.CONFIG.supabaseUrl ? 'online' : 'local';
    tabs($('boardViews'), [['world', 'MONDIAL'], ['online', 'ENTRE AMIS'], ['local', 'CET APPAREIL']], boardView, v => { boardView = v; showBoardView(); });
    $('onlineBox').hidden = boardView !== 'online'; $('localBox').hidden = boardView !== 'local'; $('worldBox').hidden = boardView !== 'world';
    $('boardPill').textContent = boardView === 'online' ? 'En ligne · groupe privé' : boardView === 'world' ? 'En ligne · tous les joueurs' : 'Local · cet appareil';
    if (boardView === 'online') LR.Online.render(); else LR.Online.stop();
    if (boardView === 'world') renderWorld();
  }
  RENDER.board = function () {
    showBoardView();
    renderLocalBoard();
  };
  // Records de l'appareil : par personnage, par monde, et les dernières parties.
  function renderRecords() {
    const cr = $('charRecords'); cr.textContent = '';
    const head = el('tr'); for (const h of ['PERSO', 'RECORD RUN', 'MEILLEURE VAGUE']) head.append(el('th', null, h)); cr.append(head);
    for (const ch of D.CHARACTERS.filter(c => save.chars.includes(c.id))) { const b = save.charBest[ch.id] || { run: 0, battle: 0 }, tr = el('tr'); tr.append(el('td', null, ch.name), el('td', null, b.run ? fmt(b.run) : '—'), el('td', null, b.battle ? String(b.battle) : '—')); cr.append(tr); }
    const wr = $('worldRecords'); wr.textContent = '';
    for (const w of D.worldRecords(save, LR.Worlds ? LR.Worlds.list() : [])) {
      const row = el('div', 'world-rec' + (w.boss ? ' done' : '')), bar = el('i'); bar.style.width = Math.round((w.reached / (w.to - w.from + 1)) * 100) + '%'; // 4.9 : le monde 11 compte 50 vagues
      const track = el('span', 'bar'); track.append(bar);
      row.append(el('b', null, w.name), el('small', null, `Vagues ${w.from}-${w.to} · ${w.reached}/${w.to - w.from + 1}${w.boss ? ' · boss battu ✓' : ''}`), track); wr.append(row);
    }
    const ht = $('historyTable'); ht.textContent = '';
    const hh = el('tr'); for (const h of ['MODE', 'RÉSULTAT', 'PERSO', 'DATE']) hh.append(el('th', null, h)); ht.append(hh);
    const MODE = { run: 'RUN', hard: 'HARDCORE', battle: 'BATTLE', easy: 'EASY' };
    for (const h of save.history.slice().reverse().slice(0, 10)) { const ch = D.byId(D.CHARACTERS, h.c), tr = el('tr'); tr.append(el('td', null, MODE[h.m]), el('td', null, h.m === 'battle' ? `vague ${h.w}` : fmt(h.s) + ' pts'), el('td', null, ch ? ch.name : h.c), el('td', null, h.t)); ht.append(tr); }
    if (!save.history.length) { const tr = el('tr'), td = el('td', 'hint', 'Aucune partie terminée pour l’instant.'); td.colSpan = 4; tr.append(td); ht.append(tr); }
  }
  // ───── Classement mondial : tous les joueurs qui l'acceptent ; jamais présenté comme disponible s'il ne l'est pas ─────
  const world = { mode: 'run', page: 0, busy: false };
  const WORLD_ERR = { base_absente: 'Le classement mondial n’est pas encore activé sur le serveur. Réessaie après la prochaine mise à jour.', profil_requis: 'Joue une partie RUN ou BATTLE pour créer ton profil en ligne.', non_connecte: 'Connexion au classement impossible pour l’instant.', reseau: 'Serveur injoignable : réessaie plus tard.', session_perdue: 'Connexion au classement expirée : elle sera recréée à ta prochaine partie.', anonyme_desactive: 'Connexion au classement indisponible pour l’instant.', trop_de_demandes: 'Trop de demandes : patiente un moment.' };
  const worldErr = e => WORLD_ERR[e.code] || WORLD_ERR[e.message] || 'Classement indisponible pour l’instant. Réessaie plus tard.';
  const worldVal = (r, m) => m === 'battle' ? ['Vague ' + r.wave, `${fmt(r.score)} pts · ${r.kills || 0} ennemis`] : [fmt(r.score), fmt(r.dist) + ' m'];
  async function renderWorld() {
    tabs($('worldModes'), [['run', 'RUN'], ['battle', 'BATTLE']], world.mode, m => { if (world.busy) return; world.mode = m; world.page = 0; renderWorld(); });
    const st = $('worldStatus'), box = $('worldBox'), me = $('worldMe');
    $('worldOpt').checked = save.opts.worldVisible;
    const pager = (total, size) => {
      const pages = Math.max(1, Math.ceil(total / size));
      $('worldPage').textContent = total ? `Page ${world.page + 1} / ${pages}` : '';
      $('worldPrev').disabled = world.busy || world.page === 0; $('worldNext').disabled = world.busy || world.page + 1 >= pages;
    };
    const fail = text => { st.textContent = text; st.classList.add('error'); $('worldList').textContent = ''; me.hidden = true; pager(0, 50); };
    st.classList.remove('error');
    if (!LR.CONFIG.supabaseUrl) return fail('Classement en ligne non configuré sur cette version.');
    if (navigator.onLine === false) return fail('Hors ligne : connecte-toi à Internet pour voir le classement mondial. Tes scores sont gardés et seront envoyés plus tard.');
    if (world.busy) return;
    world.busy = true; box.classList.add('loading'); st.textContent = 'Chargement du classement…'; pager(0, 50);
    try {
      if (save.opts.worldVisible) await LR.Online.profileSync().catch(() => {}); // pseudo et avatar actuels, pour les prochaines parties
      if (save.opts.worldPending) await syncWorldOpt();
      const r = await LR.Online.worldBoard(world.mode, world.page), m = world.mode, size = r.size || 50;
      st.textContent = r.total ? `${fmt(r.total)} joueur${r.total > 1 ? 's' : ''} classé${r.total > 1 ? 's' : ''} en ${m.toUpperCase()} · actualisé à ${new Date().toLocaleTimeString(LR.I18n.lang === 'en' ? 'en-GB' : 'fr-FR', { hour: '2-digit', minute: '2-digit' })}` : '';
      me.hidden = false; me.className = 'world-me' + (r.me ? ' ranked' : '');
      me.textContent = r.me ? `Ta position : ${r.me.rank}e sur ${fmt(r.total)} · ${worldVal(r.me, m)[0]}${r.me.legend ? ' · 👑 LÉGENDE vérifiée' : ''}`
        : !save.opts.worldVisible || r.visible === false ? 'Tu n’apparais pas dans le classement mondial (case ci-dessous).'
        : r.hidden ? 'Ton profil a été masqué du classement mondial par la modération.'
        : `Tu n’as pas encore de score ${m.toUpperCase()} classé. Les anciens scores récupérés ne comptent pas ici : joue une partie ${m.toUpperCase()} normale (pas EASY) pour entrer au classement !`;
      const list = $('worldList'); list.textContent = '';
      if (!r.rows.length) list.append(el('p', 'world-empty', r.total ? 'Aucun joueur sur cette page.' : `Personne n’a encore de score ${m.toUpperCase()} au classement mondial. Sois le premier !`));
      for (const row of r.rows) {
        const avatar = D.byId(D.CHARACTERS, row.avatar) ? row.avatar : 'luma', name = D.safeName(row.name, 'Joueur');
        const line = el('div', 'ol-row world-row' + (row.me ? ' me' : '') + (row.rank <= 3 ? ' top' + row.rank : ''));
        const who = el('span', 'identity'), nm = el('b', null, name); nm.setAttribute('translate', 'no');
        who.append(Pr.avatar(34, avatar, 'default'), nm); if (row.me) who.append(el('em', null, 'MOI'));
        if (row.legend) { const lg = el('em', 'legend', '👑 LÉGENDE'); lg.title = 'Vague 100 validée par le serveur'; who.append(lg); } // badge vérifié côté serveur (4.8)
        const [big, small] = worldVal(row, m), score = el('span', 'ol-score'); score.append(el('b', null, big), el('small', null, small));
        line.append(el('span', 'ol-place', row.rank <= 3 ? ['', '🥇', '🥈', '🥉'][row.rank] : String(row.rank)), who, score);
        line.setAttribute('aria-label', `${row.rank}e : ${name}, ${big}`);
        list.append(line);
      }
      world.busy = false; pager(r.total, size);
    } catch (e) { fail(worldErr(e)); }
    finally { world.busy = false; box.classList.remove('loading'); }
  }
  // Case « Apparaître dans le classement » (écran CLASSEMENTS) : choix gardé sur l'appareil et envoyé au serveur dès qu'il répond (inscrit par défaut).
  async function syncWorldOpt() {
    if (!LR.CONFIG.supabaseUrl) return 'Classement en ligne non configuré sur cette version : le choix est gardé et sera appliqué dès qu’il sera actif.';
    try { await LR.Online.worldSync(); return save.opts.worldVisible ? 'Tu apparais dans le classement mondial.' : 'Tu n’apparais plus dans le classement mondial.'; }
    catch (err) {
      save.opts.worldPending = true; P.persist();
      if (err.code === 'profil_requis' || err.code === 'base_absente') return save.opts.worldVisible ? 'Choix enregistré.' : 'Choix enregistré : tu n’apparaîtras pas dans le classement mondial.';
      return worldErr(err) + ' Ton choix sera renvoyé à la prochaine connexion.';
    }
  }
  const setWorld = async v => { save.opts.worldVisible = v; save.opts.worldPending = true; P.persist(); E.sfx('click'); return syncWorldOpt(); };
  $('worldOpt').onchange = async e => { await setWorld(e.target.checked); renderWorld(); };
  $('worldRefresh').onclick = () => { E.sfx('click'); renderWorld(); };
  $('worldPrev').onclick = () => { if (world.busy || world.page === 0) return; world.page--; renderWorld(); };
  $('worldNext').onclick = () => { if (world.busy) return; world.page++; renderWorld(); };
  addEventListener('online', () => { if (boardView === 'world' && $('board').classList.contains('on')) renderWorld(); });
  addEventListener('offline', () => { if (boardView === 'world' && $('board').classList.contains('on')) renderWorld(); });
  function renderLocalBoard() {
    renderRecords();
    const s = save.stats, h = Math.floor(s.playTime / 3600), m = Math.floor((s.playTime % 3600) / 60);
    const stats = [['Meilleur score Run', fmt(save.best)], ['Meilleure distance', fmt(save.bestDist) + ' m'], ['Meilleure vague', save.bestWave], ['Record EASY', fmt(save.easy.best)], ['Record HARDCORE', fmt(save.hard.best)], ['Boss vaincus', s.bosses], ['Éclats gagnés', fmt(s.coinsEarned)],
      ['Personnages', `${save.chars.length}/${D.CHARACTERS.length}`], ['Parties jouées', s.games], ['Temps de jeu', `${h} h ${String(m).padStart(2, '0')}`], ['Ennemis éliminés', fmt(s.kills)], ['Objets', `${save.items.length}/${D.ITEMS.length}`]];
    const sg = $('statGrid'); sg.textContent = '';
    for (const [k, v] of stats) { const d = el('div'); d.append(el('b', null, String(v)), el('span', null, k)); sg.append(d); }
    tabs($('boardTabs'), [['run', 'RUN'], ['hard', 'HARDCORE'], ['battle', 'BATTLE'], ['easy', 'EASY']], boardTab, t => { boardTab = t; renderLocalBoard(); });
    const tb = $('boardTable'), list = boardTab === 'easy' || boardTab === 'hard' ? save[boardTab].board : save.board[boardTab], byScore = boardTab !== 'battle';
    tb.innerHTML = byScore ? '<tr><th>#</th><th>JOUEUR</th><th>SCORE</th><th>DISTANCE</th><th class="opt">PERSO</th><th class="opt">DATE</th></tr>' : '<tr><th>#</th><th>JOUEUR</th><th>VAGUE</th><th>ENNEMIS</th><th class="opt">PERSO</th><th class="opt">DATE</th></tr>';
    list.forEach((e, i) => {
      const tr = el('tr'), ch = D.byId(D.CHARACTERS, e.char);
      const cells = byScore ? [i + 1, fmt(e.score || 0), fmt(e.dist || 0) + ' m'] : [i + 1, e.wave || 0, e.kills || 0];
      cells.concat([ch ? ch.name : '?', e.date || '']).forEach((c, k) => tr.append(el('td', k >= cells.length ? 'opt' : null, String(c))));
      const who = el('td'); who.append(Pr.identity(28)); tr.insertBefore(who, tr.children[1]);
      tb.append(tr);
    });
    if (!list.length) { const tr = el('tr'), td = el('td', null, 'Aucune partie enregistrée pour l’instant.'); td.colSpan = 6; tr.append(td); tb.append(tr); }
  };

  // ───────────── Réglages ─────────────
  RENDER.settings = function () {
    renderInstall();
    $('settings').classList.toggle('in-pause', state === 'pause');
    langPicker($('setLang'));
    renderUiOpts(); $('fxSel').value = save.opts.fx; $('perfChk').checked = save.opts.perf; $('vibrateChk').checked = save.opts.vibrate; renderUndo(); status(''); $('xferBox').hidden = true; $('assistChk').checked = save.opts.assist; $('softDarkChk').checked = save.opts.softDark; $('floatChk').checked = save.opts.floatStick; $('btnScale').value = Math.round(save.opts.btnScale * 100); $('btnScaleVal').textContent = $('btnScale').value + ' %';
    $('sfxVol').value = Math.round(save.opts.sfxVol * 100); $('sfxVolVal').textContent = $('sfxVol').value + ' %';
    $('musicVol').value = Math.round(save.opts.musicVol * 100); $('musicVolVal').textContent = $('musicVol').value + ' %';
    $('qualitySel').value = save.opts.quality; $('shakeChk').checked = save.opts.shake; $('runTouchSel').value = save.runControls;
    $('versionInfo').textContent = `Luma Rush · version ${D.VERSION}`;
    $('sfxBtn').classList.toggle('off', !save.sfx); $('musicBtn').classList.toggle('off', !save.music);
    $('sfxBtn').textContent = 'EFFETS SONORES : ' + (save.sfx ? 'OUI' : 'NON'); $('musicBtn').textContent = 'MUSIQUE : ' + (save.music ? 'OUI' : 'NON');
    $('helpAll').innerHTML = '<b>RUN</b> — ' + helpHtml('run') + '<br><b>BATTLE</b> — ' + helpHtml('battle');
    const cr = $('credits'); cr.textContent = '';
    for (const a of D.ASSET_CREDITS) { const d = el('div'); d.append(el('b', null, a.name), document.createTextNode(` — ${a.author}. ${a.license}${a.url ? ' ' + a.url : ''}`)); cr.append(d); }
    cr.append(el('div', null, 'Code, décors, personnages vectoriels (dont Kael), boss, interface, musique et effets sonores : créations originales de Luma Rush.'));
  };

  // ───────────── Révélation des récompenses ─────────────
  function revealOf(r) {
    if (r.kind === 'item') { const it = D.byId(D.ITEMS, r.id); return { art: E.iconEl('rpg:' + it.idx, 120), name: it.name, rarity: it.rarity, desc: 'Relique · ' + it.effText }; }
    if (r.kind === 'skin') { const s = D.byId(D.SKINS, r.id); return { art: charCanvas(save.char, s.id, 140, { st: 'victory', t: 0.2 }), name: 'Skin : ' + s.name, rarity: s.rarity, desc: 'Style ' + s.style + (s.boss ? ' · exclusif de boss' : '') }; }
    if (r.kind === 'char') { const c = D.byId(D.CHARACTERS, r.id); return { art: charCanvas(c.id, null, 140, { st: 'victory', t: 0.2 }), name: c.name, rarity: c.rarity, desc: 'Nouveau personnage ! ' + c.perk.text }; }
    if (r.kind === 'theme') { const t = D.byId(D.THEMES, r.id); return { art: themeCard(t, true).querySelector('.art').firstChild, name: 'Thème : ' + t.name, rarity: 'epic', desc: t.desc }; }
    if (r.kind === 'skill') { const s = D.byId(D.SKILLS, r.id); return { art: E.iconEl(s.icon, 110, '#3ef2ff'), name: 'Compétence : ' + s.name, rarity: 'rare', desc: s.desc }; }
    if (r.kind === 'weapon') { const w = D.byId(D.WEAPONS, r.id); return { art: weaponArt(w, 120), name: w.name, rarity: w.rarity, desc: w.desc }; }
    if (r.kind === 'levelup') return { art: E.wingEl(Math.floor((r.level - 1) / 10), 130), name: 'NIVEAU ' + r.level, rarity: 'legendary', desc: (D.levelReward(r.level).note || 'Nouvelle récompense de palier !') };
    if (r.kind === 'unlock' && r.icon === 'rooky') return { art: rookyArt(0, 150, 'cast'), name: r.name, rarity: 'legendary', desc: r.desc };
    if (r.kind === 'unlock') return { art: r.icon === 'weapon' ? weaponArt(D.byId(D.WEAPONS, save.weapon) || D.WEAPONS[0], 120) : E.iconEl('rpg:29', 110, '#3ef2ff'), name: r.name, rarity: 'legendary', desc: r.desc };
    if (r.kind === 'coins') return { art: E.iconEl('rpg:40', 110), name: `+${fmt(r.amount)} éclats`, rarity: r.rarity || 'common', desc: r.dupe ? 'Déjà possédé : compensation en éclats.' : 'Éclats ajoutés au portefeuille.' };
    return null;
  }
  function openReveals(then) {
    if (then) afterReveal = then;
    while (P.reveals.length) {
      const r = P.reveals.shift(), v = revealOf(r);
      if (!v) continue;
      const c = $('revealCard');
      c.className = 'reveal r-' + v.rarity;
      $('rvSource').textContent = r.source || '';
      const art = $('rvArt'); art.textContent = ''; art.append(v.art);
      const rl = $('rvRarity'); rl.textContent = ''; rl.className = 'rlabel r-' + v.rarity; rl.append(gem(v.rarity, 20), document.createTextNode(RNAME(v.rarity)));
      $('rvName').textContent = v.name; $('rvDesc').textContent = v.desc;
      overlay('reveal', false); void c.offsetWidth; overlay('reveal', true);
      E.sfx(D.RARITY[v.rarity].order >= 3 ? 'rare' : 'power');
      if (D.RARITY[v.rarity].order >= 3) E.emit(E.VW / 2, E.VH / 2, 60, { c: D.RARITY[v.rarity].color, sp: 500, life: 1.2, size: 12 });
      return true;
    }
    overlay('reveal', false);
    const f = afterReveal; afterReveal = null; if (f) f();
    if (RENDER[screen] && (state === 'menu')) RENDER[screen]();
    return false;
  }
  // Appelé par les modes (ex. après un boss) : met le jeu en pause le temps d'afficher les récompenses.
  UI.flushReveals = function () {
    if (!P.reveals.length || state !== 'play') return;
    state = 'modal'; releaseInputs();
    openReveals(() => { state = 'resume'; countT = 1.5; lastCount = 0; });
  };

  // ───────────── Confirmation ─────────────
  function confirmBox(titleTxt, text, word, onYes) {
    $('cfExtra').textContent = ''; $('cfExtra').hidden = true; $('cfExtra').className = ''; $('cfYes').textContent = 'CONFIRMER'; $('cfYes').disabled = false;
    $('cfTitle').textContent = titleTxt; $('cfText').textContent = text;
    const inp = $('cfInput'); inp.hidden = !word; inp.value = ''; inp.placeholder = word || '';
    overlay('confirm', true); if (word) setTimeout(() => inp.focus(), 50);
    $('cfYes').onclick = () => { if (word && inp.value.trim().toUpperCase() !== word) { refuse($('cfYes')); return; } overlay('confirm', false); onYes(); };
    $('cfNo').onclick = () => overlay('confirm', false);
  }

  // ───────────── Parties ─────────────
  function buildSkillBar() {
    const bar = $('skillBar'); bar.textContent = '';
    G.slots.forEach((s, i) => {
      if (!s) return;
      const b = el('div', 'sk' + (s.passive ? ' passive' : ''));
      b.append(E.iconEl(s.def.icon, 28, '#3ef2ff'));
      if (!s.passive) b.append(el('em', null, C.label(save.keys[mode]['skill' + (i + 1)][0])));
      b.append(el('small', null, s.passive ? 'AUTO' : s.def.name));
      b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); useSkill(i); });
      s.btn = b; bar.append(b);
    });
  }
  const useSkill = i => { if (state !== 'play') return; (mode === 'run' ? Run : Bt).useSkill(i); };
  // 4.9 finition : un toucher (ou une touche) passe la cinématique d'un boss spécial.
  const skipCine = () => { if (state === 'play' && mode === 'battle' && Bt.cinematic()) Bt.skipCinematic(); };
  window.addEventListener('pointerdown', skipCine, true);
  window.addEventListener('keydown', e => { if (e.code !== 'Escape' && e.code !== 'KeyP') skipCine(); }, true);
  const diffOpts = d => (d === 'easy' ? { easy: true } : d === 'hard' ? { hard: true } : undefined);
  const prepOpts = () => (prepMode === 'run' ? diffOpts(prepEasy ? 'easy' : save.difficulty) : undefined);
  const recordOf = d => (d === 'easy' ? save.easy.best : d === 'hard' ? save.hard.best : save.best);
  // Sélecteur de difficulté : sous les cartes du menu et sur l'écran de préparation.
  function diffPicker(host, current, onPick) {
    host.textContent = '';
    for (const id of ['easy', 'normal', 'hard']) {
      const b = el('button', 'diff-' + id + (id === current ? ' on' : ''));
      b.append(el('b', null, D.DIFFICULTIES[id].name), el('small', null, recordOf(id) ? fmt(recordOf(id)) + ' pts' : '—'));
      b.setAttribute('aria-pressed', id === current);
      b.onclick = () => { E.sfx('click'); onPick(id); };
      host.append(b);
    }
  }
  function startGame(m, opts) {
    if ($('btuto').classList.contains('on')) { cancelAnimationFrame(btRaf); overlay('btuto', false); } // jamais de tutoriel par-dessus une partie
    if (state === 'play' || state === 'dying' || state === 'resume') return;
    if (P.isStale()) { location.reload(); return; } // un autre onglet a joué depuis : on repart de la sauvegarde la plus récente
    // Une nouvelle partie remplace la partie sauvegardée : jamais sans prévenir.
    const adv = opts && opts.adventure, coopGame = opts && opts.coop; // ni l'Aventure ni la coop ne touchent à la partie de BATTLE en attente
    if (!adv && !coopGame && save.resume && !save.resume.dead && !(opts && (opts.resume || opts.replace))) {
      confirmBox('Remplacer la partie sauvegardée ?', 'Une partie est en attente. Si tu en lances une nouvelle, ses gains sont comptés et elle ne pourra plus être reprise.', null, () => startGame(m, Object.assign({}, opts, { replace: true })));
      return;
    }
    // 4.9 : accélération payée ici, au lancement réel (jamais si l'on annule avant), une seule fois.
    const skip = m === 'battle' && opts && opts.skip ? opts.skip : 0, skipPrice = skip ? D.skipPrice(save, skip) : 0;
    if (skip && (skipPrice == null || save.coins < skipPrice)) { UI.toast('Accélération impossible : vague non atteinte ou éclats insuffisants', '⛔'); return; }
    E.unlockAudio();
    mode = m; lastOpts = Object.assign({}, opts || {}); delete lastOpts.skip; // « Revanche » ne repaie jamais en silence
    const easy = m === 'run' && !!lastOpts.easy, hard = m === 'run' && !!lastOpts.hard, resume = lastOpts.resume || null;
    const again1 = easy ? { easy: true } : hard ? { hard: true } : {};
    const assist = easy && D.assistReady(save);
    delete lastOpts.replace;
    if (resume) lastOpts = again1; // « Revanche » relancera une partie neuve, jamais le même point de reprise
    else if (save.resume && !adv && !coopGame) settleSaved(); // une nouvelle partie remplace celle en attente, dont les gains sont comptés d'abord
    if (skip) { save.coins -= skipPrice; P.persist(); }
    G.begin(m); if (!resume && !adv && !coopGame) P.startGame(m, easy, !!skip);
    LR.Online.begin(easy || hard || resume || adv || coopGame || skip ? null : m); // seul le RUN normal rejoint le classement entre amis ; une partie reprise n'est pas classée
    resumed = !!resume;
    // 4.6 : boutons d'appoint de cette partie (2e arme au niveau 40, Vody pour Luckenson), avant la mise en page.
    const ranged = (D.byId(D.CHARACTERS, save.char) || {}).attack !== 'melee';
    I.extras = Object.assign({ skill5: D.skillSlots(save) >= 5 }, m === 'battle' ? { swap: ranged && D.weaponSlots(save) >= 2 && !!save.weapon2 && save.weapon2 !== save.weapon, vody: save.char === 'luckenson' } : {});
    C.unmount(); E.touchMode = touchModeFor(m); E.battleView = m === 'battle'; E.resize();
    Run.tapControls = isTouch && (save.runControls === 'tap' || save.runControls === 'swipe'); // saut toujours complet : pas de petits sauts imposés
    if (m === 'run') Run.start(false, easy, hard); else Bt.start(adv ? LR.Aventure.battleOpts(adv, ADV_UI, LR.Worlds) : lastOpts);
    if (G.mods && G.mods.rollback && !(lastOpts && lastOpts.mirror)) UI.toast(m === 'run' ? 'ROLLBACK prêt : tu reviendras une fois' : 'PARE-FEU et ROLLBACK prêts : un coup bloqué toutes les 15 s, une seconde vie', '♻'); // Luckenson : annoncé dès le départ
    Bt.partner = null; if (coopGame) coop.playing = true;
    $('advGoal').hidden = !adv; $('advGoal').textContent = '';
    if (resume) (m === 'run' ? Run : Bt).restore(resume);
    if (skip) { Bt.skipTo(skip); UI.toast(`Partie accélérée : départ vague ${skip} · −${fmt(skipPrice)} ◆ · record assisté, hors classement`, '⏩'); }
    if (assist) { Run.get().power.shield = true; save.fail = null; P.persist(); UI.toast('Coup de pouce : bouclier offert', '🛡'); }
    E.clearFx(); clearBanner(); victory = false;
    state = 'play'; hintT = 3.5; show(null); $('hud').classList.add('on');
    $('hHearts').hidden = m !== 'battle'; $('hPows').hidden = m !== 'run'; $('hLives').hidden = !easy; $('hWave').hidden = true;
    setupControls();
    // RUN en portrait : le conseil n'est donné qu'une fois par visite, sans bloquer le jeu.
    if (m === 'run' && isTouch && E.H > E.W * 1.2 && !rotateTipShown) { rotateTipShown = true; UI.toast('Astuce : en paysage, le RUN est affiché plus grand', '↻'); }
    E.music.hot = true; E.music.boss = false;
    for (const k in hudCache) delete hudCache[k];
    clearFx();
  }
  // Barre de compétences au clavier / en RUN ; joystick et boutons personnalisables en BATTLE tactile.
  // Mode dont les boutons sont à l'écran (null : clavier, souris ou RUN sans boutons).
  const touchModeFor = m => (isTouch && (m === 'battle' || save.runControls === 'buttons') ? m : null);
  function setupControls() {
    if (touchModeFor(mode)) { $('skillBar').classList.remove('on'); $('skillBar').textContent = ''; C.mount(false, mode); }
    else { C.unmount(); buildSkillBar(); $('skillBar').classList.add('on'); }
  }
  function settleSaved() { if (P.settle()) UI.toast('Partie interrompue comptée : gains conservés', '✓'); }
  function renderResume() {
    const c = save.resume, show1 = !!c && !c.dead;
    $('resumeBox').hidden = !show1;
    if (!show1) return;
    $('resumeText').textContent = c.run
      ? `RUN sauvegardé · ${fmt(c.run.sum.dist)} m · ${fmt(c.run.sum.score)} points. La course reprend à cette distance, piste dégagée, hors classement entre amis.`
      : `BATTLE sauvegardé · vague ${c.battle.wave} · ${fmt(c.battle.score)} points. La reprise repart au début de la vague, hors classement entre amis.`;
  }
  $('resumeGameBtn').onclick = () => {
    if (P.isStale()) { location.reload(); return; }
    const c = P.resume(); if (!c) return;
    const m = P.game.mode, opts = { resume: c };
    if (m === 'run') Object.assign(opts, { easy: c.sum.easy, hard: c.sum.hard });
    // Le build enregistré est remis en place (uniquement avec ce que le joueur possède).
    if (save.chars.includes(c.char)) save.char = c.char;
    if (save.weapons.includes(c.weapon)) save.weapon = c.weapon;
    save.loadout = [0, 1, 2].map(i => (save.skills.includes((c.loadout || [])[i]) ? c.loadout[i] : null));
    save.relics = [0, 1, 2, 3, 4].map(i => (save.items.includes((c.relics || [])[i]) ? c.relics[i] : null));
    P.persist(); startGame(m, opts);
  };
  $('settleBtn').onclick = () => { settleSaved(); RENDER.hub(); openReveals(); };
  function toMenu() {
    // Coop : on prévient l'ami et on ferme la salle ; Aventure : dialogue et objectif masqués.
    if (coop.room) { clearInterval(coop.poll); if (coop.link) coop.link.close(); if (coop.lobby && coop.lobby.host) coop.room.close(); store(RETOUR, null); Object.assign(coop, { room: null, link: null, lobby: null, ally: null, playing: false }); Bt.mirror = false; Bt.netHost(false); }
    Bt.partner = null; $('advGoal').hidden = true; $('dlg').classList.remove('on'); advDlg = null;
    clearFx();
    C.unmount(); I.extras = {}; if (E.touchMode || E.battleView) { E.touchMode = null; E.battleView = false; E.resize(); }
    tutoStep = -1; $('tuto').hidden = true;
    mode = null; state = 'menu'; Run.start(true); E.override = null; E.setZone(0, true); E.music.hot = false; E.music.boss = false;
    clearBanner(); UI.bossBar(null); LR.B.clear();
    $('hud').classList.remove('on'); $('skillBar').classList.remove('on'); $('touchRun').classList.remove('on');
    RENDER.hub(); show('hub');
    if (P.unlockNotices()) openReveals(); // fin de l'Aventure : ROOKY, ou palier atteint
  }
  // Une partie peut-elle être sauvegardée ? (ni le tutoriel ni la salle cachée)
  const savable = () => !!(mode && P.game && !P.game.ended && tutoStep < 0 && !(mode === 'battle' && Bt.get().secret));
  // Écrit la partie en cours. Renvoie true seulement si elle est réellement enregistrée sur l'appareil.
  function saveGame() {
    if (!savable()) return false;
    if (mode === 'run') return P.checkpoint(Run.snapshot());
    const W = Bt.get(), kept = save.resume && save.resume.game.id === P.game.id;
    if (!kept) return P.checkpoint(Bt.snapshot(Math.max(1, W.wave + (W.phase === 'intro' ? 1 : 0))));
    return P.persist(); // le point du début de la vague est déjà écrit
  }
  const autoSave = () => { if (state === 'play' || state === 'pause' || state === 'resume') saveGame(); };
  function showPause() {
    const can = savable();
    $('saveQuitBtn').hidden = !can; $('pauseNote').hidden = !can;
    $('quitBtn').textContent = can ? 'ABANDONNER' : 'MENU';
    if (can) {
      const ok = saveGame();
      $('pauseNote').textContent = !ok ? 'Sauvegarde impossible : le jeu est ouvert dans un autre onglet, ou le stockage est plein ou bloqué.'
        : mode === 'run' ? 'Course enregistrée. Tu peux fermer le jeu et la reprendre plus tard.' : `Partie enregistrée au début de la vague ${save.resume.battle.wave}. Tu peux fermer le jeu et la reprendre plus tard.`;
      $('pauseNote').classList.toggle('error', !ok);
    }
    $('equipBtn').hidden = mode !== 'battle'; $('pauseEquip').hidden = true; // 4.8 : équipement et statistiques
    show('pause');
  }
  function pause() {
    if (state === 'resume') { state = 'pause'; $('count').className = ''; showPause(); return; }
    if (state !== 'play') return;
    state = 'pause'; releaseInputs(); showPause(); E.sfx('click');
  }
  function saveAndQuit() {
    if (state !== 'pause' || !saveGame()) { refuse($('saveQuitBtn')); return; } // on ne quitte jamais sans confirmation d'écriture
    P.game = null; toMenu(); UI.toast('Partie sauvegardée', '✓');
  }
  function resume() { if (state !== 'pause') return; show(null); state = 'resume'; countT = 1.5; lastCount = 0; }
  UI.onDeath = function (won) { if (state !== 'play') return; P.noteDeath(); state = 'dying'; deathT = 0; timeScale = mode === 'run' ? 0.25 : 0.4; victory = !!won; releaseInputs(); };
  function finish() {
    if (mode === 'battle' && lastOpts.adventure) { finishAdventure(); return; }
    if (mode === 'battle' && lastOpts.coop) { // coop : l'hôte annonce la fin et le partage ; l'ami attend ce message
      if (coop.lobby && coop.lobby.host) { const W = Bt.get(); coop.link && coop.link.send({ t: 'fin', coins: W.coins, wave: W.wave }); coopFinish(W.coins, W.wave); }
      return;
    }
    state = 'over';
    const sum = (mode === 'run' ? Run : Bt).summary(), out = P.endGame(sum, G.mods);
    const sending = LR.Online.finish(sum), ranked = ++gameNo;
    $('resOnline').hidden = true;
    sending.then(r => {
      if (ranked !== gameNo) return;
      // Partie hors classement (EASY, DIFFICILE, reprise…) : le dire, au lieu de n'afficher aucun envoi (le joueur croyait son score perdu).
      if (!r) { if (!LR.CONFIG.supabaseUrl) return; r = { ok: true, text: sum.easy ? 'Partie non classée : EASY MODE ne compte pas au classement.' : sum.hard ? 'Partie non classée : le mode DIFFICILE ne compte pas au classement.' : resumed ? 'Partie non classée : une partie reprise ne compte pas au classement.' : 'Partie non classée : seules les parties RUN et BATTLE normales comptent au classement.' }; }
      const e = $('resOnline'); e.hidden = false; e.textContent = r.text; e.classList.toggle('error', !r.ok);
    });
    $('hud').classList.remove('on'); $('skillBar').classList.remove('on'); $('touchRun').classList.remove('on'); C.release(); C.visible(false); UI.bossBar(null);
    E.music.hot = false; E.music.boss = false;
    $('resTitle').textContent = victory ? 'VICTOIRE' : 'GAME OVER';
    $('resRecord').hidden = !out.record;
    $('resUnit').textContent = sum.easy ? 'POINTS · MODE EASY' : sum.hard ? 'POINTS · HARDCORE' : mode === 'run' ? 'POINTS' : 'POINTS · VAGUE ' + sum.wave;
    $('resRecord').textContent = sum.easy ? '★ NOUVEAU RECORD EASY ★' : sum.hard ? '★ NOUVEAU RECORD HARDCORE ★' : '★ NOUVEAU RECORD ★';
    $('resTip').hidden = !out.tip || victory; $('resTip').textContent = out.tip || '';
    $('resGrade').hidden = sum.mode !== 'battle';
    if (sum.mode === 'battle') $('resGrade').textContent = `Note de combat : ${D.battleGrade(sum.wave, sum.perfect || 0)} · Vagues parfaites : ${sum.perfect || 0} · Meilleure série : ${sum.bestStreak || 0}` + (resumed ? ' · Partie reprise : non classée entre amis' : '');
    $('resUpdate').hidden = $('updateBar').hidden;
    lastResult = { sum, out }; renderDouble();
    $('resMissions').parentElement.hidden = !!sum.easy;
    const stats = mode === 'run' ? [[fmt(sum.dist) + ' m', 'Distance'], ['+' + fmt(out.coins), 'Éclats'], [sum.near, 'Frôlés']] : [[sum.wave, 'Vague'], [sum.kills, 'Ennemis'], ['+' + fmt(out.coins), 'Éclats']];
    const sh = $('resStats'); sh.textContent = '';
    for (const [v, k] of stats) { const d = el('div'); d.append(el('b', null, String(v)), el('span', null, k)); sh.append(d); }
    $('resXp').textContent = `+${fmt(out.xpGot)} XP${out.bonus ? ` · +${out.bonus} éclats bonus` : ''}${out.levelsAfter > out.levelsBefore ? ` · NIVEAU ${out.levelsAfter} !` : ''}${sum.bosses ? ` · ${sum.bosses} boss vaincu${sum.bosses > 1 ? 's' : ''}` : ''}`;
    if (sum.easy) $('resXp').textContent += ` · gains EASY réduits · ♥ ${sum.livesUsed ? sum.livesUsed + ' utilisée' + (sum.livesUsed > 1 ? 's' : '') + ', ' : ''}reste ${save.lives}`;
    renderMissions($('resMissions'), out.missions, m => D.byId(D.MISSIONS, m.id).text(m.goal));
    const rank = D.rankFor(save.completed);
    $('resRankUp').hidden = !out.rankUp; $('resRankUp').textContent = `RANG ${rank} — multiplicateur x${rank} à la prochaine partie !`;
    $('resHint').hidden = isTouch;
    $('resGroupBtn').hidden = !!(sum.easy || sum.hard) || !LR.Online.hasAccount();
    const rid = $('resIdentity'); rid.textContent = ''; rid.append(Pr.identity(36));
    $('resScore').textContent = '0'; overAnim = { to: sum.score, t: 0 };
    show('results'); overReady = false; setTimeout(() => { overReady = true; }, 450);
    if (out.record) setTimeout(() => E.sfx('mission'), 700);
    if (P.reveals.length) setTimeout(() => { if (state === 'over') openReveals(); }, 900);
  }
  let lastResult = null;
  function renderDouble() {
    const b = $('doubleBtn'), { out } = lastResult, has = save.boosts > 0, g = P.game;
    // Sans jeton, on ne propose l'achat que si le doublement rapporte plus que le jeton ne coûte.
    const buyable = !has && out.coins > D.BOOST.price && save.coins >= D.BOOST.price;
    b.hidden = !!(g && g.doubled) || !(out.coins > 0) || !(has || buyable);
    b.textContent = has ? `x2 ÉCLATS : +${fmt(out.coins)} ◆ (1 jeton sur ${save.boosts})` : `x2 ÉCLATS : +${fmt(out.coins)} ◆ (jeton ${D.BOOST.price} ◆)`;
  }
  $('doubleBtn').onclick = () => {
    if (state !== 'over' || !lastResult) return;
    if (!(save.boosts > 0) && !D.buy(save, 'boost').ok) return;
    if (!P.doubleGains(lastResult.out)) return;
    E.sfx('rare'); UI.toast('Éclats doublés', '+' + fmt(lastResult.out.coins) + ' ◆'); renderDouble();
  };
  // Image de partage : dessinée par le jeu, avec le personnage et le score.
  function shareImage(sum) {
    const c = E.makeCanvas(1080, 1080), g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 1080);
    gr.addColorStop(0, '#07021a'); gr.addColorStop(0.65, '#3a0f66'); gr.addColorStop(1, '#8a2a7a'); g.fillStyle = gr; g.fillRect(0, 0, 1080, 1080);
    const text = (t, y, size, color) => { g.fillStyle = color; g.font = `italic 900 ${size}px ${E.FONT}`; g.textAlign = 'center'; g.fillText(t, 540, y, 1000); };
    text('LUMA RUSH', 170, 120, '#3ef2ff');
    text(sum.mode === 'run' ? `RUN MODE · ${sum.easy ? 'EASY' : sum.hard ? 'HARDCORE' : 'NORMAL'}` : 'BATTLE MODE', 260, 46, '#ff9df5');
    text(sum.mode === 'run' ? fmt(sum.score) : 'VAGUE ' + sum.wave, 440, 150, '#ffffff');
    text(sum.mode === 'run' ? `${fmt(sum.dist)} m` : `${sum.kills} ennemis`, 520, 52, '#ffd34d');
    g.drawImage(charCanvas(save.char, save.skinByChar[save.char], 220, { st: 'victory', t: 0.2 }), 320, 560, 440, 440);
    text(save.profile.name, 1040, 44, '#ffffff');
    return c;
  }
  $('shareBtn').onclick = () => {
    if (!lastResult) return;
    const sum = lastResult.sum, msg = LR.T(D.shareText(sum)), url = 'https://luludu0237.github.io/luma-rush/';
    const download = blob => { const a = el('a'); a.href = URL.createObjectURL(blob); a.download = 'luma-rush-score.png'; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); UI.toast('Image enregistrée', '✓'); };
    try {
      shareImage(sum).toBlob(blob => {
        if (!blob) { UI.toast('Image impossible à créer', '✕'); return; }
        const file = typeof File === 'function' ? new File([blob], 'luma-rush-score.png', { type: 'image/png' }) : null;
        if (file && navigator.canShare && navigator.canShare({ files: [file] })) navigator.share({ files: [file], text: `${msg} ${url}` }).catch(e => { if (e.name !== 'AbortError') download(blob); });
        else download(blob);
      }, 'image/png');
    } catch (e) { copyText(`${msg} ${url}`, 'Score copié'); } // jeu ouvert en fichier local : le navigateur bloque l'export d'image
  };
  const again = () => { if (overReady && state === 'over' && !$('reveal').classList.contains('on')) startGame(mode, lastOpts); };

  // ───────────── HUD ─────────────
  // Icônes des effets : une par effet, jauge circulaire et secondes restantes ; à la fin, elle rétrécit et disparaît.
  const fxNodes = new Map();
  function syncFx(list) {
    const host = $('hFx'), alive = new Set();
    for (const f of list) {
      alive.add(f.id);
      let n = fxNodes.get(f.id);
      if (!n) {
        const box = el('div', 'fx'), ring = el('i'), img = LR.Pixel.toCanvas(LR.BattleHud.icon(f.id, f.col)), secs = el('b');
        ring.append(img, secs); box.append(ring, el('small', null, f.name)); box.style.setProperty('--c', f.col); box.title = f.name; host.append(box);
        fxNodes.set(f.id, (n = { box, secs, p: -1, s: '' }));
        for (const o of fxNodes.values()) o.box.classList.toggle('named', o === n);
        setTimeout(() => box.classList.remove('named'), 2000);
      }
      const p = Math.max(0, Math.round(f.part * 50) * 2), s = String(Math.max(1, Math.ceil(f.left)));
      if (n.p !== p) { n.p = p; n.box.style.setProperty('--p', p); }
      if (n.s !== s) { n.s = s; n.secs.textContent = s; }
      n.box.classList.toggle('ending', f.left < 0.8);
    }
    for (const [id, n] of fxNodes) if (!alive.has(id)) { fxNodes.delete(id); n.box.classList.add('gone'); setTimeout(() => n.box.remove(), 340); }
  }
  function clearFx() { fxNodes.clear(); $('hFx').textContent = ''; }
  const hudCache = {};
  const setT = (id, v) => { if (hudCache[id] !== v) { hudCache[id] = v; $(id).textContent = v; } };
  const POWC = { shield: ['#4dffb8', 'rpg:25'], magnet: ['#b18cff', 'v:magnet'], hyper: ['#ff9f1c', 'v:hyper'], x2: ['#3ef2ff', null], star: ['#ffe14d', null] };
  const powEls = {};
  for (const k in POWC) { const d = el('div', 'pw'), s = el('span'); d.style.setProperty('--c', POWC[k][0]); if (POWC[k][1]) s.append(E.iconEl(POWC[k][1], 18, POWC[k][0])); else s.textContent = k === 'x2' ? 'x2' : 'x3'; d.append(s); d.hidden = true; $('hPows').append(d); powEls[k] = d; }
  function updHUD() {
    if (mode === 'run') {
      const h = Run.hud();
      setT('hScore', fmt(h.score)); setT('hMult', 'x' + h.mult); setT('hCoins', fmt(h.coins));
      $('hMult').classList.toggle('hot', h.mult > h.base);
      const best = recordOf(h.easy ? 'easy' : h.hard ? 'hard' : 'normal'), beat = best > 0 && h.score > best;
      setT('hSub', (h.easy ? 'EASY · ' : h.hard ? 'HARDCORE · ' : '') + (beat ? 'RECORD BATTU · ' : 'RECORD ') + fmt(Math.max(best, h.score)) + (h.easy || h.boss ? '' : ` · BOSS À ${fmt(Run.get().nextBoss)}`));
      if (h.easy) setT('hLives', `♥ ${save.lives} VIE${save.lives > 1 ? 'S' : ''} · ${Math.min(save.lives, D.LIFE_PACK.perGame - h.livesUsed)} UTILISABLE${Math.min(save.lives, D.LIFE_PACK.perGame - h.livesUsed) > 1 ? 'S' : ''}`);
      $('hSub').classList.toggle('beat', beat);
      for (const k in powEls) {
        const v = k === 'shield' ? h.power.shield : h.power[k] > 0;
        if (powEls[k].hidden === !!v) powEls[k].hidden = !v;
        if (v) powEls[k].style.setProperty('--p', k === 'shield' ? 1 : (h.power[k] / Run.POW[k].dur).toFixed(3));
      }
      const th = $('touchRun'); th.classList.toggle('on', isTouch && save.runControls !== 'buttons' && (state === 'play' || state === 'resume')); th.classList.toggle('dim', hintT <= 0);
      const tap = save.runControls === 'tap'; th.classList.toggle('tap', tap);
      const swipe = save.runControls === 'swipe'; th.classList.toggle('tap', tap || swipe);
      setT('thL', tap ? 'TOUCHE : SAUTER · MAINTIENS : GLISSER' : swipe ? 'GLISSE ▲ SAUTER · GLISSE ▼ GLISSER' : '▼ GLISSER'); setT('thR', tap || swipe ? '' : 'SAUTER ▲');
    } else {
      const h = Bt.hud();
      syncFx(h.fx);
      setT('hScore', fmt(h.score)); setT('hMult', 'V' + h.wave); setT('hCoins', fmt(h.coins));
      if (h.coins > hudCoins) { const pill = $('hCoins').parentNode; pill.classList.remove('gain'); void pill.offsetWidth; pill.classList.add('gain'); } hudCoins = h.coins; // gain discret : le compteur pulse
      if (lastOpts.coop) setT('hSub', `COOP · VAGUE ${h.wave}` + (coop.lobby && coop.lobby.peer ? ' · avec ' + coop.lobby.peer.name : ''));
      else if (lastOpts.adventure) setT('hSub', LR.Aventure.LEVELS[lastOpts.adventure].name.toUpperCase() + (h.streak >= 3 ? ` · SÉRIE x${h.streak}` : '')); // l'Aventure n'a pas de vagues
      else setT('hSub', (h.boss ? `BOSS · VAGUE ${h.wave}` : `VAGUE ${h.wave} · ${h.left} ennemi${h.left > 1 ? 's' : ''}`) + (h.streak >= 3 ? ` · SÉRIE x${h.streak}` : ''));
      const bar = $('hWave'), done = h.boss || !h.waveTotal ? -1 : Math.max(0, Math.min(100, Math.round((1 - h.left / h.waveTotal) * 100)));
      if (hudCache.wave !== done) { hudCache.wave = done; bar.hidden = done < 0; bar.firstElementChild.style.width = Math.max(0, done) + '%'; }
      const key = h.hp + '/' + h.maxHp + (h.shield > 0 ? 's' : '');
      if (hudCache.hearts !== key) {
        hudCache.hearts = key; const host = $('hHearts'); host.textContent = '';
        for (let i = 0; i < h.maxHp; i++) host.append(E.heartEl(i < h.hp, 24));
      }
    }
    vodyView(); rookyView();
    for (const s of G.slots) if (s && s.btn) {
      s.btn.style.setProperty('--p', s.passive ? (G.second > 0 ? 0 : 1) : s.cdMax ? (s.cd / s.cdMax).toFixed(3) : 0);
      s.btn.classList.toggle('ready', !s.passive && s.cd <= 0); s.btn.classList.toggle('active', s.active > 0);
    }
    if (E.touchMode) C.visible(state === 'play' || state === 'resume');
    if (bossRef) {
      const k = Math.max(0, (bossRef.hp / bossRef.maxHp) * 100), bar = $('bossBar');
      $('bossFill').style.width = k + '%'; setT('bossPct', Math.ceil(k) + ' %');
      bar.classList.toggle('hurt', bossRef.hurt > 0);
    }
  }

  // 4.6 : Canette de Vody — flou progressif et légère oscillation de l'écran (CSS, rendu par le GPU), jauge du bouton.
  function vodyView() {
    const b = mode === 'battle' && !shown && (state === 'play' || state === 'pause') ? Bt.blur() : 0, t = E.clock;
    const key = b ? `blur(${b.toFixed(1)}px) saturate(${(1 + b * 0.12).toFixed(2)}) hue-rotate(${Math.round(Math.sin(t * 0.7) * b * 6)}deg)` : '';
    if (key !== blurKey) { blurKey = key; E.cvs.style.filter = key; E.cvs.style.transform = b ? `rotate(${(Math.sin(t * 1.3) * b * 0.25).toFixed(2)}deg) scale(${(1 + b * 0.008).toFixed(3)})` : ''; }
    const v = mode === 'battle' && Bt.vodyState(), btn = document.querySelector('.tc-vody'), on = !!(v && v.boost > 0);
    const col = v ? Bt.VODY_COLS[(Math.max(1, v.sips || 0) - 1) % Bt.VODY_COLS.length] : Bt.VODY_COLS[0], left = on ? Math.ceil(v.boost) : 0;
    if (btn) { btn.classList.toggle('active', on); btn.style.setProperty('--p', on ? (1 - v.boost / Bt.VODY.boost).toFixed(3) : 0); btn.style.setProperty('--vody', col); }
    // Compte à rebours du boost, à la seconde près, dans la couleur de la dernière canette.
    const chip = $('hVody'), ck = on ? left + col : '';
    if (hudCache.vody !== ck) { hudCache.vody = ck; chip.hidden = !on; if (on) { chip.style.setProperty('--vody', col); chip.lastChild.textContent = `VODY ${left} s`; } }
  }
  // 4.7 : compte à rebours de ROOKY (temps réel jusqu'à la prochaine onde possible), et pulsation quand l'onde part.
  function rookyView() {
    const chip = $('hRooky'), r = mode === 'battle' ? Bt.rookyTimer() : null;
    const txt = !r ? '' : r.fire ? 'ROOKY ⚡ ONDE !' : r.left > 0 ? `ROOKY ${Math.ceil(r.left)} s` : 'ROOKY PRÊT';
    const ck = txt + (r && r.stage >= 2 ? '+' : '');
    if (hudCache.rooky === ck) return;
    hudCache.rooky = ck; chip.hidden = !r;
    if (!r) return;
    if (!chip.firstChild.firstChild && LR.Rooky && LR.Pixel) { const c = LR.Pixel.toCanvas(LR.Rooky.portrait('attentif')); c.className = 'pxi'; chip.firstChild.append(c); }
    chip.classList.toggle('fire', r.fire); chip.classList.toggle('ready', !r.fire && r.left <= 0); chip.classList.toggle('neon', r.stage >= 2);
    chip.lastChild.textContent = txt;
  }
  // ───────────── Commandes ─────────────
  const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'KeyB', 'KeyA'];
  let keyBuf = [], wordBuf = '';
  const touches = new Map(), held = new Set(), gestureIds = new Set();
  // RUN tactile : toucher = sauter, maintenir = glisser, relâcher = se relever.
  const gesture = I.makeRunGesture({ tap: () => { if (state === 'play') Run.tapJump(); }, slideStart: () => { if (state === 'play') Run.pressSlide(); }, slideEnd: () => Run.releaseSlide() });
  function releaseInputs() { held.clear(); touches.clear(); gesture.reset(); gestureIds.clear(); C.release(); Run.releaseAll(); Bt.releaseAll(); }
  function press(m, a) {
    if (a.startsWith('skill')) { useSkill(+a.slice(5) - 1); return; }
    if (m === 'run') { if (a === 'jump') Run.pressJump(); else if (a === 'slide') Run.pressSlide(); return; }
    if (a === 'jump') Bt.pressJump(); else if (a === 'down') Bt.pressDown(); else if (a === 'dash') Bt.dash(); else if (a === 'attack') Bt.pressAttack(); else if (a === 'left' || a === 'right') Bt.input[a] = true;
    else if (a === 'swap') { if (state === 'play') Bt.swapWeapon(); } else if (a === 'vody') { if (state === 'play') Bt.vody(); }
  }
  function release(m, a) {
    if (m === 'run') { if (a === 'jump') Run.releaseJump(); else if (a === 'slide') Run.releaseSlide(); return; }
    if (a === 'jump') Bt.releaseJump(); else if (a === 'down') Bt.releaseDown(); else if (a === 'left' || a === 'right' || a === 'attack') Bt.input[a] = false;
  }
  function secretKeys(e) {
    keyBuf.push(e.code); if (keyBuf.length > 10) keyBuf.shift();
    if (keyBuf.join() === KONAMI.join()) { keyBuf = []; discover('konami', { char: 'spectre' }, 'Code secret'); }
    if (e.key && e.key.length === 1) { wordBuf = (wordBuf + e.key.toUpperCase()).slice(-4); if (wordBuf === 'LUMA') discover('word', { skin: 'retro' }, 'Mot secret'); }
  }
  function discover(flag, bundle, source) {
    if (save.flags[flag]) return;
    save.flags[flag] = true; save.stats.secrets++;
    UI.toast('??? Un secret a été découvert', '★'); E.sfx('rare'); E.flash = 0.5;
    P.reward(bundle, 'secret:' + flag, source); P.checkAch(); P.persist();
    openReveals(() => RENDER[screen] && RENDER[screen]());
  }
  addEventListener('keydown', e => {
    const k = e.code;
    E.unlockAudio();
    if ($('confirm').classList.contains('on')) { if (k === 'Escape') overlay('confirm', false); return; }
    if (C.capture && screen === 'keys') { C.handleCapture(e); return; }
    // Saisie de texte (pseudo, code de sauvegarde) : le jeu ne capte aucune touche.
    const t = e.target;
    if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) { if (k === 'Escape') t.blur(); return; }
    C.learn(e);
    if ($('reveal').classList.contains('on')) { if ((k === 'Space' || k === 'Enter') && !e.repeat) { e.preventDefault(); openReveals(); } return; }
    const playMode = mode || 'run', action = I.actionFor(save.keys, playMode, k);
    if (state === 'play') {
      if (action || k === 'Space' || k.startsWith('Arrow')) e.preventDefault();
      if (e.repeat) return;
      if (k === 'Escape' || action === 'pause') { pause(); return; }
      if (action) { held.add(k); press(playMode, action); }
      return;
    }
    if (state === 'resume' || state === 'dying' || state === 'modal') { if (action || k === 'Space') e.preventDefault(); return; }
    if (state === 'preview') { if (k === 'Escape') closeTouchEditor(); return; }
    // Ces deux écrans ne se contournent pas au clavier ; Entrée active leur bouton.
    if (($('onboard').classList.contains('on')) || $('news').classList.contains('on')) return;
    if (state === 'pause' && !$('pause').classList.contains('on')) { if (k === 'Escape') show('pause'); return; }
    if (state === 'menu') secretKeys(e);
    const onBtn = document.activeElement && document.activeElement.tagName === 'BUTTON';
    if ((k === 'Space' || k === 'Enter') && onBtn) return; // le bouton focalisé gère lui-même l'activation
    if (k === 'Space') e.preventDefault();
    if (state === 'over') { if ((k === 'Space' || k === 'Enter' || action === 'jump') && !e.repeat) again(); else if (k === 'Escape') toMenu(); }
    else if (state === 'pause') { if ($('confirm').classList.contains('on')) return; if (k === 'Escape' || k === 'Enter' || k === 'Space' || action === 'pause') resume(); }
    else if (state === 'menu') {
      if (k === 'Escape' && screen !== 'hub') { E.sfx('click'); if (screen === 'keys') go('settings'); else { RENDER.hub(); show('hub'); } }
      else if ((k === 'Enter' || (k === 'Space' && screen === 'hub')) && (screen === 'hub' || screen === 'prep')) startGame(screen === 'prep' ? prepMode : 'run', screen === 'prep' ? prepOpts() : diffOpts(save.difficulty));
    }
  });
  // Relâchement : une action reste active tant qu'une de ses touches est encore enfoncée.
  addEventListener('keyup', e => {
    held.delete(e.code);
    for (const m of ['run', 'battle']) {
      const a = I.actionFor(save.keys, m, e.code);
      if (a && ![...held].some(c => I.actionFor(save.keys, m, c) === a)) release(m, a);
    }
  });
  const cvs = E.cvs;
  cvs.addEventListener('pointerdown', e => {
    E.unlockAudio();
    if (state !== 'play' || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault();
    let act;
    if (mode === 'run') {
      if (e.pointerType !== 'mouse' && save.runControls === 'buttons') return;
      if (e.pointerType !== 'mouse' && save.runControls === 'tap') { gestureIds.add(e.pointerId); gesture.down(e.pointerId); return; }
      if (e.pointerType !== 'mouse' && save.runControls === 'swipe') { swipes.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now(), did: null }); return; }
      act = e.pointerType === 'mouse' ? 'jump' : e.clientX < E.W * 0.42 ? 'slide' : 'jump'; // zones : gauche = glisser, droite = sauter
    } else { if (e.pointerType !== 'mouse') return; act = 'attack'; }
    touches.set(e.pointerId, act);
    if (act === 'jump') Run.pressJump(); else if (act === 'slide') Run.pressSlide(); else Bt.pressAttack();
  });
  // Glissement (RUN, une main) : vers le haut = saut complet, vers le bas = glisser tant que le doigt reste posé.
  // Seuil de 24 px : assez court pour réagir vite, assez long pour ne pas confondre avec un toucher. Toucher simple = saut.
  const swipes = new Map(), SWIPE = 24;
  addEventListener('pointermove', e => {
    const s = swipes.get(e.pointerId); if (!s || state !== 'play' || mode !== 'run') return;
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (Math.abs(dy) < SWIPE || Math.abs(dy) < Math.abs(dx)) return;
    if (dy < 0 && s.did !== 'up') { if (s.did === 'down') Run.releaseSlide(); Run.tapJump(); s.did = 'up'; s.y = e.clientY; }
    else if (dy > 0 && s.did !== 'down') { Run.pressSlide(); s.did = 'down'; s.y = e.clientY; }
  });
  const pUp = e => {
    const sw = swipes.get(e.pointerId);
    if (sw) { swipes.delete(e.pointerId); if (sw.did === 'down') Run.releaseSlide(); else if (!sw.did && state === 'play' && performance.now() - sw.t < 350) Run.tapJump(); return; }
    if (gestureIds.delete(e.pointerId)) { if (e.type === 'pointercancel') gesture.cancel(e.pointerId); else gesture.up(e.pointerId); return; }
    const a = touches.get(e.pointerId); if (!a) return; touches.delete(e.pointerId);
    if (a === 'jump') Run.releaseJump(); else if (a === 'slide') Run.releaseSlide(); else Bt.input.attack = false;
  };
  addEventListener('pointerup', pUp); addEventListener('pointercancel', pUp);
  // Premier toucher sur un appareil hybride : on bascule sur les commandes tactiles, même en pleine partie.
  addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' || isTouch) return;
    isTouch = true;
    if (mode && state === 'play' && touchModeFor(mode)) { E.touchMode = mode; E.resize(); if (mode === 'battle') Bt.fit(); setupControls(); }
  }, true);
  // iOS/Safari n'autorise le son qu'après un geste reconnu : on tente à chaque type de geste.
  for (const ev of ['pointerdown', 'pointerup', 'touchend', 'click']) addEventListener(ev, () => { E.unlockAudio(); }, true);
  cvs.addEventListener('contextmenu', e => e.preventDefault());

  // ───────────── Éditeur des commandes tactiles ─────────────
  function openTouchEditor(m) {
    G.begin(m); mode = m; state = 'preview';
    I.extras = m === 'battle' ? { skill5: true, swap: true, vody: true } : { skill5: true }; // l'éditeur montre tous les boutons à placer
    E.touchMode = m; E.battleView = m === 'battle'; E.resize(); if (m === 'battle') Bt.preview(); else Run.start(true); E.clearFx();
    $('hud').classList.remove('on'); show('touchedit'); C.mount(true, m);
  }
  function closeTouchEditor() {
    C.unmount(); P.persist(); I.extras = {}; E.touchMode = null; E.battleView = false; E.resize();
    mode = null; state = 'menu'; Run.start(true); LR.B.clear(); go('settings');
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); autoSave(); E.suspendAudio(); P.flush(); } else E.unlockAudio(); });
  addEventListener('pagehide', () => { autoSave(); P.flush(); });
  setInterval(() => { if (state === 'play' && mode === 'run') saveGame(); }, 5000); // fermeture brutale : 5 s perdues au plus
  const reloadIfStale = () => { if (!document.hidden && P.isStale() && state === 'menu') location.reload(); };
  addEventListener('focus', reloadIfStale); document.addEventListener('visibilitychange', reloadIfStale);
  addEventListener('blur', pause);
  // iOS annonce parfois les nouvelles dimensions en retard (rotation, barre de Safari, clavier) : on observe la taille
  // réellement affichée et on ne recalcule que lorsqu'elle (ou la zone sûre) change.
  const sizeKey = () => `${E.cvs.clientWidth}x${E.cvs.clientHeight}|${JSON.stringify(E.safeArea())}`;
  let lastSize = '', lastOrient = I.orientationOf(innerWidth, innerHeight);
  function refit() {
    const key = sizeKey(); if (key === lastSize) return;
    lastSize = key;
    const o = I.orientationOf(E.cvs.clientWidth || innerWidth, E.cvs.clientHeight || innerHeight), turned = o !== lastOrient; lastOrient = o;
    if (turned && isTouch && state === 'play') pause();
    E.resize();
    if (state === 'preview') { if (mode === 'battle') Bt.preview(); } else if (mode === 'battle') Bt.fit();
    // Une simple retaille (barre de Safari) ne lâche pas le joystick tenu ; une rotation, si.
    if (turned) C.release();
    C.relayout();
  }
  const refitSoon = () => { refit(); for (const ms of [120, 400, 900]) setTimeout(() => { scrollTo(0, 0); refit(); }, ms); };
  addEventListener('resize', refit);
  addEventListener('orientationchange', refitSoon);
  if (window.visualViewport) visualViewport.addEventListener('resize', refit);
  if (window.ResizeObserver) new ResizeObserver(refit).observe(E.cvs);
  addEventListener('focusout', () => setTimeout(() => { if (!/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName)) scrollTo(0, 0); }, 150)); // le clavier iOS laisse parfois la page décalée

  // Boutons des menus
  const openRun = easy => { prepMode = 'run'; prepCoop = false; prepEasy = easy === undefined ? save.difficulty === 'easy' : easy; go('prep'); };
  $('runBtn').onclick = () => openRun();
  $('easyBtn').onclick = () => openRun(true); // 4.9 : l'accès direct à EASY MODE est revenu
  $('easyShopBtn').onclick = () => { shopTab = 'life'; go('shop'); };
  $('battleBtn').onclick = () => { prepMode = 'battle'; prepCoop = false; if (!save.opts.tutoBattle) { battleTutorial(() => go('prep')); return; } go('prep'); }; // premier BATTLE : le tutoriel d'abord
  $('startBtn').onclick = () => { if (prepCoop) { prepCoop = false; E.sfx('click'); go('coop'); renderCoop(); return; } startGame(prepMode, prepOpts()); };
  $('prepRelicBtn').onclick = () => openRelics('prep');
  $('prepAutoBtn').onclick = () => { if (autoRelics(prepMode)) RENDER.prep(); };
  $('relicAuto').onclick = () => { if (autoRelics(relicMode)) RENDER.relics(); };
  $('relicBack').onclick = () => { if (relicFrom === 'prep') go('prep'); else if (relicFrom === 'collection') go('collection'); else back(); };
  const groupBoard = (withPlay, m = 'battle') => { boardView = 'online'; boardTab = m; LR.Online.focus(m, withPlay); go('board'); };
  // Lien d'invitation : le code est lu une fois, retiré de l'adresse, puis proposé quand le joueur est arrivé au menu.
  let pendingInvite = LR.Online.codeFromSearch(location.search);
  if (pendingInvite) { try { history.replaceState(null, '', location.pathname); } catch (e) { /* adresse non modifiable en fichier local */ } }
  function openInvite() { if (!pendingInvite || state !== 'menu') return; LR.Online.invite(pendingInvite); pendingInvite = null; groupBoard(true); }
  $('soloBtn').onclick = () => startGame('battle');
  $('skipBtn').onclick = () => { E.sfx('click'); openSkip(); };
  // 4.9 : ACCÉLÉRER LES VAGUES — choix de la vague, prix exact, solde ; rien n'est payé avant « C'EST PARTI ».
  function openSkip() {
    let pick = 0;
    confirmBox('ACCÉLÉRER LES VAGUES', `Solde : ${fmt(save.coins)} ◆. Choisis ta vague de départ. Les récompenses des vagues sautées ne sont pas données ; tes bonus sont choisis automatiquement (CONSEILLÉ). La partie est assistée : record à part, hors classements.`, null, () => startGame('battle', { skip: pick }));
    const box = $('cfExtra'), yes = $('cfYes'); box.hidden = false; box.className = 'skip-list';
    const label = () => { yes.textContent = pick ? `PAYER ${fmt(D.WAVE_SKIP[pick])} ◆ ET JOUER` : 'CHOISIS UNE VAGUE'; yes.disabled = !pick; };
    for (const o of D.skipOptions(save)) {
      const b = el('button', 'skip-opt' + (o.locked || !o.afford ? ' off' : ''));
      b.append(el('b', null, `VAGUE ${o.wave}`), el('span', null, `${fmt(o.price)} ◆`), el('small', null, o.locked ? `Atteins la vague ${o.wave} d’abord` : !o.afford ? `Il manque ${fmt(o.price - save.coins)} ◆` : 'Disponible'));
      b.disabled = o.locked || !o.afford;
      b.onclick = () => { pick = o.wave; for (const x of box.children) x.classList.toggle('on', x === b); E.sfx('click'); label(); };
      box.append(b);
    }
    label();
  }
  $('friendsBtn').onclick = () => openCoop(); // « COOP » : le vrai salon de coopération (remplace « Défier mes amis »)
  $('worldBtn').onclick = () => { boardView = 'world'; go('board'); };
  $('resGroupBtn').onclick = () => { if (!overReady) return; const m = mode; toMenu(); groupBoard(m === 'battle', m); };
  document.querySelectorAll('[data-go]').forEach(b => { b.onclick = () => go(b.dataset.go); });
  // Retour : vers la pause si l'écran a été ouvert pendant une partie, sinon vers le menu.
  function back() { E.sfx('click'); if (state === 'pause') { show('pause'); return; } RENDER.hub(); show('hub'); }
  document.querySelectorAll('[data-back]').forEach(b => { b.onclick = back; });
  $('pauseSettingsBtn').onclick = () => go('settings');
  $('pauseFeedbackBtn').onclick = () => openFeedback('bug');
  $('feedbackBtn').onclick = () => openFeedback('avis');
  $('fbBack').onclick = back;
  $('perfChk').onchange = e => { save.opts.perf = e.target.checked; lastStats = null; samples = []; sampleT = 0; $('perf').hidden = true; P.persist(); };
  $('assistChk').onchange = e => { save.opts.assist = e.target.checked; P.persist(); };
  $('floatChk').onchange = e => { save.opts.floatStick = e.target.checked; P.persist(); };
  $('fxSel').onchange = e => { save.opts.fx = e.target.value; E.opts.fx = e.target.value; P.persist(); E.sfx('click'); };
  $('softDarkChk').onchange = e => { save.opts.softDark = e.target.checked; E.opts.softDark = e.target.checked; P.persist(); };
  $('vibrateChk').onchange = e => { save.opts.vibrate = e.target.checked; P.persist(); applyOpts(); E.buzz(60); };
  // 4.9 : AFFICHAGE — taille et marges de l'interface de jeu, aperçu immédiat, enregistrées au relâchement.
  const UI_OPTS = [['menuScale', v => v / 100, v => Math.round(v * 100), v => v + ' %'], ['uiScale', v => v / 100, v => Math.round(v * 100), v => v + ' %'], ['uiX', v => +v, v => v, v => v + ' px'], ['uiY', v => +v, v => v, v => v + ' px']];
  const renderUiOpts = () => { for (const [k, , show, label] of UI_OPTS) { $(k).value = show(save.opts[k]); $(k + 'Val').textContent = label(show(save.opts[k])); } };
  for (const [k, read, , label] of UI_OPTS) { $(k).oninput = e => { save.opts[k] = read(e.target.value); $(k + 'Val').textContent = label(e.target.value); applyOpts(); }; $(k).onchange = () => P.persist(); }
  $('uiReset').onclick = () => { Object.assign(save.opts, { menuScale: 1, uiScale: 1, uiX: 0, uiY: 0 }); renderUiOpts(); applyOpts(); P.persist(); E.sfx('click'); };
  $('btnScale').oninput = e => { save.opts.btnScale = e.target.value / 100; $('btnScaleVal').textContent = e.target.value + ' %'; applyOpts(); P.touch(); };
  $('btnScale').onchange = () => { P.persist(); if (state === 'pause' && E.touchMode) { E.resize(); if (mode === 'battle') Bt.fit(); C.relayout(); } };

  // ───────────── Langue ─────────────
  function langPicker(host) {
    tabs(host, [['fr', 'Français'], ['en', 'English']], LR.I18n.lang, id => {
      if (id === LR.I18n.lang) return;
      save.lang = id; P.persist(); location.reload(); // rechargement : tous les textes repartent de la bonne langue
    });
  }
  langPicker($('obLang'));

  // ───────────── Avis et signalements ─────────────
  const F = LR.Feedback;
  let fbType = 'bug', fbRating = 0, fbShot = null, fbBusy = false, fbClient = null;
  function openFeedback(type) { fbType = type; $('fbMode').textContent = ''; fbSay(''); renderFeedback(); go('feedback'); }
  const fbDevice = () => D.deviceLabel(navigator.userAgent, innerWidth, innerHeight, navigator.maxTouchPoints || 0) + (save.opts.perf && lastStats ? ` · ${lastStats.fps} i/s, 95 % < ${lastStats.p95} ms` : '');
  const fbSay = (text, kind) => { const s = $('fbStatus'); s.textContent = text; s.className = 'fb-status' + (kind ? ' ' + kind : ''); };
  function renderFeedback() {
    tabs($('fbTabs'), [['bug', 'SIGNALER UN BUG'], ['avis', 'MON AVIS'], ['amelioration', 'AMÉLIORATION'], ['suggestion', 'IDÉE DE FONCTION'], ['note', 'NOTER LE JEU']], fbType, t => { fbType = t; fbSay(''); renderFeedback(); });
    const sel = $('fbMode'), mode = sel.value || (prepMode === 'run' ? 'run' : 'battle');
    sel.textContent = ''; for (const [id, name] of Object.entries(F.MODES)) { const o = el('option', null, name); o.value = id; sel.append(o); } sel.value = mode;
    $('fbStars').hidden = fbType !== 'note';
    tabs($('fbStars'), [1, 2, 3, 4, 5].map(n => [n, n <= fbRating ? '★' : '☆']), null, n => { fbRating = n; renderFeedback(); });
    [...$('fbStars').children].forEach((b, i) => { b.setAttribute('aria-label', `${i + 1} sur 5`); b.setAttribute('aria-pressed', String(i + 1 === fbRating)); });
    $('fbText').placeholder = LR.T(fbType === 'bug' ? 'Que s’est-il passé, et que faisais-tu juste avant ?' : fbType === 'note' ? 'Un commentaire (facultatif)' : 'Écris ton message');
    $('fbShotDel').hidden = !fbShot; $('fbShotView').hidden = !fbShot; if (fbShot) $('fbShotView').src = fbShot;
    $('fbMeta').textContent = `Ajouté au message : ${save.profile.name} · version ${D.VERSION} · ${fbDevice()}`;
    $('fbSend').disabled = fbBusy;
  }
  const fbDraft = () => ({ kind: fbType, mode: $('fbMode').value, message: $('fbText').value, rating: fbRating, name: save.profile.name, version: D.VERSION, device: `${fbDevice()} · ${LR.I18n.lang}`, shot: fbShot });
  const fbReady = () => { const d = fbDraft(), why = F.problem(d); if (why) { E.sfx('nope'); UI.toast(why, '✕'); return null; } return d; };
  const fbMessage = () => { const d = fbReady(); return d && D.feedbackText({ type: d.kind, mode: F.MODES[d.mode], rating: d.kind === 'note' ? d.rating : 0, text: d.message, name: d.name, device: d.device }); };
  const copyText = (text, ok) => (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(text).then(() => UI.toast(ok, '✓'), () => UI.toast('Copie impossible', '✕')) : UI.toast('Copie impossible', '✕'));
  $('fbCopy').onclick = () => { const t = fbMessage(); if (t) copyText(t, 'Message copié'); };
  $('fbShare').onclick = () => { const t = fbMessage(); if (!t) return; if (navigator.share) navigator.share({ text: t }).catch(e => { if (e.name !== 'AbortError') copyText(t, 'Message copié'); }); else copyText(t, 'Partage indisponible : message copié'); };
  $('fbShotBtn').onclick = () => $('fbShot').click();
  $('fbShotDel').onclick = () => { fbShot = null; renderFeedback(); };
  $('fbShot').onchange = async e => {
    const file = e.target.files[0]; e.target.value = '';
    if (!file) return;
    fbShot = await F.shrink(file);
    renderFeedback(); fbSay(fbShot ? '' : 'Image illisible ou trop lourde.');
  };
  $('fbSend').onclick = async () => {
    const d = !fbBusy && fbReady(); if (!d) return;
    fbBusy = true; $('fbSend').disabled = true; fbSay('Envoi en cours…', 'wait');
    if (!fbClient) fbClient = LR.Online.separate(F.SESSION);
    const r = await F.send(fbClient, d);
    fbBusy = false;
    // Le texte n'est effacé qu'après confirmation, et seulement s'il n'a pas changé pendant l'envoi.
    if (r.ok && $('fbText').value === d.message) { $('fbText').value = ''; fbShot = null; fbRating = 0; }
    renderFeedback(); fbSay(r.text, r.ok ? 'ok' : ''); E.sfx(r.ok ? 'power' : 'nope');
  };

  // ───────────── Premier lancement : pseudo obligatoire, puis tutoriel ─────────────
  function welcome() { UI.toast(`Bienvenue ${save.profile.name} !`, '👋'); }
  // Illustration de l'en-tête : le Gardien et des ennemis de la Forêt, dessinés par le jeu lui-même.
  function drawNewsArt() {
    const g = $('newsArt').getContext('2d'), A = LR.ForetArt;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 640, 240);
    if (!A) return;
    g.fillStyle = 'rgba(140, 198, 83, .22)'; g.beginPath(); g.ellipse(320, 222, 270, 16, 0, 0, Math.PI * 2); g.fill();
    A.draw(g, 'gardien', 'idle0', 320, 236, { scale: 2.9 });
    A.draw(g, 'loupmousse', 'run0', 130, 226, { scale: 3 }); A.draw(g, 'ronceux', 'walk0', 52, 228, { scale: 2.4 });
    A.draw(g, 'sporeur', 'wind', 515, 228, { scale: 2.8, flip: true }); A.draw(g, 'guepe', 'throw0', 570, 100, { scale: 2.8, flip: true, mid: true });
  }
  // Icône d'une carte : un dessin du jeu (« foret:ennemi:pose », « effet:nom ») ou une icône des planches.
  function newsIcon(spec) {
    const [kind, a, b] = spec.split(':');
    const ART = { foret: LR.ForetArt, volcan: LR.VolcanArt, glace: LR.GlaceArt, manoir: LR.ManoirArt, confins: LR.ConfinsArt };
    if (kind === 'wpn' && LR.VFX) return LR.VFX.weaponEl(a, 40); // 4.7 : le vrai modèle de l'arme
    if (kind === 'vody') { const i = el('i', 'vody-can news-can'); i.setAttribute('aria-hidden', 'true'); return i; } // la canette du bouton VODY
    if (kind === 'rooky' && LR.Rooky) { const c = LR.Pixel.toCanvas(LR.Rooky.portrait(a || 'attentif')); c.className = 'news-pix'; c.setAttribute('aria-hidden', 'true'); return c; }
    if (!ART[kind] && kind !== 'effet') return E.iconEl(spec, 40, '#3ef2ff');
    const grid = kind === 'effet' ? LR.BattleHud.icon(a, LR.Status.EFFECTS[a].col) : ART[kind].sprites[a](b, 0);
    const c = LR.Pixel.toCanvas(grid); c.className = 'news-pix'; c.setAttribute('aria-hidden', 'true');
    return c;
  }
  function showNews(then) {
    drawNewsArt();
    const host = $('newsList'); host.textContent = '';
    // La grande mise à jour en premier ; le reste du jeu, regroupé, est replié (lisible sur téléphone).
    let group = -1, box = host;
    for (const n of D.NEWS.slice().sort((x, y) => x.g - y.g)) {
      if (n.g !== group) {
        group = n.g;
        if (group === 0) { box = host; host.append(el('h3', 'news-group news-main', D.NEWS_GROUPS[0])); }
        else { box = el('details', 'news-old'); box.append(el('summary', 'news-group', D.NEWS_GROUPS[group])); host.append(box); }
      }
      const card = el('article', 'news-card'), body = el('div'); body.append(el('b', null, n.title), el('p', null, n.text)); card.append(newsIcon(n.icon), body); box.append(card);
    }
    // La mise à jour n'est marquée comme vue qu'une fois la fenêtre fermée par le joueur.
    $('newsOk').onclick = () => { E.unlockAudio(); E.sfx('click'); save.seenNews = D.NEWS_ID; save.seenVersion = D.VERSION; P.persist(); then(); };
    show('news'); $('news').scrollTop = 0;
  }
  // ───────────── Tutoriel du Battle Mode (premier lancement ; à revoir dans Réglages → Aide) ─────────────
  const BTUTO = [
    { t: 'Se déplacer', x: 'Joystick à gauche (ou ← → / Q D) pour courir. SAUT pour sauter, deux fois pour un double saut. ESQUIVE : une glissade pendant laquelle rien ne te touche.', art: 'move' },
    { t: 'Attaquer', x: 'Bouton ⚔ (ou J, ou clic) : ton personnage tire avec son arme, ou frappe au contact s’il combat en mêlée. Maintiens pour enchaîner.', art: 'attack' },
    { t: 'Les vagues', x: 'Chaque vague envoie des ennemis. Élimine-les tous : la suivante arrive, plus forte. Toutes les 10 vagues, un nouveau monde.', art: 'waves' },
    { t: 'Les améliorations', x: 'Entre deux vagues, choisis UN bonus parmi trois (dégâts, cadence, vie…). Ils se cumulent jusqu’à la fin de la partie.', art: 'boosts' },
    { t: 'Armes et reliques', x: 'Avant de jouer : ton arme et jusqu’à 5 reliques (bonus gagnés sur les boss ou en capsules ; emplacements gagnés en montant de niveau, ou achetés). « Équipement conseillé » les choisit pour toi. Les compétences (bouclier, givre, tourbillon…) s’achètent en boutique.', art: 'gear' },
    { t: 'Les boss', x: 'Toutes les 5 vagues, un boss. Ses attaques sont annoncées (zone rouge, signal sonore) : esquive, puis riposte. Il rapporte des reliques.', art: 'boss' },
    { t: 'Et aussi…', x: 'COOP : joue à deux sur le même Wi-Fi. AVENTURE : 4 chapitres et un personnage à débloquer. Ce tutoriel se retrouve dans Réglages → Aide.', art: 'more' },
  ];
  let btI = 0;
  function btArt(kind) {
    const cv = $('btArt'), g = cv.getContext('2d'), W = cv.width, H = cv.height, GY = H - 40, t = E.clock;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
    g.fillStyle = 'rgba(77,255,184,.25)'; g.fillRect(0, GY, W, 2);
    const ch = (id, x, st, f = 1, s = 1.7) => { g.save(); g.translate(x, GY); g.scale(s, s); E.drawChar(g, id, 0, 0, { st, t, runT: t * 10, facing: f }, E.palette(id, null, t)); g.restore(); };
    const foe = (id, pose, x, s = 2.2, flip = true) => { if (LR.ForetArt) LR.ForetArt.draw(g, id, pose, x, GY, { scale: s, flip }); };
    const txt = (s, x, y, c = '#4dffb8', size = 18) => { g.fillStyle = c; g.font = `900 ${size}px system-ui, sans-serif`; g.textAlign = 'center'; g.fillText(s, x, y); };
    const arrow = (x0, x1, y) => { g.strokeStyle = '#ffd34d'; g.lineWidth = 4; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.lineTo(x1 - 10 * Math.sign(x1 - x0), y - 8); g.moveTo(x1, y); g.lineTo(x1 - 10 * Math.sign(x1 - x0), y + 8); g.stroke(); };
    if (kind === 'move') { ch(save.char, 280 + Math.sin(t * 2) * 60, 'run', Math.cos(t * 2) > 0 ? 1 : -1); arrow(160, 90, GY - 120); arrow(400, 470, GY - 120); txt('SAUT · ESQUIVE', 280, 34, '#ffd34d'); }
    else if (kind === 'attack') { ch(save.char, 150, 'attack'); const w = D.byId(D.WEAPONS, save.weapon); if (w && LR.VFX) LR.VFX.drawWeaponIcon(g, w.id, 186, GY - 30, 34, wlvOf(w.id), t); for (let k = 0; k < 3; k++) { g.fillStyle = '#ffd34d'; g.fillRect(210 + ((t * 300 + k * 70) % 210), GY - 34, 14, 4); } foe('ronceux', 'walk0', 450); }
    else if (kind === 'waves') { txt('VAGUE 3', W / 2, 40, '#ff3e8a', 26); ch(save.char, 120, 'idle'); foe('ronceux', 'walk0', 330); foe('loupmousse', 'run0', 410); foe('sporeur', 'wind', 490); }
    else if (kind === 'boosts') { ['+20 % DÉGÂTS', '+1 PV', 'CADENCE'].forEach((s, i) => { const x = 100 + i * 180, y = 40; g.fillStyle = i === 1 ? 'rgba(77,255,184,.25)' : 'rgba(255,255,255,.08)'; g.fillRect(x - 70, y, 140, 140); g.strokeStyle = i === 1 ? '#4dffb8' : 'rgba(255,255,255,.3)'; g.lineWidth = 2; g.strokeRect(x - 70, y, 140, 140); txt(s, x, y + 78, '#fff', 15); }); }
    else if (kind === 'gear') { D.WEAPONS.slice(0, 5).forEach((w, i) => LR.VFX.drawWeaponIcon(g, w.id, 90 + i * 95, 70, 56, 0, t)); ['v:cryo', 'v:vortex', 'rpg:25'].forEach((s, i) => E.drawIcon(g, s, 185 + i * 95, 160, 40, '#9fe6ff')); }
    else if (kind === 'boss') { if (LR.ForetArt) LR.ForetArt.draw(g, 'gardien', 'idle0', 400, GY, { scale: 2.4, flip: true }); g.fillStyle = 'rgba(255,46,76,' + (0.25 + 0.2 * Math.sin(t * 8)) + ')'; g.fillRect(200, GY - 6, 120, 6); ch(save.char, 110, 'idle'); txt('ATTAQUE ANNONCÉE', 260, 34, '#ff2e4c'); }
    else { ch(save.char, 180, 'victory'); ch('nova', 270, 'idle', -1); txt('COOP · AVENTURE', 400, 70, '#ffd34d', 20); }
  }
  function btRender() {
    const s = BTUTO[btI]; $('btStep').textContent = `${btI + 1} / ${BTUTO.length}`; $('btTitle').textContent = s.t; $('btText').textContent = s.x;
    $('btPrev').disabled = btI === 0; $('btNext').textContent = btI === BTUTO.length - 1 ? 'JOUER !' : 'SUIVANT';
  }
  let btRaf = 0;
  function battleTutorial(then) {
    btI = 0; btRender(); overlay('btuto', true); E.sfx('click');
    const loop = () => { btArt(BTUTO[btI].art); btRaf = requestAnimationFrame(loop); }; cancelAnimationFrame(btRaf); loop();
    const close = () => { cancelAnimationFrame(btRaf); overlay('btuto', false); save.opts.tutoBattle = true; P.persist(); if (then) then(); };
    $('btSkip').onclick = close;
    $('btPrev').onclick = () => { if (btI > 0) { btI--; btRender(); E.sfx('click'); } };
    $('btNext').onclick = () => { if (btI < BTUTO.length - 1) { btI++; btRender(); E.sfx('click'); } else close(); };
  }
  UI.battleTutorial = battleTutorial;
  if (window.LR_ADMIN === true) UI.admin = { startGame, toMenu }; // version de test ADMIN seulement (tools/admin.js)
  $('btutoBtn').onclick = () => battleTutorial();
  $('newsBtn').onclick = () => { E.sfx('click'); showNews(() => { RENDER.hub(); show('hub'); }); };
  // ───────────── Premier lancement et retour après mise à jour ─────────────
  function welcome() { UI.toast(`Bienvenue ${save.profile.name} !`, '👋'); }
  function arrive() {
    RENDER.hub(); show('hub'); welcome();
    if (save.resume && save.resume.dead) { settleSaved(); RENDER.hub(); }
    if (P.unlockNotices()) setTimeout(() => { if (screen === 'hub') openReveals(); }, 600);
    openInvite();
  }
  function askName() {
    if (save.flags.pseudoChosen) { arrive(); return; }
    // Un ancien joueur retrouve son nom actuel : il peut le confirmer d'un geste, sans rien perdre.
    const old = D.checkName(save.profile.name);
    $('obName').value = old.ok ? old.name : '';
    $('obIntro').textContent = D.isReturning(save) ? 'Confirme ou choisis ton pseudo. Ta progression est conservée.' : 'Choisis ton pseudo pour commencer.';
    const av = $('obAvatar'); av.textContent = ''; av.append(charCanvas(save.profile.avatar, save.skinByChar[save.profile.avatar], 72));
    show('onboard');
  }
  // Ordre pour un ancien joueur : sauvegarde chargée et migrée, nouveautés, pseudo si nécessaire, menu.
  function boot() {
    if (D.isReturning(save) && save.seenNews !== D.NEWS_ID) { showNews(askName); return; }
    if (!D.isReturning(save)) { save.seenNews = D.NEWS_ID; save.seenVersion = D.VERSION; P.persist(); } // nouveau joueur : consultable depuis le menu
    askName();
  }
  function confirmName() {
    const r = D.checkName($('obName').value);
    if (!r.ok) { $('obError').textContent = r.reason; E.sfx('nope'); return; }
    const returning = D.isReturning(save);
    // Seul le nom change : la sauvegarde (et son identifiant) reste la même. Ce premier choix ne lance pas le délai de 7 jours.
    save.profile.name = r.name; save.flags.pseudoOk = true; save.flags.pseudoChosen = true; P.persist(); E.sfx('power');
    if (!returning) { RENDER.hub(); show('hub'); startTutorial(); } else arrive();
  }
  $('obOk').onclick = confirmName;
  $('obName').onkeydown = e => { if (e.key === 'Enter') confirmName(); };

  let tutoStep = -1;
  function startTutorial() {
    E.unlockAudio();
    mode = 'run'; lastOpts = {}; P.game = null; // aucune partie comptée : ni statistiques, ni missions, ni record
    G.begin('run'); C.unmount(); E.touchMode = touchModeFor('run'); E.resize();
    Run.tapControls = isTouch && (save.runControls === 'tap' || save.runControls === 'swipe'); // saut toujours complet : pas de petits sauts imposés
    Run.start(false, false); Run.get().tutorial = true; E.clearFx(); clearBanner();
    state = 'play'; show(null); $('hud').classList.add('on'); $('hHearts').hidden = true; $('hPows').hidden = true; $('hLives').hidden = true;
    setupControls(); for (const k in hudCache) delete hudCache[k];
    tutoStep = 0; renderTutorial();
  }
  function renderTutorial() {
    const s = D.TUTORIAL[tutoStep];
    $('tuto').hidden = false; $('tutoHello').textContent = `Bienvenue ${save.profile.name} !`; $('tutoDone').hidden = !!s;
    $('tutoTitle').textContent = s ? `${tutoStep + 1}/${D.TUTORIAL.length} · ${s.title}` : 'Bravo, tu es prêt !';
    $('tutoText').textContent = s ? (isTouch ? s.touch : s.keys + ` (${C.keysText('run', s.key === 'slide' ? 'slide' : 'jump')})`)
      : 'En BATTLE : le joystick pour bouger, ⚔ pour attaquer, ESQUIVE pour éviter. Rouge et violet blessent ; cyan et doré t’aident.';
  }
  function stepTutorial() {
    const s = D.TUTORIAL[tutoStep];
    if (s && s.done(Run.player(), G.mods.airJumps)) { tutoStep++; E.sfx('mission'); renderTutorial(); }
  }
  function endTutorial() { if (tutoStep < 0) return; tutoStep = -1; $('tuto').hidden = true; toMenu(); openInvite(); }
  $('tutoSkip').onclick = endTutorial; $('tutoDone').onclick = endTutorial;
  $('tutoBtn').onclick = startTutorial;
  $('settingsBtn').onclick = () => go('settings');
  $('profile').onclick = () => go('profilePage');
  $('profileBtn').onclick = () => go('profilePage');
  $('pfEdit').onclick = () => Pr.openEditor('profilePage');
  $('keysBtn').onclick = () => go('keys');
  $('keysBack').onclick = () => { C.capture = null; go('settings'); };
  $('touchEditRunBtn').onclick = () => openTouchEditor('run');
  $('touchEditBtn').onclick = () => openTouchEditor('battle');
  $('teDone').onclick = closeTouchEditor;
  $('touchResetBtn').onclick = () => { C.resetTouch(); UI.toast('Commandes tactiles réinitialisées', '✓'); };
  $('runTouchSel').onchange = e => { save.runControls = e.target.value; P.persist(); E.sfx('click'); };
  $('qualitySel').onchange = e => { save.opts.quality = e.target.value; P.persist(); applyOpts(); E.LK = 0; E.resize(); };
  $('shakeChk').onchange = e => { save.opts.shake = e.target.checked; P.persist(); applyOpts(); };
  for (const [id, key] of [['sfxVol', 'sfxVol'], ['musicVol', 'musicVol']]) {
    $(id).oninput = e => { save.opts[key] = e.target.value / 100; $(id + 'Val').textContent = e.target.value + ' %'; applyOpts(); P.touch(); };
    $(id).onchange = () => { P.persist(); E.sfx('coin', 3); };
  }
  $('streakBtn').onclick = () => { if (P.claimStreak()) { E.sfx('mission'); openReveals(); } RENDER.hub(); };
  $('logo').onclick = () => { // secret : 7 touches rapides sur le logo
    const now = performance.now(); logoTaps = logoTaps.filter(t => now - t < 3000); logoTaps.push(now);
    E.sfx('click');
    if (logoTaps.length >= 7) { logoTaps = []; UI.toast('Une porte s’ouvre quelque part…', '???'); E.sfx('alarm'); setTimeout(() => startGame('battle', { secret: true }), 600); }
  };
  $('resumeBtn').onclick = resume;
  const giveUp = () => { P.noteDeath(); state = 'dying'; deathT = 9; }; // fin de partie comptée normalement
  $('quitBtn').onclick = () => {
    if (!mode || !P.game || P.game.ended) toMenu();
    else if (savable()) confirmBox('Abandonner la partie ?', 'La partie se termine et ses gains sont comptés. Elle ne pourra pas être reprise.', null, giveUp);
    else giveUp();
  };
  $('saveQuitBtn').onclick = saveAndQuit;
  $('againBtn').onclick = again;
  $('resMenuBtn').onclick = toMenu;
  $('resUpdate').onclick = () => $('updateBtn').click();
  $('pauseBtn').onclick = e => { e.currentTarget.blur(); pause(); };
  $('rvOk').onclick = () => openReveals();
  $('sfxBtn').onclick = () => { save.sfx = E.prefs.sfx = !save.sfx; P.persist(); RENDER.settings(); E.sfx('click'); };
  $('musicBtn').onclick = () => { save.music = E.prefs.music = !save.music; P.persist(); E.applyMusic(); RENDER.settings(); };
  $('resetBtn').onclick = () => confirmBox('Tout effacer ?', 'Pièces, niveaux, personnages, objets, succès et records seront supprimés définitivement. Tape EFFACER pour confirmer.', LR.T('EFFACER'), async () => {
    P.reset(); applyOpts(); E.setTheme('cyber'); UI.toast('Progression réinitialisée', '✓'); toMenu();
  });
  function applyOpts() {
    Object.assign(E.prefs, { sfx: save.sfx, music: save.music, sfxVol: save.opts.sfxVol, musicVol: save.opts.musicVol });
    Object.assign(E.opts, { quality: save.opts.quality, shake: save.opts.shake, vibrate: save.opts.vibrate, btnScale: save.opts.btnScale, softDark: save.opts.softDark, fx: save.opts.fx });
    E.applyMusic();
    applyUi();
  }
  // 4.9 : AFFICHAGE (HUD uniquement), appliqué tout de suite et à chaque changement de taille d'écran. Sur un écran étroit,
  // la taille effective est bornée pour que la gauche et la droite du HUD ne se chevauchent jamais (le réglage choisi est gardé).
  function applyUi() {
    const w = innerWidth, o = save.opts, st = document.documentElement.style;
    // Écran étroit : la marge demandée est respectée en réduisant d'autant le HUD (le score et les éclats occupent presque toute la largeur).
    const x = o.uiX, s = Math.min(o.uiScale, w < 600 ? 1 : w < 900 ? 1.1 : 1.2, w < 900 && x > 0 ? (w - 34 - 2 * x) / (w - 28) : 1.2); // 28 : bords du HUD ; 6 px d'écart en plus
    st.setProperty('--ui-s', s); st.setProperty('--ui-x', x + 'px'); st.setProperty('--ui-y', o.uiY + 'px');
    // 4.9 finition : taille des menus (tous les écrans, jamais le terrain de jeu), bornée sur petit écran.
    st.setProperty('--menu-z', Math.min(o.menuScale || 1, Math.min(w, innerHeight) < 400 ? 1.1 : w < 600 ? 1.2 : 1.3));
  }
  addEventListener('resize', () => applyUi());
  // Bonus de fin de vague. Coop : l'hôte tire les propositions une seule fois et les envoie à l'ami ; chacun choisit le sien
  // (appliqué à lui seul, une fois) ; la vague suivante démarre quand les deux ont choisi (ou si l'ami est parti / trop long).
  function showBoosts(offer) {
    if ((offer ? offer.wave : Bt.hud().wave) >= D.XD.FROM) return showAtouts(offer); // 4.8 : atouts après la vague 100
    $('atoutBar').hidden = true; $('boostHint').textContent = 'Choisis un bonus pour la suite';
    state = 'modal'; releaseInputs();
    const h = Bt.hud(), guest = !!offer; $('boostTitle').textContent = `VAGUE ${guest ? offer.wave : h.wave} TERMINÉE`;
    const offered = guest ? offer.ids.map(id => D.WAVE_BOOSTS.find(b => b.id === id)).filter(Boolean) : Bt.offerBoosts();
    const hosting = !guest && coop.playing && coop.lobby && coop.lobby.host && coop.ally && !coop.ally.away;
    if (hosting) { coop.bonus = { wave: h.wave, ids: offered.map(b => b.id), mine: null, ally: null, t0: Date.now() }; coop.link.send({ t: 'bonus', wave: h.wave, ids: coop.bonus.ids }); }
    if (guest) coop.bonusWave = offer.wave;
    const build = Bt.buildState(), ranked = Bd.recommend(build, offered, Bt.log()), best = ranked[0] && ranked[0].score > 0 ? ranked[0].id : null;
    renderAdvice($('boostAdvice'), build, Bd.read(Bt.log(), build));
    const host = $('boostList'); host.textContent = '';
    for (const b of offered) {
      const r = ranked.find(x => x.id === b.id), btn = el('button', b.id === best ? 'best' : '');
      if (b.id === best) btn.append(el('em', 'tag', '★ CONSEILLÉ'));
      btn.append(E.iconEl(b.icon, 48), el('b', null, b.name), el('small', null, b.text), el('span', 'gain', r.gain), el('span', 'why', r.why ? whyText(r.why) : r.reason));
      btn.onclick = () => { E.sfx('power'); chooseBoost(b.id, guest ? offer.wave : null); };
      host.append(btn);
    }
    show('boost');
  }
  function chooseBoost(id, guestWave) {
    if (guestWave != null) { coop.link.send({ t: 'bonus-choix', wave: guestWave, id }); coop.bonusPicked = guestWave; show(null); state = 'play'; return; } // l'ami
    if (!coop.bonus) { Bt.pickBoost(id); show(null); state = 'play'; return; } // solo
    Bt.pickBoost(id, true); coop.bonus.mine = id; // hôte : appliqué tout de suite, puis on attend l'ami
    if (coop.bonus.ally) bonusDone();
    else { const l = $('boostList'); l.textContent = ''; l.append(el('p', 'hint', `En attente du choix de ${(coop.lobby.peer || {}).name || 'ton ami'}…`)); }
  }
  function bonusDone() { coop.bonus = null; Bt.boostDone(); show(null); state = 'play'; }

  // ───────────── 4.8 : atouts (vagues 100 à 150) ─────────────
  // Trois cartes (rareté, niveau, avant → après, synergie complétée, CONSEILLÉ), VALIDER, puis l'écran de préparation :
  // équipement et statistiques, la vague suivante annoncée, CONTINUER. Coop : chacun son atout ; la vague repart quand les deux sont prêts.
  const RAR_COL = r => D.XD.RARITY[r].col;
  const REASONS = new Set();
  function partnerOf() { const me = Bt.player(); return (Bt.players() || []).find(p => p !== me && !p.away) || null; }
  function equipEl(boost, hp, maxHp, who) {
    const X = D.XD, box = el('div', 'equip'), at = (boost && boost.at) || {};
    box.append(el('h3', null, who ? `Atouts de ${who}` : 'MES ATOUTS'), el('p', 'hint', 'Bonus gagnés depuis la vague 100, gardés jusqu’à la fin de la partie.'));
    const owned = X.ATOUTS.filter(a => at[a.id] > 0), list = el('div', 'equip-list');
    if (!owned.length) list.append(el('p', 'hint', 'Aucun atout pour l’instant'));
    for (const a of owned) { const r = el('div', 'equip-at'); r.style.setProperty('--rar', RAR_COL(a.rarity)); r.append(el('b', null, a.name), el('span', 'lvl', `NIV. ${at[a.id]}/${a.max}`), el('small', null, a.fx(at[a.id]))); list.append(r); }
    box.append(list);
    const syn = X.synergies(boost || {});
    box.append(el('h4', null, 'Synergies actives'));
    if (!syn.length) box.append(el('p', 'hint', 'Aucune synergie active'));
    for (const y of syn) { const r = el('p', 'equip-syn'); r.append(el('b', null, y.name), el('span', null, y.text)); box.append(r); }
    if (!who) { const g = el('div', 'equip-stats'); for (const [k, v] of X.stats(boost || {}, hp, maxHp)) g.append(el('span', null, k), el('b', null, v)); box.append(g); }
    return box;
  }
  function nextWaveText(wave) {
    const X = D.XD, n = wave + 1, b = X.isBossWave(n) ? X.bossFor(n) : null;
    if (b) return `Prochaine vague ${n} : boss ${b.name} — ${b.mech}`;
    const r = X.rulesFor(n).map(id => X.RULES[id]);
    return r.length ? `Prochaine vague ${n} : ${r.map(x => x.name).join(' + ')}` : `Prochaine vague ${n}`;
  }
  function showAtouts(offer) {
    state = 'modal'; releaseInputs();
    const X = D.XD, h = Bt.hud(), guest = !!offer, wave = guest ? offer.wave : h.wave;
    $('boostTitle').textContent = `VAGUE ${wave} TERMINÉE`;
    $('boostHint').textContent = 'Choisis un atout puis valide';
    const offered = guest ? offer.ids.map(id => X.byId(X.idOf(id))).filter(Boolean).map(a => ({ id: 'at:' + a.id, at: a })) : Bt.offerBoosts();
    const hosting = !guest && coop.playing && coop.lobby && coop.lobby.host && coop.ally && !coop.ally.away;
    if (hosting) { coop.bonus = { wave, ids: offered.map(b => b.id), mine: null, ally: null, t0: Date.now(), atouts: true, ready: false }; coop.link.send({ t: 'bonus', wave, ids: coop.bonus.ids }); }
    if (guest) coop.bonusWave = wave;
    const build = Bt.buildState();
    const adv = $('boostAdvice'); adv.textContent = ''; adv.append(el('p', 'next-wave', nextWaveText(wave)));
    const mate = partnerOf(); if (mate && mate.boost) adv.append(equipEl(mate.boost, 0, 0, mate.name || 'ton ami'));
    const list = $('boostList'); list.textContent = '';
    const bar = $('atoutBar'); bar.textContent = ''; bar.hidden = false;
    if (!offered.length) { // tous les atouts sont au maximum : on passe directement à la préparation
      list.append(el('p', 'hint', 'Tous tes atouts sont au maximum.'));
      return atoutPrep(null, guest ? wave : null, wave);
    }
    const recs = X.recommend({ hp: build.hp, maxHp: build.maxHp, boost: build.boost, coop: !!coop.playing, wave: wave + 1, bossNext: X.isBossWave(wave + 1) }, offered.map(o => o.at.id));
    let picked = null;
    const ok = el('button', 'btn primary', 'VALIDER'); ok.disabled = true;
    const eq = el('button', 'btn', 'VOIR MES ATOUTS');
    for (const o of offered) {
      const a = o.at, d = X.describe(build.boost, a.id), best = recs[0] && recs[0].id === a.id, rec = recs.find(r => r.id === a.id);
      const card = el('button', 'atout' + (best ? ' best' : '')); card.style.setProperty('--rar', RAR_COL(a.rarity)); card.setAttribute('aria-pressed', 'false');
      if (best) card.append(el('em', 'tag', '★ CONSEILLÉ'));
      card.append(el('span', 'rar', X.RARITY[a.rarity].name + ' · ' + X.CATS[a.cat]), E.iconEl(a.icon, 44), el('b', null, a.name), el('span', 'lvl', d.upgrade ? `NIV. ${d.level - 1} → ${d.level}` : 'NOUVEAU'));
      if (d.upgrade) card.append(el('small', 'was', d.before));
      card.append(el('small', 'now', d.after));
      for (const n of d.completes) card.append(el('span', 'syn', 'Synergie : ' + n));
      if (best && rec) card.append(el('span', 'why', 'Conseillé : ' + rec.why));
      card.onclick = () => { E.sfx('click'); picked = o.id; for (const c of list.children) c.setAttribute('aria-pressed', String(c === card)); ok.disabled = false; };
      list.append(card);
    }
    ok.onclick = () => { if (!picked) return; E.sfx('power'); if (!guest && !coop.bonus) { Bt.pickBoost(picked, true); Bt.boostDone(); show(null); state = 'play'; return; } atoutPrep(picked, guest ? wave : null, wave); }; // 4.9 : en solo, VALIDER relance la vague (l'écran « prêt » ne sert qu'à attendre l'ami)
    eq.onclick = () => { E.sfx('click'); const open = adv.querySelector('.equip.mine'); if (open) { open.remove(); return; } const b = Bt.buildState(), e = equipEl(b.boost, b.hp, b.maxHp); e.classList.add('mine'); adv.append(e); };
    bar.append(ok, eq);
    show('boost');
  }
  // Après VALIDER : l'atout s'applique (ou part chez l'hôte), puis préparation et CONTINUER.
  function atoutPrep(id, guestWave, wave) {
    if (id && guestWave != null) { coop.link.send({ t: 'bonus-choix', wave: guestWave, id }); coop.bonusPicked = guestWave; }
    else if (id && coop.bonus) { Bt.pickBoost(id, true); coop.bonus.mine = id; }
    else if (id) Bt.pickBoost(id, true);
    else if (coop.bonus) coop.bonus.mine = 'aucun';
    const b = Bt.buildState(), list = $('boostList'), bar = $('atoutBar');
    $('boostTitle').textContent = `PRÊT POUR LA VAGUE ${wave + 1}`; $('boostHint').textContent = nextWaveText(wave);
    list.textContent = ''; list.append(equipEl(guestWave != null && id ? Object.assign({}, b.boost, { at: Object.assign({}, b.boost.at, { [D.XD.idOf(id)]: (b.boost.at[D.XD.idOf(id)] || 0) + 1 }) }) : b.boost, b.hp, b.maxHp));
    bar.textContent = '';
    const go = el('button', 'btn primary', 'CONTINUER');
    go.onclick = () => {
      E.sfx('click');
      if (guestWave != null) { show(null); state = 'play'; return; } // l'ami : l'hôte lance la vague
      if (!coop.bonus) { Bt.boostDone(); show(null); state = 'play'; return; } // solo
      coop.bonus.ready = true;
      if (coop.bonus.ally) bonusDone(); else { bar.textContent = ''; bar.append(el('p', 'hint', `En attente du choix de ${(coop.lobby.peer || {}).name || 'ton ami'}…`)); }
    };
    bar.append(go); go.focus && go.focus();
  }
  // Pause : consulter son équipement et ses statistiques pendant la partie (BATTLE).
  $('equipBtn').onclick = () => { E.sfx('click'); const box = $('pauseEquip'); box.hidden = !box.hidden; if (!box.hidden) { const b = Bt.buildState(); box.textContent = ''; box.append(equipEl(b.boost, b.hp, b.maxHp)); const m = partnerOf(); if (m && m.boost) box.append(equipEl(m.boost, 0, 0, m.name || 'ton ami')); } };
  // Hôte : choix de l'ami reçu (une seule fois, parmi les propositions envoyées, pour la vague en cours).
  function allyBoost(msg) {
    const b = coop.bonus; if (!b || b.ally || +msg.wave !== b.wave || !b.ids.includes(msg.id)) return;
    if (Bt.pickBoostFor(coop.ally, msg.id)) { b.ally = msg.id; if (b.mine && (!b.atouts || b.ready)) bonusDone(); }
  }
  // Hôte : l'ami ne répond pas (30 s) ou est parti : il reçoit le premier bonus proposé, la partie reprend.
  function bonusWatch() {
    const b = coop.bonus; if (!b || !b.mine || b.ally || (b.atouts && !b.ready)) return;
    if (!coop.ally || coop.ally.away || Date.now() - b.t0 > (b.atouts ? 60000 : 30000)) { if (coop.ally && !coop.ally.away) Bt.pickBoostFor(coop.ally, b.ids[0]); coop.link.send({ t: 'bonus-fin', wave: b.wave }); bonusDone(); } // atouts : 60 s (comparaison plus longue)
  }
  // Nom lisible d'une source de dégâts du journal (js/build.js).
  const srcName = k => k.startsWith('boss:') ? k.slice(5) : k === 'effet' ? 'poison et brûlure' : k === 'piege' ? 'pièges et projectiles' : k === 'coup' ? 'coups divers' : (D.ENEMIES[k] || {}).name || k;
  const dec = v => v.toFixed(1).replace('.', ',');
  const STYLE_NAME = { mobile: 'en mouvement', pose: 'posé', mixte: 'mixte' };
  function whyText(w) {
    if (w.k === 'hurt') return `Mesuré : ${srcName(w.top.key)} t’a coûté le plus de PV.`;
    if (w.k === 'slow') return `Mesuré : un ennemi tient ${dec(w.killT)} s en moyenne sous tes coups.`;
    if (w.k === 'fast') return 'Mesuré : tu joues en mouvement, la vitesse te sert.';
    if (w.k === 'still') return 'Mesuré : tu restes souvent sur place et tu encaisses. Plus de vitesse aide à esquiver.';
    return `Renforce ta synergie ${synName(w.syn)}.`;
  }
  function renderAdvice(host, build, read) {
    host.textContent = '';
    const t = Bd.threat(build.wave), diag = Bd.diagnose(build);
    const next = [`Prochaine vague ${t.wave}`, t.boss ? 'un boss arrive' : `${t.count} ennemis`, t.mini ? 'mini-boss' : '', !t.boss && t.turret ? 'pylônes à laser' : '', t.harder ? 'ils frappent plus fort' : ''].filter(Boolean).join(' · ');
    host.append(el('p', 'adv-next' + (t.boss || t.harder ? ' alert' : ''), next), el('p', 'adv-dps', `Tes dégâts : ${fmt(diag.dps)} par seconde`));
    const tags = el('div', 'adv-tags');
    for (const v of diag.strong) tags.append(el('span', 'good', v));
    for (const v of diag.weak) tags.append(el('span', 'bad', v));
    host.append(tags);
    for (const l of (read && read.lines) || []) {
      const text = l.k === 'hurt' ? `Vague précédente : −${l.lost} PV, surtout ${srcName(l.top.key)}` : l.k === 'clean' ? 'Vague précédente sans dégât : tu peux miser sur l’attaque'
        : l.k === 'slow' ? `Ennemis lents à tomber : ${dec(l.killT)} s en moyenne sous tes coups` : l.k === 'fast' ? 'Tu joues en mouvement : la vitesse paie' : 'Tu restes sur place en encaissant : bouge davantage';
      host.append(el('p', 'adv-log' + (l.k === 'hurt' || l.k === 'slow' ? ' alert' : ''), text));
    }
    if (read && read.killT !== null && read.style) host.append(el('p', 'adv-dps', `Mesuré sur les dernières vagues : un ennemi tombe en ${dec(read.killT)} s · style ${STYLE_NAME[read.style]}`));
    if (build.mods.synergies.length) host.append(el('p', 'adv-syn', `Synergies actives : ${build.mods.synergies.map(synName).join(' · ')}`));
  }
  const synName = id => (D.RELIC_SYNERGIES.concat(D.WEAPON_SYNERGIES).find(x => x.id === id) || {}).name || id;

  // ───────────── Coop à deux : la vraie partie partagée ─────────────
  // L'hôte simule (js/battle.js) ; l'ami affiche l'état reçu et envoie ses commandes. Le serveur de salle sert à se trouver.
  const Co = LR.Coop, coop = { room: null, link: null, lobby: null, sendT: 0, ally: null, playing: false, lost: 0, coins: 0 };
  const RETOUR = 'luma-coop-retour'; // identité de salle gardée pour revenir dans une partie (même après rechargement)
  const store = (k, v) => { try { if (v === undefined) return JSON.parse(sessionStorage.getItem(k) || 'null'); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } return null; };
  // Où est la salle ? « ?salle=… » (retenu sur l'appareil), un réglage local, sinon le serveur qui sert le jeu lui-même
  // (node tools/salle.js) : l'icône installée sur l'écran d'accueil, ouverte sans paramètre, trouve donc la coop.
  const coopParam = new URLSearchParams(location.search).get('salle');
  if (coopParam) { try { localStorage.setItem('luma-coop-salle', coopParam); } catch (e) { /* stockage bloqué */ } }
  const coopBase = () => coopParam || (() => { try { return localStorage.getItem('luma-coop-salle'); } catch (e) { return null; } })() || location.origin;
  // La salle répond-elle ? (et sait-elle relayer la partie ?) Réponse gardée pour la session.
  // Jeu publié : aucun serveur de salle à côté du site → salles EN LIGNE (Supabase), pour jouer entre deux réseaux.
  // Le serveur local (tools/salle.js) reste prioritaire quand il répond (essais sur un même Wi-Fi).
  async function coopProbe() {
    const base = coopBase();
    if (base !== 'en-ligne') {
      const p = await Co.probe(base, window.fetch.bind(window));
      if (p.ok || coopParam || !LR.CONFIG.supabaseUrl) return (coop.probe = Object.assign(p, { base }));
    }
    return (coop.probe = { ok: true, relay: false, base: 'en-ligne' });
  }
  const coopSay = (text, bad) => { const p = $('coopStatus'); p.textContent = text; p.classList.toggle('error', !!bad); };
  const COOP_ERR = { base_absente: 'La coop en ligne n’est pas encore activée sur le serveur du jeu.', reseau: 'Serveur injoignable : vérifie Internet puis réessaie.', trop_de_demandes: 'Trop de demandes : patiente un moment.', anonyme_desactive: 'Connexion au serveur de coop indisponible pour l’instant.', session_perdue: 'Connexion expirée : réessaie.', salle_introuvable: 'Salle introuvable : vérifie le code.', salle_pleine: 'Cette salle est déjà complète.', code_invalide: 'Le code fait 5 caractères (lettres et chiffres).', plein: 'Trop de salles ouvertes : réessaie plus tard.', interdit: 'Cette place n’est plus à toi : rejoins avec le code.' };
  function renderCoop() {
    const l = coop.lobby, back = store(RETOUR);
    $('coopStart').hidden = !!l; $('coopLobby').hidden = !l;
    $('coopBackIn').hidden = !!l || !back; if (back) $('coopBackIn').textContent = `REVENIR DANS LA SALLE ${back.code}`;
    if (!l) return;
    // Équipement changé (écran MON ÉQUIPEMENT) : l'ami reçoit le nouveau profil et il faut se redéclarer PRÊT.
    const fresh = Co.profile(save, D);
    if (JSON.stringify(fresh) !== JSON.stringify(l.me)) { l.me = fresh; if (l.ready.me) { l.ready.me = false; coop.link.send({ t: 'pret', v: false }); } coop.link.send({ t: 'profil', p: fresh }); }
    $('coopCodeShow').textContent = coop.room.code;
    const host = $('coopPlayers'); host.textContent = '';
    for (const [p, ready, me] of [[l.me, l.ready.me, true], [l.peer, l.ready.peer, false]]) {
      const card = el('div', 'coop-card' + (ready ? ' ready' : ''));
      if (!p) { card.append(el('b', null, 'En attente d’un ami…'), el('small', null, 'Donne-lui le code ci-dessus')); host.append(card); continue; }
      const ch = D.byId(D.CHARACTERS, p.char), w = D.byId(D.WEAPONS, p.weapon);
      const st = p.stats || {}, gear = el('small', 'coop-gear');
      if (w && !(ch && ch.attack === 'melee')) gear.append(LR.VFX ? LR.VFX.weaponEl(w.id, 22, p.wlv || 0) : E.iconEl(`gun:${w.icon[0]},${w.icon[1]}`, 20));
      gear.append(document.createTextNode(`${ch && ch.attack === 'melee' ? 'Mêlée' : w ? w.name : '?'} · ${p.relics} relique${p.relics > 1 ? 's' : ''}`));
      card.append(charCanvas(ch ? ch.id : 'luma', null, 56, { st: 'idle' }), el('b', null, (me ? 'Toi : ' : '') + p.name),
        el('small', null, `${ch ? ch.name : '?'} · niveau ${p.level}`), gear,
        el('small', null, `${Number.isFinite(st.hp) ? st.hp + ' PV · ' : ''}dégâts ×${(st.dmg || 1).toFixed(2)} · vitesse ×${(st.speed || 1).toFixed(2)}`), el('em', null, ready ? 'PRÊT' : 'PAS PRÊT'));
      host.append(card);
    }
    $('coopReady').textContent = l.ready.me ? 'PAS PRÊT' : 'PRÊT';
    $('coopGo').hidden = !l.host; $('coopGo').disabled = !Co.canStart(l);
    // Un message important (fin de partie) reste affiché jusqu'à la prochaine action du joueur.
    if (coop.note) { coopSay(coop.note); return; }
    coopSay(!l.connected ? (l.peer ? 'Connexion directe en cours…' : 'Salle ouverte. En attente de ton ami.') : !l.host ? (Co.canStart(Object.assign({}, l, { host: true })) ? 'En attente du lancement par l’hôte.' : 'Touchez tous les deux PRÊT.') : Co.canStart(l) ? 'Tout le monde est prêt : lance la partie !' : 'Touchez tous les deux PRÊT.');
  }
  // Relais du serveur de salle quand il existe (fiable sur un Wi-Fi), sinon liaison directe WebRTC (salle en ligne).
  function coopLink(isHost) {
    if (coop.link && coop.link.drop) coop.link.drop();
    coop.link = coop.probe && coop.probe.relay && !coop.room.online && window.WebSocket ? Co.relay(coop.room, window.WebSocket, onCoopMessage, onCoopState)
      : Co.connect(coop.room, isHost, window.RTCPeerConnection, onCoopMessage, onCoopState, Co.iceFor(coop.room, LR.CONFIG));
  }
  // « ?salle=en-ligne » : salles sur le serveur du jeu (migration à appliquer) ; sinon le serveur de salle local.
  const coopRoom = base => (base === 'en-ligne' ? Co.roomOnline(LR.Online.separate('luma-coop-session')) : Co.room(base, window.fetch.bind(window)));
  async function coopOpen(join) {
    if (coopClosed()) { coopSay(COOP_MAINT, true); return; }
    if (coop.room) return;
    E.unlockAudio(); coopSay(join ? 'Connexion à la salle…' : 'Création de la salle…');
    if (!coop.probe || !coop.probe.ok) await coopProbe();
    try {
      const room = coopRoom(coop.probe.base || coopBase());
      if (join) await room.join($('coopCode').value); else await room.create();
      coop.room = room; coop.lobby = Co.lobby(!join, Co.profile(save, D));
      store(RETOUR, { base: room.online ? 'en-ligne' : room.base, code: room.code, id: room.id, key: room.key, host: !join });
      coopLink(!join); coop.poll = setInterval(coopPoll, 350); coopPoll(); renderCoop();
    } catch (e) { coop.room = null; coopSay(COOP_ERR[e.code] || (coop.probe.base === 'en-ligne' ? 'Salle impossible à ouvrir pour l’instant. Réessaie.' : COOP_OFF), true); }
  }
  // Revenir dans une salle quittée par accident (coupure, rechargement) : même place, nouvelle liaison directe.
  async function coopReturn() {
    const back = store(RETOUR); if (!back || coop.room) return;
    coopSay('Retour dans la salle…'); if (!coop.probe || !coop.probe.ok) await coopProbe();
    try {
      const room = coopRoom(back.base); await room.rejoin(back.code, back.id, back.key);
      coop.room = room; coop.lobby = Co.lobby(back.host, Co.profile(save, D)); coop.lobby.rejoining = true;
      coopLink(back.host); coop.poll = setInterval(coopPoll, 350); renderCoop();
    } catch (e) { store(RETOUR, null); renderCoop(); coopSay(e.code === 'salle_introuvable' ? 'Cette salle n’existe plus.' : COOP_ERR[e.code] || 'Retour impossible.', true); }
  }
  async function coopPoll() {
    if (!coop.room || coop.polling) return;
    // En partie avec la liaison ouverte, la salle ne sert qu'au retour d'un joueur : une lecture toutes les 3 s suffit (réseau mobile).
    if (coop.playing && coop.lobby && coop.lobby.connected && Date.now() - (coop.polledAt || 0) < 3000) return;
    coop.polledAt = Date.now(); coop.polling = true;
    try {
      const r = await coop.room.poll();
      for (const m of r.messages) {
        if (m.type === 'arrivee') {
          if (coop.lobby.host && coop.link && coop.link.pc && coop.link.pc.connectionState !== 'new') { try { coop.link.pc.close(); } catch (e) { /* ancienne liaison */ } coopLink(true); } // l'ami revient : nouvelle liaison
          coop.lobby.peer = coop.lobby.peer || { name: '…', char: 'luma', weapon: 'blaster', relics: 0, level: 1 };
        }
        await coop.link.handle(m);
      }
      if (!coop.playing) renderCoop();
    } catch (e) { if (e.code === 'salle_introuvable' && !(coop.playing && coop.lobby && coop.lobby.connected)) coopLeave(coop.lobby && !coop.lobby.host ? 'L’hôte a fermé la salle.' : 'La salle a expiré.'); } // partie en cours, liaison ouverte : elle continue
    finally { coop.polling = false; }
  }
  function onCoopState(s) {
    const l = coop.lobby; if (!l) return;
    if (s === 'ouvert') {
      l.connected = true; coop.lost = 0;
      coop.link.send({ t: 'profil', p: l.me }); coop.link.send({ t: 'pret', v: l.ready.me }); E.sfx('power');
      if (coop.playing && l.host) { coop.link.send({ t: 'reprise' }); if (coop.ally) { coop.ally.away = false; UI.banner('DE RETOUR', `${l.peer.name} a rejoint la partie`, '#4dffb8'); } }
      if (coop.playing && l.host && coop.bonus && !coop.bonus.ally) coop.link.send({ t: 'bonus', wave: coop.bonus.wave, ids: coop.bonus.ids }); // retour pendant le choix du bonus
    }
    if (s === 'failed' && !l.connected && !coop.playing) coop.note = 'Connexion directe impossible entre vos deux réseaux (pare-feu, 4G ou Wi-Fi d’école). Essayez tous les deux sur un autre réseau (par exemple un partage de connexion), puis recréez la salle.';
    if (['ferme', 'failed', 'disconnected'].includes(s) && l.connected) {
      l.connected = false;
      if (!coop.playing) { coopLeave('Ton ami s’est déconnecté.'); return; }
      // En pleine partie : l'hôte continue seul et attend le retour ; l'ami essaie de revenir.
      if (l.host) { if (coop.ally) coop.ally.away = true; UI.banner('AMI DÉCONNECTÉ', `Il peut revenir avec le code ${coop.room.code}`, '#ffb13e'); }
      else { UI.banner('CONNEXION PERDUE', 'Tentative de reconnexion…', '#ffb13e'); coop.lost = Date.now(); guestReconnect(); }
    }
    if (!coop.playing) renderCoop();
  }
  async function guestReconnect() {
    const back = store(RETOUR); if (!back || !coop.room) return;
    try { if (!coop.link.relay) { try { coop.link.pc.close(); } catch (e) { /* ancienne liaison */ } coopLink(false); } await coop.room.rejoin(back.code, back.id, back.key); } // le relais se reconnecte seul
    catch (e) { if (Date.now() - coop.lost > 60000) { coopEnd('Connexion perdue : partie terminée.'); return; } }
    setTimeout(() => { if (coop.lobby && !coop.lobby.connected && coop.playing) guestReconnect(); }, 4000);
  }
  function onCoopMessage(msg) {
    if (!coop.lobby || !msg) return;
    if (msg.t === 'etat') { if (coop.playing && !coop.lobby.host && (state === 'play' || state === 'pause')) Bt.applyNet(msg, 1); return; }
    if (msg.t === 'in') { if (coop.playing && coop.lobby.host) Bt.applyAllyInput(coop.ally, msg); return; }
    if (msg.t === 'bonus') { if (coop.playing && !coop.lobby.host && coop.bonusPicked !== msg.wave && coop.bonusWave !== msg.wave && state === 'play' && Array.isArray(msg.ids)) showBoosts({ wave: Math.floor(+msg.wave) || 0, ids: msg.ids.map(String).slice(0, 3) }); return; }
    if (msg.t === 'bonus-choix') { if (coop.playing && coop.lobby.host) allyBoost(msg); return; }
    if (msg.t === 'bonus-fin') { if (!coop.lobby.host && coop.bonusWave === msg.wave && $('boost').classList.contains('on')) { coop.bonusPicked = msg.wave; show(null); state = 'play'; UI.toast('Bonus attribué automatiquement', 'ℹ'); } return; }
    if (msg.t === 'fin') { if (!coop.lobby.host) coopFinish(Math.max(0, Math.min(1e6, Math.floor(+msg.coins) || 0)), Math.floor(+msg.wave) || 0); return; }
    if (msg.t === 'reprise') { if (!coop.lobby.host && !coop.playing) { coop.lobby.started = true; startGame('battle', { coop: 'ami', mirror: true }); } return; }
    const what = Co.apply(coop.lobby, msg, null);
    if (what === 'lancer') coopLaunch();
    else if (what === 'quitter') { if (coop.playing && coop.lobby.host) { if (coop.ally) coop.ally.away = true; UI.banner('AMI PARTI', 'La partie continue', '#ffb13e'); } else coopLeave(coop.lobby.host ? 'Ton ami a quitté la salle.' : 'L’hôte a quitté : partie terminée.'); }
    else if (what && !coop.playing) renderCoop();
  }
  function coopLaunch() { // compte à rebours commun, puis la vraie partie (vagues, ennemis et boss partagés)
    coop.note = ''; coop.bonus = null; coop.bonusWave = coop.bonusPicked = null; coop.lobby.started = true; let n = 3; coopSay('Départ dans 3…');
    const tick = () => {
      n--; if (n > 0) { coopSay(`Départ dans ${n}…`); E.sfx('click'); setTimeout(tick, 700); return; }
      const host = coop.lobby.host;
      startGame('battle', { coop: host ? 'hote' : 'ami', mirror: !host });
      if (host) { Bt.players()[0].name = coop.lobby.me.name; coop.ally = Bt.addAlly(Object.assign({}, coop.lobby.peer, { mods: coop.lobby.peer.stats })); Bt.netHost(true); }
    };
    setTimeout(tick, 700);
  }
  // Pendant la partie : l'hôte envoie l'état 20 fois par seconde, l'ami ses commandes 30 fois par seconde.
  function coopTick(dt) {
    if (!coop.link || !coop.playing || (state !== 'play' && state !== 'dying')) return;
    if ((coop.sendT -= dt) > 0) return;
    if (coop.lobby.host) { coop.sendT = 1 / 20; coop.link.stream(Bt.netState()); }
    else { coop.sendT = 1 / 30; coop.link.stream(JSON.stringify(Bt.netInput())); }
  }
  // Fin de la partie (tout le monde à terre) : chacun reçoit les éclats ramassés par l'équipe. Ni classement ni record.
  function coopFinish(coins, wave) {
    if (!coop.playing) return;
    coop.playing = false; coop.bonus = null; save.coins += coins; P.persist();
    if (coop.lobby) Object.assign(coop.lobby, { started: false, ready: { me: false, peer: false } }); // salon prêt pour une revanche
    state = 'over'; $('hud').classList.remove('on'); $('skillBar').classList.remove('on'); C.release(); C.visible(false); UI.bossBar(null);
    E.music.hot = false; E.music.boss = false; Bt.mirror = false; Bt.netHost(false);
    lastOpts = {}; coop.note = `Partie terminée à la vague ${wave} · +${coins} éclats pour chacun`; show('coop'); renderCoop(); coopSay(coop.note);
  }
  function coopEnd(why) { const W = Bt.get(); coopFinish(W ? W.coins : 0, W ? W.wave : 0); coopLeave(why); }
  function coopLeave(why, closeRoom) {
    clearInterval(coop.poll);
    if (coop.link) coop.link.close();
    if (coop.room && (closeRoom || (coop.lobby && coop.lobby.host))) coop.room.close();
    if (closeRoom || !coop.playing) store(RETOUR, null);
    if (coop.playing) { const W = Bt.get(); coopFinish(W ? W.coins : 0, W ? W.wave : 0); }
    Object.assign(coop, { room: null, link: null, lobby: null, ally: null, playing: false, bonus: null, bonusWave: null, bonusPicked: null }); Bt.partner = null; Bt.mirror = false; Bt.netHost(false);
    lastOpts = {}; show('coop'); renderCoop(); if (why) coopSay(why); else if (coop.note) coopSay(coop.note);
  }
  // Sans salle configurée (jeu publié tel quel), le bouton reste caché : la coop n'y fonctionnerait pas.
  // Le bouton reste toujours visible (navigateur ou icône installée) ; l'écran dit si aucune salle ne répond.
  const COOP_OFF = 'Aucune salle de coop ne répond. Sur l’ordinateur, lance « node tools/salle.js --wifi » et ouvre l’adresse qu’il affiche, sur les deux appareils.';
  // Maintenance : LR.CONFIG.coopMaintenance (config de production) ferme la coop en ligne sans toucher au reste du jeu.
  const COOP_MAINT = 'COOP en maintenance : elle revient bientôt. RUN, BATTLE en solo et AVENTURE restent disponibles.';
  const coopClosed = () => !!(LR.CONFIG && LR.CONFIG.coopMaintenance);
  const openCoop = async () => {
    go('coop'); renderCoop();
    if (coopClosed()) { coopSay(COOP_MAINT, true); return; }
    if (coop.room) return;
    coopSay('Recherche de la salle de coop…'); const p = await coopProbe();
    if (!coop.room) coopSay(p.ok ? 'Crée une salle, ou entre le code de ton ami.' : COOP_OFF, !p.ok);
  };
  $('coopCreate').onclick = () => coopOpen(false);
  $('coopJoin').onclick = () => coopOpen(true);
  // Préparer son équipement dans le vrai écran de préparation, puis revenir au salon.
  $('coopGear').onclick = () => { prepMode = 'battle'; prepCoop = true; E.sfx('click'); go('prep'); };
  $('coopSettings').onclick = () => { E.sfx('click'); go('settings'); };
  $('coopReady').onclick = () => { const l = coop.lobby; if (!l) return; coop.note = ''; l.ready.me = !l.ready.me; coop.link.send({ t: 'pret', v: l.ready.me }); E.sfx('click'); renderCoop(); };
  $('coopGo').onclick = () => { if (!coop.lobby || !Co.canStart(coop.lobby)) return; coop.link.send({ t: 'lancer' }); coopLaunch(); };
  $('coopBack').onclick = () => { if (coop.room) coopLeave('', true); go('hub'); };
  $('coopBackIn').onclick = () => coopReturn();

  // ───────────── Aventure ─────────────
  const AV = LR.Aventure;
  // Ce que les metteurs en scène de l'Aventure peuvent demander à l'interface.
  let advDlg = null;
  const ADV_UI = {
    // Un dialogue demandé pendant un autre s'ajoute à la suite (sa suite, une victoire par exemple, n'est jamais perdue).
    dialog(lines, then) {
      if (advDlg) { advDlg.queue.push(...lines); if (then) advDlg.then.push(then); return; }
      if (state !== 'play') { if (then) then(); return; }
      state = 'modal'; releaseInputs();
      const queue = lines.slice(), box = $('dlg');
      advDlg = { queue, then: then ? [then] : [] };
      const step = () => {
        if (!queue.length) { const after = advDlg.then; advDlg = null; box.classList.remove('on'); box.onclick = null; state = 'play'; for (const f of after) f(); return; }
        const [who, text] = queue.shift(), face = $('dlgFace'), g = face.getContext('2d');
        g.clearRect(0, 0, face.width, face.height); g.imageSmoothingEnabled = false;
        const art = who === 'hero' ? LR.Pixel.toCanvas(LR.Hero.portrait(/!|\?/.test(text) ? 'surpris' : 'determine'))
          : who === 'fork' && LR.AventureBossArt ? LR.Pixel.toCanvas(LR.AventureBossArt.fork('idle0', 0)) : charCanvas('luma', null, 64, { st: 'idle' });
        g.drawImage(art, 0, 0, face.width, face.height);
        $('dlgWho').textContent = who === 'hero' ? 'Luckenson' : who === 'fork' ? 'Le Fork' : 'Luma'; $('dlgText').textContent = text; E.sfx('click');
      };
      box.onclick = step; box.classList.add('on'); step();
    },
    goal(text) { $('advGoal').textContent = text; },
    win() { if (state === 'play') UI.onDeath(true); },
    lose() { if (state === 'play') UI.onDeath(false); },
  };
  RENDER.adventure = function () {
    const nextId = AV.next(save), cur = AV.chapterOf(nextId || 'epilogue');
    $('advTitle').textContent = AV.TITLE; $('advChapter').textContent = cur.title;
    const list = $('advList'); list.textContent = '';
    for (const ch of AV.CHAPTERS) {
      const head = el('div', 'adv-chapter' + (AV.unlocked(save, ch.levels[0]) ? '' : ' locked'), ch.title); head.style.color = ch.col; list.append(head);
      for (const id of ch.levels) {
        const lv = AV.LEVELS[id], open = AV.unlocked(save, id), done = AV.done(save, id), cine = AV.isCine(id), row = el('div', 'adv-row' + (done ? ' done' : '') + (open ? '' : ' locked'));
        const body = el('div'); body.append(el('b', null, lv.name), el('small', null, lv.desc));
        const rw = AV.REWARDS[id]; if (rw && !done) body.append(el('small', 'adv-reward', `Récompense : ${rw.coins} éclats + objet ${RNAME(rw.loot)}${rw.char ? ' + personnage ' + D.byId(D.CHARACTERS, rw.char).name : ''}`));
        const btn = el('button', 'btn' + (open && !done ? ' primary' : ''), done ? (cine ? 'REVOIR' : 'REJOUER') : open ? (cine ? 'REGARDER' : 'JOUER') : '🔒');
        btn.disabled = !open; btn.onclick = () => playAdventure(id);
        row.append(el('span', 'adv-mark', done ? '✓' : open ? '▶' : '🔒'), body, btn); list.append(row);
        if (id === nextId) requestAnimationFrame(() => row.scrollIntoView({ block: 'center' })); // 17 étapes : on arrive sur la prochaine
      }
    }
    $('advNote').textContent = AV.done(save, 'epilogue') ? 'Aventure terminée : merci d’avoir joué ! Chaque mission peut être rejouée.' : 'Progression sauvegardée après chaque mission réussie.';
  };
  function playAdventure(id) {
    E.sfx('click');
    if (AV.isCine(id)) { playCine(AV.CINES[id], () => { AV.complete(save, id); P.persist(); go('adventure'); }); return; }
    startGame('battle', { adventure: id });
  }
  // Cinématique du prologue : le bureau et le héros validés, zoom, distorsion, puis le noir.
  function playCine(frames, done) {
    show('cine'); E.unlockAudio();
    const cv = $('cineArt'), g = cv.getContext('2d');
    const desk = LR.Pixel.toCanvas(LR.Bureau.scene({ seated: true }));
    let i = -1, t = 0, raf = 0, frame = null;
    const draw = () => {
      raf = requestAnimationFrame(draw); t += 1 / 60;
      g.imageSmoothingEnabled = false; g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, cv.height);
      if (!frame || frame.scene === 'noir') return;
      if (frame.scene === 'bureau') g.drawImage(desk, 0, 0);
      else if (frame.scene === 'ecran') g.drawImage(desk, 110, 60, 110, 82, 0, 0, cv.width, cv.height); // zoom sur l'écran du portable
      else if (frame.scene === 'monde' || frame.scene === 'boss') cineWorld(g, cv, frame, t);
      else if (frame.scene === 'titre') { g.fillStyle = '#0b0618'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = frame.col; g.globalAlpha = Math.min(1, t * 2); g.fillRect(40, cv.height / 2 - 2, cv.width - 80, 4); g.globalAlpha = 1; }
      else if (frame.scene === 'visage') { const face = LR.Pixel.toCanvas(LR.Hero.portrait(frame.face)); g.fillStyle = '#0b0618'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(face, 80, 20, 160, 180); }
      if (frame.glitch && !E.reduced) for (let k = 0; k < 6; k++) { const y = Math.floor(Math.random() * cv.height), h = 4 + Math.random() * 14; g.drawImage(cv, 0, y, cv.width, h, (Math.random() - 0.5) * 30, y, cv.width, h); g.fillStyle = k % 2 ? 'rgba(255,46,76,0.25)' : 'rgba(77,255,184,0.2)'; g.fillRect(0, y, cv.width, 2); }
    };
    const next = () => {
      i++; if (i >= frames.length) { stop(); return; }
      frame = frames[i]; t = 0; E.sfx(frame.glitch ? 'alarm' : 'click');
      $('cineText').textContent = frame.who ? `${frame.who} : « ${frame.text} »` : frame.text;
    };
    const stop = () => { cancelAnimationFrame(raf); $('cineNext').onclick = $('cineSkip').onclick = $('cine').onclick = null; done(); };
    $('cineNext').onclick = e => { e.stopPropagation(); next(); };
    $('cineSkip').onclick = e => { e.stopPropagation(); stop(); };
    $('cine').onclick = () => next();
    draw(); next();
  }
  // Décor d'un monde (et son boss) dans la cinématique : le décor du BATTLE réduit au format du cadre.
  function cineWorld(g, cv, frame, t) {
    const w = LR.Worlds && LR.Worlds.list().find(o => o.id === frame.world), art = w && w.level.art;
    g.fillStyle = '#0b0618'; g.fillRect(0, 0, cv.width, cv.height);
    if (art && art.backdrop) { try { art.backdrop(g, t * 20, t * 6, t, { VW: cv.width, VH: cv.height, GY: cv.height * 0.86, low: true }); } catch (e) { /* décor indisponible : fond uni */ } }
    if (frame.scene === 'boss' && LR.AventureBossArt) {
      const img = LR.Pixel.toCanvas(LR.AventureBossArt[frame.boss](Math.floor(t * 2) % 2 ? 'idle1' : 'idle0', 0)), k = Math.min(1, t / 1.2), sc = 1.4;
      const col = (D.byId(D.BOSSES, frame.boss) || {}).col || '#ffffff', gr = g.createRadialGradient(cv.width / 2, cv.height * 0.62, 4, cv.width / 2, cv.height * 0.62, 110);
      gr.addColorStop(0, col + '88'); gr.addColorStop(1, col + '00'); g.fillStyle = gr; g.globalAlpha = k; g.fillRect(0, 0, cv.width, cv.height);
      g.drawImage(img, cv.width / 2 - (img.width * sc) / 2, cv.height * 0.9 - img.height * sc + (1 - k) * 20, img.width * sc, img.height * sc); g.globalAlpha = 1;
    }
  }
  // Fin d'un niveau d'Aventure : réussite (récompense de première victoire, éclats ramassés) ou nouvel essai.
  function finishAdventure() {
    state = 'over';
    const id = lastOpts.adventure, W = Bt.get();
    $('hud').classList.remove('on'); $('skillBar').classList.remove('on'); $('touchRun').classList.remove('on'); C.release(); C.visible(false); UI.bossBar(null);
    $('advGoal').hidden = true; $('dlg').classList.remove('on'); advDlg = null; E.music.hot = false; E.music.boss = false;
    save.coins += W.coins;
    if (victory) {
      const reward = AV.complete(save, id);
      if (reward) P.reward(reward, 'aventure:' + id, 'Aventure : ' + AV.LEVELS[id].name);
      heroUnlock();
      P.persist(); RENDER.adventure(); show('adventure');
      UI.toast(`${AV.LEVELS[id].name} : réussi !`, '✓'); if (reward) openReveals();
    } else { P.persist(); RENDER.adventure(); show('adventure'); UI.toast('Mission échouée : réessaie, tes éclats sont gardés', '↻'); }
  }
  $('advBtn').onclick = () => go('adventure');
  // Personnage spécial : débloqué une fois le Fork battu (aussi pour une Aventure finie avant cette version), une seule fois.
  function heroUnlock() {
    const id = AV.HERO; if (save.chars.includes(id) || !D.reqMet(save, { adventure: 'fork' })) return;
    if (P.reward({ char: id }, 'aventure:heros', 'Aventure terminée')) UI.toast(`Nouveau personnage : ${D.byId(D.CHARACTERS, id).name} ! Choisis-le dans PERSONNAGES.`, '★');
  }
  heroUnlock();

  // ───────────── Reliques ─────────────
  let relicMode = 'battle', relicFilter = 'all', relicPick = null, relicFrom = 'hub';
  function openRelics(from, id) { relicFrom = from; relicPick = id || null; relicMode = from === 'prep' ? prepMode : relicMode; E.sfx('click'); RENDER.relics(); show('relics'); $('relics').scrollTop = 0; }
  const relicCtx = () => ({ mode: relicMode, charId: save.char, weaponId: save.weapon, loadout: save.loadout });
  function equipRelic(slot, id) {
    const r = save.relics.slice();
    if (id) { const other = r.indexOf(id); if (other >= 0) r[other] = r[slot] || null; }
    r[slot] = id; save.relics = r; P.persist(); E.sfx('power'); RENDER.relics();
  }
  function autoRelics(mode) {
    const best = Bd.best(save, { mode, charId: save.char, weaponId: save.weapon, loadout: save.loadout });
    if (!best.relics[0]) { UI.toast(save.items.length ? 'Aucune relique n’améliore ce mode' : 'Aucune relique pour l’instant', 'ℹ'); return false; }
    save.relics = best.relics; P.persist(); E.sfx('power'); UI.toast(`Équipement conseillé pour le ${mode === 'run' ? 'RUN' : 'BATTLE'}`, '✓'); return true;
  }
  const signed = (v, unit) => `${v > 0 ? '+' : ''}${v}${unit ? ' ' + unit : ''}`;
  RENDER.relics = function () {
    const slots = D.relicSlots(save), ctx = relicCtx(), ch = D.byId(D.CHARACTERS, save.char), w = D.byId(D.WEAPONS, save.weapon);
    const item = id => D.byId(D.ITEMS, id);
    $('relicCount').textContent = `${save.items.length}/${D.ITEMS.length}`;
    tabs($('relicModes'), [['battle', 'BATTLE MODE'], ['run', 'RUN MODE']], relicMode, m => { relicMode = m; RENDER.relics(); });
    $('relicContext').textContent = `Conseils calculés pour ${ch.name}` + (relicMode === 'battle' && ch.attack === 'ranged' ? ` · arme : ${w.name}` : '') + ` · Affinité : ${Bd.EFFECT_NAMES[D.STYLES[ch.id][1]]} +30 %`;
    const box = $('relicSlotsBox'); box.textContent = '';
    // 4.9 : 5 emplacements. Débloqués : relique ou « libre » ; le suivant : niveau requis ou achat ; les autres restent discrets.
    for (let i = 0; i < 5; i++) {
      const it = i < slots && item(save.relics[i]), lock = D.RELIC_SLOTS[i], b = el('button', 'relic-slot' + (it ? ' r-' + it.rarity : ' empty') + (i >= slots ? ' locked' : ''));
      if (it) { const info = Bd.info(save, it, ctx); b.append(E.iconEl('rpg:' + it.idx, 40), el('b', null, it.name), el('small', null, info.text)); b.onclick = () => { relicPick = it.id; RENDER.relics(); }; }
      else if (i < slots) b.append(el('b', null, `Emplacement ${i + 1} libre`), el('small', null, 'Touche une relique ci-dessous'));
      else if (i === slots) {
        const price = D.priceOf(save, 'relicslot');
        b.append(el('b', null, `🔒 Emplacement ${i + 1}`), el('small', null, `Niveau ${lock.level} · ou maintenant : ${fmt(price)} ◆`));
        b.onclick = () => confirmBox(`Débloquer l’emplacement ${i + 1} ?`, `${fmt(price)} éclats (tu en as ${fmt(save.coins)}). Il reste débloqué pour toujours.`, null, () => {
          const r = D.buy(save, 'relicslot');
          if (!r.ok) { refuse(b); UI.toast(r.reason, '✕'); return; }
          P.persist(); E.sfx('power'); UI.toast(`Emplacement ${i + 1} débloqué`, '✓'); RENDER.relics();
        });
      } else b.append(el('b', null, `🔒 Emplacement ${i + 1}`), el('small', null, `Niveau ${lock.level}`));
      box.append(b);
    }
    const totals = $('relicTotals'); totals.textContent = '';
    totals.append(el('h4', null, 'Total avec cet équipement'));
    const grid = el('div', 'stat-lines');
    for (const [key, name, value, unit] of Bd.stats(save, save.relics, ctx)) if (value || key === 'hp') grid.append(el('span', null, name), el('b', null, key === 'hp' ? String(value) : signed(value, unit)));
    totals.append(grid);
    const active = D.mods(save, save.char, save.relics, save.weapon).synergies;
    totals.append(el('p', 'adv-syn', active.length ? `Synergies actives : ${active.map(id => { const s = D.RELIC_SYNERGIES.concat(D.WEAPON_SYNERGIES).find(x => x.id === id); return `${s.name} (${s.text})`; }).join(' · ')}` : 'Aucune synergie active'));
    if (ch.attack === 'ranged') for (const mine of D.WEAPON_SYNERGIES.filter(x => x.char === ch.id && !active.includes(x.id))) totals.append(el('p', 'hint', `Synergie d’arme possible : ${mine.name} avec ${mine.weapons.map(i => D.byId(D.WEAPONS, i).name).join(' / ')}`));
    renderRelicDetail(slots, ctx);
    tabs($('relicFilters'), [['all', 'TOUTES']].concat(Object.entries(Bd.EFFECT_NAMES).map(([k, v]) => [k, v.toUpperCase()])), relicFilter, f => { relicFilter = f; RENDER.relics(); });
    const advised = Bd.best(save, ctx).relics, list = $('relicList'); list.textContent = '';
    const owned = D.ITEMS.filter(i => save.items.includes(i.id) && (relicFilter === 'all' || i.eff === relicFilter))
      .map(i => [i, Bd.score(save, [i.id], ctx)]).sort((a, b) => b[1] - a[1] || D.RARITY[b[0].rarity].order - D.RARITY[a[0].rarity].order);
    for (const [it] of owned) {
      const info = Bd.info(save, it, ctx), on = save.relics.indexOf(it.id), row = el('button', 'relic-row r-' + it.rarity + (relicPick === it.id ? ' picked' : ''));
      // 4.9 : grille compacte (icône, nom, effet, un seul repère) ; le détail complet s'ouvre au toucher.
      const body = el('span', 'relic-body'); body.append(el('b', null, it.name), el('small', null, info.text));
      const marks = el('span', 'relic-marks');
      if (on >= 0 && on < slots) marks.append(el('em', 'on', `ÉQUIPÉE · ${on + 1}`));
      else if (advised.includes(it.id)) marks.append(el('em', 'adv', '★ CONSEILLÉE'));
      else { const g = Bd.swapGain(save, it.id, ctx); if (g.gain > 0.5) marks.append(el('em', 'up', '▲ MIEUX')); }
      row.append(E.iconEl('rpg:' + it.idx, 36), body, marks);
      row.onclick = () => { E.sfx('click'); relicPick = it.id; RENDER.relics(); $('relicDetail').scrollIntoView({ block: 'nearest' }); };
      list.append(row);
    }
    if (!owned.length) list.append(el('p', 'hint', save.items.length ? 'Aucune relique de ce type.' : 'Bats des boss ou ouvre des capsules pour obtenir ta première relique.'));
  };
  function renderRelicDetail(slots, ctx) {
    const box = $('relicDetail'), it = relicPick && save.items.includes(relicPick) && D.byId(D.ITEMS, relicPick);
    box.hidden = !it; box.textContent = ''; if (!it) return;
    const info = Bd.info(save, it, ctx), head = el('div', 'rd-head'), title = el('div');
    title.append(el('b', null, it.name), el('span', 'rlabel r-' + it.rarity, RNAME(it.rarity)), el('p', null, info.text + (info.boosted ? ' (affinité comprise)' : '')));
    head.append(E.iconEl('rpg:' + it.idx, 56), title); box.append(head);
    const rk = Bd.rank(it), unit = it.eff === 'hp' ? ' PV' : ' %';
    box.append(el('p', 'hint', `Rang ${rk.place} sur ${rk.of} reliques ${Bd.EFFECT_NAMES[it.eff]} · selon la rareté : ${rk.vals.join(' / ')}${unit}`));
    const lines = (cls, mark, arr) => { const ul = el('ul', cls); for (const v of arr) { const li = el('li'); li.append(el('i', null, mark), el('span', null, v)); ul.append(li); } return ul; };
    box.append(el('h4', null, 'Avantages'), lines('pros', '✓', info.pros), el('h4', null, 'Limites'), lines('cons', '✕', info.cons));
    const syn = el('ul', 'syn');
    for (const s of info.synergies) { const have = D.ITEMS.some(x => x.id !== it.id && x.eff === s.with && save.items.includes(x.id)); syn.append(el('li', null, `${s.name} : avec une relique ${Bd.EFFECT_NAMES[s.with]} · ${s.text}${have ? '' : ' · à trouver'}`)); }
    if (info.synergies.length) box.append(el('h4', null, 'Synergies possibles'), syn);
    const on = save.relics.indexOf(it.id), actions = el('div', 'row');
    for (let i = 0; i < slots; i++) {
      if (on === i) continue;
      const to = save.relics.slice(); const other = to.indexOf(it.id); if (other >= 0) to[other] = to[i] || null; to[i] = it.id;
      const diff = Bd.compare(save, save.relics, to, ctx), cmp = el('div', 'rd-compare'), old = D.byId(D.ITEMS, save.relics[i]);
      cmp.append(el('h4', null, old ? `En remplaçant ${old.name}` : `Dans l’emplacement ${i + 1}`));
      const table = el('div', 'stat-lines');
      for (const d2 of diff) table.append(el('span', null, d2.name), el('b', d2.better ? 'up' : 'down', `${d2.from} → ${d2.to}${d2.unit ? ' ' + d2.unit : ''}`));
      cmp.append(diff.length ? table : el('p', 'hint', 'Aucune différence de statistiques.'));
      const sd = Bd.synergyDiff(save, save.relics, to, ctx);
      for (const id of sd.gained) cmp.append(el('p', 'syn-up', `Active la synergie ${synName(id)}`));
      for (const id of sd.lost) cmp.append(el('p', 'syn-down', `Perd la synergie ${synName(id)}`));
      box.append(cmp);
      const b = el('button', 'btn primary', `ÉQUIPER (EMPLACEMENT ${i + 1})`); b.onclick = () => equipRelic(i, it.id); actions.append(b);
    }
    if (on >= 0) { const b = el('button', 'btn', 'RETIRER'); b.onclick = () => equipRelic(on, null); actions.append(b); }
    box.append(actions);
  }

  // ───────────── Boucle principale ─────────────
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const rawMs = Math.min(1000, Math.max(0, now - last));
    const rdt = Math.min(0.05, rawMs / 1000); last = now;
    E.clock += rdt; E.noteFrame(rdt);
    E.stepPalette(rdt); stepBanner(rdt);
    if (coop.playing) { const me = Bt.player(), wait = !!(me && me.dead && state === 'play'); if ($('coopWait').hidden === wait) $('coopWait').hidden = !wait; }
    else if (!$('coopWait').hidden) $('coopWait').hidden = true;
    if (E.shakeT > 0) E.shakeT -= rdt;
    if (E.flash > 0) E.flash = Math.max(0, E.flash - rdt * 2.2);
    if (state === 'dying') { deathT += rdt; timeScale = Math.min(1, timeScale + rdt * 0.8); if (deathT >= 1.1) finish(); }
    if (state === 'resume') {
      countT -= rdt;
      const n = Math.ceil(countT / 0.5), c = $('count');
      if (countT <= 0) { state = 'play'; c.className = ''; c.textContent = ''; }
      else if (n !== lastCount) { lastCount = n; c.textContent = n; c.className = ''; void c.offsetWidth; c.className = 'pop'; E.sfx('click'); }
    }
    const active = state === 'play' || state === 'dying' || state === 'over' || state === 'menu';
    if (active) {
      const dt = rdt * (state === 'dying' ? timeScale : 1), n = Math.max(1, Math.ceil(dt * 120)); // sous-pas à 120 Hz : pas d'obstacle traversé à haute vitesse
      const M = mode === 'battle' ? Bt : Run;
      for (let i = 0; i < n; i++) M.update(dt / n);
    }
    if (state === 'play' && mode === 'battle' && !Bt.mirror && Bt.needsBoost()) showBoosts();
    if (coop.bonus) bonusWatch(); // coop : l'hôte choisit le bonus de l'équipe
    if (lastOpts && lastOpts.coop) coopTick(rdt);
    if (state === 'play' && tutoStep >= 0) stepTutorial();
    if (state === 'play' && E.watchFrame(rdt)) UI.toast('Rendu allégé pour rester fluide', '⚡');
    if (mode && state !== 'menu' && state !== 'over' && state !== 'preview') { if (hintT > 0 && state === 'play') hintT -= rdt; updHUD(); }
    if (overAnim) {
      overAnim.t += rdt;
      const k = Math.min(1, overAnim.t / 0.9);
      $('resScore').textContent = fmt(Math.round(overAnim.to * (1 - Math.pow(1 - k, 3))));
      if (k >= 1) overAnim = null;
    }
    if (Math.floor(E.clock / 2) !== Math.floor((E.clock - rdt) / 2)) P.flush();
    if (state === 'menu' && screen === 'hub' && Math.floor(E.clock * 10) !== Math.floor((E.clock - rdt) * 10)) drawAvatar();
    // La clé change avec l'état et la taille : un redimensionnement pendant la pause redessine bien l'image.
    const key = `${state}|${screen}|${E.cvs.width}x${E.cvs.height}`;
    if (D.shouldDraw({ state, screen, key, lastKey: drawnKey, flash: E.flash, shake: E.shakeT, frame: ++frameNo })) { drawnKey = key; (mode === 'battle' ? Bt : Run).render(E.ctx); }
    meter(rawMs);
  }
  let drawnKey = '', frameNo = 0, samples = [], sampleT = 0, lastStats = null;
  function meter(ms) {
    if (!save.opts.perf) { if (!$('perf').hidden) $('perf').hidden = true; return; }
    if (state !== 'play') return; // seules les images jouées comptent
    samples.push(ms); sampleT += ms;
    if (sampleT < 1000) return;
    lastStats = D.frameStats(samples); samples = []; sampleT = 0;
    $('perf').hidden = false; $('perf').textContent = `${lastStats.fps} i/s · 95 % < ${lastStats.p95} ms · ${lastStats.slow} % lentes`;
  }
  function drawAvatar() { // photo de profil : un personnage existant, dessiné par le jeu
    const g = $('avatar').getContext('2d'), a = save.profile.avatar; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 120, 120);
    g.setTransform(1.7, 0, 0, 1.7, 0, 0); E.drawChar(g, a, 35, 64, { st: 'idle', t: E.clock, runT: 0, ant: 0.35, facing: 1, blink: Math.sin(E.clock * 1.3) > 0.97 }, E.palette(a, save.skinByChar[a] || 'default', E.clock));
  }

  // ───────────── Application installée (PWA, app Mac) et transfert de sauvegarde ─────────────
  const UA = navigator.userAgent, IS_MAC_APP = /LumaRushMac/.test(UA);
  const IS_IOS = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
  const standalone = () => matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true;
  let installEvt = null;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (screen === 'settings') RENDER.settings(); });
  addEventListener('appinstalled', () => { installEvt = null; UI.toast('Luma Rush est installé', '✓'); });
  if (standalone() && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); // évite l'effacement automatique des sauvegardes
  function renderInstall() {
    $('installHelp').innerHTML = IS_MAC_APP ? 'Tu joues dans l’application Mac Luma Rush ✓'
      : standalone() ? 'Luma Rush est installé : plein écran et jeu hors ligne ✓'
      : IS_IOS ? 'Sur iPhone : ouvre le jeu dans <b>Safari</b>, touche <b>Partager</b> puis <b>« Sur l’écran d’accueil »</b>.'
      : installEvt ? 'Installe Luma Rush comme une application : icône, plein écran et jeu hors ligne.'
      : /Safari/.test(UA) && !/Chrome|Chromium|Edg/.test(UA) ? 'Sur Mac avec Safari : menu <b>Fichier → Ajouter au Dock</b>.'
      : 'Dans Chrome ou Edge : icône d’installation dans la barre d’adresse, ou menu ⋮ → <b>Installer Luma Rush</b>.';
    $('installBtn').hidden = !installEvt;
    $('fsBtn').hidden = !(document.fullscreenEnabled && !standalone() && !IS_MAC_APP);
  }
  $('installBtn').onclick = async () => { if (!installEvt) return; installEvt.prompt(); try { await installEvt.userChoice; } catch (e) { /* choix annulé */ } installEvt = null; renderInstall(); };
  $('fsBtn').onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => UI.toast('Plein écran refusé par le navigateur', '✕')); };
  function xfer(mode) {
    $('xferBox').hidden = false; $('exportRow').hidden = mode !== 'export'; $('importRow').hidden = mode !== 'import';
    const t = $('saveCode'); t.readOnly = mode === 'export'; t.value = mode === 'export' ? D.encodeSave(save) : '';
    if (mode === 'export') LR.Transfer.pack(save).then(code => { t.value = code; }, () => {}); // code court dès qu'il est prêt
    t.placeholder = mode === 'import' ? 'Colle ici le code de sauvegarde, ou choisis un fichier' : '';
    E.sfx('click');
  }
  // « Envoyer » : le menu de partage du téléphone quand il existe (message, AirDrop, e-mail…), sinon un fichier enregistré.
  const saveFile = type => new File([D.exportJson(save)], LR.Transfer.fileName(save), { type });
  function download() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([D.exportJson(save)], { type: 'application/json' }));
    a.download = LR.Transfer.fileName(save);
    document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    status(`Fichier « ${a.download} » préparé : retrouve-le dans tes téléchargements, envoie-le au nouvel appareil, puis touche « Récupérer une sauvegarde » là-bas.`);
  }
  $('exportBtn').onclick = async () => {
    xfer('export'); status('');
    let file = null;
    try { file = ['application/json', 'text/plain'].map(saveFile).find(f => navigator.canShare && navigator.canShare({ files: [f] })) || null; } catch (e) { /* partage de fichiers indisponible */ }
    if (!file) { download(); return; }
    try { await navigator.share({ files: [file], title: 'Sauvegarde Luma Rush' }); status('Fichier partagé. Sur le nouvel appareil, touche « Récupérer une sauvegarde » et choisis ce fichier.'); }
    catch (e) { if (!e || e.name !== 'AbortError') download(); }
  };
  $('importBtn').onclick = () => { xfer('import'); status('Choisis le fichier reçu. Tu peux aussi coller un code ci-dessous.'); $('importFile').click(); };
  $('copyCode').onclick = () => {
    const t = $('saveCode'), ok = () => UI.toast('Code copié', '✓');
    const fallback = () => { t.select(); try { if (document.execCommand('copy')) ok(); else throw 0; } catch (e) { UI.toast('Sélectionne le code et copie-le', 'ℹ'); } };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t.value).then(ok, fallback); else fallback();
  };
  $('dlCode').onclick = download;
  $('pickFile').onclick = () => $('importFile').click();
  $('importFile').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; const r = new FileReader(); r.onload = () => doImport(String(r.result)); r.readAsText(f); };
  $('loadCode').onclick = () => doImport($('saveCode').value);
  // En un geste : le code court est copié (et affiché, au cas où la copie serait refusée).
  $('copySaveBtn').onclick = async () => {
    xfer('export'); status('');
    const code = await LR.Transfer.pack(save).catch(() => D.encodeSave(save)); $('saveCode').value = code;
    const ok = () => { UI.toast('Code de sauvegarde copié', '✓'); status(`Code copié (${code.length} caractères). Colle-le dans tes notes, ou sur l’autre appareil avec « Restaurer avec un code ».`); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(ok, () => $('copyCode').onclick()); else $('copyCode').onclick();
  };
  $('pasteSaveBtn').onclick = async () => {
    xfer('import'); status('Colle ton code dans la zone ci-dessous, puis touche « Charger ce code ».');
    try { const t = navigator.clipboard && navigator.clipboard.readText ? await navigator.clipboard.readText() : ''; if (t && t.trim().length > 20) $('saveCode').value = t.trim(); } catch (e) { /* lecture du presse-papiers refusée : collage manuel */ }
    $('saveCode').focus();
  };
  const TR = LR.Transfer;
  const status = (text, bad) => { const p = $('xferStatus'); p.textContent = text; p.hidden = !text; p.classList.toggle('error', !!bad); };
  function renderUndo() { $('undoImportBtn').hidden = !P.backup(); }
  // Tableau « cet appareil / sauvegarde reçue » : seules les lignes qui diffèrent, plus le niveau.
  function compareTable(cmp, left, right) {
    const table = el('table', 'cmp'), row = (cells, cls) => { const tr = el('tr', cls || ''); cells.forEach((c, i) => tr.append(el(i ? 'td' : 'th', null, c))); table.append(tr); };
    row(['', left, right], 'head');
    for (const r of cmp.rows) if (r.here !== r.there || r.lost || r.gained || r.label === 'Niveau') row([r.label, fmt(r.here), fmt(r.there) + (r.missing && r.there >= r.here ? ' *' : '')], r.lost ? 'lost' : r.gained ? 'gained' : '');
    $('cfExtra').append(table); $('cfExtra').hidden = false;
    if (cmp.rows.some(r => r.missing && r.there >= r.here)) $('cfExtra').append(el('p', 'hint', '* Même nombre ou davantage, mais certains éléments de cet appareil manquent.'));
  }
  const VERDICT = {
    identique: 'Les deux sauvegardes ont la même progression.',
    avance: 'La sauvegarde reçue est plus avancée : rien de ta progression n’est perdu.',
    recul: 'ATTENTION : la sauvegarde reçue est MOINS avancée que celle de cet appareil.',
    conflit: 'CONFLIT : chaque sauvegarde contient une progression que l’autre n’a pas. Elles ne sont pas fusionnées : choisis celle à garder.',
  };
  function afterTransfer(done, text) {
    if (!done.ok) { E.sfx('nope'); UI.toast(done.error, '✕'); status(done.error, true); return; }
    applyOpts(); E.setTheme(save.theme); $('xferBox').hidden = true; E.sfx('power'); UI.toast(text, '✓'); toMenu();
  }
  async function doImport(text) {
    let got;
    try { got = TR.read(await TR.unpack(text)); } catch (err) { E.sfx('nope'); const m = err.message || 'Code invalide'; UI.toast(m, '✕'); status(m, true); return; }
    const cmp = TR.compare(save, got.save), risky = cmp.verdict === 'recul' || cmp.verdict === 'conflit';
    const paused = !!(save.resume && !save.resume.dead);
    confirmBox(risky ? 'Vérifie avant de remplacer' : 'Récupérer cette sauvegarde ?', VERDICT[cmp.verdict], risky ? 'REMPLACER' : null, async () => {
      afterTransfer(P.replace(got.save), 'Sauvegarde récupérée et vérifiée');
    });
    compareTable(cmp, 'Cet appareil', 'Reçue');
    // Une phrase par ligne : chacune est traduite, et le joueur sait exactement ce qui va se passer.
    for (const text of ['Une copie de ta progression actuelle est gardée sur cet appareil.', paused && 'La partie en pause sur cet appareil sera mise de côté ; « Annuler le dernier transfert » la rend.', risky && 'Pour remplacer quand même, tape REMPLACER.']) if (text) $('cfExtra').append(el('p', 'hint', text));
  }
  $('undoImportBtn').onclick = () => {
    const old = P.backup(); if (!old) return;
    confirmBox('Annuler le dernier transfert ?', 'La progression d’avant le transfert sera remise. La progression actuelle sera copiée à son tour : tu pourras revenir en arrière.', null, () => afterTransfer(P.undoImport(), 'Progression d’avant le transfert remise'));
    compareTable(TR.compare(save, old), 'Actuelle', 'Avant transfert');
  };

  Object.assign(UI, { charCanvas, confirm: confirmBox, go, state: () => state, useSkill, playBattle: () => startGame('battle'), RENDER });

  // ───────────── Démarrage ─────────────
  const t0 = performance.now();
  const hideSplash = () => setTimeout(() => $('splash').classList.add('gone'), Math.max(0, 700 - (performance.now() - t0)));
  setTimeout(hideSplash, 8000); // filet de sécurité si une image tarde
  E.loadAssets(() => { if (E.assetErrors.length) UI.toast('Images manquantes : dessin de secours utilisé', '⚠'); if (state === 'menu' && RENDER[screen]) RENDER[screen](); hideSplash(); },
    k => { $('spFill').style.width = Math.round(k * 100) + '%'; });
  applyOpts();
  E.resize();
  E.setTheme(save.theme);
  Run.start(true);
  for (const w of P.warnings) UI.toast(w, 'ℹ');
  RENDER.hub(); show('hub');
  boot();
  requestAnimationFrame(frame);
})(window.LR = window.LR || {});
