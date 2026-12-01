// Prise d'arme et glissade : calcul pur de E.armPose (mains sur l'arme, arme devant le buste, visée bornée).
const test = require('node:test'), assert = require('node:assert');
const { L, engineWith } = require('./helpers');
const { E } = engineWith();
const STATES = ['idle', 'run', 'jump', 'fall', 'attack', 'hurt', 'victory', 'slideBody'];

test('chaque arme a une famille de prise', () => {
  for (const w of L.WEAPONS) assert.ok(['one', 'two', 'shoulder', 'throw'].includes(E.GRIP[w.id]), w.id);
});

test('mains attachées à l\'arme, arme devant le buste, visée bornée', () => {
  for (const rig of Object.keys(E.RIG)) for (const w of L.WEAPONS) for (const st of STATES) for (const aim of [-3, 0, 0.7, 3]) for (const recoil of [0, 0.1]) {
    const P = E.armPose(rig, { st, weapon: w, aim, recoil, t: 0.4, runT: 1 }), at = `${rig}/${w.id}/${st}/${aim}`;
    assert.ok(P.aim >= -1.4 && P.aim <= 1.25, at);
    assert.ok(P.gun[0] >= E.RIG[rig].front + 4 - 1e-9, 'arme derrière le buste ' + at);
    assert.ok(Math.hypot(P.handF[0] - P.gun[0], P.handF[1] - P.gun[1]) <= 8, 'main avant détachée ' + at);
    if (P.handB) assert.ok(Math.hypot(P.handB[0] - P.gun[0], P.handB[1] - P.gun[1]) <= 8, 'main arrière détachée ' + at);
    // Bras assez long pour atteindre la main (19 unités à l'avant, 25 à l'arrière) : jamais de main volante.
    assert.ok(Math.hypot(P.handF[0] - P.shF[0], P.handF[1] - P.shF[1]) <= 19 + 6, 'bras avant trop court ' + at);
  }
});

test('deux mains et épaule : la seconde main tient l\'arme ; une main : bras arrière libre', () => {
  const pose = id => E.armPose('luma', { st: 'attack', weapon: L.WEAPONS.find(w => w.id === id) });
  assert.ok(pose('shotgun').handB && pose('rocket').handB);
  assert.equal(pose('blaster').handB, null);
});
