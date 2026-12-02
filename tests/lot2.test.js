// Lot 2 — animations des boss, mise à jour (service worker), sauvegardes entre versions.
'use strict';
const { test: t } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { L, read, absorb, load } = require('./helpers.js');
const { watch } = require('../js/update.js');

const bosses = () => {
  const sprites = [];
  const E = absorb({ VW: 900, GY: 320, PX: 140, rand: (a, b) => (a + b) / 2, rgba: () => '#000', M1: '#000', M2: '#000', drawSprite: (g, id, anim, f) => sprites.push({ id, anim, f }), glowAt: (g, c, x, y, r) => g.glow(x, y, r), rr: (g, ...a) => g.rr(...a) });
  const B = load('js/bosses.js', { D: L, E, I: Object.assign({}, require('../js/input-core.js'), { pickAttack: () => 0 }), UI: absorb(), G: {} }).B;
  return { B, sprites };
};
// Enregistre la géométrie dessinée : deux poses différentes donnent deux tracés différents.
const trace = (B, b) => {
  const out = [];
  const g = absorb({ globalAlpha: 1 });
  const rec = new Proxy(g, { get: (o, k) => (['translate', 'scale', 'ellipse', 'arc', 'rr', 'glow', 'rotate'].includes(k) ? (...a) => out.push(k + a.map(v => (typeof v === 'number' ? v.toFixed(1) : '')).join()) : o[k]) });
  B.draw(rec, b, 1);
  return out.join('|');
};
for (const id of ['omega', 'magma', 'eclipse', 'roios']) t(`animation ${id} : repos, annonce et attaque sont différents et le geste se termine`, () => {
  const { B, sprites } = bosses();
  const b = B.create(L.byId(L.BOSSES, id), 'battle', 1, 1); Object.assign(b, { state: 'fight', x: 500, t: 1 });
  const idle = trace(B, b), idleSprite = sprites.at(-1);
  b.windup = 0.1; const wind = trace(B, b); b.windup = 0;
  b.atk = 0.27; const act = trace(B, b), actSprite = sprites.at(-1);
  assert.notEqual(idle, wind); assert.notEqual(idle, act); assert.notEqual(wind, act);
  if (id === 'roios') {
    assert.equal(idleSprite.anim, 'idle', 'immobile : pas d’animation de course');
    assert.equal(actSprite.anim, 'attack');
    b.atk = 0; trace(B, b); assert.equal(sprites.at(-1).f, 0, 'l’attaque repart de la première image');
  }
  b.atk = 0; b.atkT = 99;
  for (let i = 0; i < 80; i++) B.update(b, 0.01, { mode: 'battle', px: 480, pa: 22, speed: 0, summon() {} });
  assert.equal(B.pose(b).act, 0);
});

t('animation : chaque attaque déclenche le geste, y compris les tirs différés', () => {
  const { B } = bosses();
  const b = B.create(L.byId(L.BOSSES, 'omega'), 'battle', 1, 1); Object.assign(b, { state: 'fight', x: 500, atkT: 0.01 });
  const ctx = { mode: 'battle', px: 200, pa: 22, speed: 0, summon() {} };
  B.update(b, 0.02, ctx); assert.equal(b.atk, 0);
  let restarts = 0, prev = 0;
  for (let i = 0; i < 80; i++) { b.atkT = 9; B.update(b, 0.01, ctx); if (b.atk != null && b.atk < prev) restarts++; prev = b.atk || 0; }
  assert.ok(restarts >= 1);
});

