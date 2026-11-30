// Français / anglais : couverture du catalogue et de la page, textes variables, noms jamais traduits.
'use strict';
const { test: t } = require('node:test');
const assert = require('node:assert/strict');
const { L, read } = require('./helpers.js');
const LANG = require('../js/lang-en.js');
const { makeTranslator, pickLang } = require('../js/i18n.js');
const tr = makeTranslator(LANG);

// Noms propres et mots identiques dans les deux langues.
const SAME = new Set(['Français', 'Luma', 'Pixel', 'Striker', 'Bastion', 'Kael', 'Volt', 'Nova', 'Ossian', 'Nocturne', 'Spectre', 'Original', 'Cyberpunk', 'Aurum', '8-bit', 'Secret', 'Secrets', 'Stickman', 'Boss', 'Jetpack', 'Laser', 'Railgun', 'Station',
  'Solaris', 'Supernova', 'Collection', 'Marathon', 'Rare', 'Kamikaze', 'Scarabot', 'Nature', 'Excalumen', 'LUMA', 'RUSH', 'Luma Rush', '@lulu__ptl', 'RUN MODE', 'BATTLE MODE', 'EASY MODE', 'RUN', 'BATTLE', 'MENU', 'PAUSE', 'GAME OVER',
  'Combat', '· score', 'Arsenal', 'Tempo', 'Glacier', 'mini-boss', 'MISSIONS', 'COLLECTION', 'Audio', 'Volume', 'Records', 'POINTS', 'Vibrations', 'Confirmation', 'Pause', 'Skins', 'AUTO', 'Joystick', 'PHASE 2']);
const translated = s => SAME.has(s) || tr(s) !== s;

