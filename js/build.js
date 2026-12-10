/* Luma Rush — analyse du build : recommandations de vague, évaluation et comparaison des reliques.
   Logique pure et déterministe : aucun tirage au sort. Les gains sont calculés avec les règles du jeu (js/data.js). */
'use strict';
(function (root) {
  const D = typeof module !== 'undefined' && module.exports ? require('./data.js') : root.LR.D;
  const B = {};
  const pct = v => Math.round(v * 100);

  // ───────────── Mesures du build ─────────────
  // state : { charId, mods, boost, weapon, skills: [ids], hp, maxHp, baseHp, wave }
  B.isMelee = s => s.mods.ch.attack === 'melee';
  // Dégâts par seconde sur UNE cible (coups critiques en moyenne).
  B.dps = s => {
    const m = s.mods, b = s.boost, base = B.isMelee(s)
      ? (26 * m.melee * (m.ch.perk.id === 'blade' ? 1.2 : 1)) / 0.34 // le combo de Kael ajoute un 3e coup renforcé
      : (s.weapon.dmg * (s.weapon.pellets || 1) * (m.weaponDmg || 1) * (s.weapon.boomer ? 2 : 1) * (s.weapon.focus ? 1.75 : 1) * (s.weapon.charge ? 4.5 : 1))
        / (s.weapon.rate + (s.weapon.charge || 0)); // prisme : renfort moyen sur une cible tenue ; charge : tir complet
    return base * m.dmg * b.dmg * b.rate * (m.rate || 1) * (1 + b.crit);
  };
  // Capacité contre les groupes : 1 = une seule cible à la fois.
  B.crowd = s => {
    if (B.isMelee(s)) return 1.8;
    const w = s.weapon, m = s.mods;
    let k = 1;
    if (w.pierce || w.charge) k = Math.max(k, 2); // la charge complète traverse tout
    if (w.quake) k = Math.max(k, 2.3); // traverse et immobilise, sans les volants
    if (w.splash) k = Math.max(k, 1.8 + 0.4 * (m.splashK || 1));
    if (w.chain) k = Math.max(k, 1 + 0.6 * (w.chain + (m.chainBonus || 0)));
    if (w.pellets) k = Math.max(k, 1.5);
    if (w.boomer) k = Math.max(k, 2.2);
    return k;
  };
  // Ce qui attend le joueur à la vague suivante.
  B.threat = wave => {
    const next = wave + 1, LR = root.LR, world = LR && LR.Worlds ? LR.Worlds.forWave(next) : null;
    const has = type => (world ? false : next >= D.ENEMIES[type].from);
    return { wave: next, boss: next % 5 === 0, mini: world ? !!(world.minis || {})[next] : !!D.miniBossFor(next), turret: has('turret'), golem: has('golem'),
      flyers: world ? world.enemies.some(k => D.ENEMIES[k].fly && next >= D.ENEMIES[k].from) : next >= D.ENEMIES.drone.from,
      harder: D.damageBonus(next) > D.damageBonus(wave), bonus: D.damageBonus(next), count: next % 5 === 0 ? 1 : D.waveList(next, D.mulberry(next), world ? world.enemies : null).length };
  };
  // Forces et faiblesses lisibles.
  B.diagnose = s => {
    const strong = [], weak = [], dps = B.dps(s), crowd = B.crowd(s), t = B.threat(s.wave), need = 55 * D.enemyScale(t.wave);
    if (dps >= need * 1.15) strong.push('Gros dégâts'); else if (dps < need * 0.7) weak.push('Dégâts faibles pour cette vague');
    if (crowd >= 1.8) strong.push('Efficace contre les groupes'); else weak.push('Peu efficace contre les groupes');
    const hits = s.hp / (1 + t.bonus);
    if (s.maxHp >= 7) strong.push('Solide'); if (hits <= 2) weak.push('Santé critique'); else if (s.maxHp <= 4) weak.push('Peu de points de vie');
    if (B.isMelee(s)) weak.push('Les ennemis volants demandent de sauter');
    if (s.skills.includes('second')) strong.push('Seconde chance disponible');
    return { strong, weak, dps: Math.round(dps) };
  };

  const clone = s => Object.assign({}, s, { boost: Object.assign({}, s.boost) });
  // Évalue un bonus : gain réel mesuré sur le build, puis poids selon la situation.
  B.evaluate = (s, id) => {
    if (D.boostMaxed(id, s)) return { id, score: -1, gain: 'Plafond atteint', reason: 'Ce bonus n’apporterait plus rien.' };
    const after = D.applyBoost(id, clone(s)), t = B.threat(s.wave), crowd = B.crowd(s), dmgGain = B.dps(after) / B.dps(s) - 1;
    const missing = s.maxHp - s.hp, danger = s.hp / s.maxHp; // 1 = pleine santé
    const weakDps = B.dps(s) < 55 * D.enemyScale(t.wave);
    let score = 0, gain = '', reason = '';
    if (id === 'power' || id === 'rate' || id === 'crit') {
      score = pct(dmgGain) * (weakDps ? 1.35 : 1) * (t.boss && crowd < 1.8 ? 1.15 : 1);
      // La cadence multiplie aussi les effets d'arme (rebonds, explosions, givre).
      if (id === 'rate' && !B.isMelee(s) && (s.weapon.chain || s.weapon.slow || s.weapon.splash)) { score *= 1.2; reason = 'Ton arme profite de chaque tir supplémentaire.'; }
      if (id === 'power' && !B.isMelee(s) && (s.weapon.pierce || s.weapon.boomer)) { score *= 1.1; reason = 'Chaque tir touche plusieurs cibles : la puissance paie double.'; }
      gain = `+${pct(dmgGain)} % de dégâts par seconde`;
      if (!reason) reason = weakDps ? 'Tes dégâts sont justes face à la résistance des ennemis.' : t.boss ? 'Un boss arrive : les dégâts raccourcissent le combat.' : 'Renforce tes attaques.';
    } else if (id === 'heal') {
      const share = missing / s.maxHp;
      score = pct(share) * (danger <= 0.4 ? 1.5 : 0.8) * (t.boss ? 1.2 : 1);
      gain = missing ? `+${missing} PV` : 'Aucun PV à rendre';
      reason = missing === 0 ? 'Tu es en pleine santé.' : danger <= 0.4 ? 'Ta santé est critique.' : 'Récupère les PV perdus.';
    } else if (id === 'vital') {
      const room = after.maxHp > s.maxHp;
      score = (room ? 100 / s.maxHp : 30 / s.maxHp) * (t.bonus > 0 ? 1.4 : 1) * (s.maxHp <= 4 ? 1.4 : 1) + (missing ? 6 : 0);
      gain = room ? '+1 PV maximum et soin de 1' : 'Soin de 1 PV';
      reason = t.bonus > 0 ? 'Les ennemis frappent plus fort : chaque PV compte.' : s.maxHp <= 4 ? 'Ton personnage est fragile.' : 'Améliore ta survie durablement.';
    } else if (id === 'swift') {
      score = (B.isMelee(s) ? 16 : 8) + (t.golem ? 3 : 0) + (t.boss ? 3 : 0);
      gain = `+${pct(after.boost.speed - s.boost.speed)} % de vitesse`;
      reason = B.isMelee(s) ? 'En mêlée, tu dois atteindre vite tes cibles.' : 'Aide à esquiver les charges et les rayons.';
    } else if (id === 'focus') {
      const active = s.skills.filter(k => k !== 'second').length;
      score = active * 7;
      gain = `−${pct(1 - after.boost.cd / s.boost.cd)} % de recharge`;
      reason = active ? 'Tes compétences reviendront plus vite.' : 'Aucune compétence active équipée : inutile pour toi.';
    } else if (id === 'leech') {
      const healed = (t.count * Math.min(2, crowd)) / 20;
      score = Math.min(30, pct(healed / s.maxHp)) + (crowd >= 1.8 ? 6 : 0) + (s.wave >= 8 ? 4 : 0);
      gain = '+1 PV tous les 20 ennemis';
      reason = crowd >= 1.8 ? 'Tu élimines des groupes : les PV reviendront souvent.' : 'Utile surtout sur une longue partie.';
    } else if (id === 'greed') {
      score = danger >= 0.8 && !weakDps ? 9 : 2;
      gain = 'Éclats +25 %';
      reason = danger >= 0.8 && !weakDps ? 'Ton build tient bien : profite-en pour gagner plus.' : 'Aucun effet sur le combat.';
    }
    return { id, score: Math.round(score * 10) / 10, gain, reason };
  };
  // ───────────── Journal de la partie : uniquement des mesures prises en jeu ─────────────
  const blank = () => ({ taken: {}, lost: 0, hits: 0, dealt: 0, fightT: 0, moveT: 0, dashes: 0, kills: 0, killT: 0 });
  B.newLog = () => ({ cur: blank(), waves: [] });
  B.logHurt = (log, n, key) => { const w = log.cur; w.lost += n; w.hits++; w.taken[key] = (w.taken[key] || 0) + n; };
  B.logDeal = (log, n) => { if (n > 0) log.cur.dealt += n; };
  B.logTick = (log, dt, fighting, moving) => { if (fighting) { log.cur.fightT += dt; if (moving) log.cur.moveT += dt; } };
  B.logDash = log => { log.cur.dashes++; };
  // Temps entre le premier coup reçu par un ennemi et sa mort : la vraie mesure de « dégâts suffisants ».
  B.logKill = (log, t) => { if (t >= 0) { log.cur.kills++; log.cur.killT += t; } };
  // Fin de vague : on garde les 3 dernières.
  B.logClose = (log, wave) => { log.waves.push(Object.assign(log.cur, { wave })); if (log.waves.length > 3) log.waves.shift(); log.cur = blank(); };
  // Ancienne reprise ou donnée abîmée : journal neuf plutôt qu'une erreur.
  B.logFrom = v => (v && v.cur && Array.isArray(v.waves) ? v : B.newLog());

  // Synergie active → bonus de vague qui la renforce.
  const SYN_BOOST = { arsenal: 'power', duelliste: 'power', colosse: 'vital', forteresse: 'vital', gardien: 'focus', tempo: 'rate' };
  const OFFENSE = ['power', 'rate', 'crit'], DEFENSE = ['vital', 'heal', 'leech'], SLOW_KILL = 2.5;
  // Lecture des vagues jouées. Le style n'est pas conclu sous 8 s de combat mesuré.
  B.read = (log, s) => {
    const out = { lines: [], offense: 1, defense: 1, mobility: 1, top: null, killT: null, style: null, syn: [] };
    if (!log || !log.waves.length) return out;
    const last = log.waves[log.waves.length - 1], sum = { taken: {}, lost: 0, dealt: 0, fightT: 0, moveT: 0, dashes: 0, kills: 0, killT: 0 };
    for (const w of log.waves) { for (const k in w.taken) sum.taken[k] = (sum.taken[k] || 0) + w.taken[k]; for (const k of ['lost', 'dealt', 'fightT', 'moveT', 'dashes', 'kills', 'killT']) sum[k] += w[k] || 0; }
    const top = Object.entries(sum.taken).sort((a, b) => b[1] - a[1])[0];
    if (top) out.top = { key: top[0], hp: top[1] };
    if (last.lost >= 2 || last.lost >= s.maxHp * 0.4) { out.defense = 1.35; out.lines.push({ k: 'hurt', lost: last.lost, top: out.top }); }
    else if (last.lost === 0 && last.fightT >= 8) { out.offense = 1.15; out.defense = 0.8; out.lines.push({ k: 'clean' }); }
    // Au moins 4 éliminations mesurées ; au-delà de 2,5 s sous les coups, les ennemis tombent trop lentement.
    if (sum.kills >= 4) {
      out.killT = Math.round(sum.killT / sum.kills * 10) / 10;
      if (out.killT > SLOW_KILL) { out.offense = Math.max(out.offense, 1.3); out.lines.push({ k: 'slow', killT: out.killT }); }
    }
    if (sum.fightT >= 8) {
      const move = sum.moveT / sum.fightT, perMin = sum.dashes / (sum.fightT / 60);
      out.style = move >= 0.6 || perMin >= 6 ? 'mobile' : move < 0.3 ? 'pose' : 'mixte';
      if (out.style === 'mobile' && s.boost.speed > 1) { out.mobility = 1.3; out.lines.push({ k: 'fast' }); }
      else if (out.style === 'pose' && out.defense > 1) { out.mobility = 1.25; out.lines.push({ k: 'still' }); }
    }
    out.syn = (s.mods.synergies || []).filter(id => SYN_BOOST[id]);
    return out;
  };
  // Classe les bonus proposés ; en cas d'égalité, l'ordre proposé est conservé. log : journal de la partie (facultatif).
  B.recommend = (s, offered, log) => {
    const r = log ? B.read(log, s) : null;
    return offered.map((b, i) => {
      const e = Object.assign(B.evaluate(s, b.id || b), { i });
      if (!r || e.score <= 0) return e;
      const k = OFFENSE.includes(e.id) ? r.offense : DEFENSE.includes(e.id) ? r.defense : e.id === 'swift' ? r.mobility : 1;
      const syn = r.syn.find(id => SYN_BOOST[id] === e.id);
      e.score = Math.round(e.score * k * (syn ? 1.15 : 1) * 10) / 10;
      // L'explication cite la mesure qui a fait monter ce bonus.
      if (k > 1 && DEFENSE.includes(e.id) && r.top) e.why = { k: 'hurt', top: r.top };
      else if (k > 1 && OFFENSE.includes(e.id) && r.lines.some(l => l.k === 'slow')) e.why = { k: 'slow', killT: r.killT };
      else if (k > 1 && e.id === 'swift') e.why = { k: r.style === 'mobile' ? 'fast' : 'still' };
      else if (syn) e.why = { k: 'syn', syn };
      return e;
    }).sort((a, b) => b.score - a.score || a.i - b.i);
  };

  // ───────────── Reliques ─────────────
  B.EFFECT_NAMES = { dmg: 'Dégâts', hp: 'Points de vie', speed: 'Vitesse', cd: 'Recharge', shield: 'Bouclier', coins: 'Éclats', xp: 'Expérience' };
  // Limites réelles de chaque type d'effet (aucune relique n'a de malus : on dit ce qu'elle n'apporte pas).
  const CONS = {
    dmg: ['Aucun gain de survie'],
    hp: ['Sans effet en RUN : un seul coup suffit à perdre', 'Aucun gain de dégâts'],
    speed: ['Sans effet en RUN : la vitesse de course est fixe', 'Aucun gain de dégâts'],
    cd: ['Sans compétence active équipée, elle ne sert à rien'],
    shield: ['Inutile sans la compétence Bouclier', 'Aucun gain de dégâts'],
    coins: ['Aucun effet au combat'],
    xp: ['Aucun effet au combat'],
  };
  const PROS = {
    dmg: ['Utile avec toutes les armes et en mêlée', 'Renforce aussi les tirs au boss en RUN'],
    hp: ['Permet d’encaisser plus de coups en Battle'],
    speed: ['Esquives et placement plus faciles en Battle'],
    cd: ['Toutes tes compétences reviennent plus vite, en RUN et en Battle'],
    shield: ['Bouclier plus long, en RUN et en Battle'],
    coins: ['Progression plus rapide en boutique, dans tous les modes'],
    xp: ['Niveaux et récompenses de palier plus vite'],
  };
  const ctxOf = (save, ctx) => Object.assign({ charId: save.char, weaponId: save.weapon, loadout: save.loadout, mode: 'battle' }, ctx || {});
  B.info = (save, item, ctx) => {
    const c = ctxOf(save, ctx), value = D.relicVal(item, c.charId), boosted = value !== item.val;
    return { value, boosted, text: D.EFFECT[item.eff].text(value), pros: PROS[item.eff], cons: CONS[item.eff],
      synergies: D.RELIC_SYNERGIES.filter(s => s.effs.includes(item.eff)).map(s => ({ id: s.id, name: s.name, text: s.text, with: s.effs[0] === item.eff ? s.effs[1] : s.effs[0] })) };
  };
  // Note d'un équipement pour un personnage, une arme, des compétences et un mode donnés.
  B.score = (save, relics, ctx) => {
    const c = ctxOf(save, ctx), m = D.mods(save, c.charId, relics, c.weaponId), none = D.mods(save, c.charId, [], c.weaponId);
    const run = c.mode === 'run', melee = m.ch.attack === 'melee';
    const active = (c.loadout || []).filter(k => k && k !== 'second').length, hasShield = (c.loadout || []).includes('shield');
    const up = (a, b) => (b ? a / b - 1 : 0);
    let s = 0;
    s += (run ? 35 : 110) * up(m.dmg * m.weaponDmg * (melee ? m.melee : 1) * m.rate, none.dmg * none.weaponDmg * (melee ? none.melee : 1) * none.rate);
    if (!run) s += (m.hp - none.hp) * (none.hp <= 4 ? 11 : 8) + (melee ? 80 : 50) * up(m.speed, none.speed);
    s += active * 25 * (1 - m.cdMult / none.cdMult);
    if (hasShield) s += 18 * up(m.shieldDur, none.shieldDur);
    s += 45 * (m.coins - none.coins) + 25 * (m.xp - none.xp);
    return Math.round(s * 100) / 100;
  };
  // Meilleur équipement possible : toutes les paires des reliques possédées (les synergies vont par deux),
  // puis, 4.9 jusqu'à 5 emplacements, la meilleure relique ajoutée une à une (2 parmi 72 reste instantané, 5 parmi 72 non).
  B.best = (save, ctx) => {
    const slots = D.relicSlots(save), owned = D.ITEMS.filter(i => save.items.includes(i.id)).map(i => i.id);
    let set = [], top = 0;
    const consider = s => { const v = B.score(save, s, ctx); if (v > top + 1e-9) { top = v; set = s; } };
    for (let i = 0; i < owned.length; i++) {
      consider([owned[i]]);
      if (slots > 1) for (let j = i + 1; j < owned.length; j++) consider([owned[i], owned[j]]);
    }
    while (set.length && set.length < slots) {
      const base = set; for (const id of owned) if (!base.includes(id)) consider(base.concat(id));
      if (set === base) break; // plus rien n'améliore
    }
    return { relics: [0, 1, 2, 3, 4].map(i => set[i] || null), score: top };
  };
  // Statistiques totales d'un équipement, pour l'affichage et la comparaison.
  B.stats = (save, relics, ctx) => {
    const c = ctxOf(save, ctx), m = D.mods(save, c.charId, relics, c.weaponId), melee = m.ch.attack === 'melee';
    return [
      ['dmg', 'Dégâts', pct(m.dmg * m.weaponDmg * (melee ? m.melee : 1) - 1), '%'],
      ['rate', 'Cadence', pct(m.rate - 1), '%'],
      ['hp', 'PV en Battle', m.hp, ''],
      ['speed', 'Vitesse en Battle', pct(m.speed - 1), '%'],
      ['cd', 'Recharge', -pct(1 - m.cdMult), '%'],
      ['shield', 'Durée du bouclier', pct(m.shieldDur - 1), '%'],
      ['coins', 'Éclats', pct(m.coins - 1), '%'],
      ['xp', 'Expérience', pct(m.xp - 1), '%'],
    ];
  };
  // Différences entre l'équipement actuel et un équipement proposé. better : le changement est favorable.
  B.compare = (save, from, to, ctx) => {
    const a = B.stats(save, from, ctx), b = B.stats(save, to, ctx);
    return b.map((row, i) => ({ key: row[0], name: row[1], from: a[i][2], to: row[2], unit: row[3], delta: row[2] - a[i][2], better: row[0] === 'cd' ? row[2] < a[i][2] : row[2] > a[i][2] })).filter(r => r.delta !== 0);
  };

  // Équipement obtenu en plaçant une relique dans un emplacement (elle quitte l'autre si besoin).
  B.placed = (relics, slot, id) => { const to = relics.slice(); const o = to.indexOf(id); if (o >= 0) to[o] = to[slot] || null; to[slot] = id; return to; };
  // Meilleur gain possible en équipant cette relique, par rapport à l'équipement actuel. gain 0 : déjà équipée ou équivalente.
  B.swapGain = (save, id, ctx) => {
    const slots = D.relicSlots(save), now = B.score(save, save.relics, ctx);
    if (save.relics.slice(0, slots).includes(id)) return { gain: 0, slot: -1, on: true };
    let best = { gain: -Infinity, slot: 0, on: false };
    for (let i = 0; i < slots; i++) { const g = B.score(save, B.placed(save.relics, i, id), ctx) - now; if (g > best.gain) best = { gain: Math.round(g * 100) / 100, slot: i, on: false }; }
    return best;
  };
  // Synergies gagnées ou perdues en passant d'un équipement à un autre.
  B.synergyDiff = (save, from, to, ctx) => {
    const c = ctxOf(save, ctx), a = D.mods(save, c.charId, from, c.weaponId).synergies, b = D.mods(save, c.charId, to, c.weaponId).synergies;
    return { gained: b.filter(x => !a.includes(x)), lost: a.filter(x => !b.includes(x)) };
  };
  // Place de la relique parmi celles du même effet (1 = la plus forte) et valeurs possibles par rareté.
  B.rank = it => {
    const same = D.ITEMS.filter(x => x.eff === it.eff), vals = D.EFFECT[it.eff].vals;
    return { place: 1 + same.filter(x => x.val > it.val).length, of: same.length, max: vals[vals.length - 1], vals };
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = B;
  else root.LR = Object.assign(root.LR || {}, { Build: B });
})(this);
