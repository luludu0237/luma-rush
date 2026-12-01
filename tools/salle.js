// Luma Rush — serveur LOCAL : le jeu (fichiers statiques) ET la salle de coop, sur une seule adresse.
// Salle : créer avec un code, rejoindre, échanger les messages ; pendant la partie, un relais WebSocket (/relais) transmet
// les échanges entre les deux appareils (plus fiable sur un Wi-Fi que la liaison directe WebRTC, qui reste possible).
// Même adresse pour le jeu et la salle : l'icône installée sur l'écran d'accueil trouve la coop sans paramètre.
// Aucune donnée n'est gardée sur disque ; les salles expirent. Lancer : node tools/salle.js [port] [--wifi] (8790 par défaut).
// Pour jouer entre deux réseaux différents, il faudra une salle en ligne (migration à autoriser) et souvent un relais TURN.
'use strict';
const http = require('node:http'), crypto = require('node:crypto'), fs = require('node:fs'), path = require('node:path');
const ROOT = path.join(__dirname, '..');
// Seuls les fichiers du jeu sont servis : jamais les dossiers de travail, sauvegardes, migrations ni fichiers cachés.
const PRIVATE = ['/backup', '/dist', '/tools', '/macos', '/supabase', '/node_modules', '/tests'];
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };
function serveFile(req, res) {
  let rel; try { rel = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch (e) { rel = '/'; }
  if (rel.endsWith('/')) rel += 'index.html';
  const file = path.normalize(path.join(ROOT, rel));
  if (!file.startsWith(ROOT + path.sep) || rel.includes('/.') || /\.md$/i.test(rel) || PRIVATE.some(p => rel === p || rel.startsWith(p + '/'))) { res.writeHead(404); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-cache' });
    res.end(req.method === 'HEAD' ? undefined : data);
  });
}

