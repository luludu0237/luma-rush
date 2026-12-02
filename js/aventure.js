// Mode AVENTURE — « Le Dernier Commit », chapitre 1. Un vrai mode distinct du BATTLE : prologue au bureau,
// niveaux explorables pilotés par un metteur en scène (missions, dialogues, zones), boss Mac, récompenses, sauvegarde.
// Le héros est Luckenson (dessin validé) ; il emprunte les capacités du coursier choisi par le joueur.
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports;
  const D = node ? require('./data.js') : root.LR.D;
  const AV = {};

  // ───────────── Progression (champ « adventure » de la sauvegarde, sans toucher au reste) ─────────────
  // Chapitres : une cinématique d'ouverture, deux missions, un boss exclusif. L'épilogue clôt l'histoire.
  AV.CHAPTERS = [
    { n: 1, title: 'Chapitre 1 : la ville qui bugue', col: '#4dffb8', levels: ['prologue', 'ville', 'serveur', 'mac'] },
    { n: 2, title: 'Chapitre 2 : la forêt qui compile', col: '#8cc653', levels: ['acte2', 'clairiere', 'racines', 'elagueuse'] },
    { n: 3, title: 'Chapitre 3 : le cœur en fusion', col: '#ff8a3e', levels: ['acte3', 'coulee', 'forge', 'compilateur'] },
    { n: 4, title: 'Chapitre 4 : le dernier commit', col: '#ff2e4c', levels: ['acte4', 'antennes', 'manoir', 'fork', 'epilogue'] },
  ];
  AV.ORDER = AV.CHAPTERS.flatMap(c => c.levels);
  AV.chapterOf = id => AV.CHAPTERS.find(c => c.levels.includes(id)) || null;
  AV.REWARDS = { ville: { coins: 400, loot: 'rare' }, serveur: { coins: 600, loot: 'epic' }, mac: { coins: 1500, loot: 'legendary' },
    clairiere: { coins: 700, loot: 'rare' }, racines: { coins: 800, loot: 'epic' }, elagueuse: { coins: 2000, loot: 'legendary' },
    coulee: { coins: 900, loot: 'epic' }, forge: { coins: 1000, loot: 'epic' }, compilateur: { coins: 2500, loot: 'legendary' },
    antennes: { coins: 1100, loot: 'epic' }, manoir: { coins: 1200, loot: 'legendary' }, fork: { coins: 4000, loot: 'mythic', char: 'luckenson', weapon: 'comet' } }; // 4.6 : + Comète du Créateur (et ROOKY, js/progress.js)
  AV.HERO = 'luckenson'; // personnage débloqué en battant le Fork (fin de l'Aventure)
  AV.progress = save => (save.adventure && typeof save.adventure === 'object' ? save.adventure : (save.adventure = { done: {} }));
  AV.done = (save, id) => !!AV.progress(save).done[id];
  // Un niveau s'ouvre quand le précédent est terminé ; le prologue est toujours ouvert.
  AV.unlocked = (save, id) => { const i = AV.ORDER.indexOf(id); return i === 0 || (i > 0 && AV.done(save, AV.ORDER[i - 1])); };
  AV.next = save => AV.ORDER.find(id => !AV.done(save, id)) || null;
  // Fin d'un niveau : marque la réussite et rend la récompense de première victoire (une seule fois).
  AV.complete = (save, id) => {
    const p = AV.progress(save), first = !p.done[id];
    p.done[id] = true;
    return first ? AV.REWARDS[id] || null : null;
  };
  // Sauvegarde abîmée ou ancienne : seuls les niveaux connus, en booléens (les inconnus d'une version plus récente sont gardés).
  AV.sanitize = s => {
    const a = s.adventure && typeof s.adventure === 'object' && !Array.isArray(s.adventure) ? s.adventure : {};
    const done = a.done && typeof a.done === 'object' ? a.done : {};
    s.adventure = { done: Object.fromEntries(Object.entries(done).filter(([k, v]) => k.length <= 40 && v === true)) };
    return s;
  };

  // ───────────── Histoire ─────────────
  AV.TITLE = 'Le Dernier Commit';
  AV.CHAPTER = 'Chapitre 1 : la ville qui bugue';
  AV.LEVELS = {
    prologue: { name: 'Prologue : le bureau', desc: 'Une ligne de code que tu n’as jamais écrite.' },
    ville: { name: 'La ville qui bugue', desc: 'Rejoins le portail au bout de la rue. Mission : éliminer les bugs.' },
    serveur: { name: 'Les fragments du programme', desc: 'Récupère 3 fragments du code avant que la faille ne se referme.' },
    mac: { name: 'Le Mac possédé', desc: 'Ton propre ordinateur, habité par la faille. Boss.' },
    acte2: { name: 'Cinématique : la Forêt des Murmures', desc: 'Le portail du Mac s’ouvre sur une forêt de code.' },
    clairiere: { name: 'Le terminal de la clairière', desc: 'Reste dans la lumière du terminal jusqu’à 100 % de compilation.' },
    racines: { name: 'Les graines de code', desc: 'Ramasse 4 graines dans les racines, puis rejoins le portail.' },
    elagueuse: { name: 'L’Élagueuse', desc: 'La machine qui abat la forêt. Boss exclusif.' },
    acte3: { name: 'Cinématique : le Volcan', desc: 'La terre se fend. Le monde recompile à toute vitesse.' },
    coulee: { name: 'La coulée', desc: 'Atteins la sortie avant que la lave ne recouvre tout.' },
    forge: { name: 'La Forge du Fork', desc: 'Détruis les 3 tourelles qui gardent la Forge.' },
    compilateur: { name: 'Le Compilateur', desc: 'La fournaise du cratère. Boss exclusif.' },
    acte4: { name: 'Cinématique : la Banquise', desc: 'Le dernier serveur du monde, gelé.' },
    antennes: { name: 'Les antennes gelées', desc: 'Réactive les 3 antennes pour ouvrir la route du Manoir.' },
    manoir: { name: 'Le hall du Fork', desc: 'Survis à 3 vagues de ses serviteurs.' },
    fork: { name: 'Le Fork', desc: 'L’autre version de ton code. Boss final.' },
    epilogue: { name: 'Épilogue : le dernier commit', desc: 'Le retour au bureau.' },
  };
  // Prologue : planches de la cinématique (dessinées par l'interface avec le bureau et le héros validés).
  AV.PROLOGUE = [
    { scene: 'bureau', text: '3 h 12. Tu codes encore Luma Rush.' },
    { scene: 'ecran', text: 'git commit -m "dernier fix, promis"' },
    { scene: 'visage', face: 'blase', who: 'Luckenson', text: 'Allez… un dernier essai.' },
    { scene: 'ecran', glitch: true, text: 'Une ligne apparaît, que tu n’as jamais écrite : ouvrirLaFaille()' },
    { scene: 'bureau', glitch: true, text: 'L’écran se tord. Le bureau est aspiré, puis toi.' },
    { scene: 'noir', text: '…' },
    { scene: 'visage', face: 'surpris', who: 'Luckenson', text: 'Mais… je fous quoi ici ?' },
  ];
  // Cinématiques des chapitres. Scènes en plus du prologue : « monde » (décor du monde), « boss » (le boss devant ce décor),
  // « titre » (titre du chapitre sur sa couleur).
  AV.CINES = {
    prologue: AV.PROLOGUE,
    acte2: [
      { scene: 'monde', world: 'foret', text: 'Le portail du Mac s’ouvre sur une forêt. Les arbres murmurent des lignes de code.' },
      { scene: 'visage', face: 'surpris', who: 'Luckenson', text: 'Ces arbres… ce sont mes fichiers ?' },
      { scene: 'boss', world: 'foret', boss: 'elagueuse', text: 'Au loin, une machine abat la forêt, arbre après arbre.' },
      { scene: 'titre', col: '#8cc653', text: 'Chapitre 2 : la forêt qui compile' },
    ],
    acte3: [
      { scene: 'monde', world: 'volcan', text: 'Derrière la forêt, la terre se fend. Le Volcan recompile le monde à toute vitesse.' },
      { scene: 'visage', face: 'determine', who: 'Luckenson', text: 'Chaque fragment me rapproche de chez moi. Je continue.' },
      { scene: 'boss', world: 'volcan', boss: 'compilateur', text: 'Au cœur du cratère, une fournaise transforme le code en armes.' },
      { scene: 'titre', col: '#ff8a3e', text: 'Chapitre 3 : le cœur en fusion' },
    ],
    acte4: [
      { scene: 'monde', world: 'glace', text: 'La Banquise : le dernier serveur du monde, gelé pour ne plus rien perdre.' },
      { scene: 'visage', face: 'blase', who: 'Luckenson', text: 'Le Fork… une copie de mon jeu qui a continué sans moi.' },
      { scene: 'boss', world: 'manoir', boss: 'fork', text: 'Dans le Manoir, il attend. Il a ta voix, et tes vieux bugs.' },
      { scene: 'titre', col: '#ff2e4c', text: 'Chapitre 4 : le dernier commit' },
    ],
    epilogue: [
      { scene: 'monde', world: 'manoir', text: 'Le Fork s’efface. Les fragments se rassemblent en un seul fichier.' },
      { scene: 'ecran', text: 'git merge fork : « Fusion réussie. »' },
      { scene: 'bureau', text: '3 h 13. Tu es de retour devant ton bureau. Une minute seulement a passé.' },
      { scene: 'visage', face: 'determine', who: 'Luckenson', text: 'Bon. Cette fois, je fais une sauvegarde.' },
      { scene: 'titre', col: '#4dffb8', text: 'Fin de l’Aventure. Merci d’avoir joué !' },
    ],
  };
  AV.isCine = id => !!AV.CINES[id];
  // Dialogues : [qui, texte]. « luma » parle avec le portrait du personnage Luma ; « hero » avec celui de Luckenson.
  AV.DIALOGS = {
    villeDebut: [['luma', 'Enfin réveillé ! Je suis Luma… le héros que TU as codé.'], ['hero', 'Luma ? Tu… parles ?'],
      ['luma', 'Et tes bugs aussi, ils bougent. Rejoins le portail au bout de la rue. Tire sur tout ce qui clignote.']],
    villeMilieu: [['luma', 'Des drones de débogage devenus fous. Saute sur les toits si ça chauffe !']],
    villeBloque: [['luma', 'Pas si vite : il reste des bugs dans la rue. Le portail ne s’ouvrira pas.']],
    villeFin: [['hero', 'Ce portail… il ressemble à ma barre de chargement.'], ['luma', 'Normal. Tout ici vient de ton code. Viens.']],
    serveurDebut: [['luma', 'La salle des serveurs. Trois fragments de ton programme flottent ici.'], ['luma', 'Sans eux, impossible de rentrer chez toi. Récupère-les !']],
    fragment: [['hero', 'Un fragment ! Je reconnais ce code… c’est mon premier commit.']],
    serveurFin: [['luma', 'Les trois fragments ! Le portail suivant mène… à ton bureau ?']],
    macDebut: [['hero', 'C’est… mon Mac ?!'], ['luma', 'C’est la faille qui l’habite. Vise l’écran, et méfie-toi de son clavier !']],
    macFin: [['hero', 'Il s’éteint… J’ai battu mon propre ordinateur.'], ['luma', 'Un quatrième fragment s’en échappe. Il en reste d’autres : la Forêt, le Volcan, la Glace…'],
      ['luma', 'Quelqu’un a écrit cette ligne avant toi. Et il t’attend. À suivre…']],
    // Chapitre 2 — « fork » parle avec le portrait du Fork.
    clairiereDebut: [['luma', 'Ce terminal compile la forêt : sans lui, elle disparaît.'], ['hero', 'Alors je le protège. Combien de temps ?'],
      ['luma', 'Reste dans sa lumière jusqu’à 100 %. Les ronces vont tout faire pour t’en chasser.']],
    clairiereMoitie: [['luma', 'La moitié ! Tiens bon, ça compile !']],
    clairiereFin: [['hero', 'Compilation réussie. La forêt respire.'], ['luma', 'Le portail s’ouvre à l’est. Vite !']],
    racinesDebut: [['luma', 'Quatre graines de code sont tombées dans les racines. Ce sont des morceaux de ton programme.'], ['hero', 'Je les ramasse, et on trouve qui coupe les arbres.']],
    graine: [['luma', 'Une graine ! Attention, ça grouille autour.']],
    racinesFin: [['luma', 'Les quatre graines ! J’entends une scie au bout du chemin…']],
    elagueuseDebut: [['fork', 'Tu es encore là, version 1 ? Mon Élagueuse va nettoyer ta forêt.'], ['hero', 'Qui parle ? Montre-toi !'],
      ['luma', 'Cette voix vient du code. Détruis la machine d’abord !']],
    elagueuseFin: [['hero', 'La machine est à terre. Qui était cette voix ?'], ['luma', 'Elle a signé « le Fork ». Une copie de ton jeu… Elle s’est enfuie vers le Volcan.']],
    // Chapitre 3
    couleeDebut: [['luma', 'Le Volcan recompile tout : la lave monte !'], ['luma', 'Rejoins la sortie avant la fin du compte à rebours.']],
    couleeFin: [['hero', 'Ouf… juste à temps.']],
    forgeDebut: [['fork', 'Mes tourelles gardent la Forge. Tu ne passeras pas, version 1.'], ['luma', 'Trois tourelles. Détruis-les toutes pour couper son énergie.']],
    tourelle: [['luma', 'Une de moins !']],
    forgeFin: [['luma', 'La Forge est éteinte. Mais quelque chose de très chaud se réveille au cœur du cratère…']],
    compilateurDebut: [['hero', 'C’est un four… géant ?'], ['fork', 'Le Compilateur transforme ton vieux code en armes. Bon courage.'],
      ['luma', 'Vise la grille ! Et surveille le ciel : des braises vont tomber.']],
    compilateurFin: [['hero', 'Il refroidit…'], ['luma', 'Un fragment de plus ! Le Fork s’est réfugié au Manoir, derrière la Banquise.']],
    // Chapitre 4
    antennesDebut: [['luma', 'Trois antennes gelées. Réactive-les pour ouvrir la route du Manoir.'], ['hero', 'Je reste à côté de chacune jusqu’à ce qu’elle s’allume, c’est ça ?'],
      ['luma', 'Exactement. Et le froid ne va pas t’aider.']],
    antenne: [['luma', 'Antenne active !']],
    antennesFin: [['luma', 'Le signal passe ! La porte du Manoir est ouverte.']],
    manoirDebut: [['fork', 'Bienvenue chez moi. Ici, chaque ombre est une copie de toi.'], ['luma', 'Trois vagues de ses serviteurs. Tiens bon !']],
    manoirVague: [['fork', 'Encore debout ? Alors voici la suite.']],
    manoirFin: [['luma', 'Plus personne. Il ne reste que lui.']],
    forkDebut: [['fork', 'J’ai écrit ouvrirLaFaille(). Je voulais un monde sans toi pour me corriger.'], ['hero', 'Tu es mon code. Et un code, ça se corrige.'],
      ['luma', 'Tous les fragments brillent en toi. Vas-y !']],
    forkFin: [['fork', 'Si tu me supprimes… tu supprimes une partie de ton jeu.'], ['hero', 'Je ne te supprime pas. Je te fusionne.'],
      ['luma', 'Le monde se stabilise… Tu peux rentrer chez toi.']],
  };

  // ───────────── Niveaux (format des cartes : js/maps.js) ─────────────
  AV.MAPS = {
    // Une rue néon large : toits (plateformes), voitures (blocs), câbles électriques (arcs).
    ville: { name: 'RUE NÉON', width: 2100, start: 0.04, sky: null,
      plats: [[0.14, 130, 'lo'], [0.24, 125, 'hi'], [0.38, 140, 'lo'], [0.52, 130, 'hi'], [0.66, 140, 'lo'], [0.8, 125, 'hi'], [0.9, 130, 'lo']],
      blocks: [[0.19, 60, 44], [0.46, 70, 48], [0.74, 60, 44]], hazards: [['arc', 0.32, 24, 0], ['arc', 0.6, 24, 2]],
      triggers: [['rue', 0.22, 80], ['croisement', 0.55, 80], ['portail', 0.96, 70]], portals: [0.3, 0.7] },
    serveur: { name: 'SALLE DES SERVEURS', width: 2000, start: 0.05, sky: null,
      plats: [[0.12, 125, 'lo'], [0.22, 135, 'hi'], [0.36, 130, 'lo'], [0.5, 140, 'hi'], [0.64, 130, 'lo'], [0.78, 135, 'hi'], [0.9, 125, 'lo']],
      blocks: [[0.3, 50, 56], [0.58, 50, 56], [0.84, 50, 56]], hazards: [['lava', 0.44, 70, 0, 'disturb']],
      triggers: [['f1', 0.22, 50], ['f2', 0.5, 50], ['f3', 0.78, 50], ['portail', 0.96, 70]], portals: [0.25, 0.75] },
    mac: { name: 'TON BUREAU, VERSION FAILLE', width: 0, start: 0.2, sky: null, plats: [[0.16, 120, 'lo'], [0.84, 120, 'lo'], [0.5, 135, 'hi']] },
    // Chapitres 2 à 4 : « world » prête le décor, les couleurs et la musique d'un monde du BATTLE (voir AV.level).
    clairiere: { name: 'CLAIRIÈRE DU TERMINAL', world: 'foret', width: 2000, start: 0.06,
      plats: [[0.14, 130, 'lo'], [0.27, 120, 'hi'], [0.4, 120, 'lo'], [0.6, 120, 'lo'], [0.73, 120, 'hi'], [0.88, 130, 'lo']],
      blocks: [[0.33, 50, 50], [0.67, 50, 50]], bounce: [[0.2, 52, 30]], hazards: [['bramble', 0.8, 70, 0, 'slow']],
      triggers: [['terminal', 0.5, 170], ['portail', 0.96, 70]], portals: [0.25, 0.78] },
    racines: { name: 'LES RACINES', world: 'foret', width: 2300, start: 0.05,
      plats: [[0.12, 130, 'lo'], [0.24, 120, 'hi'], [0.36, 140, 'lo'], [0.5, 120, 'hi'], [0.64, 130, 'lo'], [0.78, 120, 'hi'], [0.9, 130, 'lo']],
      blocks: [[0.3, 46, 46], [0.57, 60, 56]], bounce: [[0.44, 52, 30], [0.85, 50, 30]],
      hazards: [['spore', 0.21, 70, 0, 'poison'], ['bramble', 0.47, 80, 0, 'slow'], ['spore', 0.71, 70, 2, 'poison']],
      triggers: [['g1', 0.18, 50], ['g2', 0.4, 50], ['g3', 0.62, 50], ['g4', 0.82, 50], ['portail', 0.96, 70]], portals: [0.36, 0.52, 0.8] },
    elagueuse: { name: 'LA COUPE RASE', world: 'foret', width: 0, start: 0.2, plats: [[0.15, 120, 'lo'], [0.85, 120, 'lo'], [0.5, 130, 'hi']] },
    coulee: { name: 'LA COULÉE', world: 'volcan', width: 2600, start: 0.03,
      plats: [[0.1, 130, 'lo'], [0.2, 120, 'hi'], [0.32, 130, 'lo'], [0.45, 120, 'hi'], [0.58, 130, 'lo'], [0.7, 120, 'hi'], [0.82, 130, 'lo'], [0.92, 120, 'hi']],
      blocks: [[0.26, 50, 50], [0.52, 60, 60], [0.76, 50, 50]],
      hazards: [['lava', 0.15, 70, 0, 'burn'], ['geyser', 0.39, 60, 0, 'burn'], ['lava', 0.64, 80, 0, 'burn'], ['geyser', 0.87, 60, 1.6, 'burn']],
      triggers: [['portail', 0.97, 70]], portals: [0.35, 0.6, 0.85] },
    forge: { name: 'LA FORGE DU FORK', world: 'volcan', width: 2200, start: 0.05,
      plats: [[0.14, 130, 'lo'], [0.26, 120, 'hi'], [0.4, 130, 'lo'], [0.54, 120, 'hi'], [0.68, 130, 'lo'], [0.8, 120, 'hi']],
      blocks: [[0.21, 46, 46], [0.47, 56, 56], [0.74, 46, 46]], hazards: [['lava', 0.34, 70, 0, 'burn'], ['lava', 0.62, 70, 0, 'burn']],
      triggers: [['portail', 0.96, 70]], portals: [0.27, 0.5, 0.78] },
    compilateur: { name: 'LE CŒUR DU CRATÈRE', world: 'volcan', width: 0, start: 0.2, plats: [[0.16, 120, 'lo'], [0.84, 120, 'lo'], [0.5, 135, 'hi']] },
    antennes: { name: 'LES ANTENNES GELÉES', world: 'glace', width: 2400, start: 0.05,
      plats: [[0.13, 130, 'lo'], [0.25, 120, 'hi'], [0.38, 130, 'lo'], [0.5, 120, 'hi'], [0.63, 130, 'lo'], [0.75, 120, 'hi'], [0.9, 130, 'lo']],
      blocks: [[0.31, 50, 50], [0.69, 50, 50]], slick: [[0.42, 160], [0.78, 140]], hazards: [['icicle', 0.47, 80, 0, 'slow'], ['icicle', 0.66, 80, 2, 'slow']],
      triggers: [['a1', 0.22, 120], ['a2', 0.55, 120], ['a3', 0.84, 120], ['portail', 0.97, 70]], portals: [0.15, 0.45, 0.72] },
    manoir: { name: 'LE HALL DU FORK', world: 'manoir', width: 1600, start: 0.5,
      plats: [[0.15, 130, 'lo'], [0.32, 120, 'hi'], [0.5, 140, 'lo'], [0.68, 120, 'hi'], [0.85, 130, 'lo']],
      blocks: [[0.25, 46, 46], [0.75, 46, 46]], hazards: [['chandelier', 0.4, 80, 0, null], ['chandelier', 0.6, 80, 2, null]], portals: [0.1, 0.9] },
    fork: { name: 'LA SALLE DU MERGE', world: 'manoir', width: 0, start: 0.2, plats: [[0.16, 120, 'lo'], [0.84, 120, 'lo'], [0.5, 135, 'hi']] },
  };
  // Niveau prêt à jouer : décor, couleurs et musique empruntés au monde (s'il est chargé), le reste vient de la carte.
  AV.level = (id, worlds) => {
    const m = AV.MAPS[id], w = m && m.world && worlds ? worlds.list().find(o => o.id === m.world) : null;
    if (!w) return m;
    const src = (m.width === 0 && w.bossLevel) || w.level;
    return Object.assign({}, m, { art: src.art, pal: src.pal, music: src.music || w.music || null });
  };
  // Fragments : sur quelle plateforme (indice) ou au sol.
  AV.FRAGMENTS = { f1: 1, f2: 3, f3: 5 };

  // ───────────── Metteurs en scène ─────────────
  // ui : { dialog(lines, then), goal(text), win() } fourni par l'interface ; rien n'est affiché depuis ici.
  const alive = api => api.world.enemies.filter(e => !e.dead && e.type !== 'goldbat').length;
  function director(id, ui) {
    if (id === 'ville') {
      const s = { started: false, cleared: 0, waves: { rue: ['scarab', 'scarab', 'bat', 'scarab'], croisement: ['drone', 'scarab', 'drone', 'bat', 'scarab'] }, pending: [], spawnT: 0, done: false };
      return {
        update(dt, api) {
          if (!s.started) { s.started = true; ui.dialog(AV.DIALOGS.villeDebut); ui.goal('Mission : rejoins le portail au bout de la rue'); }
          if (s.pending.length && (s.spawnT -= dt) <= 0) { api.spawn(s.pending.shift()); s.spawnT = 0.7; }
          if (s.waiting && !alive(api) && !s.pending.length) { s.waiting = false; s.done = true; ui.dialog(AV.DIALOGS.villeFin, () => ui.win()); }
        },
        onTrigger(z, api) {
          if (s.waves[z]) { s.pending.push(...s.waves[z]); ui.goal(`Mission : élimine les bugs (${s.pending.length + alive(api)})`); if (z === 'croisement') ui.dialog(AV.DIALOGS.villeMilieu); }
          if (z === 'portail') { if (alive(api) || s.pending.length) { s.waiting = true; ui.dialog(AV.DIALOGS.villeBloque); ui.goal('Mission : élimine les derniers bugs'); } else { s.done = true; ui.dialog(AV.DIALOGS.villeFin, () => ui.win()); } }
        },
        state: s,
      };
    }
    if (id === 'serveur') {
      const s = { started: false, got: [], spawnT: 4, done: false, open: false };
      return {
        update(dt, api) {
          if (!s.started) { s.started = true; ui.dialog(AV.DIALOGS.serveurDebut); ui.goal('Mission : fragments 0 / 3'); }
          // Tant que des fragments manquent, la faille envoie des renforts (6 au plus à la fois).
          if (!s.open && (s.spawnT -= dt) <= 0) { s.spawnT = 5; if (alive(api) < 6) api.spawn(['drone', 'scarab', 'bat', 'skel'][s.got.length + Math.floor(Math.random() * 2)]); }
          // Le portail : une zone ne se déclenche qu'une fois ; on vérifie donc la position tant que le joueur n'est pas sorti.
          const door = api.arena().triggers.find(z => z.id === 'portail');
          if (s.open && !s.done && door && Math.abs(api.player.x - door.x) < door.w / 2) { s.done = true; ui.win(); }
        },
        onTrigger(z, api) {
          if (AV.FRAGMENTS[z] !== undefined && !s.got.includes(z)) {
            s.got.push(z); api.E.sfx('rare');
            ui.goal(`Mission : fragments ${s.got.length} / 3`);
            if (s.got.length === 1) ui.dialog(AV.DIALOGS.fragment);
            if (s.got.length === 3) { s.open = true; ui.dialog(AV.DIALOGS.serveurFin); ui.goal('Mission : rejoins le portail'); }
          }
          if (z === 'portail' && !s.open) ui.goal(`Le portail est fermé : fragments ${s.got.length} / 3`);
        },
        // Fragments visibles : cubes de code qui flottent, tant qu'ils ne sont pas ramassés.
        draw(g, api, clock) {
          const m = api.arena(), GY = api.E.GY;
          for (const z of m.triggers) {
            if (AV.FRAGMENTS[z.id] === undefined || s.got.includes(z.id)) continue;
            const p = m.platforms[AV.FRAGMENTS[z.id]], y = GY - (p ? p.alt : 0) - 40 + Math.sin(clock * 3) * 6;
            api.E.glowAt(g, '#4dffb8', z.x, y, 26, 1);
            g.fillStyle = '#0b1f1a'; g.fillRect(z.x - 10, y - 10, 20, 20); g.strokeStyle = '#4dffb8'; g.lineWidth = 2; g.strokeRect(z.x - 10, y - 10, 20, 20);
            g.fillStyle = '#4dffb8'; g.font = '900 11px monospace'; g.textAlign = 'center'; g.fillText('{ }', z.x, y + 4);
          }
        },
        state: s,
      };
    }
    if (id === 'mac') {
      const s = { started: false, done: false };
      return {
        update(dt, api) {
          if (!s.started) { s.started = true; ui.dialog(AV.DIALOGS.macDebut, () => api.boss(D.byId(D.BOSSES, 'mac'))); ui.goal('Boss : le Mac possédé'); }
        },
        onBossDown() { s.done = true; ui.dialog(AV.DIALOGS.macFin, () => ui.win()); },
        state: s,
      };
    }
    return MISSIONS[id] ? MISSIONS[id](ui) : null;
  }

  // ───────────── Missions des chapitres 2 à 4 ─────────────
  const zone = (api, id) => api.arena().triggers.find(z => z.id === id);
  const inside = (api, z) => !!z && Math.abs(api.player.x - z.x) < z.w / 2;
  // Ennemis du monde s'il est chargé, sinon ceux d'origine : la mission reste jouable.
  const kinds = (list, fallback) => { const ok = list.filter(t => D.ENEMIES[t]); return ok.length ? ok : fallback; };
  const pick = list => list[Math.floor(Math.random() * list.length)];
  // Renforts réguliers, jamais plus de « max » ennemis à la fois.
  const reinforce = (s, dt, api, list, every, max) => { if ((s.spawnT -= dt) <= 0) { s.spawnT = every; if (alive(api) < max) api.spawn(pick(list)); } };
  // Portail de sortie : ouvert par la mission, franchi en s'y tenant (une zone ne se déclenche qu'une fois).
  const exit = (s, api, ui) => { if (s.open && !s.done && inside(api, zone(api, 'portail'))) { s.done = true; ui.win(); } };
  const intro = (s, ui, lines, goal) => { if (!s.started) { s.started = true; ui.dialog(lines); ui.goal(goal); } };
  // Objet de mission dessiné au sol : socle, lumière, et anneau de progression (0 à 1).
  function beacon(g, api, x, k, col, label, clock) {
    const GY = api.E.GY, lit = k >= 1;
    api.E.glowAt(g, col, x, GY - 50, lit ? 46 : 24 + k * 18, lit ? 1 : 0.6);
    g.fillStyle = '#121626'; g.fillRect(x - 7, GY - 64, 14, 64); g.fillStyle = lit ? col : '#2a3348'; g.fillRect(x - 13, GY - 82, 26, 20);
    g.strokeStyle = col; g.lineWidth = 2; g.strokeRect(x - 13, GY - 82, 26, 20);
    if (!lit) { g.beginPath(); g.arc(x, GY - 72, 22, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); g.lineWidth = 4; g.stroke(); }
    g.fillStyle = col; g.font = '900 11px monospace'; g.textAlign = 'center'; g.fillText(label, x, GY - 92 + Math.sin(clock * 3) * 2);
  }
  const bossFight = (id, start, end, goal) => ui => {
    const s = { started: false, done: false };
    return {
      update(dt, api) { if (!s.started) { s.started = true; ui.dialog(AV.DIALOGS[start], () => api.boss(D.byId(D.BOSSES, id))); ui.goal(goal); } },
      onBossDown() { s.done = true; ui.dialog(AV.DIALOGS[end], () => ui.win()); },
      state: s,
    };
  };
  AV.HOLD = { terminal: 20, antenne: 4 }; // secondes passées dans la zone
  AV.ESCAPE = 75; // secondes pour sortir de la coulée
  AV.TURRETS = [0.3, 0.6, 0.85];
  const MISSIONS = {
    // Rester dans la lumière du terminal jusqu'à 100 % ; la forêt envoie ses ronces pour l'en chasser.
    clairiere(ui) {
      const s = { started: false, pct: 0, shown: -1, half: false, open: false, done: false, spawnT: 2 }, foes = kinds(['ronceux', 'guepe', 'sporeur', 'loupmousse'], ['scarab', 'bat', 'drone']);
      return {
        update(dt, api) {
          intro(s, ui, AV.DIALOGS.clairiereDebut, 'Mission : compilation 0 %');
          if (!s.open) {
            reinforce(s, dt, api, foes, 3, 5);
            if (inside(api, zone(api, 'terminal')) && !api.player.dead) s.pct = Math.min(100, s.pct + (dt / AV.HOLD.terminal) * 100);
            const step = Math.floor(s.pct / 5) * 5;
            if (step !== s.shown) { s.shown = step; ui.goal(`Mission : compilation ${step} %`); }
            if (s.pct >= 50 && !s.half) { s.half = true; ui.dialog(AV.DIALOGS.clairiereMoitie); }
            if (s.pct >= 100) { s.open = true; api.E.sfx('rare'); ui.dialog(AV.DIALOGS.clairiereFin); ui.goal('Mission : rejoins le portail'); }
          }
          exit(s, api, ui);
        },
        onTrigger(z) { if (z === 'portail' && !s.open) ui.goal('Le portail est fermé : compile d’abord le terminal'); },
        draw(g, api, clock) { const z = zone(api, 'terminal'); if (z) beacon(g, api, z.x, s.pct / 100, '#8cc653', `${Math.floor(s.pct)} %`, clock); },
        state: s,
      };
    },
    // Quatre graines au sol ; chacune ramassée réveille une embuscade.
    racines(ui) {
      const s = { started: false, got: [], open: false, done: false, spawnT: 5 }, foes = kinds(['ronceux', 'sporeur', 'guepe'], ['scarab', 'bat']), ambush = kinds(['loupmousse'], ['skel']);
      const SEEDS = ['g1', 'g2', 'g3', 'g4'];
      return {
        update(dt, api) {
          intro(s, ui, AV.DIALOGS.racinesDebut, 'Mission : graines 0 / 4');
          if (!s.open) reinforce(s, dt, api, foes, 5, 5);
          exit(s, api, ui);
        },
        onTrigger(z, api) {
          if (SEEDS.includes(z) && !s.got.includes(z)) {
            s.got.push(z); api.E.sfx('rare'); ui.goal(`Mission : graines ${s.got.length} / 4`);
            const x = zone(api, z).x; for (const dx of [-260, 260]) api.spawn(pick(ambush), { x: api.inArena(x + dx, 30) });
            if (s.got.length === 1) ui.dialog(AV.DIALOGS.graine);
            if (s.got.length === 4) { s.open = true; ui.dialog(AV.DIALOGS.racinesFin); ui.goal('Mission : rejoins le portail'); }
          }
          if (z === 'portail' && !s.open) ui.goal(`Le portail est fermé : graines ${s.got.length} / 4`);
        },
        draw(g, api, clock) {
          const GY = api.E.GY;
          for (const id of SEEDS) {
            if (s.got.includes(id)) continue;
            const z = zone(api, id), y = GY - 30 + Math.sin(clock * 3 + z.x) * 4;
            api.E.glowAt(g, '#8cc653', z.x, y, 22, 1);
            g.fillStyle = '#2f5a24'; g.beginPath(); g.ellipse(z.x, y, 8, 11, 0, 0, Math.PI * 2); g.fill();
            g.strokeStyle = '#c8f08a'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#c8f08a'; g.font = '900 9px monospace'; g.textAlign = 'center'; g.fillText('01', z.x, y + 3);
          }
        },
        state: s,
      };
    },
    elagueuse: bossFight('elagueuse', 'elagueuseDebut', 'elagueuseFin', 'Boss : l’Élagueuse'),
    // Course contre la lave : un front de lave avance depuis la gauche ; sortir avant la fin du compte à rebours.
    coulee(ui) {
      const s = { started: false, t: AV.ESCAPE, shown: -1, open: true, done: false, spawnT: 3, front: -300 }, foes = kinds(['braisard', 'salamandre', 'cendre'], ['scarab', 'drone']);
      return {
        update(dt, api) {
          intro(s, ui, AV.DIALOGS.couleeDebut, `Mission : sortie dans ${AV.ESCAPE} s`);
          if (s.done) return;
          if (inside(api, zone(api, 'portail'))) { s.done = true; ui.dialog(AV.DIALOGS.couleeFin, () => ui.win()); return; }
          s.t = Math.max(0, s.t - dt);
          const width = api.arena().width;
          s.front = -300 + (width * 0.95 + 300) * (1 - s.t / AV.ESCAPE);
          if (api.player.x < s.front) api.hurt(1, 'burn', 'lave');
          reinforce(s, dt, api, foes, 3, 4);
          const sec = Math.ceil(s.t);
          if (sec !== s.shown) { s.shown = sec; ui.goal(`Mission : sortie dans ${sec} s`); }
          if (s.t <= 0) { s.done = true; ui.lose(); }
        },
        draw(g, api, clock) {
          if (s.front < -100) return;
          const GY = api.E.GY, x = s.front;
          const grad = g.createLinearGradient(x - 220, 0, x + 30, 0); grad.addColorStop(0, 'rgba(255,90,20,0.75)'); grad.addColorStop(1, 'rgba(255,90,20,0)');
          g.fillStyle = grad; g.fillRect(x - 2000, GY - 260, 2030, 260);
          g.fillStyle = '#ff6a1f'; for (let k = 0; k < 6; k++) g.fillRect(x - 40 - k * 50, GY - 12 - Math.abs(Math.sin(clock * 4 + k)) * 18, 30, 12);
        },
        state: s,
      };
    },
    // Trois tourelles du Fork à détruire avant d'ouvrir la sortie.
    forge(ui) {
      const s = { started: false, turrets: [], down: 0, open: false, done: false, spawnT: 4 }, foes = kinds(['braisard', 'cendre', 'obsidien'], ['scarab', 'drone']);
      return {
        update(dt, api) {
          if (!s.started) { for (const f of AV.TURRETS) s.turrets.push(api.spawn('turret', { x: api.arena().width * f })); }
          intro(s, ui, AV.DIALOGS.forgeDebut, 'Mission : tourelles 0 / 3');
          if (!s.open) {
            reinforce(s, dt, api, foes, 5, 6);
            const down = s.turrets.filter(t => t.dead || !api.world.enemies.includes(t)).length;
            if (down !== s.down) {
              s.down = down; api.E.sfx('rare'); ui.goal(`Mission : tourelles ${down} / 3`);
              if (down === 3) { s.open = true; ui.dialog(AV.DIALOGS.forgeFin); ui.goal('Mission : rejoins le portail'); } else ui.dialog(AV.DIALOGS.tourelle);
            }
          }
          exit(s, api, ui);
        },
        onTrigger(z) { if (z === 'portail' && !s.open) ui.goal(`Le portail est fermé : tourelles ${s.down} / 3`); },
        state: s,
      };
    },
    compilateur: bossFight('compilateur', 'compilateurDebut', 'compilateurFin', 'Boss : le Compilateur'),
    // Trois antennes à réactiver en restant à côté, dans n'importe quel ordre ; le froid envoie ses créatures.
    antennes(ui) {
      const IDS = ['a1', 'a2', 'a3'], s = { started: false, k: { a1: 0, a2: 0, a3: 0 }, on: 0, open: false, done: false, spawnT: 3 }, foes = kinds(['givrelin', 'ours', 'eclat', 'lancier'], ['skel', 'bat']);
      return {
        update(dt, api) {
          intro(s, ui, AV.DIALOGS.antennesDebut, 'Mission : antennes 0 / 3');
          if (!s.open) {
            reinforce(s, dt, api, foes, 3.5, 5);
            for (const id of IDS) if (s.k[id] < 1 && inside(api, zone(api, id)) && !api.player.dead && (s.k[id] = Math.min(1, s.k[id] + dt / AV.HOLD.antenne)) >= 1) {
              s.on++; api.E.sfx('rare'); ui.goal(`Mission : antennes ${s.on} / 3`);
              if (s.on === 3) { s.open = true; ui.dialog(AV.DIALOGS.antennesFin); ui.goal('Mission : rejoins le portail'); } else ui.dialog(AV.DIALOGS.antenne);
            }
          }
          exit(s, api, ui);
        },
        onTrigger(z) { if (z === 'portail' && !s.open) ui.goal(`Le portail est fermé : antennes ${s.on} / 3`); },
        draw(g, api, clock) { for (const id of IDS) { const z = zone(api, id); if (z) beacon(g, api, z.x, s.k[id], '#7fd8ff', s.k[id] >= 1 ? 'ON' : `${Math.floor(s.k[id] * 100)} %`, clock); } },
        state: s,
      };
    },
    // Trois vagues de serviteurs, le Fork commente entre chacune.
    manoir(ui) {
      const T = { valet: kinds(['valet'], ['skel'])[0], armure: kinds(['armure'], ['brute'])[0], gargouille: kinds(['gargouille'], ['bat'])[0], chandelier: kinds(['chandelier'], ['drone'])[0] };
      const WAVES = [['valet', 'valet', 'chandelier', 'valet'], ['armure', 'valet', 'gargouille', 'valet', 'chandelier'], ['armure', 'armure', 'gargouille', 'chandelier', 'valet', 'gargouille']].map(w => w.map(k => T[k]));
      const s = { started: false, wave: 0, pending: [], spawnT: 0, done: false };
      const next = () => { s.wave++; s.pending.push(...WAVES[s.wave - 1]); ui.goal(`Mission : vague ${s.wave} / 3`); };
      return {
        update(dt, api) {
          if (!s.started) { s.started = true; ui.dialog(AV.DIALOGS.manoirDebut); next(); }
          if (s.done) return;
          if (s.pending.length && (s.spawnT -= dt) <= 0) { api.spawn(s.pending.shift()); s.spawnT = 0.9; }
          if (!s.pending.length && !alive(api)) {
            if (s.wave < 3) { ui.dialog(AV.DIALOGS.manoirVague); next(); } else { s.done = true; ui.dialog(AV.DIALOGS.manoirFin, () => ui.win()); }
          }
        },
        state: s,
      };
    },
    fork: bossFight('fork', 'forkDebut', 'forkFin', 'Boss final : le Fork'),
  };
  AV.director = director;
  // Ce que le moteur du BATTLE reçoit pour jouer un niveau.
  AV.battleOpts = (id, ui, worlds) => ({ level: AV.level(id, worlds), director: Object.assign(director(id, ui), { hero: true }), adventure: id });

  if (node) module.exports = AV;
  else root.LR.Aventure = AV;
})(typeof window !== 'undefined' ? window : globalThis);
