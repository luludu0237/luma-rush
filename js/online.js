/* Luma Rush — classement privé en ligne (Supabase par son API REST, sans bibliothèque). Le jeu reste jouable sans réseau. */
'use strict';
(function (root) {
  const SESSION = 'luma-online-session', PENDING = 'luma-online-pending'; // séparés de la sauvegarde : jamais exportés avec elle
  const MESSAGES = {
    reseau: 'Connexion impossible. Vérifie Internet puis réessaie.',
    code_invalide: 'Code d’invitation inconnu. Vérifie-le avec ton ami.',
    trop_d_essais: 'Trop de codes erronés : patiente un quart d’heure.',
    groupe_plein: 'Ce groupe est complet (30 joueurs).',
    trop_de_groupes: 'Limite atteinte : 10 groupes rejoints, dont 3 créés.',
    nom_invalide: 'Nom du groupe : 3 à 24 caractères, sans insulte.',
    profil_invalide: 'Pseudo ou avatar refusé par le serveur.',
    pas_membre: 'Tu ne fais plus partie de ce groupe.',
    interdit: 'Action réservée au créateur du groupe.',
    anonyme_desactive: 'Connexion invitée désactivée sur le serveur (Supabase : Authentication → Sign In / Providers → Anonymous).',
    base_absente: 'La base du classement n’est pas encore installée.',
    trop_de_demandes: 'Trop de demandes : patiente un moment.',
    score_refuse: 'Score refusé par le serveur.',
    session_perdue: 'Ta connexion au classement a expiré. Rejoins ton groupe avec son code.',
    ancien_refus: 'L’ancien serveur refuse la connexion pour le moment. Rien n’est perdu : réessaie plus tard.',
    ancienne_session: 'Ton ancienne connexion n’est plus valable : rien ne peut être récupéré depuis cet appareil.',
    profil_manquant: 'Profil en ligne absent : il sera recréé à ta prochaine partie.',
  };
  const fail = code => Object.assign(new Error(MESSAGES[code] || 'Erreur du serveur. Réessaie plus tard.'), { code });

  // Refuse toute clé secrète : elle contournerait les règles de sécurité et ne doit jamais être publiée.
  function isPublicKey(key) {
    if (/^sb_publishable_[A-Za-z0-9_-]{10,}$/.test(key)) return true;
    try { return JSON.parse(atob(key.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).role === 'anon'; } catch (e) { return false; }
  }

  // Client minimal, testable sans navigateur : fetch et stockage sont fournis par l'appelant.
  function makeClient(cfg, fetchFn, store, sessionKey = SESSION) {
    const base = String(cfg.supabaseUrl || '').replace(/\/+$/, ''), key = String(cfg.supabaseKey || '');
    const configured = /^(https:\/\/[^/]+|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?)$/.test(base) && isPublicKey(key);
    const read = k => { try { return JSON.parse(store.getItem(k)); } catch (e) { return null; } };
    const write = (k, v) => { try { if (v == null) store.removeItem(k); else store.setItem(k, JSON.stringify(v)); } catch (e) { /* stockage bloqué */ } };
    // Bascule vers une nouvelle base (cfg.previousSupabaseUrl) : la session de l'ancienne adresse est reprise et rafraîchie sur la
    // nouvelle (comptes et jetons transférés, voir MIGRATION-SUPABASE.md) au lieu de créer un nouveau joueur.
    const prev = String(cfg.previousSupabaseUrl || '').replace(/\/+$/, '');
    // Retour arrière (configuration remise sur l'autre base) : la session gardée pour cette adresse (clé « …@adresse ») est reprise.
    const session = () => {
      const s = read(sessionKey);
      if (s && (s.url === base || (prev && prev !== base && s.url === prev)) && s.refresh_token) return s;
      const kept = read(sessionKey + '@' + base);
      return kept && kept.url === base && kept.refresh_token ? kept : null; // toute autre session (autre projet) est ignorée, jamais envoyée
    };
    async function call(path, body, token) {
      let res, data = null;
      const headers = { apikey: key, 'Content-Type': 'application/json' };
      if (token) headers.Authorization = 'Bearer ' + token;
      try { res = await fetchFn(base + path, { method: 'POST', headers, body: JSON.stringify(body || {}) }); } catch (e) { throw fail('reseau'); }
      try { const t = await res.text(); data = t ? JSON.parse(t) : null; } catch (e) { /* réponse sans JSON */ }
      if (res.ok) return data;
      const msg = String((data && (data.message || data.msg || data.error_code)) || '');
      const code = res.status === 429 ? 'trop_de_demandes' : /anonymous/i.test(msg) ? 'anonyme_desactive' : data && data.code === 'PGRST202' ? 'base_absente' : res.status >= 500 ? 'reseau' : msg;
      throw Object.assign(fail(code), { status: res.status });
    }
    function keep(d) {
      if (!d || !d.access_token) throw fail('serveur');
      const cur = read(sessionKey);
      if (cur && cur.url && cur.url !== base) write(sessionKey + '@' + cur.url, cur); // identité de l'autre base gardée pour un retour arrière
      write(sessionKey + '@' + base, null);
      write(sessionKey, { url: base, access_token: d.access_token, refresh_token: d.refresh_token, expires_at: Date.now() + (d.expires_in || 3600) * 1000 });
      return d.access_token;
    }
    let pending = null; // un seul rafraîchissement à la fois : le jeton de rafraîchissement ne sert qu'une fois
    function token(force) {
      const s = session();
      if (s && !force && s.url === base && s.expires_at - Date.now() > 60000) return Promise.resolve(s.access_token); // jeton d'une ancienne base : à rafraîchir
      if (!pending) pending = (async () => {
        if (!s) { if (cfg.noSignup) throw fail('session_perdue'); return keep(await call('/auth/v1/signup', {})); } // récupération : jamais de compte créé sur l'ancienne base
        try { return keep(await call('/auth/v1/token?grant_type=refresh_token', { refresh_token: s.refresh_token })); }
        catch (e) { // une panne réseau ne doit jamais faire perdre l'identité du joueur
          // Récupération : seul un jeton déclaré mort (400) efface la session ; une clé refusée (401/403) la garde pour plus tard.
          if (cfg.noSignup && (e.status === 401 || e.status === 403)) throw fail('ancien_refus');
          if (e.status === 400 || e.status === 401 || e.status === 403) { // refusé : nouvelle identité au prochain appel, jamais de boucle
            write(sessionKey, null); write(sessionKey + '@' + base, null);
            if (s.url !== base) write(sessionKey + '@' + s.url, s); // la session de l'autre base reste gardée pour un retour arrière
            throw fail('session_perdue');
          }
          throw e;
        }
      })().finally(() => { pending = null; });
      return pending;
    }
    async function rpc(name, args) {
      try { return await call('/rest/v1/rpc/' + name, args, await token()); }
      catch (e) { if (e.status !== 401) throw e; return call('/rest/v1/rpc/' + name, args, await token(true)); }
    }
    // Scores en attente : gardés tant que l'échec vient du réseau.
    let flushing = null;
    function flush() {
      if (!flushing) flushing = (async () => {
        const results = [];
        for (let list = read(PENDING) || []; list.length && session(); list = read(PENDING) || []) {
          let r;
          try { r = await rpc('lr_submit_score', list[0]); }
          catch (e) { if (e.code === 'reseau' || e.code === 'trop_de_demandes') break; r = { error: e.code }; }
          write(PENDING, (read(PENDING) || []).filter(p => p.p_ticket !== list[0].p_ticket));
          // Numéro de partie joint sans changer le contenu de la réponse du serveur.
          results.push(Object.defineProperty(Object.assign({}, r), 'ticket', { value: list[0].p_ticket }));
        }
        return results;
      })().finally(() => { flushing = null; });
      return flushing;
    }
    const queue = entry => write(PENDING, (read(PENDING) || []).concat(entry).slice(-10));
    return { configured, session, rpc, queue, flush, waiting: () => (read(PENDING) || []).length };
  }

  // ───────────── Récupération progressive (ancienne base → nouvelle, sans accès propriétaire) ─────────────
  // Chaque joueur relit, avec SA session de l'ancienne base, ce que la 4.7 lui montrait (ses groupes, son meilleur score dans ces
  // groupes), puis l'envoie à la nouvelle base (lr_recover). Rien n'est jamais écrit sur l'ancienne base (pas de compte créé : noSignup),
  // aucun jeton n'est envoyé à la nouvelle, la sauvegarde de jeu n'est jamais touchée. Copie locale : RECUP (sans jeton).
  const RECUP = 'luma-recup';
  const FINAL = ['recree', 'nouveau_code', 'rejoint', 'rejoint_createur', 'deja'];
  const recovery = {
    // Source configurée (cfg.recoverFrom) et différente de la base actuelle.
    source(cfg) { const r = cfg && cfg.recoverFrom, url = r && String(r.supabaseUrl || '').replace(/\/+$/, ''); return url && url !== String(cfg.supabaseUrl || '').replace(/\/+$/, '') ? { supabaseUrl: url, supabaseKey: r.supabaseKey } : null; },
    keyFor: url => SESSION + '@' + url,
    read(store) { try { return JSON.parse(store.getItem(RECUP)); } catch (e) { return null; } },
    write(store, v) { try { store.setItem(RECUP, JSON.stringify(v)); } catch (e) { /* stockage bloqué */ } },
    // Range la session de l'ancienne base sous sa clé propre (la plus récente gagne) ; vrai si elle existe.
    prepare(store, url) {
      const get = k => { try { return JSON.parse(store.getItem(k)); } catch (e) { return null; } }, main = get(SESSION), key = recovery.keyFor(url);
      if (main && main.url === url && main.refresh_token) { store.setItem(key, JSON.stringify(main)); store.removeItem(SESSION); }
      const kept = get(key); return !!(kept && kept.url === url && kept.refresh_token);
    },
    // Disponible : source configurée, et soit une ancienne session, soit une récupération commencée et pas finie.
    available(cfg, store) { const src = recovery.source(cfg), r = recovery.read(store); if (!src || (r && r.done)) return false;
      if (String(cfg.previousSupabaseUrl || '').replace(/\/+$/, '') === src.supabaseUrl) return false; // comptes importés : la reprise de session suffit
      return !!r || recovery.prepare(store, src.supabaseUrl); },
    // Lecture seule sur l'ancienne base : mes groupes, mon meilleur score par mode (tel que lu dans le classement de mes groupes).
    async collect(old) {
      const groups = (await old.rpc('lr_my_groups')) || [], out = [], scores = {}; let me = null, name = null;
      for (const g of groups) {
        const rows = (await old.rpc('lr_board', { p_group: g.id })) || [], mine = rows.find(r => r.me);
        if (mine) { me = mine.id; name = mine.name; for (const m of ['run', 'battle']) if (mine[m] && (!scores[m] || mine[m].score > scores[m].score)) scores[m] = mine[m]; }
        out.push({ old_id: g.id, name: g.name, code: g.code, owner: !!g.owner, members: g.members });
      }
      return { oldUser: me, name, groups: out, scores, at: Date.now(), results: {}, done: false };
    },
    // Envoi idempotent à la nouvelle base, puis vérification : chaque groupe repris figure bien dans mes groupes.
    async send(cur, snap) {
      if (!snap.oldUser) return Object.assign(snap, { done: true, verified: true, empty: true });
      const r = await cur.rpc('lr_recover', { p_old_user: snap.oldUser, p_groups: snap.groups.map(({ old_id, name, code, owner }) => ({ old_id, name, code, owner })), p_scores: snap.scores });
      for (const g of (r && r.groups) || []) snap.results[g.old_id] = { status: g.status, code: g.code || null };
      const mine = new Set(((await cur.rpc('lr_my_groups')) || []).map(g => g.code));
      snap.verified = snap.groups.every(g => { const x = snap.results[g.old_id]; return x && (!FINAL.includes(x.status) || mine.has(x.code)); });
      snap.scoresRefused = !!(r && r.scores_refuses); snap.scoresSent = (r && r.scores) || 0;
      snap.done = snap.verified && snap.groups.every(g => snap.results[g.old_id]);
      snap.sentAt = Date.now();
      return snap;
    },
  };

  // Classé par score (RUN) ou par vague puis score (BATTLE) ; les égalités partagent le même rang.
  function rank(rows, m) {
    const val = r => (r[m] ? [m === 'battle' ? r[m].wave : r[m].score, r[m].score] : [-1, -1]);
    const sorted = rows.slice().sort((a, b) => val(b)[0] - val(a)[0] || val(b)[1] - val(a)[1] || a.name.localeCompare(b.name));
    let place = 0, prev = '';
    return sorted.map((r, i) => { const k = val(r).join(); if (k !== prev) { place = i + 1; prev = k; } return Object.assign({ place: r[m] ? place : null }, r); });
  }
  // Amis dont le résultat a changé depuis la lecture précédente (seen : mémoire d'un groupe et d'un mode, mise à jour ici).
  function news(seen, rows, m) {
    const first = !seen.size, out = [];
    for (const r of rows) {
      const v = JSON.stringify(r[m] || null);
      if (!first && r[m] && !r.me && seen.get(r.id) !== v && seen.has(r.id)) out.push(r.id);
      seen.set(r.id, v);
    }
    return out;
  }

  // Invitation : le code voyage dans le lien. Il n'est que pré-rempli : rejoindre reste un geste du joueur.
  const CODE = /^[A-HJ-NP-Z2-9]{10}$/;
  const inviteUrl = (base, code) => `${String(base).split(/[?#]/)[0]}?groupe=${encodeURIComponent(code)}`;
  function codeFromSearch(search) {
    const m = /[?&]groupe=([^&#]*)/.exec(String(search || ''));
    if (!m) return null;
    let v = ''; try { v = decodeURIComponent(m[1]).toUpperCase().replace(/[^A-Z0-9]/g, ''); } catch (e) { return null; }
    return CODE.test(v) ? v : null;
  }
  // Ce que le joueur lit à la fin d'une partie classée. mine : réponse du serveur pour CETTE partie (ou undefined : encore en attente).
  function outcome(mine) {
    if (!mine) return { ok: false, text: 'Hors ligne : ton score est gardé et sera envoyé plus tard.' };
    if (mine.error) return { ok: false, text: MESSAGES[mine.error] || MESSAGES.score_refuse };
    return { ok: true, text: mine.best ? 'Score envoyé : nouveau record au classement en ligne !' : 'Score envoyé. Ton record du classement reste meilleur.' };
  }

  // Classement mondial (migration 20261201000000) : inscrit par défaut, retrait dans les Réglages, pages de 50, ma position.
  const world = {
    board: (c, mode, page = 0) => c.rpc('lr_world_board', { p_mode: mode, p_page: page }),
    optin: (c, visible) => c.rpc('lr_world_optin', { p_visible: !!visible }),
  };
  if (typeof module !== 'undefined' && module.exports) { module.exports = { makeClient, isPublicKey, MESSAGES, rank, news, inviteUrl, codeFromSearch, outcome, world, recovery }; return; }

  // ───────────── Jeu et interface ─────────────
  const LR = root.LR, D = LR.D, E = LR.E, P = LR.P, Pr = LR.Pr, O = (LR.Online = { codeFromSearch });
  const $ = E.$, save = P.save, fmt = n => E.fmt(n);
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  let client = null;
  const netFetch = (u, o) => fetch(u, Object.assign({ signal: AbortSignal.timeout ? AbortSignal.timeout(12000) : undefined }, o));
  const api = () => client || (client = makeClient(LR.CONFIG, netFetch, localStorage));
  // Client avec sa propre identité invitée (signalements), sans effet sur le classement entre amis.
  O.separate = sessionKey => makeClient(LR.CONFIG, netFetch, localStorage, sessionKey);
  O.reset = () => { client = null; ready = null; };
  O.worldBoard = (mode, page) => world.board(api(), mode, page);
  O.worldOptIn = visible => world.optin(api(), visible);
  O.profileSync = () => profileSync();
  const toast = (a, b) => LR.UI.toast(a, b);

  let ticket = null;
  O.begin = function (mode) {
    const c = api();
    // mode vide (partie EASY) : aucun ticket, donc aucun score ne peut partir au classement
    // La vraie raison d'un échec est gardée pour la dire au joueur à la fin.
    // Classement mondial accepté (Réglages) : l'identité invitée et le profil sont créés ici, sans rien demander au joueur.
    const join = mode && c.configured && (c.session() || save.opts.worldVisible);
    if (!c.session()) ready = null; // nouvelle identité invitée : son profil reste à créer
    ticket = join ? prepare().then(() => c.rpc('lr_start_game', { p_mode: mode })).catch(e => { if (e.code === 'profil_manquant') ready = null; return { failed: e.message }; }) : null;
  };
  // Une fois par lancement, avant la première partie classée : un retrait du classement mondial en attente est appliqué d'abord
  // (jamais de score visible contre l'avis du joueur), puis le pseudo et l'avatar actuels sont envoyés.
  let ready = null;
  const prepare = () => ready || (ready = (async () => {
    if (save.opts.worldVisible) await profileSync().catch(e => { if (e.code !== 'profil_invalide') throw e; }); // pseudo refusé : parties entre amis inchangées
    if (save.opts.worldPending) await O.worldSync().catch(e => { if (e.code !== 'base_absente') throw e; }); // sans classement mondial, rien à retirer
  })().catch(e => { ready = null; throw e; }));
  O.worldSync = async () => { await world.optin(api(), save.opts.worldVisible); save.opts.worldPending = false; P.persist(); };
  let sending = Promise.resolve();
  // Renvoie l'état de l'envoi de la partie ({ ok, text }), ou null si elle n'est pas classée.
  O.finish = sum => { const p = send(sum).catch(() => outcome(undefined)); sending = p; return p; };
  async function send(sum) {
    const t = ticket; ticket = null;
    if (!t || sum.easy || sum.hard) return null;
    const id = await t;
    if (!id || id.failed) return { ok: false, text: `Score non classé. ${id && id.failed ? id.failed : ''}`.trim() };
    const int = v => Math.max(0, Math.floor(v || 0)), run = sum.mode === 'run';
    api().queue({ p_ticket: id, p_score: int(sum.score), p_dist: run ? int(sum.dist) : 0, p_wave: run ? 0 : int(sum.wave), p_kills: run ? 0 : int(sum.kills) });
    const results = await api().flush();
    return outcome(results.find(r => r.ticket === id));
  }
  O.hasAccount = () => api().configured && !!api().session();
  // Ouvre le classement sur un mode précis ; play ajoute le lancement d'une partie BATTLE (« Jouer avec mes amis »).
  let play = false;
  O.focus = (m, withPlay) => { if (m) mode = m; play = !!withPlay; };
  const memory = new Map(), fresh = new Map(); // dernières valeurs lues ; amis à marquer « NOUVEAU » (1 minute)
  function report(results) {
    if (results.some(r => r.best)) toast('Nouveau record envoyé au classement', '★');
    else if (results.some(r => r.error)) toast(MESSAGES.score_refuse, '✕');
  }

  let groups = null, current = null, mode = 'run', adding = false, busy = false, timer = null, view = 0, recovering = false;
  const boardOpen = () => $('board').classList.contains('on') && !$('onlineBox').hidden;
  O.stop = () => { clearInterval(timer); timer = null; };

  const profileSync = () => api().rpc('lr_set_profile', { p_name: save.profile.name, p_avatar: save.profile.avatar });
  async function act(fn) {
    if (busy) return;
    busy = true; $('onlineBox').classList.add('busy');
    try { await fn(); }
    catch (e) { toast(e.message, '✕'); status(e.message, true); }
    finally { busy = false; $('onlineBox').classList.remove('busy'); }
  }
  function status(text, error) { const s = $('olStatus'); if (s) { s.textContent = text || ''; s.classList.toggle('error', !!error); } }
  const button = (label, cls, fn) => { const b = el('button', 'btn ' + (cls || ''), label); b.type = 'button'; b.onclick = () => { E.sfx('click'); fn(); }; return b; };
  function field(id, placeholder, max, action, label) {
    const row = el('div', 'ol-form'), input = el('input'), b = button(action, 'primary', () => label(input.value));
    Object.assign(input, { id, placeholder, maxLength: max, autocomplete: 'off', spellcheck: false });
    input.setAttribute('aria-label', placeholder);
    input.onkeydown = e => { if (e.key === 'Enter') b.click(); };
    row.append(input, b);
    return row;
  }
  const enter = async id => { current = id; adding = false; groups = await api().rpc('lr_my_groups'); build(); await loadBoard(); };

  let invite = null;
  O.invite = code => { invite = code; };
  function joinForms(box) {
    const me = el('div', 'setline ol-me');
    me.append(Pr.identity(40), button('MODIFIER PSEUDO ET AVATAR', '', () => Pr.openEditor('board')));
    const steps = el('ol', 'ol-steps');
    for (const t of ['Un joueur crée le groupe et touche « Inviter un ami ».', 'L’ami ouvre le lien reçu et touche « Rejoindre ».', 'Chacun joue quand il veut : les meilleurs scores sont comparés.']) steps.append(el('li', null, t));
    box.append(el('p', 'ol-intro', 'Défie tes amis au score. Ce n’est pas une partie en direct à plusieurs.'), steps, me, el('h3', null, invite ? 'Tu as reçu une invitation' : 'Rejoindre avec un code'),
      field('olCode', 'Code d’invitation', 14, 'REJOINDRE', v => act(async () => {
        if (!v.trim()) throw fail('code_invalide');
        await profileSync();
        const r = await api().rpc('lr_join_group', { p_code: v });
        if (r.error) throw fail(r.error);
        invite = null; toast('Groupe rejoint', '✓'); await enter(r.id);
      })),
      el('h3', null, 'Ou créer un groupe privé'),
      field('olName', 'Nom du groupe', 24, 'CRÉER', v => act(async () => {
        if (v.trim().length < 3 || D.isInsult(v)) throw fail('nom_invalide');
        await profileSync();
        const id = await api().rpc('lr_create_group', { p_name: v });
        toast('Groupe créé : partage son code', '✓'); await enter(id);
      })),
      el('p', 'hint', 'Seuls les membres du groupe voient son classement. Les parties jouées après l’inscription comptent. Sur iPhone, le jeu ajouté à l’écran d’accueil et Safari ont chacun leur compte : rejoins avec celui où tu joues.'));
    if (invite) { const i = box.querySelector('#olCode'); if (i) i.value = invite; }
  }

  // ───────────── « Récupérer mes données » (facultatif, jamais bloquant) ─────────────
  const R = recovery, src = () => R.source(LR.CONFIG);
  const oldClient = () => (R.prepare(localStorage, src().supabaseUrl), makeClient(Object.assign({}, src(), { noSignup: true }), netFetch, localStorage, R.keyFor(src().supabaseUrl)));
  const STATUS = { recree: 'recréé avec le même code', nouveau_code: 'recréé avec un nouveau code', rejoint: 'rejoint', rejoint_createur: 'rejoint, tu en es à nouveau le créateur',
    deja: 'déjà récupéré', refuse: 'refusé (code différent)', groupe_plein: 'groupe plein (30 joueurs)', trop_de_groupes: 'trop de groupes (10 au plus)',
    trop_d_essais: 'trop d’essais : réessaie dans 15 minutes', invalide: 'données illisibles' };
  function recoverEntry(box) {
    if (!R.available(LR.CONFIG, localStorage)) return;
    const line = el('div', 'setline ol-recup');
    line.append(el('span', null, 'Tes groupes d’amis étaient sur l’ancien serveur.'), button('RÉCUPÉRER MES DONNÉES', '', () => { recovering = true; build(); }));
    box.append(line);
  }
  function recoverView(box) {
    const snap = R.read(localStorage);
    box.append(el('h3', null, 'Récupérer mes données'),
      el('p', 'ol-intro', 'Le classement en ligne a changé de serveur. Ta progression (personnages, éclats, succès, records) est sur cet appareil : elle ne change pas. Tu peux reprendre tes groupes d’amis et ton meilleur score depuis l’ancien serveur.'));
    const back = button('PLUS TARD', '', () => { recovering = false; build(); loadBoard(); });
    if (!snap) {
      box.append(el('p', 'hint', 'Lecture seule : rien n’est modifié sur l’ancien serveur, et seules tes propres données sont lues.'),
        button('VOIR CE QUI EST RÉCUPÉRABLE', 'primary', () => act(async () => {
          let got;
          try { got = await R.collect(oldClient()); } catch (e) { throw e.code === 'session_perdue' ? fail('ancienne_session') : e; }
          R.write(localStorage, got); build();
        })), back);
      return;
    }
    const list = el('ul', 'ol-recup-list');
    if (!snap.groups.length) list.append(el('li', null, 'Aucun groupe sur l’ancien serveur.'));
    for (const g of snap.groups) {
      const r = snap.results[g.old_id], li = el('li');
      const n = el('b', null, D.safeName(g.name, 'Groupe')); n.setAttribute('translate', 'no');
      li.append(n, el('small', null, `${g.members} joueur${g.members > 1 ? 's' : ''}`));
      if (g.owner) li.append(el('small', null, 'créé par toi'));
      if (r) li.append(el('em', FINAL.includes(r.status) ? 'ok' : 'ko', STATUS[r.status] || r.status));
      if (r && r.code && r.status === 'nouveau_code') { const c = el('code', null, r.code); c.setAttribute('translate', 'no'); li.append(c); }
      list.append(li);
    }
    const sc = snap.scores || {};
    if (sc.run) list.append(el('li', null, `Ancien record RUN : ${fmt(sc.run.score)} (non vérifié)`));
    if (sc.battle) list.append(el('li', null, `Ancien record BATTLE : vague ${sc.battle.wave} (non vérifié)`));
    box.append(el('h4', null, snap.sentAt ? 'Résultat' : 'Récupérable'), list,
      el('p', 'hint', 'Non récupérable : les scores de tes amis (chacun récupère les siens), le rang exact, les groupes quittés. Les anciens scores sont affichés à part, comme « non vérifiés ».'));
    if (snap.done) {
      box.append(el('p', 'ol-status', snap.verified ? 'Récupération terminée et vérifiée ✓' : 'Récupération terminée.'), button('TERMINER', 'primary', () => { recovering = false; groups = null; load(); }));
      return;
    }
    box.append(button(snap.sentAt ? 'RÉESSAYER' : 'RÉCUPÉRER', 'primary', () => act(async () => {
      await profileSync();
      R.write(localStorage, await R.send(api(), snap)); groups = null;
      const d = R.read(localStorage); toast(d.done ? 'Données récupérées' : 'Récupération incomplète : réessaie', d.done ? '✓' : '✕'); build();
    })), back);
  }

  function build() {
    const box = $('onlineBox'); box.textContent = '';
    const st = el('p', 'ol-status'); st.id = 'olStatus'; st.setAttribute('role', 'status');
    box.append(st);
    if (recovering) { recoverView(box); return; }
    const g = groups && groups.find(x => x.id === current);
    if (!g || adding || invite) {
      joinForms(box);
      if (g) box.append(button('RETOUR AU CLASSEMENT', '', () => { adding = false; invite = null; build(); loadBoard(); }));
      recoverEntry(box);
      return;
    }
    if (groups.length > 1) {
      const pick = el('div', 'tabs wide');
      for (const x of groups) { const b = el('button', x.id === current ? 'on' : '', D.safeName(x.name, 'Groupe')); b.setAttribute('translate', 'no'); b.onclick = () => { current = x.id; build(); loadBoard(); }; pick.append(b); }
      box.append(pick);
    }
    const head = el('div', 'panel ol-group'), info = el('div');
    const gname = el('b', null, D.safeName(g.name, 'Groupe')); gname.setAttribute('translate', 'no');
    info.append(gname, el('small', null, `${g.members} joueur${g.members > 1 ? 's' : ''}`), el('code', null, g.code));
    head.append(info, button('INVITER UN AMI', 'primary', () => share(g)));
    const tabs = el('div', 'tabs');
    for (const [id, name] of [['run', 'RUN'], ['battle', 'BATTLE']]) { const b = el('button', id === mode ? 'on' : '', name); b.dataset.m = id; b.onclick = () => { mode = id; build(); loadBoard(); }; tabs.append(b); }
    const list = el('div', 'ol-list'); list.id = 'olList';
    const summary = el('p', 'ol-summary'); summary.id = 'olSummary';
    let launch = null;
    if (play && mode === 'battle') {
      launch = el('div', 'ol-launch');
      launch.append(button('▶ LANCER MA PARTIE BATTLE', 'primary big', () => LR.UI.playBattle()),
        el('p', 'hint', 'Chacun joue quand il veut sur son appareil. Ton meilleur score BATTLE compte dans tous tes groupes.'));
    }
    const actions = el('div', 'row');
    actions.append(button('ACTUALISER', '', () => loadBoard()), button('AUTRE GROUPE', '', () => { adding = true; build(); }),
      button('QUITTER LE GROUPE', 'danger', () => LR.UI.confirm('Quitter le groupe ?', `Tu ne verras plus le classement de « ${g.name} ». Ta progression dans le jeu est conservée.`, null, () => act(async () => {
        await api().rpc('lr_leave_group', { p_group: g.id }); toast('Groupe quitté', '✓'); current = null; await load();
      }))));
    if (g.owner) actions.append(button('NOUVEAU CODE', '', () => LR.UI.confirm('Changer le code ?', 'L’ancien code ne fonctionnera plus. Les membres actuels restent dans le groupe.', null, () => act(async () => {
      await api().rpc('lr_new_code', { p_group: g.id }); toast('Nouveau code créé', '✓'); await enter(g.id);
    }))));
    box.append(head, ...(launch ? [launch] : []), tabs, summary, list, actions);
    recoverEntry(box);
  }

  function share(g) {
    const text = LR.T(`Défie-moi sur Luma Rush ! Rejoins mon groupe « ${D.safeName(g.name, 'Groupe')} » (code ${g.code})`);
    const url = inviteUrl(/^https:/.test(location.protocol) ? location.href : 'https://luludu0237.github.io/luma-rush/', g.code);
    const copy = () => (navigator.clipboard ? navigator.clipboard.writeText(`${text} : ${url}`).then(() => toast('Invitation copiée', '✓'), () => toast('Code : ' + g.code, 'ℹ')) : toast('Code : ' + g.code, 'ℹ'));
    if (navigator.share) navigator.share({ text, url }).catch(e => { if (e.name !== 'AbortError') copy(); }); else copy();
  }

  async function loadBoard() {
    const g = groups && groups.find(x => x.id === current), mine = ++view, m = mode;
    if (!g || adding || invite) return;
    try {
      const rows = await api().rpc('lr_board', { p_group: g.id });
      const list = $('olList'); if (mine !== view || !list) return;
      list.textContent = '';
      const key = g.id + m;
      if (!memory.has(key)) memory.set(key, new Map());
      const changed = news(memory.get(key), rows || [], m);
      for (const id of changed) fresh.set(key + id, Date.now() + 60000);
      if (changed.length) toast(changed.length > 1 ? 'Nouveaux scores de tes amis' : `Nouveau score de ${D.safeName(rows.find(r => r.id === changed[0]).name, 'un ami')}`, '★');
      const total = (rows || []).length, scored = (rows || []).filter(r => r[m]).length;
      $('olSummary').textContent = `${total} membre${total > 1 ? 's' : ''} · ${scored} avec un score ${m.toUpperCase()}` + (total > scored ? ` · ${total - scored} sans score` : '');
      for (const r of rank((rows || []).map(x => Object.assign({}, x, { name: D.safeName(x.name, 'Joueur') })), m)) {
        const avatar = D.byId(D.CHARACTERS, r.avatar) ? r.avatar : 'luma';
        const row = el('div', 'ol-row' + (r.me ? ' me' : '') + (r[m] ? '' : ' empty') + (r.place && r.place <= 3 ? ' top' + r.place : ''));
        const who = el('span', 'identity'); const rn = el('b', null, r.name); rn.setAttribute('translate', 'no'); who.append(Pr.avatar(36, avatar, 'default'), rn);
        if (r.me) who.append(el('em', null, 'MOI'));
        else if (fresh.get(key + r.id) > Date.now()) who.append(el('em', 'new', 'NOUVEAU'));
        const score = el('span', 'ol-score');
        if (r[m]) score.append(el('b', null, m === 'run' ? fmt(r[m].score) : 'Vague ' + r[m].wave), el('small', null, m === 'run' ? fmt(r[m].dist) + ' m' : `${fmt(r[m].score)} pts · ${r[m].kills} ennemis`));
        else score.append(el('small', null, 'Pas encore de score'));
        const old = r.ancien && r.ancien[m]; // score repris de l'ancien serveur : affiché à part, jamais classé
        if (old) score.append(el('small', 'ol-old', m === 'run' ? `Ancien : ${fmt(old.score)} (non vérifié)` : `Ancien : vague ${old.wave} (non vérifié)`));
        row.append(el('span', 'ol-place', r.place ? String(r.place) : '–'), who, score);
        if (g.owner && !r.me) {
          const x = el('button', 'ol-kick', '×'); x.setAttribute('aria-label', 'Retirer ' + r.name);
          x.onclick = () => LR.UI.confirm('Retirer ce joueur ?', `${r.name} sera retiré du groupe et le code d’invitation changera.`, null, () => act(async () => {
            await api().rpc('lr_remove_member', { p_group: g.id, p_user: r.id }); toast('Joueur retiré, nouveau code créé', '✓'); await enter(g.id);
          }));
          row.append(x);
        }
        list.append(row);
      }
      status(`Actualisé à ${new Date().toLocaleTimeString(LR.I18n.lang === 'en' ? 'en-GB' : 'fr-FR')} · mise à jour automatique`);
    } catch (e) {
      if (mine !== view) return;
      status(e.message, true);
      if (e.code === 'pas_membre') { current = null; load(); }
    }
  }

  async function load() {
    const c = api(), box = $('onlineBox');
    if (!c.session()) { groups = []; build(); return; } // aucun compte créé tant que le joueur n'a rien demandé
    if (!groups) { box.textContent = ''; box.append(el('p', 'ol-status', 'Connexion au classement…')); }
    try {
      await sending;
      report(await c.flush());
      groups = (await c.rpc('lr_my_groups')) || [];
      if (!groups.some(g => g.id === current)) current = groups.length ? groups[0].id : null;
      if (current) profileSync().catch(() => {});
      build(); await loadBoard();
    } catch (e) {
      if (e.code === 'session_perdue') { groups = []; build(); status(e.message, true); return; }
      box.textContent = ''; const s = el('p', 'ol-status error', e.message); s.id = 'olStatus'; box.append(s, button('RÉESSAYER', 'primary', () => load()));
    }
  }

  O.render = function () {
    O.stop();
    if (!api().configured) {
      $('onlineBox').textContent = '';
      $('onlineBox').append(el('p', 'ol-status', 'Le classement en ligne n’est pas encore configuré. Le classement local reste disponible.'));
      return;
    }
    load();
    timer = setInterval(() => {
      if (!boardOpen()) { if (!$('board').classList.contains('on')) O.stop(); return; }
      if (!document.hidden && !busy && current && !adding) loadBoard();
    }, 15000);
  };
  addEventListener('online', () => { if (api().configured && api().session()) api().flush().then(report); });
  // Retour sur le jeu (téléphone déverrouillé, autre application) : le classement ouvert se met à jour tout de suite.
  document.addEventListener('visibilitychange', () => { if (!document.hidden && timer && boardOpen() && !busy && current && !adding) loadBoard(); });
})(typeof window !== 'undefined' ? window : this);
