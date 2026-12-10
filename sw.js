/* Luma Rush — service worker : tout le jeu est mis en cache à l'installation, puis servi hors ligne.
   À chaque nouvelle version du jeu, changer VERSION (et le ?v= de index.html) pour que les joueurs reçoivent la mise à jour. */
'use strict';
const VERSION = 'luma-rush-4.9.1';
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css',
  'js/input-core.js', 'js/controls.js', 'js/profile.js', 'js/extreme-data.js', 'js/data.js', 'js/build.js', 'js/engine.js', 'js/vfx.js', 'js/skins.js', 'js/progress.js', 'js/session.js', 'js/bosses.js', 'js/extreme.js', 'js/maps.js', 'js/camera.js', 'js/status.js', 'js/worlds.js', 'js/pixel.js', 'js/battle-hud.js', 'js/transfer.js', 'js/worlds/foret-art.js', 'js/worlds/foret.js', 'js/worlds/volcan-art.js', 'js/worlds/volcan.js', 'js/worlds/glace-art.js', 'js/worlds/glace.js', 'js/worlds/manoir-art.js', 'js/worlds/manoir.js', 'js/worlds/faille-art.js', 'js/worlds/corrompu.js', 'js/worlds/neant.js', 'js/worlds/confins-art.js', 'js/worlds/enfer.js', 'js/worlds/abysses.js', 'js/worlds/maudite.js', 'js/worlds/cieux.js', 'js/worlds/oubliee.js', 'js/decor.js', 'js/art/hero.js', 'js/art/rooky.js', 'js/art/bureau.js', 'js/aventure.js', 'js/aventure-mac.js', 'js/aventure-boss.js', 'js/boss-art.js', 'js/coop.js', 'js/run.js', 'js/battle.js', 'js/lang-en.js', 'js/i18n.js', 'js/config.js', 'js/online.js', 'js/feedback.js', 'js/update.js', 'js/ui.js',
  'assets/characters/striker/idle.png', 'assets/characters/striker/run.png', 'assets/characters/striker/jump.png', 'assets/characters/striker/dash.png',
  'assets/characters/striker/hit.png', 'assets/characters/striker/death.png', 'assets/characters/striker/slash.png',
  'assets/enemies/skeleton/idle.png', 'assets/enemies/skeleton/move.png', 'assets/enemies/skeleton/attack.png', 'assets/enemies/skeleton/death.png',
  'assets/enemies/bat/idle.png', 'assets/enemies/bat/move.png', 'assets/enemies/bat/attack.png', 'assets/enemies/bat/death.png',
  'assets/items/rpg-items.png', 'assets/items/guns.png',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-32.png',
];

// Les versions 3.3 et antérieures n'ont pas de bouton de mise à jour : on les remplace tout de suite, comme avant.
const LEGACY = /^luma-rush-(2\.\d+|3\.[0-3])$/;
self.addEventListener('install', e => {
  // 'reload' : sans lui, le cache du navigateur (10 min sur GitHub Pages) peut remplir la nouvelle version avec les anciens fichiers, pour toujours.
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => caches.keys())
    // Sinon, la nouvelle version attend que le joueur la demande : jamais de changement en pleine partie.
    .then(keys => (keys.some(k => LEGACY.test(k)) ? self.skipWaiting() : undefined)));
});
self.addEventListener('message', e => { if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting(); });
// Les pages 2.7 à 3.3 ne savent pas se recharger seules : une fois la nouvelle version active, on les recharge
// (la vérification a lieu à l'ouverture du jeu, donc au menu). La sauvegarde (localStorage) n'est jamais touchée ici.
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => { const legacy = keys.some(k => LEGACY.test(k)); return Promise.all(keys.filter(k => k.startsWith('luma-rush-') && k !== VERSION).map(k => caches.delete(k))).then(() => legacy); })
    .then(legacy => self.clients.claim().then(() => legacy && self.clients.matchAll({ type: 'window' })
      // Rechargement lancé SANS être attendu : la page rechargée attend que cette activation soit finie (sinon tout se fige).
      .then(list => { for (const c of list) if (c.navigate) c.navigate(c.url).catch(() => {}); }))));
});
// Cache d'abord (le jeu démarre hors ligne), réseau en secours ; ignoreSearch : les ?v= de index.html pointent vers les mêmes fichiers.
// On ne lit que le cache de SA version : une version en attente ne doit jamais se mélanger à celle qui tourne.
self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  if (/\/(salle|relais)(\/|$)/.test(url.pathname)) return; // salle de coop : toujours en direct, jamais en cache
  e.respondWith(caches.open(VERSION).then(c => c.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).then(res => {
    if (res.ok && res.type === 'basic') c.put(req, res.clone());
    return res;
  }).catch(() => (req.mode === 'navigate' ? c.match('index.html') : Response.error())))));
});
