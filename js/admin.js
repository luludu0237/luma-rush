/* Luma Rush 4.9 — panneau ADMIN de la version de TEST (générée par tools/admin.js, jamais incluse dans le jeu publié).
   Isolement : sauvegarde à part (clés « luma-rush-admin-* », voir progress.js), configuration en ligne vide (aucun classement,
   aucun serveur), pas de service worker. Rien ici ne peut toucher la sauvegarde, les succès ou les classements du joueur. */
'use strict';
(function (LR) {
  if (window.LR_ADMIN !== true) return;
  const D = LR.D, P = LR.P, save = P.save;
  const MONDES = ['enfer', 'abysses', 'maudite', 'cieux', 'oubliee']; // mondes 7 à 11
  const BOSS = ['seigneur', 'leviathan', 'arbremere', 'archonte', 'oublie']; // boss des mondes 7 à 11 (les mondes se chargent après ce fichier)
  const EXCLUSIFS = BOSS.map(id => { const b = D.byId(D.BOSSES, id); return b && b.first && b.first.skin; }).filter(Boolean);

  // Sauvegarde de test préparée une fois (et à chaque réinitialisation) : tout débloqué sauf les skins à gagner des mondes 7 à 11.
  if (!save.flags.adminSeed) {
    Object.assign(save, { coins: 1e6, chars: D.CHARACTERS.map(c => c.id), skins: D.SKINS.map(s => s.id).filter(id => !EXCLUSIFS.includes(id)), weapons: D.WEAPONS.map(w => w.id), bestWave: 150, seenNews: D.NEWS_ID, seenVersion: D.VERSION });
    Object.assign(save.flags, { adminSeed: true, pseudoChosen: true }); save.profile.name = 'Admin'; save.stats.games = Math.max(1, save.stats.games); save.opts.tutoBattle = true;
    P.persist();
  }

  const el = (tag, attrs, ...kids) => { const e = document.createElement(tag); Object.assign(e, attrs || {}); e.append(...kids); return e; };
  let cur = MONDES[0]; // monde choisi
  const world = () => LR.Worlds.list().find(w => w.id === cur);
  const Bt = () => LR.Battle;

  // Lance une partie BATTLE qui commence à la vague demandée (la vague d'un boss démarre directement sur ce boss).
  function launch(wave) {
    if (LR.UI.state() !== 'menu') LR.UI.admin.toMenu();
    LR.UI.admin.startGame('battle', { replace: true }); // une partie de test en attente est soldée puis remplacée, sans question
    if (wave > 1) Bt().skipTo(wave, 150);
    if (inv.checked) godMode();
    close(); refresh();
  }
  function godMode() { for (const p of Bt().players()) { p.inv = 1e9; p.hp = p.maxHp; } }
  function spawn(type) {
    const st = LR.UI.state();
    if (st === 'pause') document.getElementById('resumeBtn').click(); // reprend la partie en cours
    else if (!['play', 'resume'].includes(st)) launch(world().from);
    const W = Bt().get(); W.queue = []; Bt().spawnForTest(type, (W.cam ? W.cam.x : 0) + LR.E.VW * 0.75);
    close();
  }
  // Vrais coups du joueur (hitBoss → victoire normale, récompenses comprises), répétés : l'entrée et chaque changement de phase absorbent un coup.
  function killBoss() {
    close(); let tries = 0;
    const hit = () => {
      const b = Bt().get().boss, st = LR.UI.state();
      if (!b || !['play', 'pause', 'resume'].includes(st) || ++tries > 80) return refresh();
      if (st === 'pause') document.getElementById('resumeBtn').click(); // le panneau s'ouvre depuis la pause : on reprend la partie
      else if (st === 'play' && b.state === 'fight') Bt().hitBoss(b.hp * 10 + 1e6);
      setTimeout(hit, 250);
    };
    hit();
  }
  let confirmReset = false;
  function reset() {
    if (!confirmReset) { confirmReset = true; resetBtn.textContent = 'TOUCHER ENCORE POUR CONFIRMER'; setTimeout(() => { confirmReset = false; resetBtn.textContent = 'RÉINITIALISER LE TEST'; }, 3000); return; }
    // Seules les clés de la version de test sont effacées.
    for (let i = localStorage.length - 1; i >= 0; i--) { const k = localStorage.key(i); if (k && k.startsWith('luma-rush-admin')) localStorage.removeItem(k); }
    location.reload();
  }

  // ───────────── Panneau (construit une fois la page chargée : mondes et interface prêts) ─────────────
  let sel, worldInfo, wave, inv, bosses, enemies, inPlay, rewards, charSel, skinSel, resetBtn, panel;
  const open = () => { refresh(); panel.classList.add('on'); }, close = () => panel.classList.remove('on');
  function ui() {
  const css = el('style', { textContent: `
    #adminBtn{position:fixed;z-index:60;left:50%;transform:translateX(-50%);bottom:max(8px,env(safe-area-inset-bottom));min-height:44px;padding:0 16px;border-radius:22px;border:2px solid #ffb13e;background:#1a0f05e6;color:#ffb13e;font:800 14px system-ui;letter-spacing:.06em}
    #adminPanel{position:fixed;z-index:61;inset:0;display:none;overflow:auto;background:#07031af2;color:#fff;font:15px/1.4 system-ui;padding:max(14px,env(safe-area-inset-top)) 14px max(14px,env(safe-area-inset-bottom))}
    #adminPanel.on{display:block}#adminPanel h2{margin:0 0 4px;color:#ffb13e;font-size:20px}#adminPanel h3{margin:16px 0 6px;font-size:15px;color:#9fe6ff}
    #adminPanel .note{font-size:13px;color:#c9c3e6;margin:0 0 8px}#adminPanel .row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
    #adminPanel button,#adminPanel select,#adminPanel input{min-height:44px;font:600 15px system-ui;border-radius:10px;border:1px solid #5a4b9a;background:#1b1240;color:#fff;padding:0 12px}
    #adminPanel input[type=number]{width:90px}#adminPanel input[type=checkbox]{min-height:auto;width:22px;height:22px}
    #adminPanel .go{background:#ffb13e;color:#1a0f05;border-color:#ffb13e}#adminPanel .warn{border-color:#ff3e6c;color:#ff8aa6}
    #adminPanel .top{position:sticky;top:0;display:flex;justify-content:space-between;align-items:center;background:#07031a;padding-bottom:6px}
    #adminPanel ul{margin:0;padding-left:18px}` });
  // Gros boutons plutôt qu'une liste déroulante : un geste au doigt, et le monde choisi reste visible.
  sel = el('div', { id: 'adminWorld', className: 'row', role: 'group', ariaLabel: 'Monde' }); worldInfo = el('p', { className: 'note', id: 'adminWorldInfo' });
  for (const id of MONDES) sel.append(el('button', { id: 'adminW-' + id, textContent: `Monde ${7 + MONDES.indexOf(id)}`, onclick: () => { cur = id; fillWorld(); } }));
  wave = el('input', { id: 'adminWave', type: 'number', inputMode: 'numeric', ariaLabel: 'Vague' });
  inv = el('input', { id: 'adminInv', type: 'checkbox', checked: true });
  bosses = el('div', { className: 'row', id: 'adminBosses' }); enemies = el('div', { className: 'row', id: 'adminEnemies' });
  inPlay = el('div', { className: 'row', id: 'adminPlay' }); rewards = el('div', { id: 'adminRewards' });
  charSel = el('select', { id: 'adminChar', ariaLabel: 'Personnage' }); skinSel = el('select', { id: 'adminSkin', ariaLabel: 'Skin' });
  for (const c of D.CHARACTERS) charSel.append(el('option', { value: c.id, textContent: c.name }));
  for (const s of D.SKINS) skinSel.append(el('option', { value: s.id, textContent: s.name + (EXCLUSIFS.includes(s.id) ? ' (exclusif monde 7-11)' : '') }));
  resetBtn = el('button', { className: 'warn', id: 'adminReset', textContent: 'RÉINITIALISER LE TEST', onclick: reset });
  panel = el('div', { id: 'adminPanel', role: 'dialog', ariaLabel: 'Panneau ADMIN' },
    el('div', { className: 'top' }, el('h2', { textContent: 'ADMIN · TEST 4.9' }), el('button', { id: 'adminClose', textContent: 'FERMER', onclick: () => close() })),
    el('p', { className: 'note', textContent: 'Version de test : sauvegarde séparée, aucun classement ni serveur. Ta vraie partie n’est jamais touchée.' }),
    el('h3', { textContent: 'Monde et vague' }), sel, worldInfo,
    el('div', { className: 'row' }, el('label', { textContent: 'Vague ' }, wave), el('button', { className: 'go', id: 'adminLaunch', textContent: 'LANCER LA VAGUE', onclick: () => launch(Math.min(world().to, Math.max(world().from, Math.floor(+wave.value) || world().from))) }),
      el('label', { textContent: ' Invincible ' }, inv)),
    el('h3', { textContent: 'Boss et mini-boss' }), bosses,
    el('h3', { textContent: 'Ennemis (apparition directe)' }), enemies,
    el('h3', { textContent: 'En partie' }), inPlay,
    el('h3', { textContent: 'Skins' }), el('div', { className: 'row' }, charSel, skinSel, el('button', { id: 'adminEquip', textContent: 'ÉQUIPER', onclick: () => {
      if (!save.chars.includes(charSel.value)) save.chars.push(charSel.value);
      if (!save.skins.includes(skinSel.value)) save.skins.push(skinSel.value);
      save.char = charSel.value; save.skinByChar[charSel.value] = skinSel.value; P.persist(); LR.UI.toast(`Skin équipé : ${skinSel.selectedOptions[0].textContent}`, '✓'); refresh();
    } })),
    el('h3', { textContent: 'Récompenses (sauvegarde de test)' }), rewards,
    el('h3', { textContent: 'Réinitialisation' }), el('p', { className: 'note', textContent: 'Remet la sauvegarde de test à zéro (éclats, skins gagnés, succès, records de test).' }), resetBtn);
  document.head.append(css); document.body.append(panel, el('button', { id: 'adminBtn', textContent: 'ADMIN', onclick: open })); fillWorld(); refresh();
  }

  function fillWorld() {
    const w = world(); wave.min = w.from; wave.max = w.to; wave.value = w.from;
    for (const b of sel.children) { const on = b.id === 'adminW-' + cur; b.className = on ? 'go' : ''; b.ariaPressed = String(on); }
    worldInfo.textContent = `${w.name} · vagues ${w.from} à ${w.to}`;
    bosses.textContent = ''; enemies.textContent = '';
    const b = D.byId(D.BOSSES, w.boss), bw = w.bossWave || w.to;
    bosses.append(el('button', { className: 'go', id: 'adminBoss', textContent: `BOSS : ${b ? b.name : w.boss} (vague ${bw})`, onclick: () => launch(bw) }));
    for (const [at, id] of Object.entries(w.minis || {})) { const m = (D.MINIBOSSES || {})[id]; bosses.append(el('button', { textContent: `${m ? m.name : id} (vague ${at})`, onclick: () => launch(+at) })); }
    for (const type of w.enemies) enemies.append(el('button', { textContent: type, onclick: () => spawn(type) }));
  }
  function refresh() {
    const p = ['play', 'pause', 'resume'].includes(LR.UI.state());
    inPlay.textContent = '';
    if (p) {
      const W = Bt().get();
      inPlay.append(el('span', { textContent: `Vague ${W.wave}${W.boss ? ' · boss présent' : ''}` }),
        el('button', { className: 'go', id: 'adminKill', textContent: 'VAINCRE LE BOSS', disabled: !W.boss, onclick: killBoss }),
        el('button', { textContent: 'SOIGNER', onclick: () => { godMode(); close(); } }),
        el('button', { textContent: 'RETOUR AU MENU', onclick: () => { LR.UI.admin.toMenu(); refresh(); } }));
    } else inPlay.append(el('span', { className: 'note', textContent: 'Aucune partie en cours.' }));
    charSel.value = save.char; skinSel.value = save.skinByChar[save.char] || 'default';
    rewards.textContent = '';
    const ul = el('ul');
    ul.append(el('li', { textContent: `Éclats : ${Math.floor(save.coins).toLocaleString('fr-FR')}` }));
    for (const id of MONDES) {
      const w = LR.Worlds.list().find(x => x.id === id), b = D.byId(D.BOSSES, w.boss), k = (save.bosses[w.boss] || {}).kills || 0, sk = b && b.first && b.first.skin;
      ul.append(el('li', { textContent: `${b ? b.name : w.boss} : ${k} victoire(s) · skin ${sk ? D.byId(D.SKINS, sk).name : '—'} ${sk && save.skins.includes(sk) ? 'obtenu ✓' : 'à gagner'}` }));
    }
    ul.append(el('li', { textContent: `Succès obtenus : ${Object.keys(save.ach).length} / ${D.ACHIEVEMENTS.length}` }));
    rewards.append(ul);
  }
  addEventListener('load', () => {
    ui();
    // Le bouton ADMIN n'apparaît qu'au menu, à la pause et en fin de partie : jamais par-dessus les commandes du jeu.
    const tick = () => { const st = LR.UI.state(); document.getElementById('adminBtn').hidden = ['play', 'resume', 'dying'].includes(st); if (inv.checked && st === 'play') try { godMode(); } catch (e) { /* entre deux parties */ } };
    setInterval(tick, 300); tick();
  });
  LR.Admin = { launch, spawn, killBoss, refresh, open, close, EXCLUSIFS };
})(window.LR);