// ───── WebSocket minimal (RFC 6455, texte seulement) pour le relais de partie ─────
function wsAccept(req, socket) {
  const key = req.headers['sec-websocket-key'];
  if (!key) { socket.destroy(); return null; }
  const accept = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + accept + '\r\n\r\n');
  socket.setNoDelay(true);
  const ws = { socket, open: true, onText: null, onClose: null };
  const frame = (op, payload) => {
    const n = payload.length, head = n < 126 ? Buffer.from([0x80 | op, n]) : n < 65536 ? Buffer.from([0x80 | op, 126, n >> 8, n & 255]) : Buffer.concat([Buffer.from([0x80 | op, 127, 0, 0, 0, 0]), Buffer.from([(n >>> 24) & 255, (n >> 16) & 255, (n >> 8) & 255, n & 255])]);
    return Buffer.concat([head, payload]);
  };
  ws.send = text => { if (ws.open) try { socket.write(frame(1, Buffer.from(text))); } catch (e) { /* fermé */ } };
  ws.close = () => { if (!ws.open) return; ws.open = false; try { socket.end(frame(8, Buffer.alloc(0))); } catch (e) { /* déjà fermé */ } if (ws.onClose) ws.onClose(); };
  let buf = Buffer.alloc(0), parts = [];
  socket.on('data', chunk => {
    buf = Buffer.concat([buf, chunk]);
    if (buf.length > 4 * 1024 * 1024) return ws.close(); // trop gros : on coupe
    for (;;) {
      if (buf.length < 2) return;
      const fin = buf[0] & 0x80, op = buf[0] & 15, masked = buf[1] & 0x80; let n = buf[1] & 127, at = 2;
      if (n === 126) { if (buf.length < 4) return; n = buf.readUInt16BE(2); at = 4; } else if (n === 127) { if (buf.length < 10) return; n = buf.readUInt32BE(6); at = 10; }
      if (!masked) return ws.close(); // un navigateur masque toujours
      if (buf.length < at + 4 + n) return;
      const mask = buf.subarray(at, at + 4), data = Buffer.from(buf.subarray(at + 4, at + 4 + n));
      for (let i = 0; i < n; i++) data[i] ^= mask[i & 3];
      buf = buf.subarray(at + 4 + n);
      if (op === 8) return ws.close();
      if (op === 9) { try { socket.write(frame(10, data)); } catch (e) { /* fermé */ } continue; }
      if (op === 1 || op === 0) { parts.push(data); if (fin) { const text = Buffer.concat(parts).toString(); parts = []; if (ws.onText) ws.onText(text); } }
    }
  });
  socket.on('close', () => { if (ws.open) { ws.open = false; if (ws.onClose) ws.onClose(); } });
  socket.on('error', () => {});
  return ws;
}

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
    if ((req.method === 'GET' || req.method === 'HEAD') && !req.url.startsWith('/salle')) return serveFile(req, res); // le jeu
    if (req.method === 'GET' && req.url === '/salle') return send(res, 200, { ok: true, relais: true }); // « une salle existe ici »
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
        rooms.set(c, { created: Date.now(), seen: Date.now(), players: [p], box: { h: [], i: [] }, ws: {} });
        return send(res, 200, { code: c, id: p.id, key: p.key });
      }
      const room = rooms.get(String(parts[1] || '').toUpperCase());
      if (parts[0] !== 'salle' || !room) return send(res, 404, { error: 'salle_introuvable' });
      room.seen = Date.now();
      if (req.method === 'POST' && parts[2] === 'rejoindre') {
        // Place d'invité libérée si son ancien appareil n'est plus relié depuis 15 s (rejoindre de nouveau avec le code marche).
        const old = room.players.find(p => p.id === 'i');
        if (old && (room.ws.i || Date.now() - (old.seen || 0) < 15000)) return send(res, 409, { error: 'salle_pleine' });
        if (old) room.players.splice(room.players.indexOf(old), 1);
        const p = { id: 'i', key: crypto.randomBytes(12).toString('hex'), seen: Date.now() }; room.players.push(p); room.box.i = [];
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
        for (const w of Object.values(room.ws)) w.close();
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
        me.seen = Date.now(); const out = room.box[me.id]; room.box[me.id] = [];
        return send(res, 200, { messages: out, players: room.players.length });
      }
      send(res, 404, { error: 'inconnu' });
    });
  });
  // Relais : /relais?code=…&id=…&key=… ; chaque texte reçu part chez l'autre joueur ; « _paire » annonce sa présence.
  server.on('upgrade', (req, socket) => {
    const url = new URL(req.url, 'http://x'), room = rooms.get(String(url.searchParams.get('code') || '').toUpperCase());
    const me = url.pathname === '/relais' && member(room, url.searchParams.get('id'), url.searchParams.get('key'));
    if (!me) { socket.end('HTTP/1.1 403 Forbidden\r\n\r\n'); return; }
    const ws = wsAccept(req, socket); if (!ws) return;
    const other = () => room.ws[me.id === 'h' ? 'i' : 'h'];
    if (room.ws[me.id]) room.ws[me.id].close(); // ancienne connexion du même joueur
    room.ws[me.id] = ws; me.seen = room.seen = Date.now();
    const pair = v => { const o = other(); ws.send(JSON.stringify({ t: '_paire', v: !!o })); if (o) o.send(JSON.stringify({ t: '_paire', v })); };
    pair(true);
    ws.onText = text => { room.seen = me.seen = Date.now(); const o = other(); if (o) o.send(text); };
    ws.onClose = () => { if (room.ws[me.id] === ws) { delete room.ws[me.id]; me.seen = Date.now(); const o = other(); if (o) o.send(JSON.stringify({ t: '_paire', v: false })); } };
  });
  return { server, rooms, LIMITS };
}

if (require.main === module) {
  // --wifi : écoute aussi sur le réseau local (téléphone sur le même Wi-Fi) ; sinon ce Mac seulement.
  const wifi = process.argv.includes('--wifi'), port = +process.argv.slice(2).find(a => /^\d+$/.test(a)) || 8790, { server } = createServer();
  const ips = wifi ? Object.values(require('node:os').networkInterfaces()).flat().filter(i => i && i.family === 'IPv4' && !i.internal).map(i => i.address) : [];
  server.listen(port, wifi ? '0.0.0.0' : '127.0.0.1', () => {
    console.log(`Luma Rush + salle de coop : http://127.0.0.1:${port}/ (Ctrl+C pour arrêter)`);
    for (const ip of ips) console.log(`Sur un téléphone du même Wi-Fi : http://${ip}:${port}/`);
  });
}
module.exports = { createServer, LIMITS, ALPHA };
