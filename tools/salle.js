// Luma Rush — serveur de salle LOCAL pour la coop (prototype). Il ne sert qu'à se retrouver : créer une salle avec un code,
// la rejoindre, échanger les messages de connexion WebRTC. Le jeu lui-même passe ensuite en direct entre les deux appareils.
// Aucune donnée n'est gardée sur disque ; les salles expirent. Lancer : node tools/salle.js [port] (8790 par défaut).
// Pour jouer entre deux réseaux différents, il faudra une salle en ligne (migration à autoriser) et souvent un relais TURN.
'use strict';
const http = require('node:http'), crypto = require('node:crypto');

const LIMITS = { players: 2, ttl: 30 * 60 * 1000, idle: 10 * 60 * 1000, msgs: 200, body: 16000, rooms: 200 };
// Codes lisibles : sans 0/O ni 1/I pour éviter les confusions à l'oral.
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const code = () => Array.from(crypto.randomBytes(5), b => ALPHA[b % ALPHA.length]).join('');

function createServer() {
  const rooms = new Map(); // code → { created, seen, players: [{ id, key }], box: { id: [messages] } }
  const sweep = () => { const now = Date.now(); for (const [k, r] of rooms) if (now - r.created > LIMITS.ttl || now - r.seen > LIMITS.idle) rooms.delete(k); };
  const send = (res, status, data) => { res.writeHead(status, { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type' }); res.end(JSON.stringify(data)); };
  // Chaque joueur reçoit une clé secrète : seul lui peut lire sa boîte et parler en son nom.
  const member = (room, id, key) => room && room.players.find(p => p.id === id && p.key === key);
  const server = http.createServer((req, res) => {
    if (req.method === 'OPTIONS') return send(res, 204, {});
    let body = '';
    req.on('data', c => { body += c; if (body.length > LIMITS.body) req.destroy(); });
    req.on('end', () => {
      sweep();
      let msg = {}; try { msg = body ? JSON.parse(body) : {}; } catch (e) { return send(res, 400, { error: 'json' }); }
      const url = new URL(req.url, 'http://x'), parts = url.pathname.split('/').filter(Boolean);
      if (req.method === 'POST' && url.pathname === '/salle') { // créer
        if (rooms.size >= LIMITS.rooms) return send(res, 503, { error: 'plein' });
        let c = code(); while (rooms.has(c)) c = code();
        const p = { id: 'h', key: crypto.randomBytes(12).toString('hex') };
        rooms.set(c, { created: Date.now(), seen: Date.now(), players: [p], box: { h: [], i: [] } });
        return send(res, 200, { code: c, id: p.id, key: p.key });
      }
      const room = rooms.get(String(parts[1] || '').toUpperCase());
      if (parts[0] !== 'salle' || !room) return send(res, 404, { error: 'salle_introuvable' });
      room.seen = Date.now();
      if (req.method === 'POST' && parts[2] === 'rejoindre') {
        if (room.players.length >= LIMITS.players) return send(res, 409, { error: 'salle_pleine' });
        const p = { id: 'i', key: crypto.randomBytes(12).toString('hex') }; room.players.push(p);
        room.box.h.push({ from: 'i', type: 'arrivee' });
        return send(res, 200, { id: p.id, key: p.key });
      }
      if (req.method === 'POST' && parts[2] === 'retour') { // reconnexion avec sa clé : l'autre joueur relance la liaison directe
        const me = member(room, msg.id, msg.key); if (!me) return send(res, 403, { error: 'interdit' });
        room.box[me.id] = []; room.box[me.id === 'h' ? 'i' : 'h'].push({ from: me.id, type: 'arrivee' });
        return send(res, 200, { ok: true });
      }
      if (req.method === 'POST' && parts[2] === 'fermer') { // seul l'hôte ferme la salle
        const me = member(room, msg.id, msg.key); if (!me || me.id !== 'h') return send(res, 403, { error: 'interdit' });
        rooms.delete(String(parts[1]).toUpperCase()); return send(res, 200, { ok: true });
      }
      if (req.method === 'POST' && parts[2] === 'message') { // à l'autre joueur
        const me = member(room, msg.id, msg.key); if (!me) return send(res, 403, { error: 'interdit' });
        const to = me.id === 'h' ? 'i' : 'h';
        if (room.box[to].length >= LIMITS.msgs) return send(res, 429, { error: 'trop_de_messages' });
        room.box[to].push({ from: me.id, type: String(msg.type || '').slice(0, 20), data: msg.data });
        return send(res, 200, { ok: true });
      }
      if (req.method === 'POST' && parts[2] === 'boite') { // relever ses messages
        const me = member(room, msg.id, msg.key); if (!me) return send(res, 403, { error: 'interdit' });
        const out = room.box[me.id]; room.box[me.id] = [];
        return send(res, 200, { messages: out, players: room.players.length });
      }
      send(res, 404, { error: 'inconnu' });
    });
  });
  return { server, rooms, LIMITS };
}

if (require.main === module) {
  // --wifi : écoute aussi sur le réseau local (téléphone sur le même Wi-Fi) ; sinon ce Mac seulement.
  const wifi = process.argv.includes('--wifi'), port = +process.argv.slice(2).find(a => /^\d+$/.test(a)) || 8790, { server } = createServer();
  server.listen(port, wifi ? '0.0.0.0' : '127.0.0.1', () => console.log(`Salle de coop ${wifi ? 'sur le Wi-Fi' : 'locale'} : port ${port} (Ctrl+C pour arrêter)`));
}
module.exports = { createServer, LIMITS, ALPHA };