t('catalogue entier traduit : personnages, objets, boss, succès, titres, indices, missions, nouveautés', () => {
  const all = [], add = v => { if (typeof v === 'string' && /\p{L}{2}/u.test(v)) all.push(v); };
  for (const list of [L.CHARACTERS, L.SKINS, L.SKILLS, L.UPGRADES, L.WEAPONS, L.THEMES, L.BOSSES, Object.values(L.ENEMIES), Object.values(L.MINIBOSSES), L.WAVE_BOOSTS, L.ACHIEVEMENTS, Object.values(L.RARITY), L.ITEMS])
    for (const x of list) { for (const k of ['name', 'desc', 'title', 'lore', 'text', 'style', 'effText']) add(x[k]); if (x.perk) add(x.perk.text); if (x.zones) x.zones.forEach(z => add(z[0])); }
  for (const def of [...L.MISSIONS, ...L.DAILY]) for (const g of def.goals) add(def.text(g));
  [...Object.values(L.TITLES), ...Object.values(L.HINTS)].forEach(add);
  for (const n of L.NEWS) { add(n.title); add(n.text); } for (const g of L.NEWS_GROUPS) add(g);
  for (const s of [...L.RELIC_SYNERGIES, ...L.WEAPON_SYNERGIES]) { add(s.name); add(s.text); }
  for (const v of Object.values(L.STYLES)) add(v[0]);
  for (const s of L.TUTORIAL) { add(s.title); add(s.touch); add(s.keys); }
  for (const c of L.ACH_CATEGORIES) add(c[1]);
  for (const r of Object.values(L.LEVEL_REWARDS)) add(r.note);
  const missing = [...new Set(all)].filter(s => !translated(s));
  assert.deepEqual(missing, []);
});
t('page entière traduite : textes et libellés de index.html', () => {
  const html = read('index.html').replace(/<script[\s\S]*?<\/script>/g, '').replace(/<head[\s\S]*?<\/head>/, '').replace(/<!--[\s\S]*?-->/g, '');
  const all = [];
  for (const m of html.matchAll(/>([^<>]+)</g)) { const s = m[1].replace(/&amp;/g, '&').replace(/&shy;/g, '­').trim(); if (/\p{L}{2}/u.test(s)) all.push(s); }
  for (const m of html.matchAll(/(?:aria-label|placeholder|title)="([^"]+)"/g)) all.push(m[1]);
  const missing = [...new Set(all)].filter(s => !translated(s.replace(/­/g, '')) && !/^(Français|English)$/.test(s));
  assert.deepEqual(missing, []);
});
t('messages du serveur, du pseudo et des achats traduits', () => {
  const Net = require('../js/online.js');
  const A = require('../js/account.js');
  const all = [...Object.values(A.MESSAGES), L.NEWS_ACCOUNT.title, L.NEWS_ACCOUNT.text, ...Object.values(Net.MESSAGES), Net.outcome(undefined).text, Net.outcome({ best: true }).text, Net.outcome({ best: false }).text];
  for (const bad of ['ab', 'Coursier', 'sаlope', '1 2 a', '0612345678 ab', 'Admin', 'connard']) all.push(L.checkName(bad).reason);
  assert.deepEqual(all.filter(s => !translated(s)), []);
});
t('textes variables : valeurs conservées, pseudos jamais traduits', () => {
  assert.equal(tr('Bienvenue Pause !'), 'Welcome Pause!');
  assert.equal(tr('Record HARDCORE : 12 000 pts'), 'HARDCORE best: 12 000 pts');
  assert.equal(tr('VAGUE 7 TERMINÉE · +50 ◆'), 'WAVE 7 CLEARED · +50 ◆');
  assert.equal(tr('Niveau 3 · 4/5 emplacements'), 'Level 3 · 4/5 slots');
  assert.equal(tr('Vaincre ROI-OS'), 'Defeat BONE KING');
  assert.equal(tr('  · score '), '  · score ');
  assert.equal(tr('Retirer la touche Espace de Sauter'), 'Remove key Space from Jump');
  assert.equal(tr('Commun 50 % · Légendaire 4.5 %'), 'Common 50% · Legendary 4.5%');
  assert.equal(tr('Succès : Collectionneur'), 'Achievement: Collector');
  assert.equal(tr('Appuie sur la touche de saut. (Espace / ↑ / Z)'), 'Press the jump key. (Espace / ↑ / Z)');
  assert.equal(tr('Tes vies : 0 / 14'), 'Your lives: 0 / 14'); assert.equal(tr('Tes jetons : 2 / 20'), 'Your tokens: 2 / 20'); assert.equal(tr('5.5 dég.'), '5.5 dmg');
  assert.equal(tr('texte inconnu'), 'texte inconnu'); assert.equal(tr(''), ''); assert.equal(tr('1 234'), '1 234');
});
t('dictionnaire sain : pas de clé en double avec deux sens, aucune traduction vide', () => {
  const seen = new Map();
  for (const line of LANG.pairs.split('\n').filter(Boolean)) {
    const [fr, en, extra] = line.split('|'); assert.ok(fr && en && extra === undefined, line);
    if (seen.has(fr)) assert.equal(seen.get(fr), en, 'double sens : ' + fr); seen.set(fr, en);
  }
});
t('langue : choix respecté, progression existante gardée en français, nouveau joueur selon l’appareil', () => {
  const old = L.sanitize({ stats: { games: 9 } }), fresh = L.freshSave();
  assert.equal(pickLang(old, 'en-US'), 'fr'); assert.equal(pickLang(fresh, 'en-US'), 'en'); assert.equal(pickLang(fresh, 'fr-BE'), 'fr');
  old.lang = 'en'; assert.equal(pickLang(old, 'fr-FR'), 'en'); assert.equal(L.sanitize({ lang: 'de' }).lang, '');
});

t('écran de compte : chaque texte écrit dans js/account-ui.js a sa traduction', () => {
  const src = read('js/account-ui.js').replace(/^\s*\/\/.*$/gm, '');
  const found = [...src.matchAll(/'((?:[^'\\\n]|\\.)*)'/g)].map(m => m[1]).filter(v => /\p{L}{2,}[ ’]\p{L}|^[A-ZÉÈÀ’ :?!]{6,}$/u.test(v) && !/^(ac|btn|panel|stat|field|row|hint)[ -]|^[a-z-]+( [a-z-]+)*$/.test(v));
  assert.ok(found.length > 80, String(found.length));
  assert.deepEqual([...new Set(found)].filter(v => !translated(v)), []);
});