// ───── Service worker : le vrai fichier, avec un faux navigateur ─────
const worker = oldCaches => {
  const stores = new Map(oldCaches.map(n => [n, new Map()])), handlers = {}, calls = { skip: 0 };
  const key = r => new URL(typeof r === 'string' ? r : r.url, 'http://x/').href.split('?')[0];
  const open = async name => { if (!stores.has(name)) stores.set(name, new Map()); const m = stores.get(name); return {
    addAll: async list => { for (const r of list) m.set(key(r), name); }, match: async r => m.get(key(r)), put: async (r, v) => { m.set(key(r), v); } }; };
  const self = { addEventListener: (e, f) => { handlers[e] = f; }, skipWaiting: async () => { calls.skip++; }, clients: { claim: async () => {} }, location: { origin: 'http://x' } };
  vm.runInNewContext(read('sw.js'), { self, caches: { open, keys: async () => [...stores.keys()], delete: async n => stores.delete(n) }, URL,
    Request: function (url) { return { url }; }, Response: { error: () => 'erreur' }, fetch: async () => { throw new Error('hors ligne'); } });
  const run = ev => new Promise((res, rej) => handlers[ev]({ waitUntil: p => p.then(res, rej) }));
  const ask = (p, mode = 'no-cors') => new Promise(res => handlers.fetch({ request: { method: 'GET', url: 'http://x/' + p, mode }, respondWith: res }));
  return { stores, handlers, calls, run, ask, key };
};

t('service worker : remplace tout de suite la 3.3, mais attend le joueur pour les versions suivantes', async () => {
  const old = worker(['luma-rush-3.3']); await old.run('install'); assert.equal(old.calls.skip, 1);
  const next = worker(['luma-rush-3.4']); await next.run('install'); assert.equal(next.calls.skip, 0);
  next.handlers.message({ data: { type: 'autre' } }); assert.equal(next.calls.skip, 0);
  next.handlers.message({ data: { type: 'SKIP_WAITING' } }); assert.equal(next.calls.skip, 1);
});

t('service worker : ne sert jamais un fichier du cache d’une autre version', async () => {
  const w = worker(['luma-rush-9.9']);
  w.stores.get('luma-rush-9.9').set(w.key('js/ui.js'), 'version-en-attente');
  await w.run('install');
  assert.equal(await w.ask('js/ui.js?v=3.4'), 'luma-rush-' + L.VERSION.replace(/\.0$/, ''));
});

t('versions cohérentes : jeu, cache, adresses de index.html et fichiers mis en cache', () => {
  const short = L.VERSION.replace(/\.0$/, ''), html = read('index.html'), sw = read('sw.js');
  assert.ok(sw.includes(`'luma-rush-${short}'`));
  for (const m of html.matchAll(/(?:src|href)="((?:js|css)\/[^"]+)"/g)) { assert.ok(m[1].endsWith('?v=' + short), m[1]); assert.ok(sw.includes(`'${m[1].split('?')[0]}'`), 'hors cache : ' + m[1]); }
  assert.equal((html.match(/serviceWorker/g) || []).length, 0, 'un seul enregistrement, dans js/update.js');
});

const page = ({ waiting, controller = {} } = {}) => {
  const sw = { controller, handlers: {}, addEventListener(e, f) { this.handlers[e] = f; }, register: async () => reg };
  const sent = [], log = [];
  const reg = { waiting: waiting ? { postMessage: m => sent.push(m) } : null, installing: null, addEventListener() {}, update: async () => log.push('update') };
  const env = { sw, bar: { hidden: true }, button: {}, doc: { hidden: false, addEventListener: (e, f) => { env.visible = f; } }, flush: () => log.push('save'), reload: () => log.push('reload') };
  return { env, sent, log, ready: watch(env) };
};
t('mise à jour : proposée, appliquée seulement sur demande, progression enregistrée avant le rechargement', async () => {
  const p = page({ waiting: true }); await p.ready;
  assert.equal(p.env.bar.hidden, false); assert.deepEqual(p.sent, []); assert.ok(!p.log.includes('reload'));
  p.env.button.onclick(); assert.deepEqual(p.sent, [{ type: 'SKIP_WAITING' }]);
  p.env.sw.handlers.controllerchange(); p.env.sw.handlers.controllerchange();
  assert.deepEqual(p.log.filter(x => x === 'reload'), ['reload']);
  assert.ok(p.log.indexOf('save') < p.log.indexOf('reload'));
  p.env.visible(); assert.ok(p.log.includes('update'), 'revérifie au retour sur le jeu');
});
t('mise à jour : un autre onglet ne force pas le rechargement ; la première installation ne propose rien', async () => {
  const p = page(); await p.ready; p.env.sw.handlers.controllerchange();
  assert.equal(p.env.bar.hidden, false); assert.ok(!p.log.includes('reload'));
  p.env.button.onclick(); assert.ok(p.log.includes('reload'));
  const first = page({ waiting: true, controller: null }); await first.ready; first.env.sw.handlers.controllerchange();
  assert.equal(first.env.bar.hidden, true); assert.ok(!first.log.includes('reload'));
});

