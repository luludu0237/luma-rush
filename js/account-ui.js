/* Luma Rush — écran « Mon compte » et déclenchement de la synchronisation. La logique est dans js/account.js. */
'use strict';
(function (LR) {
  const A = LR.Account, D = LR.D, E = LR.E, P = LR.P, UI = LR.UI, U = (LR.AccountUI = {});
  const $ = E.$, save = P.save;
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  // Le jeu sait seulement que le serveur a accepté la demande : il ne peut pas savoir si un e-mail est parti ni arrivé.
  const mailNote = () => (/^https?:\/\/(127\.0\.0\.1|localhost|\[::1\])(:|\/|$)/.test(LR.CONFIG.supabaseUrl || '')
    ? el('p', 'ac-error', 'Serveur de test local : aucun e-mail réel n’est envoyé. Les messages sont capturés sur cet ordinateur et n’arrivent dans aucune boîte.')
    : el('p', 'hint', 'Le jeu ne peut pas confirmer qu’un e-mail est parti ni qu’il est arrivé. Attends quelques minutes et regarde aussi les courriers indésirables.'));
  const mine = (node) => { node.setAttribute('translate', 'no'); return node; }; // donnée du joueur : jamais traduite

  // Lien d'e-mail : lu puis retiré de l'adresse immédiatement (il contient la session).
  let fromLink = A.parseAuthHash(location.hash);
  if (fromLink) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { location.hash = ''; } }

  let client = null, engine = null;
  const store = { getItem: k => localStorage.getItem(k), setItem: (k, v) => localStorage.setItem(k, v), removeItem: k => localStorage.removeItem(k) };
  const deviceName = () => D.deviceLabel(navigator.userAgent, innerWidth, innerHeight, navigator.maxTouchPoints || 0).split(' · ').slice(0, 2).join(' · ');
  function init() {
    client = A.makeClient(LR.CONFIG, (u, o) => fetch(u, Object.assign({ signal: AbortSignal.timeout ? AbortSignal.timeout(12000) : undefined }, o)), store);
    engine = A.makeSync({ api: client, store, device: deviceName(), getSave: () => save,
      apply: data => P.applyCloud(data, A.DEVICE_KEYS), persist: () => P.persist(), canApply: () => UI.state() === 'menu' && !P.isStale() });
  }
  init();
  U.enabled = () => client.configured;
  U.signedIn = () => client.configured && !!client.session();
  const redirect = () => location.origin + location.pathname;

  let view = 'login', pending = null, email = '', note = '', sync = { status: 'idle' }, busy = false, pseudoChecked = false, last = 0;
  const STATUS = { idle: 'Synchronisation à venir', running: 'Synchronisation…', synced: 'Progression synchronisée ✓', pushed: 'Progression synchronisée ✓', pulled: 'Progression synchronisée ✓',
    offline: 'Hors ligne : ta progression est gardée et sera envoyée au retour de la connexion.', deferred: 'Synchronisation après la partie', 'signed-out': 'Ta session a expiré. Reconnecte-toi : ta progression est conservée.',
    conflict: 'Action requise : deux sauvegardes différentes', link: 'Action requise : choisir quoi faire de la progression de cet appareil', error: 'Synchronisation impossible pour le moment.' };

  // ───────────── Synchronisation ─────────────
  function badge() {
    const b = $('accountBtn'); b.hidden = !U.enabled();
    const state = !U.signedIn() ? 'off' : sync.status === 'conflict' || sync.status === 'link' ? 'alert' : ['synced', 'pushed', 'pulled'].includes(sync.status) ? 'ok' : 'wait';
    b.dataset.state = state;
    $('obAccount').hidden = !U.enabled();
    $('settingsAccountBtn').hidden = !U.enabled();
    $('accountInfo').hidden = U.enabled();
  }
  const refreshView = () => { badge(); if ($('account').classList.contains('on')) render(); };
  async function syncNow(manual) {
    if (!U.signedIn() || P.isStale() || UI.state() !== 'menu') return;
    // Les pages « nouveautés » et « pseudo » ne sont jamais interrompues par la synchronisation automatique.
    if (!manual && ($('news').classList.contains('on') || $('onboard').classList.contains('on'))) return;
    if (!manual && (sync.status === 'conflict' || sync.status === 'link')) return; // on attend le choix du joueur
    if (view === 'confirm-link' || view === 'newpass') return;
    last = Date.now(); sync = { status: 'running' }; refreshView();
    await handle(await engine.run());
  }
  async function handle(r) {
    sync = r;
    if (r.status === 'pulled') applied();
    if (r.status === 'conflict' || r.status === 'link') {
      pending = r; view = r.status; UI.toast('Compte : un choix est nécessaire', '☁'); U.open();
    }
    if (r.status === 'signed-out') { view = 'login'; note = STATUS['signed-out']; pending = null; }
    if (['synced', 'pushed', 'pulled'].includes(r.status)) { pending = null; if (view === 'conflict' || view === 'link' || view === 'login') view = 'me'; await ensurePseudo(); afterLogin(); }
    refreshView();
  }
  function applied() {
    E.setTheme(save.theme);
    if (UI.RENDER.hub && $('hub').classList.contains('on')) UI.RENDER.hub();
    UI.toast('Progression de ton compte chargée', '☁');
  }
  // Le pseudo du compte fait foi (unique sur le serveur) ; à la première connexion, on réserve celui de l'inscription.
  async function ensurePseudo() {
    if (pseudoChecked) return;
    try {
      const info = await client.rpc('lc_me');
      if (info.pseudo) { pseudoChecked = true; if (save.profile.name !== info.pseudo) { save.profile.name = info.pseudo; save.flags.pseudoChosen = true; P.persist(); } return; }
      const wanted = client.session().user.pseudo || save.profile.name, r = await client.rpc('lc_set_pseudo', { p_name: wanted });
      if (r.error) { view = 'pseudo'; note = A.MESSAGES[r.error] || A.MESSAGES.serveur; U.open(); return; }
      pseudoChecked = true; save.profile.name = r.pseudo; save.flags.pseudoOk = true; save.flags.pseudoChosen = true; P.persist();
    } catch (e) { /* hors ligne : on réessaiera au prochain passage */ }
  }
  // Nouvel appareil : connecté depuis la page du pseudo, le joueur retrouve directement son menu.
  let cameFromOnboard = false;
  function afterLogin() {
    if (!cameFromOnboard || !save.flags.pseudoChosen || view === 'pseudo') return;
    cameFromOnboard = false; UI.go('hub');
  }
  // Changement de pseudo depuis le profil : le serveur doit l'accepter d'abord (unicité et délai de 7 jours).
  U.rename = async name => {
    try {
      const r = await client.rpc('lc_set_pseudo', { p_name: name });
      return r.error ? { ok: false, reason: A.MESSAGES[r.error] || A.MESSAGES.serveur } : { ok: true, name: r.pseudo };
    } catch (e) { return { ok: false, reason: e.code === 'reseau' ? 'Connecte-toi à Internet pour changer de pseudo.' : e.message }; }
  };
  U.detach = () => { engine.detach(); pending = null; sync = { status: 'idle' }; };
  U.signOut = async () => { await client.signOut(); pseudoChecked = false; pending = null; view = 'login'; sync = { status: 'idle' }; badge(); };

  // ───────────── Écran ─────────────
  U.open = () => { if (UI.state() !== 'menu') return; UI.go('account'); };
  UI.RENDER.account = () => render();
  async function act(fn) {
    if (busy) return;
    busy = true; $('accountBox').classList.add('busy'); setError('');
    try { await fn(); }
    catch (e) { setError(e.message || A.MESSAGES.serveur); E.sfx('nope'); }
    finally { busy = false; $('accountBox').classList.remove('busy'); }
  }
  const setError = t => { const n = $('acError'); if (n) n.textContent = t; };
  const button = (label, cls, fn) => { const b = el('button', 'btn ' + (cls || ''), label); b.type = 'button'; b.onclick = () => { E.sfx('click'); fn(); }; return b; };
  const to = (v, msg) => { view = v; note = msg || ''; render(); };
  function field(id, label, type, auto, value) {
    const wrap = el('label', 'ac-field'), input = el('input');
    Object.assign(input, { id, type, autocomplete: auto, value: value || '', required: true, spellcheck: false });
    input.setAttribute('autocapitalize', 'none'); if (type === 'email') input.inputMode = 'email';
    if (id === 'acPseudo') input.maxLength = 16;
    wrap.append(el('span', null, label), input);
    return wrap;
  }
  // Un vrai formulaire : les gestionnaires de mots de passe le reconnaissent, et la touche Entrée le valide.
  function form(fields, submit, onSubmit) {
    const f = el('form', 'ac-form'); f.noValidate = true;
    f.append(...fields);
    const err = el('p', 'field-error'); err.id = 'acError'; err.setAttribute('role', 'alert');
    const b = el('button', 'btn primary', submit); b.type = 'submit';
    f.append(err, b);
    f.onsubmit = ev => { ev.preventDefault(); E.sfx('click'); act(onSubmit); };
    return f;
  }
  const val = id => $(id).value;
  const card = (title, s, extra) => {
    const c = el('div', 'ac-card');
    c.append(el('h4', null, title), mine(el('b', null, s.name)));
    const lines = el('div', 'stat-lines');
    for (const [k, v] of [['Niveau', s.level], ['Éclats', E.fmt(s.coins)], ['Personnages', s.chars], ['Reliques', s.items], ['Meilleur score Run', E.fmt(s.best)], ['Meilleure vague', s.wave], ['Parties jouées', s.games]]) lines.append(el('span', null, k), el('b', null, String(v)));
    c.append(lines);
    if (extra) c.append(extra);
    return c;
  };
  function download() {
    const a = el('a'); a.href = URL.createObjectURL(new Blob([D.exportJson(save)], { type: 'application/json' }));
    a.download = `luma-rush-sauvegarde-${D.dayKey(new Date())}.json`; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }

  const VIEWS = {
    login(box) {
      box.append(el('p', 'ac-intro', 'Retrouve ta progression sur ton Mac, ton PC et ton téléphone. Le jeu reste jouable sans compte.'));
      box.append(form([field('acEmail', 'Adresse e-mail', 'email', 'email', email), field('acPassword', 'Mot de passe', 'password', 'current-password')], 'SE CONNECTER', async () => {
        email = val('acEmail');
        await client.signIn(email, val('acPassword'));
        pseudoChecked = false; to('me'); await syncNow(true);
      }));
      box.append(button('MOT DE PASSE OUBLIÉ ?', 'ac-link', () => { email = val('acEmail'); to('forgot'); }), button('CRÉER UN COMPTE', 'ac-second', () => { email = val('acEmail'); to('signup'); }));
    },
    signup(box) {
      box.append(el('p', 'ac-intro', 'Ta progression actuelle ne sera envoyée qu’avec ton accord.'));
      box.append(form([field('acEmail', 'Adresse e-mail', 'email', 'email', email), field('acPseudo', 'Pseudo', 'text', 'nickname', D.checkName(save.profile.name).ok ? save.profile.name : ''),
        field('acPassword', 'Mot de passe (8 caractères minimum)', 'password', 'new-password'), field('acPassword2', 'Confirme le mot de passe', 'password', 'new-password')], 'CRÉER MON COMPTE', async () => {
        email = val('acEmail');
        const name = D.checkName(val('acPseudo'));
        if (!name.ok) throw new Error(name.reason);
        if (val('acPassword') !== val('acPassword2')) throw new Error(A.MESSAGES.mdp_differents);
        const r = await client.signUp(email, val('acPassword'), name.name, redirect());
        if (r.confirm) to('sent'); else { to('me'); await syncNow(true); }
      }));
      box.append(el('p', 'hint', 'Données gardées : ton adresse e-mail, ton pseudo et ta progression. Le mot de passe est chiffré par le serveur et n’est jamais enregistré par le jeu. Tu peux supprimer ton compte à tout moment.'),
        button('J’AI DÉJÀ UN COMPTE', 'ac-link', () => to('login')));
    },
    sent(box) {
      box.append(el('h3', null, 'Confirme ton adresse'), el('p', 'ac-intro', 'Demande enregistrée. Si cette adresse peut être inscrite, le serveur doit envoyer un lien de confirmation : ouvre-le, puis reviens te connecter.'), mailNote(), mine(el('p', 'ac-email', email)));
      const err = el('p', 'field-error'); err.id = 'acError';
      box.append(err, button('SE CONNECTER', 'primary', () => to('login')), button('RENVOYER L’E-MAIL', '', () => act(async () => { await client.resend(email, redirect()); UI.toast('Nouvelle demande transmise au serveur', '✓'); })));
    },
    forgot(box) {
      box.append(el('p', 'ac-intro', 'Indique ton adresse : tu recevras un lien pour choisir un nouveau mot de passe.'));
      box.append(form([field('acEmail', 'Adresse e-mail', 'email', 'email', email)], 'ENVOYER LE LIEN', async () => { email = val('acEmail'); await client.recover(email, redirect()); to('recover-sent'); }));
      box.append(button('RETOUR À LA CONNEXION', 'ac-link', () => to('login')));
    },
    'recover-sent'(box) {
      box.append(el('h3', null, 'Nouveau mot de passe'), el('p', 'ac-intro', 'Demande enregistrée. Si un compte existe avec cette adresse, le serveur doit envoyer un lien. Après avoir choisi ton nouveau mot de passe, connecte-toi dans le jeu.'), mailNote(), button('SE CONNECTER', 'primary', () => to('login')));
    },
    // Arrivée par le lien de confirmation : le joueur voit de quel compte il s'agit avant tout.
    'confirm-link'(box) {
      box.append(el('h3', null, 'Adresse confirmée ✓'), el('p', 'ac-intro', 'Continuer avec ce compte sur cet appareil ?'), mine(el('p', 'ac-email', pending.user.email)),
        el('p', 'hint', 'Si tu joues depuis l’icône de l’écran d’accueil, ouvre-la et connecte-toi avec ton e-mail et ton mot de passe. Si tu n’as pas demandé cet e-mail, touche « Annuler ».'),
        button('CONTINUER', 'primary', () => act(async () => { client.accept(pending); pending = null; pseudoChecked = false; to('me'); await syncNow(true); })),
        button('ANNULER', '', () => { pending = null; to('login'); }));
    },
    newpass(box) {
      box.append(el('h3', null, 'Nouveau mot de passe'), mine(el('p', 'ac-email', pending.user.email)));
      box.append(form([field('acPassword', 'Nouveau mot de passe (8 caractères minimum)', 'password', 'new-password'), field('acPassword2', 'Confirme le mot de passe', 'password', 'new-password')], 'ENREGISTRER', async () => {
        if (val('acPassword') !== val('acPassword2')) throw new Error(A.MESSAGES.mdp_differents);
        if (val('acPassword').length < 8) throw new Error(A.MESSAGES.mdp_court);
        client.accept(pending);
        await client.updatePassword(val('acPassword'));
        pending = null; pseudoChecked = false; UI.toast('Mot de passe changé', '✓'); to('me'); await syncNow(true);
      }));
      box.append(button('ANNULER', '', () => { pending = null; client.forget(); to('login'); }));
    },
    // Première connexion avec une progression locale et un compte vide.
    link(box) {
      box.append(el('h3', null, 'Transférer ta progression ?'), el('p', 'ac-intro', 'Une sauvegarde a été trouvée sur cet appareil. Ce compte n’en a pas encore.'));
      if (pending.other) box.append(el('p', 'ac-warn', 'Attention : cette progression était liée à un autre compte.'), mine(el('p', 'ac-email', pending.other)));
      box.append(card('Sur cet appareil', pending.local));
      const err = el('p', 'field-error'); err.id = 'acError';
      box.append(err, button('TRANSFÉRER MA PROGRESSION', 'primary', () => act(async () => handle(await engine.link(true)))),
        button('NE PAS LA TRANSFÉRER : COMPTE NEUF', '', () => UI.confirm('Commencer à zéro sur ce compte ?', 'La progression de cet appareil ne sera pas envoyée. Une copie de sécurité reste sur cet appareil.', null, () => act(async () => handle(await engine.link(false, D.freshSave()))))),
        button('ANNULER ET SE DÉCONNECTER', 'ac-link', () => act(async () => { await U.signOut(); render(); })),
        el('p', 'hint', 'Dans tous les cas, une copie de sécurité est gardée sur cet appareil.'));
    },
    conflict(box) {
      const why = { recul: 'La progression de cet appareil est moins avancée que celle de ton compte (copie ancienne ?).', premier: 'Cet appareil et ton compte ont chacun une progression.', 'autre-compte': 'La progression de cet appareil venait d’un autre compte.', appareils: 'Tu as joué sur deux appareils sans qu’ils se synchronisent entre-temps.' };
      box.append(el('h3', null, 'Quelle progression garder ?'), el('p', 'ac-intro', why[pending.kind] || why.appareils), el('p', 'hint', 'Elles ne sont pas additionnées. Celle que tu écartes est conservée en copie.'));
      const when = el('p', 'hint', `Version en ligne enregistrée le ${new Date(pending.updatedAt).toLocaleString(LR.I18n.lang === 'en' ? 'en-GB' : 'fr-FR')}`);
      const grid = el('div', 'ac-cards');
      grid.append(card('Cet appareil', pending.local, button('GARDER CET APPAREIL', 'primary', () => UI.confirm('Garder la progression de cet appareil ?', 'Elle remplacera celle du compte. La version en ligne actuelle sera copiée avant.', null, () => act(async () => handle(await engine.resolve('device', pending)))))),
        card('Mon compte en ligne', pending.online, button('GARDER CELLE DU COMPTE', 'primary', () => UI.confirm('Garder la progression du compte ?', 'Elle remplacera celle de cet appareil, qui sera copiée avant.', null, () => act(async () => handle(await engine.resolve('online', pending)))))));
      const err = el('p', 'field-error'); err.id = 'acError';
      box.append(grid, when, err, button('DÉCIDER PLUS TARD', 'ac-link', () => UI.go('hub')));
    },
    pseudo(box) {
      box.append(el('h3', null, 'Choisis un autre pseudo'), el('p', 'ac-intro', note));
      box.append(form([field('acPseudo', 'Pseudo', 'text', 'nickname')], 'VALIDER', async () => {
        const check = D.checkName(val('acPseudo')); if (!check.ok) throw new Error(check.reason);
        const r = await U.rename(check.name); if (!r.ok) throw new Error(r.reason);
        pseudoChecked = true; save.profile.name = r.name; save.flags.pseudoChosen = true; P.persist(); to('me'); await syncNow(true);
      }));
    },
    me(box) {
      const s = client.session();
      const head = el('div', 'panel ac-me');
      head.append(mine(el('b', null, save.profile.name)), mine(el('small', null, s.user.email)));
      const status = el('p', 'ac-status ' + (['offline', 'error'].includes(sync.status) ? 'wait' : ''), STATUS[sync.status] || STATUS.idle); status.id = 'acStatus'; status.setAttribute('role', 'status');
      if (sync.status === 'error' && sync.message) status.textContent = sync.message;
      box.append(head, status);
      if (pending) box.append(button('RÉSOUDRE MAINTENANT', 'primary', () => to(pending.status)));
      box.append(button('SYNCHRONISER MAINTENANT', 'primary', () => act(async () => { if (pending) { to(pending.status); return; } await syncNow(true); })),
        button('TÉLÉCHARGER UNE COPIE DE MA SAUVEGARDE', '', download),
        button('SE DÉCONNECTER', '', () => UI.confirm('Se déconnecter ?', 'Ta progression reste sur cet appareil. Les changements non synchronisés seront envoyés à ta prochaine connexion.', null, () => act(async () => { await syncNow(true); await U.signOut(); render(); }))),
        el('p', 'hint', 'La synchronisation est automatique au menu : au lancement, après une partie et au retour de la connexion. Les réglages (son, commandes, langue) restent propres à chaque appareil.'),
        button('SUPPRIMER MON COMPTE', 'danger ac-delete', () => UI.confirm('Supprimer le compte ?', 'Le compte et la sauvegarde en ligne seront effacés définitivement. La progression de cet appareil est conservée. Tape SUPPRIMER pour confirmer.', LR.T('SUPPRIMER'), () => act(async () => {
          await client.rpc('lc_delete_account'); client.forget(); U.detach(); pseudoChecked = false; UI.toast('Compte supprimé', '✓'); to('login');
        }))));
    },
  };
  function render() {
    const box = $('accountBox'); box.textContent = '';
    badge();
    if (!client.configured) { box.append(el('p', 'ac-intro', 'Les comptes ne sont pas encore activés. Ta progression est enregistrée sur cet appareil.')); return; }
    let v = view;
    if (!['confirm-link', 'newpass', 'sent', 'recover-sent'].includes(v)) {
      if (!client.session() && !['login', 'signup', 'forgot'].includes(v)) v = view = 'login';
      if (client.session() && ['login', 'signup', 'forgot'].includes(v)) v = view = 'me';
    }
    if ((v === 'link' || v === 'conflict') && !pending) v = view = 'me';
    if (note && v === 'login') box.append(el('p', 'ac-warn', note));
    VIEWS[v](box);
  }

  // ───────────── Branchements ─────────────
  $('accountBtn').onclick = () => { cameFromOnboard = false; if (pending) view = pending.status; U.open(); };
  $('settingsAccountBtn').onclick = () => U.open();
  $('obAccount').onclick = () => { cameFromOnboard = true; view = 'login'; UI.go('account'); };
  // Tant que le pseudo n'est pas choisi (sur cet appareil ou récupéré du compte), « Retour » ramène à sa page.
  $('accountBack').onclick = () => { E.sfx('click'); cameFromOnboard = false; UI.go(save.flags.pseudoChosen ? 'hub' : 'onboard'); };

  let timer = null;
  P.onSaved = () => { clearTimeout(timer); timer = setTimeout(() => { if (UI.state() === 'menu') syncNow(false); }, 4000); };
  addEventListener('online', () => syncNow(false));
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - last > 5000) syncNow(false); });
  setInterval(() => { if (!document.hidden && Date.now() - last > 60000) syncNow(false); }, 15000);

  async function arriveFromLink() {
    const link = fromLink; fromLink = null;
    if (!client.configured) return false;
    if (link.error) { view = 'login'; note = A.MESSAGES[link.error]; UI.go('account'); return true; }
    try { pending = await client.verifyTokens(link); }
    catch (e) { pending = null; view = 'login'; note = e.message; UI.go('account'); return true; }
    view = link.type === 'recovery' ? 'newpass' : 'confirm-link'; UI.go('account'); return true;
  }
  // Appelé au démarrage, et par les tests après avoir configuré un serveur local.
  U.start = async () => { init(); badge(); if (fromLink && await arriveFromLink()) return; if (U.signedIn()) { view = 'me'; syncNow(false); } };
  U.start();
})(window.LR = window.LR || {});
