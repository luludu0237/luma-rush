// Mode AVENTURE — « Le Dernier Commit », chapitre 1. Un vrai mode distinct du BATTLE : prologue au bureau,
// niveaux explorables pilotés par un metteur en scène (missions, dialogues, zones), boss Mac, récompenses, sauvegarde.
// Le héros est Luckenson (dessin validé) ; il emprunte les capacités du coursier choisi par le joueur.
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports;
  const D = node ? require('./data.js') : root.LR.D;
  const AV = {};

  // ───────────── Progression (champ « adventure » de la sauvegarde, sans toucher au reste) ─────────────
  AV.ORDER = ['prologue', 'ville', 'serveur', 'mac'];
  AV.REWARDS = { ville: { coins: 400, loot: 'rare' }, serveur: { coins: 600, loot: 'epic' }, mac: { coins: 1500, loot: 'legendary' } };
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
    return null;
  }
  AV.director = director;
  // Ce que le moteur du BATTLE reçoit pour jouer un niveau.
  AV.battleOpts = (id, ui) => ({ level: AV.MAPS[id], director: Object.assign(director(id, ui), { hero: true }), adventure: id });

  if (node) module.exports = AV;
  else root.LR.Aventure = AV;
})(typeof window !== 'undefined' ? window : globalThis);
