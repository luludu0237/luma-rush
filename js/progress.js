/* Luma Rush — progression partagée par les deux modes : sauvegarde, statistiques, missions, défis, récompenses. */
'use strict';
(function (LR) {
  const D = LR.D, P = (LR.P = {});
  // 4.9 : la version de test ADMIN (générée par tools/admin.js, jamais publiée comme jeu) a ses propres clés : elle ne lit ni n'écrit la sauvegarde du joueur.
  const NS = typeof window !== 'undefined' && window.LR_ADMIN === true ? 'luma-rush-admin' : 'luma-rush';
  const KEY = NS + '-v2', BACKUP = NS + '-v2-backup', OLD = NS + '-v1';
  const BEFORE = NS + '-v2-avant-' + D.VERSION, CORRUPT = NS + '-v2-corrompu', OWNER = NS + '-v2-onglet';
  P.warnings = [];
  const raw = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const keep = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* copie facultative */ } };
  const parse = v => { try { const o = v ? JSON.parse(v) : null; return o && typeof o === 'object' && !Array.isArray(o) ? o : v ? undefined : null; } catch (e) { return undefined; } };
  const read = k => parse(raw(k));

  // Chargement : v2 → copie de secours → copie d'avant mise à jour → migration v1 → partie neuve.
  // Ne réinitialise jamais une progression existante, et n'écrase jamais des données illisibles sans les garder.
  function load() {
    const text = raw(KEY), cur = parse(text);
    if (cur) {
      // Copie intacte avant la première migration vers cette version ; elle n'est jamais réécrite ensuite.
      if (cur.appVersion !== D.VERSION && raw(BEFORE) === null) keep(BEFORE, text);
      return D.sanitize(cur);
    }
    if (cur === undefined) { if (raw(CORRUPT) === null) keep(CORRUPT, text); P.warnings.push('Sauvegarde illisible : tentative de restauration.'); }
    for (const [k, msg] of [[BACKUP, 'Progression restaurée depuis la copie de secours.'], [BEFORE, 'Progression restaurée depuis la copie d’avant la mise à jour.']]) {
      const o = read(k);
      if (o) { P.warnings.push(msg); return D.sanitize(o); }
    }
    const v1 = read(OLD);
    if (v1) { P.warnings.push('Ancienne sauvegarde importée : tout est conservé.'); return D.sanitize(D.migrateV1(v1)); }
    return D.freshSave();
  }
  // Copie de secours au démarrage : seulement depuis une sauvegarde saine, et jamais par-dessus une copie plus avancée.
  const healthy = read(KEY);
  if (healthy && D.progressScore(healthy) >= D.progressScore(read(BACKUP))) keep(BACKUP, raw(KEY));
  const save = (P.save = load());
  D.refillMissions(save);
  // Identifiant de la sauvegarde : le pseudo y est rattaché, il ne sert jamais à retrouver ou remplacer une sauvegarde.
  if (!save.saveId) save.saveId = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  save.appVersion = D.VERSION;

  // Un seul onglet écrit : le dernier ouvert. Un onglet resté en retard n'écrase pas la progression plus récente.
  const TAB = Math.random().toString(36).slice(2, 10);
  keep(OWNER, TAB);
  P.stale = false;
  P.isStale = () => { const o = raw(OWNER); return o !== null && o !== TAB; };
  let failed = false, dirty = false;
  P.touch = () => { dirty = true; }; // écriture différée (progression fine)
  P.flush = () => { if (dirty) P.persist(); };
  P.persist = function () {
    dirty = false;
    if (P.isStale()) {
      if (!P.stale && LR.UI) LR.UI.toast('Le jeu est ouvert dans un autre onglet : celui-ci ne sauvegarde plus', '⚠');
      P.stale = true; return false;
    }
    D.syncVault(save);
    save.rev++;
    try { localStorage.setItem(KEY, JSON.stringify(save)); failed = false; return true; }
    catch (e) { if (!failed && LR.UI) LR.UI.toast('Sauvegarde impossible (stockage plein ou bloqué)', '⚠'); failed = true; return false; }
  };
  P.persist();
  P.reset = function () {
    const fresh = D.freshSave(), id = save.saveId, rev = save.rev, prefs = { sfx: save.sfx, music: save.music };
    for (const k of Object.keys(save)) delete save[k];
    Object.assign(save, fresh, prefs, { saveId: id, rev, appVersion: D.VERSION });
    D.refillMissions(save);
    try { localStorage.removeItem(BACKUP); } catch (e) { /* facultatif */ }
    P.persist();
  };
  // Remplacement par une sauvegarde reçue. Rien n'est modifié sans copie de secours réussie ; le résultat est relu et
  // vérifié ; au moindre échec, la progression précédente est remise en place. Trois copies sont conservées.
  const BACKUPS = [NS + '-v2-avant-import', NS + '-v2-avant-import-2', NS + '-v2-avant-import-3'];
  const put = data => { for (const k of Object.keys(save)) delete save[k]; Object.assign(save, data); };
  function swap(next, keepResume) {
    if (P.isStale()) return { ok: false, error: 'Le jeu est ouvert dans un autre onglet : ferme-le puis recommence.' };
    const before = JSON.stringify(save);
    try {
      const older = BACKUPS.map(k => localStorage.getItem(k));
      localStorage.setItem(BACKUPS[0], before);
      if (localStorage.getItem(BACKUPS[0]) !== before) throw new Error('copie illisible');
      for (let i = 1; i < BACKUPS.length; i++) if (older[i - 1] != null) try { localStorage.setItem(BACKUPS[i], older[i - 1]); } catch (e) { /* anciennes copies : facultatives */ }
    } catch (e) { return { ok: false, error: 'Impossible de créer la copie de secours (stockage plein ou bloqué) : rien n’a été modifié.' }; }
    const rev = save.rev;
    // Les nouveautés déjà vues sur CET appareil le restent.
    put(Object.assign({}, next, { rev, appVersion: D.VERSION, seenNews: save.seenNews }, keepResume ? null : { resume: null }));
    if (!save.saveId) save.saveId = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
    D.refillMissions(save);
    const written = P.persist(), stored = raw(KEY);
    let checked = false;
    try { checked = written && LR.Transfer.compare(next, D.sanitize(JSON.parse(stored))).verdict === 'identique'; } catch (e) { /* relecture impossible */ }
    if (checked) return { ok: true };
    put(JSON.parse(before)); P.persist();
    return { ok: false, error: 'La sauvegarde n’a pas pu être vérifiée après écriture : ta progression précédente a été remise.' };
  }
  P.replace = next => swap(next, false);
  // Dernière copie faite avant un transfert (ou null).
  P.backup = function () { try { const data = JSON.parse(localStorage.getItem(BACKUPS[0])); return data && typeof data === 'object' ? D.sanitize(data) : null; } catch (e) { return null; } };
  // Annuler le dernier transfert : la copie est remise, partie en pause comprise. L'état actuel est copié à son tour.
  P.undoImport = function () { const data = P.backup(); return data ? swap(data, true) : { ok: false, error: 'Aucune copie à restaurer.' }; };
  P.level = () => D.levelInfo(save.xp);

  // ───────────── Défis du jour / de la semaine, série ─────────────
  const today = () => D.dayKey(new Date());
  P.ensureTasks = function () {
    const d = today(), w = D.weekKey(new Date());
    if (!save.daily || save.daily.key !== d) save.daily = { key: d, tasks: D.makeTasks(d, 3, false) };
    if (!save.weekly || save.weekly.key !== w) save.weekly = { key: w, tasks: D.makeTasks('w' + w, 3, true) };
  };
  // Jours de jeu : le compte avance d'un cran par jour où la récompense est prise et ne repart JAMAIS à zéro.
  // Manquer un jour ne fait rien perdre (ni palier, ni récompense).
  P.streakState = function () {
    const d = today(), s = save.streak, count = Number(s.count) || 0;
    if (s.claimed === d) return { claimable: false, count };
    return { claimable: true, count: count + 1 };
  };
  P.claimStreak = function () {
    const st = P.streakState(); if (!st.claimable) return null;
    const d = today();
    save.streak = { last: d, count: st.count, claimed: d };
    return P.reward(D.streakReward(st.count), 'streak:' + d, `Jour de jeu ${st.count}`);
  };

  // ───────────── Partie en cours ─────────────
  P.game = null;
  P.startGame = function (mode, easy, assisted) {
    P.ensureTasks();
    P.game = { mode, easy: !!easy, id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), stats: {}, seen: {}, t0: performance.now(), bosses: 0 };
    if (assisted) P.game.assisted = true; // 4.9 : partie accélérée (vagues sautées)
  };
  const TOTALS = { jumps: 'jumps', near: 'near', kills: 'kills', elites: 'elites', skillsUsed: 'skillsUsed', bosses: 'bosses', wavesCleared: 'wavesCleared' };
  const TASK_STATS = ['dist', 'coins', 'kills', 'wavesCleared', 'skillsUsed', 'near', 'games', 'bosses'];
  P.stat = function (name, n = 1, abs) {
    const g = P.game; if (!g || (g.ended && name !== 'games')) return; // partie terminée (tutoriel, menu) : plus rien ne compte
    const prev = g.stats[name] || 0;
    g.stats[name] = abs ? n : prev + n;
    // seen : ce qui a déjà été ajouté aux totaux pour cette partie. Une vague rejouée après reprise ne compte pas deux fois.
    const seen = g.seen[name] || 0, delta = g.stats[name] - Math.max(prev, seen);
    if (g.stats[name] > seen) g.seen[name] = g.stats[name];
    if (delta <= 0 || g.easy) return; // EASY : ni statistiques, ni missions, ni défis, ni succès
    if (TOTALS[name]) save.stats[TOTALS[name]] += delta;
    for (const ms of save.missions) { const d = D.byId(D.MISSIONS, ms.id); if (!ms.done && d.stat === name && d.scope === 'total') ms.progress += delta; }
    if (TASK_STATS.includes(name)) for (const set of [save.daily, save.weekly]) if (set) for (const t of set.tasks) if (!t.done && D.taskStat(t) === name) t.progress += delta;
    P.check();
  };
  // Missions, défis et succès terminés → récompense immédiate (une seule fois grâce aux identifiants de réclamation).
  P.check = function () {
    const g = P.game; let changed = false;
    for (const ms of save.missions) {
      if (ms.done) continue;
      const d = D.byId(D.MISSIONS, ms.id), cur = d.scope === 'run' ? (g && g.stats[d.stat]) || 0 : ms.progress;
      if (cur < ms.goal) continue;
      ms.done = true; ms.progress = ms.goal; save.completed++; changed = true;
      save.coins += ms.reward; save.stats.coinsEarned += ms.reward;
      LR.UI.toast('Mission : ' + d.text(ms.goal), '+' + ms.reward); E().sfx('mission');
      if (save.completed % 3 === 0) LR.UI.toast(`Rang ${D.rankFor(save.completed)} atteint !`, 'x' + D.rankFor(save.completed));
    }
    for (const [set, label] of [[save.daily, 'Défi du jour'], [save.weekly, 'Défi de la semaine']]) if (set) set.tasks.forEach((t, i) => {
      if (t.done || t.progress < t.goal) return;
      t.done = true; changed = true;
      const got = D.grant(save, { coins: t.reward, loot: label === 'Défi de la semaine' ? 'rare' : undefined }, `task:${set.key}:${i}`);
      if (got) { LR.UI.toast(`${label} : ${D.taskText(t)}`, '+' + t.reward); E().sfx('mission'); P.queue(got.filter(x => x.kind !== 'coins' || x.dupe), label); }
    });
    if (P.checkAch() || changed) P.persist(); else dirty = true;
  };
  P.checkAch = function () {
    const list = D.checkAchievements(save);
    for (const a of list) {
      const def = D.byId(D.ACHIEVEMENTS, a.id);
      LR.UI.toast('Succès : ' + def.name, '★'); E().sfx('rare');
      P.queue(a.got.filter(x => x.kind !== 'coins' || x.dupe), 'Succès : ' + def.name);
    }
    return list.length > 0;
  };
  // File de révélations (objets, skins, personnages) affichée dès que le jeu le permet.
  P.reveals = [];
  // Les éclats simples passent en notification ; objets, skins, personnages, thèmes et niveaux ont leur révélation.
  P.queue = function (got, source) {
    let coins = 0;
    for (const r of got) {
      if (!r || r.kind === 'xp') continue;
      if (r.kind === 'level') { P.reveals.push({ kind: 'levelup', level: r.level, source }); P.queue(r.got, 'Niveau ' + r.level); P.unlockNotices(); continue; }
      if (r.kind === 'coins' && !r.dupe) { coins += r.amount; continue; }
      P.reveals.push(Object.assign({ source }, r));
    }
    if (coins && LR.UI) LR.UI.toast(source || 'Récompense', '+' + coins + ' ◆');
  };
  // 4.6 : emplacements gagnés aux niveaux 20 et 40, annoncés une seule fois (aussi aux joueurs déjà au-delà du palier),
  // et récompenses de l'Aventure ajoutées en 4.6, données aux joueurs qui l'avaient déjà finie.
  P.unlockNotices = function () {
    const s = P.save, out = [];
    if (D.skillSlots(s) >= 4 && !s.flags.slot4) { s.flags.slot4 = true; out.push({ kind: 'unlock', icon: 'skill', name: '4e EMPLACEMENT DE COMPÉTENCE', desc: 'Niveau 20 atteint : tu peux équiper 4 compétences (touche 4 au clavier).' }); }
    if (D.skillSlots(s) >= 5 && !s.flags.slot5) { s.flags.slot5 = true; out.push({ kind: 'unlock', icon: 'skill', name: '5e EMPLACEMENT DE COMPÉTENCE', desc: 'Niveau 30 atteint : tu peux équiper 5 compétences (touche 5 au clavier).' }); }
    if (D.weaponSlots(s) >= 2 && !s.flags.weapon2) { s.flags.weapon2 = true; out.push({ kind: 'unlock', icon: 'weapon', name: '2e EMPLACEMENT D’ARME', desc: 'Niveau 40 atteint : emporte deux armes en BATTLE et change d’arme en pleine partie (bouton ⇄, ou la touche indiquée sur l’écran de préparation).' }); }
    // Aventure déjà terminée avant la 4.6 : la Comète du Créateur est donnée sans rejouer (les nouveaux la reçoivent au Fork).
    if (s.adventure && s.adventure.done && s.adventure.done.fork && !s.weapons.includes('comet')) { s.weapons.push('comet'); out.push({ kind: 'weapon', id: 'comet', source: 'Aventure terminée' }); }
    if (D.reqMet(s, D.ROOKY.req) && !s.flags.rooky) { s.flags.rooky = true; out.push({ kind: 'unlock', icon: 'rooky', name: 'ROOKY, COMPAGNON LÉGENDAIRE', desc: 'Il te suit en BATTLE et lance une onde de choc autour de toi. Améliore sa portée et sa puissance en boutique (onglet ROOKY) : son apparence évolue.' }); }
    if (out.length) { P.reveals.push(...out); P.persist(); }
    return out.length;
  };
  P.reward = function (bundle, claimId, source) {
    const got = D.grant(save, bundle, claimId);
    if (!got) return null;
    P.queue(got, source);
    P.checkAch(); P.persist();
    return got;
  };
  // ───────────── Partie en cours ─────────────
  // BATTLE : écrit au début de chaque vague. RUN : à la pause, à la mise en arrière-plan et toutes les quelques secondes.
  // L'identifiant de partie est repris, donc aucune récompense ne peut être touchée deux fois. Renvoie false si rien n'a pu être écrit.
  P.checkpoint = function (data) {
    const g = P.game; if (!g || g.ended) return false;
    // seen est le même objet que celui de la partie : il est écrit en même temps que les totaux qu'il décrit.
    const c = { v: 1, at: Date.now(), game: { id: g.id, easy: !!g.easy, assisted: !!g.assisted, stats: Object.assign({}, g.stats), seen: g.seen, elapsed: Math.round(performance.now() - g.t0) } };
    c[g.mode === 'run' ? 'run' : 'battle'] = data;
    save.resume = c;
    return P.persist();
  };
  const revive = c => {
    if (!c.game.seen || typeof c.game.seen !== 'object') c.game.seen = Object.assign({}, c.game.stats); // sauvegarde plus ancienne
    P.game = { mode: c.run ? 'run' : 'battle', easy: !!c.game.easy, id: c.game.id, stats: Object.assign({}, c.game.stats), seen: c.game.seen, t0: performance.now() - (c.game.elapsed || 0), bosses: 0, assisted: !!c.game.assisted };
  };
  // La sauvegarde reste en place jusqu'à la fin de la partie : refermer le jeu ne fait jamais perdre la progression.
  P.resume = function () {
    const c = save.resume; if (!c || c.dead) return null;
    revive(c); P.persist();
    return c.run || c.battle;
  };
  // La partie est perdue : sa sauvegarde ne peut plus être reprise, même si le jeu est fermé pendant l'animation.
  P.noteDeath = function () {
    const c = save.resume, g = P.game; if (!c || !g || c.game.id !== g.id) return;
    c.dead = true; P.persist();
  };
  // Terminer une partie sauvegardée : elle est comptée normalement, les gains ne sont pas perdus.
  P.settle = function (mods) {
    const c = save.resume; if (!c) return null;
    revive(c); save.resume = null;
    return P.endGame(D.checkpointSummary(c), mods || D.mods(save, (c.run || c.battle).char));
  };
  // Fin de partie : éclats (avec bonus), XP, statistiques, records, classement. Renvoie le résumé affiché.
  P.endGame = function (sum, mods) {
    const g = P.game; if (!g || g.ended) return null;
    g.ended = true;
    if (save.resume && save.resume.game.id === g.id) save.resume = null;
    const tip = D.noteDefeat(save, sum);
    if (g.easy) return Object.assign(endEasy(g, sum, mods), { tip });
    const hard = !!sum.hard, gains = hard ? D.DIFFICULTIES.hard.gains : 1;
    const bonus = Math.floor((sum.coins * (mods.coins - 1) + (sum.greed ? sum.coins * 0.25 : 0)) * gains + sum.coins * (gains - 1)) + D.consolation(sum);
    const coins = sum.coins + bonus;
    save.coins += coins; save.stats.coinsEarned += coins;
    save.stats.games++; save.stats.playTime += Math.round((performance.now() - g.t0) / 1000);
    if (g.mode === 'run') { save.stats.runs++; save.stats.dist += sum.dist; } else save.stats.battles++;
    P.stat('games');
    const out = { coins, bonus, record: false, rank: -1, tip, gameId: g.id };
    if (g.mode === 'run') {
      const rec = hard ? save.hard : save; // chaque difficulté garde son propre record
      out.record = sum.score > rec.best; rec.best = Math.max(rec.best, sum.score); rec.bestDist = Math.max(rec.bestDist, sum.dist);
      out.rank = D.submitScore(save, hard ? 'hard' : 'run', { score: sum.score, dist: sum.dist, char: save.char, date: D.dayKey(new Date()) });
      D.noteGame(save, hard ? 'hard' : 'run', sum, save.char, D.dayKey(new Date()));
    } else if (g.assisted) { // partie accélérée : record assisté à part, jamais dans le record ni le classement BATTLE classiques
      out.assisted = true; out.record = sum.wave > save.assisted.bestWave;
      save.assisted.bestWave = Math.max(save.assisted.bestWave, sum.wave); save.assisted.games++;
    } else {
      out.record = sum.wave > save.bestWave; save.bestWave = Math.max(save.bestWave, sum.wave);
      out.rank = D.submitScore(save, 'battle', { wave: sum.wave, score: sum.score, kills: sum.kills, char: save.char, date: D.dayKey(new Date()) });
      D.noteGame(save, 'battle', sum, save.char, D.dayKey(new Date()));
    }
    const xp = Math.round(((g.mode === 'run' ? sum.dist / 5 : sum.kills * 6 + sum.wave * 30) + sum.coins * 2) * mods.xp * gains);
    out.xpGot = xp;
    out.levelsBefore = P.level().level;
    P.reward({ xp }, 'xp:' + g.id, 'Fin de partie');
    out.levelsAfter = P.level().level;
    out.missions = save.missions.map(m => Object.assign({}, m, { cur: m.done ? m.goal : D.byId(D.MISSIONS, m.id).scope === 'run' ? Math.min(m.goal, g.stats[D.byId(D.MISSIONS, m.id).stat] || 0) : m.progress }));
    out.rankUp = D.rankFor(save.completed) > (sum.rankStart || 1);
    D.refillMissions(save);
    P.checkAch(); P.persist();
    return out;
  };
  // Fin de partie EASY : gains réduits et records à part, rien dans les records ni le classement du jeu normal.
  function endEasy(g, sum, mods) {
    const bonus = Math.floor(sum.coins * (mods.coins - 1)), coins = Math.max(Math.floor((sum.coins + bonus) * D.EASY.gains), D.consolation({ ...sum, coins: 0 }) ? D.CONSOLATION.coins : 0);
    save.coins += coins;
    const out = { coins, bonus: 0, record: sum.score > save.easy.best, rank: -1, missions: [], rankUp: false, gameId: g.id };
    save.easy.best = Math.max(save.easy.best, sum.score); save.easy.bestDist = Math.max(save.easy.bestDist, sum.dist);
    out.rank = D.submitScore(save, 'easy', { score: sum.score, dist: sum.dist, char: save.char, date: D.dayKey(new Date()) });
    D.noteGame(save, 'easy', sum, save.char, D.dayKey(new Date()));
    out.xpGot = Math.round((sum.dist / 5 + sum.coins * 2) * mods.xp * D.EASY.gains);
    out.levelsBefore = P.level().level;
    P.reward({ xp: out.xpGot }, 'xp:' + g.id, 'Fin de partie EASY');
    out.levelsAfter = P.level().level;
    P.persist();
    return out;
  }
  // Dépense un jeton x2 pour doubler les éclats de la partie qui vient de finir (une seule fois par partie).
  P.doubleGains = function (out) {
    const g = P.game;
    if (!g || !g.ended || g.doubled || !out || out.gameId !== g.id || !(out.coins > 0) || !(save.boosts > 0)) return false;
    g.doubled = true; save.boosts--; save.coins += out.coins; // non compté dans « éclats gagnés » : les succès restent mérités
    P.persist(); return true;
  };
  const E = () => LR.E;
})(window.LR = window.LR || {});
