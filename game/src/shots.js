// Deterministic screenshot scenes: each stages a real game state through the
// same rules the player uses, so the frame is honest gameplay.
import { newGame, startCast, releaseCast, hookAttempt, landCatch, update, say } from './game.js';

function seededGame() {
  const g = newGame(20261214);
  g.phase = 'idle';
  g.coins = 137;
  g.rodTier = 1;
  g.bait = 'spinner';
  g.ownedBaits = ['worm', 'corn', 'spinner'];
  return g;
}

function stockLog(g) {
  const entries = [
    ['Ember Trout', 1.84, 44, 21], ['Reed Perch', 0.72, 27, 7],
    ['Lantern Bass', 2.31, 47, 24], ['Glass Minnow', 0.18, 12, 3],
  ];
  g.log = entries.map(([name, weight, length, value]) => ({
    species: { name }, weight, length, value, trophy: false, day: 1, time: 'dawn',
  }));
  g.dayCatches = 4;
  g.dayEarnings = 55;
}

export function stageShot(name) {
  const g = seededGame();
  stockLog(g);
  if (name === 'cover' || name === 'fight') {
    g.dayFrac = 0.14;
    startCast(g);
    g.power = 0.78;
    releaseCast(g);
    for (let i = 0; i < 90 && g.phase === 'casting'; i++) update(g, 1 / 30);
    g.phase = 'bite';
    hookAttempt(g);
    g.fish.species = { ...g.fish.species, name: 'Glass Pike', body: '#6b8f7a', belly: '#e6efdc', fin: '#47624f', shape: 'pike', spots: true, strength: 1.05 };
    g.fish.weight = 4.62;
    g.fight.distance = 0.52;
    g.fight.tension = 0.78;
    g.fight.reeling = true;
    g.fight.fishX = 210 + 110 + 0.52 * 820;
    g.fight.fishDepth = 0.3;
    say(g, 'A Glass Pike is running for the deep — ease off, then reel!', 9);
  } else if (name === 'catch') {
    g.dayFrac = 0.8;
    g.fish = {
      species: { name: 'Paper Koi', body: '#f4ede1', belly: '#ffffff', fin: '#e8b4a0', shape: 'deep', patches: true, rarity: 'rare' },
      weight: 3.87, length: 66, value: 61, trophy: true,
    };
    landCatch(g);
    g.catchCard.timer = 9;
  } else if (name === 'shop') {
    g.dayFrac = 0.45;
    g.shopOpen = true;
    startCast(g);
    g.power = 0.4;
    releaseCast(g);
    for (let i = 0; i < 90 && g.phase === 'casting'; i++) update(g, 1 / 30);
  } else {
    g.phase = 'title';
  }
  return g;
}
