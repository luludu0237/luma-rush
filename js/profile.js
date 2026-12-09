/* Luma Rush — profil joueur : pseudo et photo choisie parmi les personnages existants (aucune image importée). */
'use strict';
(function (LR) {
  const D = LR.D, E = LR.E, P = LR.P, Pr = (LR.Pr = {});
  const $ = E.$, save = P.save, fmt = n => E.fmt(n);
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

  // Pastille ronde : le personnage choisi, dessiné par le même code que dans le jeu.
  Pr.avatar = function (size, id, skin) { // skin imposé pour les autres joueurs
    const a = id || save.profile.avatar, wrap = el('span', 'avatar');
    wrap.style.width = wrap.style.height = size + 'px';
    wrap.append(LR.UI.charCanvas(a, skin || save.skinByChar[a] || 'default', size, { st: 'idle', t: 0.4 }));
    return wrap;
  };
  Pr.identity = function (size, name) {
    const row = el('span', 'identity');
    const who = el('b', null, name || save.profile.name); who.setAttribute('translate', 'no');
    row.append(Pr.avatar(size), who);
    return row;
  };

  // ───────────── Page profil ─────────────
  Pr.render = function () {
    const li = P.level(), s = save.stats, head = $('pfHead'); head.textContent = '';
    const info = el('div', 'pfinfo');
    const pfName = el('h3', 'pfname', save.profile.name); pfName.setAttribute('translate', 'no');
    info.append(pfName, el('div', 'lvl', `NIVEAU ${li.level}`));
    const bar = el('div', 'xpbar'), fill = el('i'); fill.style.width = (li.need ? (li.cur / li.need) * 100 : 100) + '%'; bar.append(fill);
    const coins = el('div', 'pill'); coins.append(el('i', 'shard'), el('b', null, fmt(save.coins)));
    info.append(bar, el('small', null, li.need ? `${fmt(li.cur)} / ${fmt(li.need)} XP` : 'Niveau maximum'), coins);
    head.append(Pr.avatar(112), info);
    // Choix du titre parmi ceux gagnés grâce aux succès.
    const titles = $('pfTitles'); titles.textContent = '';
    const mine = D.unlockedTitles(save);
    if (!mine.length) titles.append(el('p', 'hint', 'Débloque un succès pour gagner ton premier titre.'));
    else for (const t of [{ id: '', title: 'Titre de niveau' }].concat(mine)) {
      const on = (D.titleOf(save) ? save.title : '') === t.id, b = el('button', 'chip' + (on ? ' on' : ''), t.title);
      b.setAttribute('aria-pressed', on);
      b.onclick = () => { save.title = t.id; P.persist(); E.sfx('click'); Pr.render(); };
      titles.append(b);
    }
    const grid = (host, rows) => { host.textContent = ''; for (const [k, v] of rows) { const d = el('div'); d.append(el('b', null, String(v)), el('span', null, k)); host.append(d); } };
    grid($('pfProgress'), [['Personnages', `${save.chars.length}/${D.CHARACTERS.length}`], ['Skins', `${save.skins.length}/${D.SKINS.length}`], ['Objets', `${save.items.length}/${D.ITEMS.length}`],
      ['Thèmes', `${save.themes.length}/${D.THEMES.length}`], ['Boss différents vaincus', `${D.BOSSES.filter(b => (save.bosses[b.id] || {}).kills).length}/${D.BOSSES.length}`], ['Succès', `${D.ACHIEVEMENTS.filter(a => save.ach[a.id]).length}/${D.ACHIEVEMENTS.length}`]]);
    // 4.9 : uniquement des compteurs réellement enregistrés par le jeu (rien d'estimé, rien compté deux fois).
    const rec = [['Meilleur score Run', fmt(save.best)], ['Meilleure distance', fmt(save.bestDist) + ' m'], ['Meilleure vague', save.bestWave]];
    if (save.hard && save.hard.best) rec.push(['Record HARDCORE', fmt(save.hard.best)]);
    if (save.assisted && save.assisted.bestWave) rec.push(['Vague en partie accélérée', save.assisted.bestWave]);
    const av = LR.Aventure && LR.Aventure.ORDER, done = save.adventure && save.adventure.done ? av ? av.filter(id => save.adventure.done[id]).length : Object.keys(save.adventure.done).length : 0;
    if (av && av.length) rec.push(['Aventure', `${done}/${av.length} niveaux`]);
    grid($('pfRecords'), rec);
    const h = Math.floor(s.playTime / 3600), m = Math.floor((s.playTime % 3600) / 60);
    grid($('pfStats'), [['Parties', s.games], ['Temps de jeu', `${h} h ${String(m).padStart(2, '0')}`], ['Ennemis éliminés', fmt(s.kills)], ['Boss vaincus', s.bosses], ['Éclats gagnés', fmt(s.coinsEarned)], ['Frôlements', fmt(s.near)],
      ['Parties RUN', fmt(s.runs)], ['Parties BATTLE', fmt(s.battles)], ['Vagues terminées', fmt(s.wavesCleared)], ['Élites éliminées', fmt(s.elites)], ['Distance totale', fmt(Math.round(s.dist)) + ' m'],
      ['Compétences utilisées', fmt(s.skillsUsed)], ['Sauts', fmt(s.jumps)], ['Secrets trouvés', fmt(s.secrets)]]);
    const last = D.ACHIEVEMENTS.filter(a => save.ach[a.id]).sort((a, b) => save.ach[b.id] - save.ach[a.id]).slice(0, 4), host = $('pfAch'); host.textContent = '';
    for (const a of last) { const row = el('div', 'ach done'), m2 = el('div', 'medal'); m2.append(E.wingEl(1, 54)); const body = el('div'); body.append(el('b', null, a.name), el('small', null, a.desc)); row.append(m2, body, el('div', 'rw', '✓')); host.append(row); }
    if (!last.length) host.append(el('p', 'hint', 'Aucun succès pour l’instant.'));
  };

  // ───────────── Modification du pseudo et de la photo (aperçu avant confirmation) ─────────────
  let draft = null, back = 'profile';
  Pr.openEditor = function (from) {
    back = from || 'profile';
    draft = { name: save.profile.name, avatar: save.profile.avatar };
    $('nameInput').value = draft.name;
    Pr.renderEditor(); LR.UI.go('editprofile');
  };
  Pr.renderEditor = function () {
    if (!draft) return;
    const prev = $('avatarPreview'); prev.textContent = '';
    // Le pseudo actuel reste accepté tel quel : seul un nouveau pseudo passe par le filtre et la limite.
    const same = D.cleanName(draft.name) === save.profile.name, wait = D.nameWait(save, Date.now()), check = D.checkName(draft.name);
    const problem = same ? '' : !check.ok ? check.reason : wait ? `Prochain changement de pseudo dans ${wait} jour${wait > 1 ? 's' : ''}.` : '';
    const valid = problem ? null : same ? save.profile.name : check.name;
    const big = Pr.avatar(112, draft.avatar), sample = el('div', 'sample');
    const row = el('span', 'identity'); const pv = el('b', null, valid || draft.name || '…'); pv.setAttribute('translate', 'no'); row.append(Pr.avatar(34, draft.avatar), pv);
    sample.append(el('small', null, 'Aperçu : voici comment tu apparaîtras'), row);
    prev.append(big, sample);
    $('nameError').textContent = problem;
    $('profileSave').disabled = !valid;
    const grid = $('avatarGrid'); grid.textContent = '';
    for (const ch of D.CHARACTERS.filter(c => D.avatarAllowed(save, c.id))) {
      const b = el('button', 'avatarpick' + (draft.avatar === ch.id ? ' on' : ''));
      b.dataset.id = ch.id; b.setAttribute('aria-pressed', draft.avatar === ch.id);
      b.append(Pr.avatar(64, ch.id), el('span', null, ch.name));
      b.onclick = () => { draft.avatar = ch.id; E.sfx('click'); Pr.renderEditor(); };
      grid.append(b);
    }
  };
  $('nameInput').oninput = e => { if (!draft) return; draft.name = e.target.value; const keep = e.target.selectionStart; Pr.renderEditor(); e.target.selectionStart = e.target.selectionEnd = keep; };
  $('profileSave').onclick = () => {
    const same = D.cleanName(draft.name) === save.profile.name, check = D.checkName(draft.name);
    const name = same ? save.profile.name : check.ok && !D.nameWait(save, Date.now()) ? check.name : null;
    if (!name || !D.avatarAllowed(save, draft.avatar)) return;
    if (!same) save.nameChangedAt = Date.now();
    save.profile = { name, avatar: draft.avatar }; P.persist(); E.sfx('power'); LR.UI.toast('Profil mis à jour', '✓');
    draft = null; LR.UI.go(back);
  };
  $('profileCancel').onclick = () => { draft = null; E.sfx('click'); LR.UI.go(back); };
})(window.LR = window.LR || {});
