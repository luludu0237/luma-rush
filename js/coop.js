// Luma Rush — coop à deux, couche réseau (prototype). Une salle (code), un salon (profils, PRÊT), puis une liaison
// directe WebRTC entre les deux appareils : chacun voit l'autre bouger en temps réel. Le serveur de salle ne sert qu'à se trouver.
// Combat partagé : l'hôte simule la partie (js/battle.js), l'ami affiche l'état reçu et envoie ses commandes.
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports;
  const Co = {};
  Co.SEND_HZ = 15; // positions envoyées 15 fois par seconde : assez fluide, très peu de données
  Co.CODE = /^[A-HJ-NP-Z2-9]{5}$/;

  // ───────────── Salon : état pur, testable sans réseau ─────────────
  // Profil montré à l'autre : rien de personnel au-delà du pseudo déjà public dans le jeu.
  // Capacités utiles à l'hôte pour faire jouer l'allié (calculées sur l'appareil de l'ami, avec ses reliques et maîtrises).
  Co.STATS = { firewall: [0, 15], rollback: [0, 1], hp: [1, 12], dmg: [0.5, 3], melee: [0.5, 3], speed: [0.5, 2], rate: [0.5, 3], weaponDmg: [0.5, 3], chainBonus: [0, 3], slowBonus: [0, 3], splashK: [0.5, 3], stunBonus: [0, 2], mineBonus: [0, 3], airJumps: [1, 2], dashCd: [0.3, 2], dblBoost: [1, 2] };
  Co.profile = (save, D) => {
    const m = D ? D.mods(save, save.char, save.relics, save.weapon) : {};
    const w2 = D && D.weaponSlots(save) >= 2 && save.weapon2 && save.weapon2 !== save.weapon ? save.weapon2 : null; // 4.6 : 2e arme
    return { name: String((save.profile && save.profile.name) || 'Coursier').slice(0, 16), char: save.char, skin: (save.skinByChar || {})[save.char] || null, weapon: save.weapon, weapon2: w2, wlv2: w2 ? (save.wlv || {})[w2] || 0 : 0, rooky: D && D.rookyOn(save) ? { r: save.rooky.r || 0, d: save.rooky.d || 0 } : null,
      relics: (save.relics || []).filter(Boolean).length, level: D ? D.levelInfo(save.xp).level : 1, wlv: (save.wlv || {})[save.weapon] || 0,
      stats: Object.fromEntries(Object.keys(Co.STATS).map(k => [k, m[k]]).filter(([, v]) => Number.isFinite(v))) };
  };
  // Profil reçu : on ne garde que des champs attendus, bornés (l'autre appareil n'est pas digne de confiance).
  Co.cleanProfile = p => ({
    name: String((p && p.name) || 'Coursier').replace(/[^\p{L}\p{N} _.-]/gu, '').slice(0, 16) || 'Coursier',
    char: String((p && p.char) || 'luma').slice(0, 20), skin: p && typeof p.skin === 'string' ? p.skin.replace(/[^a-z0-9_-]/gi, '').slice(0, 24) || null : null, weapon: String((p && p.weapon) || 'blaster').slice(0, 20),
    weapon2: p && typeof p.weapon2 === 'string' ? p.weapon2.slice(0, 20) : null, wlv2: Math.max(0, Math.min(3, Math.floor(+(p && p.wlv2)) || 0)),
    rooky: p && p.rooky && typeof p.rooky === 'object' ? { r: Math.max(0, Math.min(4, Math.floor(+p.rooky.r) || 0)), d: Math.max(0, Math.min(4, Math.floor(+p.rooky.d) || 0)) } : null,
    relics: Math.max(0, Math.min(5, Math.floor(+(p && p.relics)) || 0)), wlv: Math.max(0, Math.min(3, Math.floor(+(p && p.wlv)) || 0)), level: Math.max(1, Math.min(99, Math.floor(+(p && p.level)) || 1)),
    // Capacités bornées : un appareil modifié ne peut pas se donner 1 000 PV.
    stats: Object.fromEntries(Object.entries(Co.STATS).map(([k, [lo, hi]]) => [k, +((p && p.stats) || {})[k]]).filter(([, v]) => Number.isFinite(v)).map(([k, v]) => [k, Math.max(Co.STATS[k][0], Math.min(Co.STATS[k][1], v))])),
  });
  Co.lobby = (host, me) => ({ host, me, peer: null, ready: { me: false, peer: false }, connected: false, started: false });
  Co.canStart = l => !!(l.host && l.connected && l.peer && l.ready.me && l.ready.peer && !l.started);
  // Message reçu par la liaison directe, appliqué au salon ou à la partie. Renvoie ce qui a changé.
  Co.apply = (l, msg, game) => {
    if (!msg || typeof msg !== 'object') return null;
    if (msg.t === 'profil') { l.peer = Co.cleanProfile(msg.p); return 'profil'; }
    if (msg.t === 'pret') { l.ready.peer = !!msg.v; return 'pret'; }
    if (msg.t === 'lancer' && !l.host) { l.started = true; return 'lancer'; }
    if (msg.t === 'pos' && game) {
      const n = k => (Number.isFinite(+msg[k]) ? +msg[k] : 0);
      Object.assign(game.partner, { x: n('x'), alt: Math.max(0, n('alt')), facing: msg.f < 0 ? -1 : 1, st: String(msg.st || 'idle').slice(0, 10), seen: game.clock });
      return 'pos';
    }
    if (msg.t === 'quitter') { l.connected = false; l.left = true; return 'quitter'; }
    return null;
  };

  // ───────────── Salle (serveur local, tools/salle.js) ─────────────
  // Une salle répond-elle à cette adresse, et sait-elle relayer la partie ? (lecture seule, rien n'est envoyé)
  Co.probe = async (base, fetchFn) => {
    try { const r = await fetchFn(String(base).replace(/\/$/, '') + '/salle', { cache: 'no-store' }); const d = await r.json(); return { ok: !!d.ok, relay: !!d.relais }; }
    catch (e) { return { ok: false, relay: false }; }
  };
  // Code tapé ou collé : espaces, tirets et minuscules tolérés.
  Co.cleanCode = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
  Co.room = (base, fetchFn) => {
    const r = { base: base.replace(/\/$/, ''), code: null, id: null, key: null };
    const call = async (path, body) => {
      const res = await fetchFn(r.base + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body || {}) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw Object.assign(new Error(data.error || 'salle'), { code: data.error || 'salle' });
      return data;
    };
    r.create = async () => { const d = await call('/salle'); Object.assign(r, { code: d.code, id: d.id, key: d.key }); return r; };
    r.join = async c => { const cc = Co.cleanCode(c); if (!Co.CODE.test(cc)) throw Object.assign(new Error('code'), { code: 'code_invalide' }); const d = await call(`/salle/${cc}/rejoindre`); Object.assign(r, { code: cc, id: d.id, key: d.key }); return r; };
    r.send = (type, data) => call(`/salle/${r.code}/message`, { id: r.id, key: r.key, type, data });
    r.poll = () => call(`/salle/${r.code}/boite`, { id: r.id, key: r.key });
    r.rejoin = (c, id, key) => { Object.assign(r, { code: c, id, key }); return call(`/salle/${c}/retour`, { id, key }); };
    r.close = () => call(`/salle/${r.code}/fermer`, { id: r.id, key: r.key }).catch(() => {});
    return r;
  };

  // Salle EN LIGNE (migration 20261201000100, non appliquée par défaut) : même interface que la salle locale,
  // l'identité invitée de l'appareil remplace la clé (revenir dans sa salle = la rejoindre à nouveau).
  Co.roomOnline = client => {
    const r = { code: null, id: null, online: true };
    const call = (fn, args) => client.rpc(fn, args).catch(e => { throw Object.assign(new Error(e.code || e.message), { code: e.code || e.message }); });
    r.create = async () => { r.code = await call('lr_coop_create', {}); r.id = 'h'; return r; };
    r.join = async c => { const cc = Co.cleanCode(c); if (!Co.CODE.test(cc)) throw Object.assign(new Error('code'), { code: 'code_invalide' }); r.id = await call('lr_coop_join', { p_code: cc }); r.code = cc; return r; };
    r.rejoin = async c => { r.code = c; r.id = await call('lr_coop_join', { p_code: c }); };
    r.send = (type, data) => call('lr_coop_send', { p_code: r.code, p_type: type, p_data: data == null ? null : data });
    r.poll = async () => { const x = await call('lr_coop_poll', { p_code: r.code }); return { messages: (x.messages || []).map(m => ({ type: m.type, data: m.data })), players: x.players }; };
    r.close = () => call('lr_coop_close', { p_code: r.code }).catch(() => {});
    return r;
  };

  // ───────────── Liaison directe WebRTC ─────────────
  // iceServers vide : suffit sur un même appareil ou un même réseau local. Entre réseaux différents, il faudra STUN et souvent TURN.
  // ice : serveurs STUN/TURN (LR.CONFIG.coopIce). Vide : même appareil ou même réseau local seulement.
  Co.connect = (room, isHost, RTC, onMessage, onState, ice = []) => {
    // Deux canaux : « ordre » (fiable : salon, fin, reprise) et « flux » (rapide, sans renvoi : état du jeu, commandes).
    const pc = new RTC({ iceServers: ice }), link = { pc, channel: null, fast: null, open: false };
    const listen = ch => { ch.onmessage = e => { try { onMessage(typeof e.data === 'string' ? JSON.parse(e.data) : null); } catch (err) { /* message illisible : ignoré */ } }; };
    const ready = ch => {
      if (ch.label === 'flux') { link.fast = ch; listen(ch); return; }
      link.channel = ch; ch.onopen = () => { link.open = true; onState('ouvert'); }; ch.onclose = () => { link.open = false; onState('ferme'); }; listen(ch);
    };
    pc.onicecandidate = e => { if (e.candidate) room.send('ice', e.candidate.toJSON ? e.candidate.toJSON() : e.candidate).catch(() => {}); };
    pc.onconnectionstatechange = () => { if (['failed', 'disconnected', 'closed'].includes(pc.connectionState)) onState(pc.connectionState); };
    if (isHost) { ready(pc.createDataChannel('ordre')); ready(pc.createDataChannel('flux', { ordered: false, maxRetransmits: 0 })); } else pc.ondatachannel = e => ready(e.channel);
    link.offer = async () => { await pc.setLocalDescription(await pc.createOffer()); await room.send('offre', pc.localDescription.toJSON ? pc.localDescription.toJSON() : pc.localDescription); };
    // Messages de la salle : arrivée de l'invité, offre, réponse, candidats.
    link.handle = async m => {
      if (m.type === 'arrivee' && isHost) { onState('arrivee'); await link.offer(); }
      else if (m.type === 'offre' && !isHost) { await pc.setRemoteDescription(m.data); await flush(); await pc.setLocalDescription(await pc.createAnswer()); await room.send('reponse', pc.localDescription.toJSON ? pc.localDescription.toJSON() : pc.localDescription); }
      else if (m.type === 'reponse' && isHost) { await pc.setRemoteDescription(m.data); await flush(); }
      else if (m.type === 'ice') { if (!pc.remoteDescription) early.push(m.data); else await add(m.data); }
    };
    // Un candidat peut arriver avant l'offre ou la réponse (ordre des messages de la salle) : il est gardé, pas perdu.
    const early = [], add = async c => { try { await pc.addIceCandidate(c); } catch (e) { /* candidat périmé */ } };
    const flush = async () => { while (early.length) await add(early.shift()); };
    link.early = () => early.length;
    link.send = msg => { if (link.open) try { link.channel.send(JSON.stringify(msg)); } catch (e) { /* liaison en train de se fermer */ } };
    // Message rapide (déjà en texte) : s'il se perd, le suivant le remplace.
    link.stream = text => { const ch = link.fast && link.fast.readyState === 'open' ? link.fast : null; if (ch && ch.bufferedAmount < 256 * 1024) try { ch.send(text); } catch (e) { /* liaison en train de se fermer */ } };
    link.close = () => { try { link.send({ t: 'quitter' }); pc.close(); } catch (e) { /* déjà fermée */ } };
    return link;
  };

  // Serveurs ICE : en ligne, STUN public gratuit (sans compte) pour traverser les box ; TURN seulement s'il est configuré
  // (LR.CONFIG.coopIce, identifiants temporaires à fournir par un serveur : jamais de clé secrète dans le jeu). En local : aucun.
  Co.STUN = [{ urls: 'stun:stun.cloudflare.com:3478' }];
  Co.iceFor = (room, cfg) => ((cfg && cfg.coopIce) || (room && room.online ? Co.STUN : []));

  // ───────────── Relais par le serveur de salle (WebSocket) ─────────────
  // Même interface que la liaison directe. Sur un Wi-Fi, il passe là où WebRTC échoue parfois (adresses masquées des
  // téléphones) ; le serveur annonce la présence de l'autre joueur (« _paire ») et se reconnecte seul après une coupure.
  Co.relay = (room, WS, onMessage, onState) => {
    const url = room.base.replace(/^http/, 'ws') + '/relais?code=' + encodeURIComponent(room.code) + '&id=' + encodeURIComponent(room.id) + '&key=' + encodeURIComponent(room.key);
    const link = { relay: true, pc: null, open: false };
    let ws = null, closed = false, tries = 0;
    const connect = () => {
      ws = new WS(url);
      ws.onopen = () => { tries = 0; };
      ws.onmessage = e => {
        let m; try { m = JSON.parse(e.data); } catch (err) { return; }
        if (m && m.t === '_paire') { if (m.v && !link.open) { link.open = true; onState('ouvert'); } else if (!m.v && link.open) { link.open = false; onState('ferme'); } return; }
        onMessage(m);
      };
      ws.onclose = () => { if (link.open) { link.open = false; onState('ferme'); } if (!closed) setTimeout(() => { if (!closed) connect(); }, Math.min(4000, 400 * ++tries)); };
      ws.onerror = () => {};
    };
    connect();
    const ok = () => link.open && ws && ws.readyState === 1;
    link.send = msg => { if (ok()) try { ws.send(JSON.stringify(msg)); } catch (e) { /* fermeture en cours */ } };
    link.stream = text => { if (ok() && ws.bufferedAmount < 256 * 1024) try { ws.send(text); } catch (e) { /* fermeture en cours */ } };
    link.handle = async () => {}; // pas de négociation : le serveur relie les deux joueurs
    link.drop = () => { closed = true; try { ws.close(); } catch (e) { /* déjà fermé */ } }; // sans prévenir l'autre (reconnexion)
    link.close = () => { link.send({ t: 'quitter' }); link.drop(); };
    return link;
  };

  if (node) module.exports = Co;
  else (root.LR = root.LR || {}).Coop = Co;
})(typeof window !== 'undefined' ? window : globalThis);
