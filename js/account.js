/* Luma Rush — comptes (Supabase Auth, par son API REST, sans bibliothèque) et synchronisation de la progression.
   Aucun mot de passe n'est enregistré : il part au serveur au moment de la saisie, puis seule la session est gardée.
   Règles de synchronisation : rien n'est envoyé vers un compte sans l'accord du joueur, rien n'est remplacé sans copie,
   et deux progressions différentes ne sont JAMAIS fusionnées (cela permettrait de dépenser deux fois les mêmes éclats). */
'use strict';
(function (root) {
  const D = typeof module !== 'undefined' && module.exports ? require('./data.js') : root.LR.D;
  const SESSION = 'luma-account-session', META = 'luma-account-sync';
  // Copies de sécurité (sur l'appareil) : avant le premier rattachement (jamais réécrite), avant chaque remplacement, et version en ligne écartée.
  const BACKUPS = { first: 'luma-rush-v2-avant-compte', replaced: 'luma-rush-v2-avant-sync', remote: 'luma-rush-v2-version-en-ligne-ecartee' };

  const MESSAGES = {
    reseau: 'Connexion impossible. Vérifie Internet : ta progression reste enregistrée sur cet appareil.',
    invalid_credentials: 'E-mail ou mot de passe incorrect.',
    email_not_confirmed: 'Confirme d’abord ton adresse : ouvre le lien reçu par e-mail.',
    user_already_exists: 'Un compte existe peut-être déjà avec cette adresse. Connecte-toi ou réinitialise le mot de passe.',
    weak_password: 'Mot de passe trop faible : au moins 8 caractères.',
    same_password: 'Choisis un mot de passe différent de l’ancien.',
    email_invalide: 'Adresse e-mail invalide.',
    mdp_court: 'Mot de passe : au moins 8 caractères.',
    mdp_differents: 'Les deux mots de passe sont différents.',
    over_email_send_rate_limit: 'Trop d’e-mails demandés : patiente quelques minutes.',
    trop_de_demandes: 'Trop de demandes : patiente un moment.',
    lien_expire: 'Ce lien a expiré ou a déjà servi. Demande un nouvel e-mail.',
    session_expiree: 'Ta session a expiré. Reconnecte-toi : ta progression est conservée.',
    compte_requis: 'Compte non confirmé : ouvre le lien reçu par e-mail.',
    base_absente: 'Le service de comptes n’est pas encore installé.',
    sauvegarde_invalide: 'Sauvegarde refusée par le serveur.',
    sauvegarde_trop_grande: 'Sauvegarde trop grande pour le serveur.',
    pseudo_invalide: '3 à 16 caractères : lettres, chiffres, espace, tiret, apostrophe.',
    pseudo_refuse: 'Ce pseudo n’est pas autorisé.',
    pseudo_pris: 'Ce pseudo est déjà pris.',
    pseudo_delai: 'Un changement de pseudo est possible tous les 7 jours.',
    serveur: 'Le serveur a répondu par une erreur. Réessaie plus tard.',
  };
  const fail = (code, extra) => Object.assign(new Error(MESSAGES[code] || MESSAGES.serveur), { code: MESSAGES[code] ? code : 'serveur' }, extra);
  const validEmail = v => typeof v === 'string' && v.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
  const maskEmail = v => String(v || '').replace(/^(.).*?(@.*)$/, '$1•••$2');

  // ───────────── Authentification ─────────────
  // cfg : { supabaseUrl, supabaseKey, accounts } ; fetchFn et store sont fournis (navigateur ou tests).
  function makeClient(cfg, fetchFn, store, now = () => Date.now()) {
    const base = String(cfg.supabaseUrl || '').replace(/\/+$/, ''), key = String(cfg.supabaseKey || '');
    let publicKey = /^sb_publishable_[A-Za-z0-9_-]{10,}$/.test(key);
    try { publicKey = publicKey || JSON.parse(atob(key.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).role === 'anon'; } catch (e) { /* clé d'une autre forme */ }
    // Une clé secrète est refusée, et le mot de passe ne circule qu'en HTTPS (HTTP toléré seulement sur la machine de test).
    const configured = cfg.accounts === true && publicKey && /^(https:\/\/[^/]+|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?)$/.test(base);
    const read = k => { try { return JSON.parse(store.getItem(k)); } catch (e) { return null; } };
    const write = (k, v) => { try { if (v == null) store.removeItem(k); else store.setItem(k, JSON.stringify(v)); } catch (e) { /* stockage bloqué */ } };
    const session = () => { const s = read(SESSION); return s && s.url === base && s.refresh_token && s.user ? s : null; };

    async function call(method, path, body, token) {
      if (!configured) throw fail('base_absente');
      let res, data = null;
      const headers = { apikey: key, 'Content-Type': 'application/json' };
      if (token) headers.Authorization = 'Bearer ' + token;
      try { res = await fetchFn(base + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }); } catch (e) { throw fail('reseau'); }
      try { const t = await res.text(); data = t ? JSON.parse(t) : null; } catch (e) { /* réponse sans JSON */ }
      if (res.ok) return data;
      const msg = String((data && (data.message || data.msg || data.error_description)) || ''), ec = data && data.error_code;
      let code = ec && MESSAGES[ec] ? ec : MESSAGES[msg] ? msg : 'serveur';
      if (ec === 'otp_expired') code = 'lien_expire';
      else if (res.status === 429) code = ec === 'over_email_send_rate_limit' ? ec : 'trop_de_demandes';
      else if (res.status >= 500) code = 'reseau';
      else if (data && data.code === 'PGRST202') code = 'base_absente';
      else if (/Invalid login credentials/i.test(msg)) code = 'invalid_credentials';
      throw fail(code, { status: res.status, errorCode: ec });
    }
    function keep(d) {
      if (!d || !d.access_token || !d.refresh_token || !d.user) throw fail('serveur');
      write(SESSION, { url: base, access_token: d.access_token, refresh_token: d.refresh_token, expires_at: now() + (d.expires_in || 3600) * 1000,
        user: { id: d.user.id, email: d.user.email, pseudo: (d.user.user_metadata || {}).pseudo || '' } });
      return session();
    }
    let refreshing = null; // un seul rafraîchissement à la fois : chaque jeton de rafraîchissement ne sert qu'une fois
    function token(force) {
      const s = session();
      if (!s) return Promise.reject(fail('session_expiree'));
      if (!force && s.expires_at - now() > 60000) return Promise.resolve(s.access_token);
      if (!refreshing) refreshing = (async () => {
        try { return keep(await call('POST', '/auth/v1/token?grant_type=refresh_token', { refresh_token: s.refresh_token })).access_token; }
        catch (e) { // une panne réseau ne déconnecte jamais ; seul un refus du serveur le fait
          if (e.status === 400 || e.status === 401 || e.status === 403) {
            const other = session(); // un autre onglet a pu rafraîchir entre-temps
            if (other && other.refresh_token !== s.refresh_token) return other.access_token;
            write(SESSION, null); throw fail('session_expiree');
          }
          throw e;
        }
      })().finally(() => { refreshing = null; });
      return refreshing;
    }
    async function authed(method, path, body) {
      try { return await call(method, path, body, await token()); }
      catch (e) { if (e.status !== 401) throw e; return call(method, path, body, await token(true)); }
    }
    const back = redirect => (redirect ? '?redirect_to=' + encodeURIComponent(redirect) : '');
    const checkEmail = e => { if (!validEmail(e)) throw fail('email_invalide'); return e.trim().toLowerCase(); };
    const checkPassword = p => { if (typeof p !== 'string' || p.length < 8 || p.length > 72) throw fail('mdp_court'); return p; };

    return {
      configured, session,
      // Réponse identique que l'adresse soit connue ou non : le serveur ne révèle pas qui a un compte.
      async signUp(email, password, pseudo, redirect) {
        const d = await call('POST', '/auth/v1/signup' + back(redirect), { email: checkEmail(email), password: checkPassword(password), data: { pseudo } });
        if (d && d.access_token) { keep(d); return { confirm: false }; }
        return { confirm: true };
      },
      resend: async (email, redirect) => call('POST', '/auth/v1/resend' + back(redirect), { type: 'signup', email: checkEmail(email) }),
      async signIn(email, password) {
        if (typeof password !== 'string' || !password) throw fail('mdp_court');
        return keep(await call('POST', '/auth/v1/token?grant_type=password', { email: checkEmail(email), password }));
      },
      recover: async (email, redirect) => call('POST', '/auth/v1/recover' + back(redirect), { email: checkEmail(email) }),
      updatePassword: password => authed('PUT', '/auth/v1/user', { password: checkPassword(password) }),
      // Déconnexion de CET appareil seulement. La progression locale reste ; hors ligne, la session est effacée quand même.
      async signOut() {
        const s = session();
        if (s) { try { await call('POST', '/auth/v1/logout?scope=local', {}, s.access_token); } catch (e) { /* hors ligne ou déjà expirée */ } }
        write(SESSION, null);
      },
      // Session reçue par un lien d'e-mail : vérifiée auprès du serveur avant d'être acceptée.
      async verifyTokens(t) {
        const user = await call('GET', '/auth/v1/user', undefined, t.access_token);
        return { access_token: t.access_token, refresh_token: t.refresh_token, expires_in: t.expires_in, user };
      },
      accept: d => keep(d),
      forget: () => write(SESSION, null),
      rpc: (name, args) => authed('POST', '/rest/v1/rpc/' + name, args || {}),
    };
  }

  // Lien d'e-mail : le serveur renvoie vers le jeu avec la session (ou une erreur) après le « # ».
  function parseAuthHash(hash) {
    const q = String(hash || '').replace(/^#/, '');
    if (!/(^|&)(access_token|error|error_code|error_description)=/.test(q)) return null;
    const p = new URLSearchParams(q);
    if (p.get('error') || p.get('error_code') || p.get('error_description')) return { error: p.get('error_code') === 'otp_expired' ? 'lien_expire' : 'serveur' };
    if (!p.get('access_token') || !p.get('refresh_token')) return { error: 'lien_expire' };
    return { type: p.get('type') === 'recovery' ? 'recovery' : 'signup', access_token: p.get('access_token'), refresh_token: p.get('refresh_token'), expires_in: +p.get('expires_in') || 3600 };
  }

  // ───────────── Ce qui se synchronise ─────────────
  // Réglages propres à chaque appareil (écran, commandes, son, langue) et partie en cours : jamais envoyés.
  const DEVICE_KEYS = ['opts', 'keys', 'keyLabels', 'touch', 'runControls', 'sfx', 'music', 'lang', 'rev', 'resume', 'appVersion', 'seenVersion', 'seenNews'];
  // Envoyés, mais qui changent seuls (nouveau jour, tirage des missions, copies dérivées) : ils ne signalent pas une vraie différence.
  const VOLATILE = ['daily', 'weekly', 'missions', 'vault', 'saveId', 'fail'];
  const cloudData = save => {
    const copy = JSON.parse(JSON.stringify(D.syncVault(save)));
    for (const k of DEVICE_KEYS) delete copy[k];
    return copy;
  };
  const stable = v => (Array.isArray(v) ? '[' + v.map(stable).join(',') + ']' : v && typeof v === 'object' ? '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}' : JSON.stringify(v));
  // Empreinte de la progression : indépendante de l'ordre des clés, des champs ajoutés par défaut et des champs volatils.
  const fingerprint = data => {
    const s = D.sanitize(JSON.parse(JSON.stringify(data)));
    for (const k of DEVICE_KEYS.concat(VOLATILE)) delete s[k];
    for (const k of ['chars', 'skins', 'skills', 'weapons', 'themes', 'items']) s[k] = s[k].slice().sort();
    const text = stable(s);
    return D.hashStr(text).toString(36) + '.' + D.hashStr(text.split('').reverse().join('')).toString(36) + '.' + text.length;
  };
  const summary = data => {
    const s = D.sanitize(JSON.parse(JSON.stringify(data)));
    return { name: s.profile.name, level: D.levelInfo(s.xp).level, coins: s.coins, chars: s.chars.length, items: s.items.length, best: Math.max(s.best, s.hard.best), wave: s.bestWave, games: s.stats.games };
  };
  const hasProgress = data => D.isReturning(D.sanitize(JSON.parse(JSON.stringify(data))));

  // ───────────── Moteur de synchronisation ─────────────
  // io : { api, store, getSave(), apply(data), persist(), canApply(), device }
  function makeSync(io) {
    const { api, store } = io;
    const read = k => { try { return JSON.parse(store.getItem(k)); } catch (e) { return null; } };
    const write = (k, v) => { try { if (v == null) store.removeItem(k); else store.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
    const meta = () => read(META);
    const backup = (key, data, once) => {
      if (once && store.getItem(key) !== null) return true;
      return write(key, { app: 'luma-rush', v: 2, date: new Date().toISOString(), save: data });
    };
    const me = () => api.session().user;
    // score : avancement au dernier accord avec le serveur. Il ne baisse jamais en jouant (les éclats dépensés n'y comptent pas).
    const link = (revision, hash) => write(META, { userId: me().id, email: me().email, revision, hash, score: D.progressScore(io.getSave()), at: Date.now() });

    async function push(base) {
      const data = cloudData(io.getSave()), hash = fingerprint(data), m = meta();
      // Trace de l'envoi en cours : si la réponse se perd, on reconnaîtra notre propre version au prochain passage.
      if (m && m.userId === me().id) write(META, Object.assign({}, m, { pending: hash }));
      const r = await api.rpc('lc_save_put', { p_data: data, p_base: base, p_device: io.device });
      if (r.conflict) return { status: 'raced', remote: r.revision ? r : null };
      link(r.revision, hash);
      return { status: 'pushed' };
    }
    function pull(remote) {
      if (!io.canApply()) return { status: 'deferred' }; // jamais pendant une partie
      // Sans copie de sécurité possible, rien n'est remplacé.
      if (!backup(BACKUPS.replaced, cloudData(io.getSave()))) return { status: 'error', code: 'serveur' };
      io.apply(remote.data);
      io.persist();
      link(remote.revision, fingerprint(cloudData(io.getSave())));
      return { status: 'pulled' };
    }
    const conflict = (remote, kind) => ({ status: 'conflict', kind, remote, local: summary(cloudData(io.getSave())), online: summary(remote.data), device: remote.device, updatedAt: remote.updated_at });

    async function decide() {
      const remote = await api.rpc('lc_save_get'), local = cloudData(io.getSave()), hash = fingerprint(local), m = meta(), linked = !!m && m.userId === me().id;
      if (remote && fingerprint(remote.data) === hash) { link(remote.revision, hash); return { status: 'synced' }; }
      if (!linked) {
        // Premier rattachement de cet appareil à ce compte.
        const mine = hasProgress(local), other = m && m.email ? maskEmail(m.email) : null;
        if (!remote) return mine ? { status: 'link', local: summary(local), other } : push(0);
        if (!mine) return pull(remote);
        return Object.assign(conflict(remote, m ? 'autre-compte' : 'premier'), { other });
      }
      if (!remote) return push(0);
      const remoteChanged = remote.revision !== m.revision, localChanged = hash !== m.hash;
      // Appareil revenu en arrière (copie de secours restaurée, effacement) : on demande au lieu d'écraser le compte.
      if (!remoteChanged && localChanged && D.progressScore(local) < (m.score || 0)) return conflict(remote, 'recul');
      if (!remoteChanged) return localChanged ? push(m.revision) : { status: 'synced' };
      if (!localChanged) return pull(remote);
      // La version en ligne est exactement celle qu'on était en train d'envoyer : la réponse s'était perdue.
      if (m.pending && fingerprint(remote.data) === m.pending) return push(remote.revision);
      return conflict(remote, 'appareils');
    }

    let running = null;
    function run() {
      if (!running) running = (async () => {
        if (!api.configured || !api.session()) return { status: 'signed-out' };
        backup(BACKUPS.first, cloudData(io.getSave()), true);
        let out = await decide();
        if (out.status === 'raced') out = await decide(); // un autre appareil a écrit à l'instant : on réexamine
        if (out.status === 'raced') out = { status: 'error', code: 'serveur' };
        return out;
      })().catch(e => ({ status: e.code === 'reseau' || e.code === 'trop_de_demandes' ? 'offline' : e.code === 'session_expiree' ? 'signed-out' : 'error', code: e.code, message: e.message }))
        .finally(() => { running = null; });
      return running;
    }

    return {
      run, meta,
      // Après « Effacer » ou « Importer » : l'appareil n'est plus rattaché, rien ne part au compte sans un nouveau choix.
      detach: () => write(META, null),
      // Premier envoi, décidé par le joueur. transfer = false : le compte démarre à zéro, la progression locale est copiée à part.
      async link(transfer, fresh) {
        if (!backup(BACKUPS.first, cloudData(io.getSave()), true) || !backup(BACKUPS.replaced, cloudData(io.getSave()))) return { status: 'error', code: 'serveur' };
        if (!transfer) { if (!io.canApply()) return { status: 'deferred' }; io.apply(fresh); io.persist(); }
        try { const r = await push(0); return r.status === 'raced' ? run() : r; }
        catch (e) { return { status: e.code === 'reseau' ? 'offline' : 'error', code: e.code, message: e.message }; }
      },
      // Conflit : « online » garde la version en ligne, « device » celle de cet appareil. L'autre est copiée (et reste dans l'historique du serveur).
      async resolve(choice, c) {
        try {
          if (choice === 'online') return pull(c.remote);
          if (!backup(BACKUPS.remote, c.remote.data) || !backup(BACKUPS.replaced, cloudData(io.getSave()))) return { status: 'error', code: 'serveur' };
          const r = await push(c.remote.revision);
          return r.status === 'raced' ? run() : r;
        } catch (e) { return { status: e.code === 'reseau' ? 'offline' : 'error', code: e.code, message: e.message }; }
      },
    };
  }

  const api = { MESSAGES, BACKUPS, DEVICE_KEYS, VOLATILE, validEmail, maskEmail, parseAuthHash, cloudData, fingerprint, summary, hasProgress, makeClient, makeSync };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.LR = Object.assign(root.LR || {}, { Account: api });
})(typeof window !== 'undefined' ? window : this);
