/* Luma Rush 4.8 — vague 100 (Roi du Néant) et mode EXTRÊME (vagues 101 à 150) : données et logique pure (sans DOM).
   Chargé avant data.js par le jeu, et par les tests Node. Les atouts prolongent les bonus de vague existants
   (même objet « boost » par joueur, donc propres à chacun en coop et gardés par le point de reprise). */
'use strict';
(function (root) {
  const X = {};
  X.FROM = 100; // à partir de la fin de la vague 100 : atouts au lieu des bonus classiques (vagues 1 à 99 inchangées)
  X.LAST = 150;

  // ───────────── Atouts ─────────────
  X.RARITIES = ['commun', 'rare', 'epique', 'legendaire', 'mythique'];
  X.RARITY = {
    commun: { name: 'COMMUN', col: '#c7ccd4', w: 50 }, rare: { name: 'RARE', col: '#3ef2ff', w: 28 }, epique: { name: 'ÉPIQUE', col: '#b44dff', w: 14 },
    legendaire: { name: 'LÉGENDAIRE', col: '#ffb13e', w: 6 }, mythique: { name: 'MYTHIQUE', col: '#ff3e8a', w: 2 },
  };
  X.CATS = { attaque: 'ATTAQUE', defense: 'DÉFENSE', mobilite: 'MOBILITÉ', competence: 'COMPÉTENCES', coop: 'COOP' };
  const pc = v => Math.round(v * 100);
  // fx(n) : effet total au niveau n (sert à comparer « avant → après »).
  X.ATOUTS = [
    { id: 'force', cat: 'attaque', rarity: 'commun', name: 'Force brute', max: 3, icon: 'rpg:6', fx: n => `Dégâts +${pc(0.08 * n)} %` },
    { id: 'crit', cat: 'attaque', rarity: 'rare', name: 'Coup précis', max: 3, icon: 'rpg:19', fx: n => `Coups critiques +${pc(0.08 * n)} %` },
    { id: 'fatal', cat: 'attaque', rarity: 'epique', name: 'Frappe fatale', max: 3, icon: 'rpg:57', fx: n => `Critiques ×${(2 + 0.5 * n).toFixed(1).replace('.', ',')} (au lieu de ×2)` },
    { id: 'volt', cat: 'attaque', rarity: 'rare', name: 'Arc électrique', max: 3, icon: 'rpg:61', fx: n => `${pc(0.12 * n)} % de chances d’électriser un ennemi proche (40 % des dégâts)` },
    { id: 'blast', cat: 'attaque', rarity: 'epique', name: 'Onde de choc', max: 3, icon: 'rpg:46', fx: n => `Tous les 8 coups : explosion de ${70 + 20 * n} px (60 % des dégâts)` },
    { id: 'slayer', cat: 'attaque', rarity: 'legendaire', name: 'Tueur de titans', max: 3, icon: 'rpg:25', fx: n => `Dégâts aux boss +${pc(0.15 * n)} %` },
    { id: 'armor', cat: 'defense', rarity: 'commun', name: 'Armure', max: 3, icon: 'rpg:29', fx: n => `${pc(0.08 * n)} % de chances d’annuler un coup` },
    { id: 'aegis', cat: 'defense', rarity: 'epique', name: 'Égide', max: 3, icon: 'rpg:70', fx: n => `Bouclier qui bloque un coup, rechargé en ${22 - 4 * n} s` },
    { id: 'regen', cat: 'defense', rarity: 'rare', name: 'Régénération', max: 3, icon: 'rpg:35', fx: n => `+1 PV toutes les ${26 - 5 * n} s` },
    { id: 'guard', cat: 'defense', rarity: 'rare', name: 'Second souffle', max: 3, icon: 'rpg:40', fx: n => `Après une réanimation ou une seconde chance : invincible ${(1.5 * n).toFixed(1).replace('.', ',')} s de plus` },
    { id: 'speed', cat: 'mobilite', rarity: 'commun', name: 'Foulée', max: 3, icon: 'rpg:50', fx: n => `Vitesse +${pc(0.06 * n)} %` },
    { id: 'dash', cat: 'mobilite', rarity: 'rare', name: 'Esquive vive', max: 3, icon: 'rpg:50', fx: n => `Recharge de l’esquive −${pc(0.15 * n)} %` },
    { id: 'rush', cat: 'mobilite', rarity: 'epique', name: 'Élan', max: 3, icon: 'rpg:61', fx: n => `Après une esquive : dégâts +25 % pendant ${(1.5 + 0.75 * n).toFixed(1).replace('.', ',')} s` },
    { id: 'cd', cat: 'competence', rarity: 'commun', name: 'Horloge', max: 3, icon: 'rpg:70', fx: n => `Recharge des compétences −${pc(1 - Math.pow(0.93, n))} %` },
    { id: 'battery', cat: 'competence', rarity: 'rare', name: 'Batterie', max: 3, icon: 'rpg:61', fx: n => `Tous les 15 ennemis : recharges −${pc(0.2 * n)} %` },
    { id: 'medic', cat: 'coop', rarity: 'rare', name: 'Secouriste', max: 3, icon: 'rpg:35', coop: true, fx: n => `Réanimer ton partenaire ${pc(0.25 * n)} % plus vite` },
    { id: 'bond', cat: 'coop', rarity: 'epique', name: 'Lien de duo', max: 3, icon: 'rpg:33', coop: true, fx: n => `Dégâts +${pc(0.1 * n)} % près de ton partenaire` },
    { id: 'ward', cat: 'coop', rarity: 'legendaire', name: 'Protecteur', max: 3, icon: 'rpg:29', coop: true, fx: n => `${pc(0.15 * n)} % de chances d’annuler un coup reçu par ton partenaire proche` },
    { id: 'void', cat: 'attaque', rarity: 'mythique', name: 'Cœur du Néant', max: 1, icon: 'rpg:57', mythic: true, fx: () => 'Dégâts +25 % et vitesse +10 %' },
    { id: 'phoenix', cat: 'defense', rarity: 'mythique', name: 'Phénix', max: 1, icon: 'rpg:46', mythic: true, fx: () => 'Une fois par partie : revient à la vie avec tous ses PV' },
  ];
  X.byId = id => X.ATOUTS.find(a => a.id === id) || null;
  X.idOf = pick => (typeof pick === 'string' && pick.startsWith('at:') ? pick.slice(3) : null);
  X.isAtout = pick => !!X.byId(X.idOf(pick));

  // Synergies : deux atouts possédés ensemble.
  X.SYNERGIES = [
    { id: 'storm', a: ['volt', 'crit'], name: 'Éclairs critiques', text: 'Les arcs électriques peuvent être critiques et se déclenchent 50 % plus souvent' },
    { id: 'sprint', a: ['dash', 'speed'], name: 'Sprint', text: 'Après une esquive : vitesse +30 % pendant 1,5 s' },
    { id: 'rupture', a: ['aegis', 'blast'], name: 'Rupture', text: 'Quand l’Égide bloque un coup, elle explose autour de toi' },
    { id: 'bastion', a: ['regen', 'armor'], name: 'Bastion', text: 'Régénération 30 % plus rapide' },
    { id: 'execution', a: ['slayer', 'fatal'], name: 'Exécution', text: 'Pendant un combat de boss : coups critiques ×1,3 en plus' },
    { id: 'duo', a: ['medic', 'bond'], name: 'Duo inséparable', text: 'Une réanimation rend les deux joueurs invincibles 3 s' },
  ];
  // Atouts relus d'une sauvegarde : seulement des identifiants connus, niveaux entiers bornés.
  X.clean = at => { const out = {}; if (at && typeof at === 'object') for (const a of X.ATOUTS) { const n = Math.floor(+at[a.id]); if (n > 0) out[a.id] = Math.min(a.max, n); } return out; };
  X.level = (boost, id) => (boost && boost.at && boost.at[id]) || 0;
  X.synergies = boost => X.SYNERGIES.filter(s => s.a.every(id => X.level(boost, id) > 0));
  X.hasSyn = (boost, id) => X.synergies(boost).some(s => s.id === id);

  // Valeurs lues par le combat (une seule source de vérité, testée).
  X.k = (boost, key) => {
    const L = id => X.level(boost, id);
    switch (key) {
      case 'critMul': return 2 + 0.5 * L('fatal');
      case 'volt': return Math.min(0.9, 0.12 * L('volt') * (X.hasSyn(boost, 'storm') ? 1.5 : 1));
      case 'blastR': return L('blast') ? 70 + 20 * L('blast') : 0;
      case 'boss': return 1 + 0.15 * L('slayer');
      case 'armor': return Math.min(0.3, 0.08 * L('armor'));
      case 'aegis': return L('aegis') ? 22 - 4 * L('aegis') : 0;
      case 'regen': return L('regen') ? (26 - 5 * L('regen')) * (X.hasSyn(boost, 'bastion') ? 0.7 : 1) : 0;
      case 'guard': return 1.5 * L('guard');
      case 'dash': return 1 - 0.15 * L('dash');
      case 'rush': return L('rush') ? 1.5 + 0.75 * L('rush') : 0;
      case 'battery': return 0.2 * L('battery');
      case 'medic': return 1 - 0.25 * L('medic');
      case 'bond': return 0.1 * L('bond');
      case 'ward': return 0.15 * L('ward');
      default: return 0;
    }
  };

  // Applique un atout (niveau +1). Les effets permanents passent par les champs de bonus existants.
  X.apply = (boost, id) => {
    const a = X.byId(id); if (!a || !boost) return false;
    boost.at = boost.at || {};
    const n = boost.at[id] || 0; if (n >= a.max) return false;
    boost.at[id] = n + 1;
    const r = v => Math.round(v * 1000) / 1000;
    if (id === 'force') boost.dmg = r((boost.dmg || 1) + 0.08);
    else if (id === 'crit') boost.crit = r(Math.min(0.85, (boost.crit || 0) + 0.08));
    else if (id === 'speed') boost.speed = r((boost.speed || 1) + 0.06);
    else if (id === 'cd') boost.cd = r(Math.max(0.35, (boost.cd || 1) * 0.93));
    else if (id === 'void') { boost.dmg = r((boost.dmg || 1) + 0.25); boost.speed = r((boost.speed || 1) + 0.1); }
    return true;
  };

  // Trois propositions différentes, tirées selon la rareté (un peu plus généreuses au fil des vagues).
  // Les atouts de duo n'apparaissent qu'en coop ; les mythiques à partir de la vague 120 (ou après la récompense de la vague 130).
  X.pool = (boost, o = {}) => X.ATOUTS.filter(a => X.level(boost, a.id) < a.max && (!a.coop || o.coop) && (!a.mythic || (o.wave || 0) >= 120 || o.mythicOpen));
  X.weight = (a, wave) => X.RARITY[a.rarity].w * (a.rarity === 'commun' ? 1 : 1 + Math.max(0, (wave || 100) - 100) / 60);
  X.offer = (boost, o, rng) => {
    const pool = X.pool(boost, o), out = [];
    while (out.length < 3 && pool.length) {
      let k = rng() * pool.reduce((s, a) => s + X.weight(a, o.wave), 0), i = 0;
      for (; i < pool.length - 1; i++) { k -= X.weight(pool[i], o.wave); if (k <= 0) break; }
      out.push(pool.splice(i, 1)[0]);
    }
    return out;
  };
  // Description d'un choix : niveau, avant → après, synergie qu'il complète.
  X.describe = (boost, id) => {
    const a = X.byId(id), n = X.level(boost, id);
    const syn = X.SYNERGIES.filter(s => s.a.includes(id) && !X.hasSyn(boost, s.id) && s.a.every(x => x === id || X.level(boost, x) > 0));
    return { id, name: a.name, rarity: a.rarity, cat: a.cat, level: n + 1, max: a.max, before: n ? a.fx(n) : 'Aucun', after: a.fx(n + 1), upgrade: n > 0, completes: syn.map(s => s.name) };
  };

  // Recommandation : jamais imposée, juste « CONSEILLÉ » sur un des trois choix, avec la raison.
  // s : { hp, maxHp, boost, coop, wave, bossNext, hurtRate (coups reçus par minute), mobile (part du temps en mouvement) }
  X.recommend = (s, ids) => {
    const score = id => {
      const a = X.byId(id), b = s.boost; let v = 1, why = 'bon choix polyvalent';
      if (X.describe(b, id).completes.length) { v += 3; why = 'complète la synergie ' + X.describe(b, id).completes[0]; }
      if (a.cat === 'defense' && s.hp / Math.max(1, s.maxHp) < 0.5) { v += 2.5; why = 'il te reste peu de PV'; }
      if (a.cat === 'defense' && (s.hurtRate || 0) > 3) { v += 1.5; why = why === 'bon choix polyvalent' ? 'tu prends beaucoup de coups' : why; }
      if ((id === 'slayer' || id === 'fatal') && s.bossNext) { v += 2; why = 'un boss arrive à la prochaine vague'; }
      if (a.coop && s.coop) { v += 1.2; why = why === 'bon choix polyvalent' ? 'renforce votre duo' : why; }
      if (a.cat === 'mobilite' && (s.mobile || 0) < 0.3 && (s.hurtRate || 0) > 2) { v += 1; why = why === 'bon choix polyvalent' ? 'tu bouges peu et tu es souvent touché' : why; }
      if (X.level(b, 'volt') && (id === 'crit' || id === 'volt')) { v += 1; why = why === 'bon choix polyvalent' ? 'ton build est électrique' : why; }
      if (a.rarity === 'mythique') v += 1.5;
      return { id, v, why };
    };
    return ids.map(score).sort((x, y) => y.v - x.v);
  };

  // Récapitulatif « MON ÉQUIPEMENT » : statistiques actuelles.
  X.stats = (boost, hp, maxHp) => [
    ['PV', `${hp} / ${maxHp}`], ['Dégâts', '×' + (boost.dmg || 1).toFixed(2)], ['Critiques', `${pc(boost.crit || 0)} % (×${X.k(boost, 'critMul').toFixed(1)})`],
    ['Vitesse', '×' + (boost.speed || 1).toFixed(2)], ['Recharge des compétences', '×' + (boost.cd || 1).toFixed(2)],
    ['Dégâts aux boss', '×' + X.k(boost, 'boss').toFixed(2)], ['Armure', pc(X.k(boost, 'armor')) + ' %'],
  ];

  // ───────────── Règles des vagues 101 à 150 (annoncées avant la vague) ─────────────
  X.RULES = {
    surcharge: { name: 'SURCHARGE', text: 'Recharge des compétences +40 %', cd: 1.4 },
    disette: { name: 'DISETTE', text: 'Aucun soin en fin de vague, cœurs deux fois plus rares', noHeal: true, drops: 0.5 },
    frenesie: { name: 'FRÉNÉSIE', text: 'Ennemis 20 % plus rapides', speed: 1.2 },
    sol: { name: 'SOL INSTABLE', text: 'Des colonnes d’énergie annoncées tombent régulièrement : bouge !', zones: 3.2 },
    cible: { name: 'CIBLE PRIORITAIRE', text: 'Un Porte-étendard renforce les ennemis : abats-le en premier', banner: true },
    chrono: { name: 'CONTRE LA MONTRE', text: '75 s pour finir la vague, sinon les ennemis enragent (+1 dégât)', timer: 75 },
  };
  const CYCLE = ['surcharge', 'frenesie', 'sol', 'cible', 'disette', 'chrono'];
  // Vagues impaires 101-149 : une règle ; à partir de 131 : deux règles combinées. Vagues paires : la mécanique du boss.
  X.rulesFor = wave => {
    if (wave <= X.FROM || wave > X.LAST || wave % 2 === 0) return [];
    const i = (wave - 101) / 2, out = [CYCLE[i % CYCLE.length]];
    if (wave >= 131) { const j = CYCLE[(i + 2) % CYCLE.length]; if (j !== out[0]) out.push(j); }
    return out;
  };
  X.ruleMods = wave => X.rulesFor(wave).reduce((m, id) => Object.assign(m, X.RULES[id]), {});

  // ───────────── Boss ─────────────
  // Roi du Néant (vague 100) : 3 phases ; puis un boss toutes les deux vagues, de 102 à 150.
  // body : silhouette dessinée (js/extreme.js) ; kit : attaques ; sig : mécanique propre, annoncée avant le combat.
  X.ROI = { id: 'roi', name: 'LE ROI DU NÉANT', title: 'Souverain de la faille', hp: 2600, col: '#b44dff', col2: '#ff2e4c', coins: 5000, first: { loot: 'mythic' },
    lore: 'Le Néant a fini par se couronner. Son armure date d’avant la première faille.' };
  const b = (wave, id, name, title, col, col2, body, kit, sig, mech) => ({ wave, id, name, title, col, col2, body, kit, sig, mech });
  X.BOSSES = [
    b(102, 'devoreur', 'LE DÉVOREUR', 'Gueule de la faille', '#ff5d3e', '#ffd34d', 'maw', ['volley', 'slam'], 'pull', 'Il t’aspire vers sa gueule : cours dans l’autre sens.'),
    b(104, 'reine', 'LA REINE DE GLACE', 'Souveraine du givre', '#7df9ff', '#ffffff', 'queen', ['spiral', 'beam'], 'freeze', 'Elle gèle le sol : ne reste pas sur la glace.'),
    b(106, 'colosse', 'LE COLOSSE VOLCANIQUE', 'Cœur de magma', '#ff6a1f', '#ffd34d', 'golem', ['meteor', 'slam'], 'lava', 'La lave gagne l’arène à chaque phase.'),
    b(108, 'fantome', 'LE FANTÔME FRACTURÉ', 'Écho brisé', '#c79bff', '#ffffff', 'wraith', ['volley', 'mines'], 'blink', 'Il se téléporte et laisse de faux reflets : vise le vrai.'),
    b(110, 'gardien', 'LE GARDIEN DU TEMPS', 'Horloger de la faille', '#ffd34d', '#3ef2ff', 'clock', ['grid', 'spiral'], 'slowfield', 'Des bulles de temps ralenti apparaissent : contourne-les.'),
    b(112, 'hydre', 'L’HYDRE DE CÂBLES', 'Trois têtes, un réseau', '#4dffb8', '#3ef2ff', 'serpent', ['beam', 'summon'], 'trivolley', 'Ses trois têtes tirent de trois côtés.'),
    b(114, 'miroir', 'LE MIROIR NOIR', 'Reflet sans fond', '#e8ebef', '#b44dff', 'crystal', ['beam', 'spiral'], 'mirror', 'Quand il brille, ne tire pas : il renvoie tes coups.'),
    b(116, 'fourmiliere', 'LA FOURMILIÈRE', 'Reine des nuées', '#c2a14d', '#ff5d3e', 'hive', ['mines', 'rain'], 'swarm', 'Elle lâche des nuées : élimine-les vite.'),
    b(118, 'juge', 'LE JUGE DE FER', 'Sentence d’acier', '#c7ccd4', '#ffd34d', 'knight', ['slam', 'grid'], 'shield', 'Un bouclier le protège : brise-le avant de le blesser.'),
    b(120, 'architecte', 'L’ARCHITECTE', 'Bâtisseur de murs', '#3ef2ff', '#ff3e8a', 'cube', ['meteor', 'beam'], 'maze', 'Des murs d’énergie laissent un seul passage libre.'),
    b(122, 'meduse', 'LA MÉDUSE STELLAIRE', 'Dérive des étoiles', '#ff5df0', '#7df9ff', 'jelly', ['spiral', 'rain'], 'gravity', 'Un puits de gravité t’attire : garde tes distances.'),
    b(124, 'tisseur', 'LE TISSEUR', 'Fileur d’ombres', '#9b6dff', '#e8ebef', 'spider', ['volley', 'summon'], 'web', 'Ses toiles ralentissent : saute par-dessus.'),
    b(126, 'soleil', 'LE SOLEIL MOURANT', 'Dernière lumière', '#ffb13e', '#ff2e4c', 'sun', ['meteor', 'beam'], 'nova', 'Ses novas rasent le sol : saute au bon moment.'),
    b(128, 'prophete', 'LE PROPHÈTE', 'Celui qui voit avant', '#ffd34d', '#b44dff', 'eyes', ['grid', 'volley'], 'mark', 'Il marque l’endroit où tu seras : change de direction.'),
    b(130, 'titan2', 'LE TITAN BICÉPHALE', 'Givre et braise', '#7df9ff', '#ff6a1f', 'twin', ['slam', 'spiral'], 'alternate', 'Le sol alterne glace et lave : lis les couleurs.'),
    b(132, 'essaim', 'L’ESSAIM ÉCARLATE', 'Mille ailes', '#ff2e4c', '#ffd34d', 'swarm', ['volley', 'rain'], 'scatter', 'Il se disperse puis se reforme ailleurs.'),
    b(134, 'monolithe', 'LE MONOLITHE', 'Pierre de données', '#4dffb8', '#0d1b24', 'monolith', ['beam', 'mines'], 'overclock', 'Quand il s’emballe, ses attaques doublent de vitesse.'),
    b(136, 'sirene', 'LA SIRÈNE DU VIDE', 'Chant de la faille', '#3ef2ff', '#b44dff', 'siren', ['spiral', 'slam'], 'song', 'Son chant t’attire pendant qu’elle tire.'),
    b(138, 'bourreau', 'LE BOURREAU', 'La hache de la faille', '#ff2e4c', '#2a1410', 'executioner', ['charge', 'slam'], 'execute', 'Trois coups de hache visent ta position : ne reste jamais immobile.'),
    b(140, 'dragon', 'LE DRAGON D’ONYX', 'Écailles de nuit', '#b44dff', '#ff6a1f', 'dragon', ['meteor', 'charge'], 'breath', 'Son souffle balaie l’arène, puis la lave reste.'),
    b(142, 'liche', 'LA LICHE', 'Maîtresse des os', '#9dff8a', '#e8e0c8', 'lich', ['volley', 'freeze'], 'phylactery', 'Tant que ses serviteurs vivent, elle est invulnérable.'),
    b(144, 'chronophage', 'LE CHRONOPHAGE', 'Mangeur d’instants', '#ffd34d', '#7df9ff', 'hourglass', ['grid', 'spiral'], 'rewind', 'Il remonte le temps et se soigne si tu ne le frappes pas.'),
    b(146, 'jumeau', 'LE NÉANT JUMEAU', 'Deux fois toi', '#ff3e8a', '#3ef2ff', 'gemini', ['beam', 'rain'], 'decoy', 'Deux silhouettes : une seule saigne.'),
    b(148, 'archonte', 'L’ARCHONTE', 'Juge des cieux', '#ffffff', '#ffd34d', 'angel', ['spiral', 'meteor'], 'judgment', 'Des piliers de lumière tombent en vagues : suis les espaces libres.'),
    b(150, 'oeil', 'L’ŒIL DE LA FAILLE', 'Origine de tout', '#ff2e4c', '#b44dff', 'bigeye', ['volley', 'beam', 'grid'], 'all', 'Il utilise les mécaniques des boss vaincus, une après l’autre.'),
  ];
  X.bossFor = wave => X.BOSSES.find(o => o.wave === wave) || null;
  X.isBossWave = wave => wave > X.FROM && wave <= X.LAST && wave % 2 === 0;
  // PV de base, croissants ; en coop, +40 % (deux joueurs).
  X.bossHp = (wave, players) => Math.round((2200 + (wave - 100) * 70) * (players > 1 ? 1.4 : 1));
  X.roiHp = players => Math.round(X.ROI.hp * (players > 1 ? 1.4 : 1));

  // ───────────── Récompenses des paliers (une fois chacune, comme les paliers existants) ─────────────
  X.MILESTONES = {
    110: { coins: 12000, loot: 'legendary' }, 120: { coins: 15000, loot: 'mythic', note: 'Aura du Néant (effet exclusif)' },
    130: { coins: 18000, loot: 'mythic', note: 'Atouts mythiques débloqués dès la vague 101' }, 140: { coins: 22000, loot: 'mythic' },
    150: { coins: 40000, loot: 'mythic', note: 'Récompense ultime' },
  };
  X.ACHIEVEMENTS = [
    { id: 'legende', name: 'LÉGENDE DE LUMA', desc: 'Vaincre le Roi du Néant à la vague 100', test: s => ((s.bosses || {}).roi || {}).kills > 0, reward: { coins: 5000, loot: 'mythic' }, title: 'Légende de Luma' },
    { id: 'vague150', name: 'Au bout de la faille', desc: 'Atteindre la vague 150', test: s => (s.bestWave || 0) >= 150, reward: { coins: 10000, loot: 'mythic' }, title: 'Fin de la faille' },
    { id: 'duo150', name: 'Inséparables', desc: 'Atteindre la vague 150 en coop', test: s => !!(s.flags || {}).duo150, reward: { coins: 8000, loot: 'mythic' }, title: 'Duo légendaire' },
    { id: 'roi_coop', name: 'Couronne partagée', desc: 'Vaincre le Roi du Néant en coop', test: s => !!(s.flags || {}).roiCoop, reward: { coins: 3000, loot: 'legendary' }, title: 'Régicides' },
  ];
  X.SKIN = { id: 'roi_neant', name: 'Roi du Néant', rarity: 'mythic', boss: 'roi', style: 'Souverain de la faille', pal: { body: '#1a0a2a', body2: '#05020a', glow: '#b44dff' } };

  if (typeof module !== 'undefined' && module.exports) module.exports = X;
  else { root.LR = root.LR || {}; root.LR.XD = X; }
})(this);