// ───── Sauvegardes entre versions ─────
const future = () => Object.assign(L.freshSave(), { v: 3, coins: 900, chars: ['luma', 'perso-futur'], skins: ['default', 'braise', 'skin-futur'], weapons: ['blaster', 'arme-future'], items: ['i1', 'objet-futur'],
  themes: ['cyber', 'theme-futur'], skills: ['shield', 'comp-future'], upgrades: { laser: 2, 'amelioration-future': 3 }, bosses: { omega: { kills: 2, seen: 3 }, 'boss-futur': { kills: 1, seen: 1 } },
  aventure: { chapitre: 2 }, stats: { games: 4, 'stat-future': 7 }, opts: { sfxVol: 0.5, 'option-future': true } });
const kept = s => {
  for (const [k, id] of [['chars', 'perso-futur'], ['skins', 'skin-futur'], ['weapons', 'arme-future'], ['items', 'objet-futur'], ['themes', 'theme-futur'], ['skills', 'comp-future']]) assert.ok(s.vault[k].includes(id), id);
  assert.equal(s.vault.upgrades['amelioration-future'], 3); assert.equal(s.vault.bosses['boss-futur'].kills, 1);
  assert.deepEqual(s.aventure, { chapitre: 2 });
};
t('sauvegarde d’une version plus récente : rien n’est perdu, et le jeu n’utilise que ce qu’il connaît', () => {
  const s = L.sanitize(future());
  kept(s);
  assert.ok(!s.skins.includes('skin-futur') && s.skins.includes('braise'));
  assert.equal(s.v, 3); assert.equal(s.stats['stat-future'], 7); assert.equal(s.opts['option-future'], true);
  kept(L.sanitize(JSON.parse(JSON.stringify(s))));
  kept(L.decodeSave(L.encodeSave(s)));
});
t('retour depuis la 3.3 : les objets retirés de ses listes sont restitués par le coffre', () => {
  const s = L.sanitize(Object.assign(L.freshSave(), { skins: ['default', 'braise'], upgrades: { laser: 3 }, bosses: { omega: { kills: 5, seen: 6 } } }));
  // Ce que fait la 3.3 avec un contenu inconnu d’elle : listes filtrées, champs inconnus (dont le coffre) conservés.
  const old = JSON.parse(JSON.stringify(s)); old.skins = ['default']; old.upgrades = {}; old.bosses = {};
  const back = L.sanitize(old);
  assert.deepEqual(back.skins, ['default', 'braise']); assert.equal(back.upgrades.laser, 3); assert.equal(back.bosses.omega.kills, 5);
});
t('un achat est inscrit au coffre dès l’enregistrement ; une partie neuve a un coffre vide de tout achat', () => {
  const s = L.sanitize(L.freshSave()); s.coins = 5000; assert.ok(L.buy(s, 'skill', 'laser').ok);
  L.syncVault(s); assert.ok(s.vault.skills.includes('laser'));
  assert.equal(L.freshSave().vault, undefined);
  assert.ok(/D\.syncVault\(save\);\s*save\.rev\+\+;\s*try \{ localStorage\.setItem\(KEY/.test(read('js/progress.js')));
});
t('coffre : valeurs trafiquées ignorées', () => {
  const s = L.sanitize({ vault: { skins: [5, null, 'x'.repeat(99), 'braise'], upgrades: { laser: 999, bad: 'abc' }, bosses: { omega: 'n' } } });
  assert.deepEqual(s.skins, ['default', 'braise']); assert.equal(s.upgrades.laser, 5);
  for (const bad of [{ vault: 7 }, { vault: [] }, { vault: { skins: 'x' } }]) assert.deepEqual(L.sanitize(bad).skins, ['default']);
});
