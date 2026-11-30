// Luma Rush — coop à deux, couche réseau (prototype). Une salle (code), un salon (profils, PRÊT), puis une liaison
// directe WebRTC entre les deux appareils : chacun voit l'autre bouger en temps réel. Le serveur de salle ne sert qu'à se trouver.
// Pas encore fait : le combat partagé (ennemis simulés par l'hôte), la réanimation, la reprise après déconnexion.
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports;
  const Co = {};
  Co.SEND_HZ = 15; // positions envoyées 15 fois par seconde : assez fluide, très peu de données
  Co.CODE = /^[A-HJ-NP-Z2-9]{5}$/;

  // ───────────── Salon : état pur, testable sans réseau ─────────────
  // Profil montré à l'autre : rien de personnel au-delà du pseudo déjà public dans le jeu.
  Co.profile = (save, D) => ({
    name: String((save.profile && save.profile.name) || 'Coursier').slice(0, 16), char: save.char, weapon: save.weapon,
    relics: (save.relics || []).filter(Boolean).length, level: D ? D.levelInfo(save.xp).level : 1,
  });
  // Profil reçu : on ne garde que des champs attendus, bornés (l'autre appareil n'est pas digne de confiance).
  Co.cleanProfile = p => ({
    name: String((p && p.name) || 'Coursier').replace(/[^\p{L}\p{N} _.-]/gu, '').slice(0, 16) || 'Coursier',
    char: String((p && p.char) || 'luma').slice(0, 20), weapon: String((p && p.weapon) || 'blaster').slice(0, 20),
    relics: Math.max(0, Math.min(2, Math.floor(+(p && p.relics)) || 0)), level: Math.max(1, Math.min(99, Math.floor(+(p && p.level)) || 1)),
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
  Co.room = (base, fetchFn) => {
    const r = { base: base.replace(/\/$/, ''), code: null, id: null, key: null };
    const call = async (path, body) => {
      const res = await fetchFn(r.base + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body || {}) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw Object.assign(new Error(data.error || 'salle'), { code: data.error || 'salle' });
      return data;
    };
    r.create = async () => { const d = await call('/salle'); Object.assign(r, { code: d.code, id: d.id, key: d.key }); return r; };
    r.join = async c => { const cc = String(c || '').trim().toUpperCase(); if (!Co.CODE.test(cc)) throw Object.assign(new Error('code'), { code: 'code_invalide' }); const d = await call(`/salle/${cc}/rejoindre`); Object.assign(r, { code: cc, id: d.id, key: d.key }); return r; };
    r.send = (type, data) => call(`/salle/${r.code}/message`, { id: r.id, key: r.key, type, data });
    r.poll = () => call(`/salle/${r.code}/boite`, { id: r.id, key: r.key });
    return r;
  };

  // ───────────── Liaison directe WebRTC ─────────────
  // iceServers vide : suffit sur un même appareil ou un même réseau local. Entre réseaux différents, il faudra STUN et souvent TURN.
  Co.connect = (room, isHost, RTC, onMessage, onState) => {
    const pc = new RTC({ iceServers: [] }), link = { pc, channel: null, open: false };
    const ready = ch => { link.channel = ch; ch.onopen = () => { link.open = true; onState('ouvert'); }; ch.onclose = () => { link.open = false; onState('ferme'); }; ch.onmessage = e => { try { onMessage(JSON.parse(e.data)); } catch (err) { /* message illisible : ignoré */ } }; };
    pc.onicecandidate = e => { if (e.candidate) room.send('ice', e.candidate.toJSON ? e.candidate.toJSON() : e.candidate).catch(() => {}); };
    pc.onconnectionstatechange = () => { if (['failed', 'disconnected', 'closed'].includes(pc.connectionState)) onState(pc.connectionState); };
    if (isHost) ready(pc.createDataChannel('jeu', { ordered: false, maxRetransmits: 0 })); else pc.ondatachannel = e => ready(e.channel);
    link.offer = async () => { await pc.setLocalDescription(await pc.createOffer()); await room.send('offre', pc.localDescription.toJSON ? pc.localDescription.toJSON() : pc.localDescription); };
    // Messages de la salle : arrivée de l'invité, offre, réponse, candidats.
    link.handle = async m => {
      if (m.type === 'arrivee' && isHost) { onState('arrivee'); await link.offer(); }
      else if (m.type === 'offre' && !isHost) { await pc.setRemoteDescription(m.data); await pc.setLocalDescription(await pc.createAnswer()); await room.send('reponse', pc.localDescription.toJSON ? pc.localDescription.toJSON() : pc.localDescription); }
      else if (m.type === 'reponse' && isHost) await pc.setRemoteDescription(m.data);
      else if (m.type === 'ice') { try { await pc.addIceCandidate(m.data); } catch (e) { /* candidat périmé */ } }
    };
    link.send = msg => { if (link.open) try { link.channel.send(JSON.stringify(msg)); } catch (e) { /* liaison en train de se fermer */ } };
    link.close = () => { try { link.send({ t: 'quitter' }); pc.close(); } catch (e) { /* déjà fermée */ } };
    return link;
  };

  if (node) module.exports = Co;
  else (root.LR = root.LR || {}).Coop = Co;
})(typeof window !== 'undefined' ? window : globalThis);
