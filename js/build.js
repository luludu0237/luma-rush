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
      : (s.weapon.dmg * (s.weapon.pellets || 1) * (m.weaponDmg || 1) * (s.weapon.boomer ? 2 : 1)) / s.weapon.rate;
    return base * m.dmg * b.dmg * b.rate * (m.rate || 1) * (1 + b.crit);
  };
  // Capacité contre les groupes : 1 = une seule cible à la fois.
  B.crowd = s => {
    if (B.isMelee(s)) return 1.8;
    const w = s.weapon, m = s.mods;
    let k = 1;
    if (w.pierce) k = Math.max(k, 2);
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
  // Classe les bonus proposés ; en cas d'égalité, l'ordre proposé est conservé.
  B.recommend = (s, offered) => offered.map((b, i) => Object.assign(B.evaluate(s, b.id || b), { i })).sort((a, b) => b.score - a.score || a.i - b.i);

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
  // Meilleur équipement possible : toutes les combinaisons des reliques possédées (au plus 2 emplacements).
  B.best = (save, ctx) => {
    const slots = D.relicSlots(save), owned = D.ITEMS.filter(i => save.items.includes(i.id)).map(i => i.id);
    let best = [null, null], top = 0;
    const consider = set => { const v = B.score(save, set, ctx); if (v > top + 1e-9) { top = v; best = [set[0] || null, set[1] || null]; } };
    for (let i = 0; i < owned.length; i++) {
      consider([owned[i]]);
      if (slots > 1) for (let j = i + 1; j < owned.length; j++) consider([owned[i], owned[j]]);
    }
    return { relics: best, score: top };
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

  if (typeof module !== 'undefined' && module.exports) module.exports = B;
  else root.LR = Object.assign(root.LR || {}, { Build: B });
})(this);
