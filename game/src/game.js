// Lantern Cove game state and rules: casting, waiting, the bite, the fight,
// the catch log, the shop and the dawn-to-dusk day.
import { SPECIES, ZONES, zoneForDistance, speciesFor, rollFish } from './species.js';
import { sfx } from './audio.js';

export const VIEW = { width: 1280, height: 800, waterY: 300, pierX: 210 };
export const RODS = [
  { name: 'Willow Rod', cast: 0.62, line: 1.0, price: 0 },
  { name: 'Bamboo Rod', cast: 0.8, line: 1.35, price: 60 },
  { name: 'Lantern Rod', cast: 1.0, line: 1.8, price: 160 },
];
export const BAITS = [
  { id: 'worm', name: 'Earthworm', price: 0, note: 'honest bait for honest fish' },
  { id: 'corn', name: 'Sweet Corn', price: 25, note: 'perch and koi cannot resist' },
  { id: 'spinner', name: 'Copper Spinner', price: 45, note: 'pike and trout chase the flash' },
  { id: 'glowworm', name: 'Glowworm', price: 70, note: 'eels and legends rise to the light' },
];

export function newGame(seed) {
  let s = seed >>> 0 || 123456789;
  const rng = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  return {
    rng, phase: 'title', day: 1, dayFrac: 0.06, coins: 20, rodTier: 0,
    bait: 'worm', ownedBaits: ['worm'],
    power: 0, powerDir: 1, aim: 0.55,
    bobber: null, waitTimer: 0, nibbleTimer: 0, biteWindow: 0,
    fish: null, fight: null, catchCard: null, message: '', messageTimer: 0,
    log: [], dayCatches: 0, dayEarnings: 0, bestFish: null,
    ripples: [], particles: [], ambientFish: makeAmbient(rng), time: 0,
    shopOpen: false, logOpen: false,
  };
}

function makeAmbient(rng) {
  const fish = [];
  for (let i = 0; i < 14; i++) {
    const sp = SPECIES[Math.floor(rng() * 8)];
    fish.push({ sp, x: 300 + rng() * 900, depth: 0.15 + rng() * 0.75,
      dir: rng() < 0.5 ? -1 : 1, speed: 14 + rng() * 26, phase: rng() * 6.28 });
  }
  return fish;
}

export function timeOfDay(g) {
  if (g.dayFrac < 0.22) return 'dawn';
  if (g.dayFrac < 0.68) return 'day';
  if (g.dayFrac < 0.92) return 'dusk';
  return 'night';
}

export function say(g, text, seconds = 2.6) { g.message = text; g.messageTimer = seconds; }

export function startCast(g) {
  if (g.phase !== 'idle') return;
  g.phase = 'charging';
  g.power = 0;
  g.powerDir = 1;
}

export function releaseCast(g) {
  if (g.phase !== 'charging') return;
  const rod = RODS[g.rodTier];
  const dist = Math.min(1, g.power * rod.cast + 0.08);
  const x = VIEW.pierX + 90 + dist * 880;
  g.bobber = { x, y: VIEW.waterY - 130, vy: -60, dist, zone: zoneForDistance(dist), landed: false };
  g.phase = 'casting';
  sfx.cast();
}

export function hookAttempt(g) {
  if (g.phase === 'bite') {
    const sp = speciesFor(g.bobber.zone, timeOfDay(g), g.bait, g.rng);
    g.fish = rollFish(sp, g.rng);
    g.fight = { distance: 0.55 + g.bobber.dist * 0.4, tension: 0.35,
      stamina: sp.stamina, maxStamina: sp.stamina, runDir: 0, runTimer: 0,
      fishX: g.bobber.x, fishDepth: ZONES[g.bobber.zone].depth, reeling: false };
    g.phase = 'fight';
    sfx.hook(); sfx.splash();
    splash(g, g.bobber.x, 26);
    say(g, `Hooked! Something ${sp.strength > 0.9 ? 'heavy' : 'lively'} is on the line...`);
  } else if (g.phase === 'waiting') {
    say(g, 'Too eager — that was only a nibble. Wait for the real bite!');
    g.waitTimer += 1.2;
    sfx.deny();
  }
}

export function landCatch(g) {
  const f = g.fish;
  g.coins += f.value;
  g.dayCatches += 1;
  g.dayEarnings += f.value;
  if (!g.bestFish || f.weight > g.bestFish.weight) g.bestFish = f;
  g.log.unshift({ ...f, day: g.day, time: timeOfDay(g) });
  g.catchCard = { fish: f, timer: 4.2 };
  g.phase = 'caught';
  g.bobber = null; g.fight = null;
  sfx.splash(); sfx.catchJingle(); sfx.coin();
  splash(g, VIEW.pierX + 120, 40);
}

export function loseFish(g, why) {
  say(g, why, 3.2);
  g.phase = 'idle';
  g.bobber = null; g.fish = null; g.fight = null;
  if (why.includes('snapped')) sfx.snap(); else sfx.splash();
}

export function splash(g, x, count) {
  for (let i = 0; i < count; i++) {
    g.particles.push({ x: x + (g.rng() - 0.5) * 30, y: VIEW.waterY + 4,
      vx: (g.rng() - 0.5) * 130, vy: -60 - g.rng() * 160, life: 0.7 + g.rng() * 0.5 });
  }
  g.ripples.push({ x, r: 6, life: 1.4 });
}

export function buyRod(g) {
  const next = RODS[g.rodTier + 1];
  if (!next) return say(g, 'You already own the finest rod on the cove.');
  if (g.coins < next.price) { sfx.deny(); return say(g, `The ${next.name} costs ${next.price} coins.`); }
  g.coins -= next.price;
  g.rodTier += 1;
  sfx.coin();
  say(g, `${next.name} in hand — farther casts, stronger line.`);
}

export function buyBait(g, bait) {
  if (g.ownedBaits.includes(bait.id)) { g.bait = bait.id; return say(g, `Now fishing with ${bait.name}.`); }
  if (g.coins < bait.price) { sfx.deny(); return say(g, `${bait.name} costs ${bait.price} coins.`); }
  g.coins -= bait.price;
  g.ownedBaits.push(bait.id);
  g.bait = bait.id;
  sfx.coin();
  say(g, `${bait.name} tied on. ${bait.note}.`);
}

export function endDay(g) {
  g.phase = 'summary';
}

export function nextDay(g) {
  g.day += 1;
  g.dayFrac = 0.06;
  g.dayCatches = 0;
  g.dayEarnings = 0;
  g.bestFish = null;
  g.phase = 'idle';
  say(g, `Day ${g.day} on Lantern Cove. The water is glass.`, 3.4);
}

export function update(g, dt) {
  g.time += dt;
  if (g.messageTimer > 0) g.messageTimer -= dt;
  for (const r of g.ripples) { r.r += dt * 46; r.life -= dt; }
  g.ripples = g.ripples.filter(r => r.life > 0);
  for (const p of g.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; p.life -= dt; }
  g.particles = g.particles.filter(p => p.life > 0);
  for (const f of g.ambientFish) {
    f.x += f.dir * f.speed * dt;
    if (f.x < 280) f.dir = 1;
    if (f.x > 1240) f.dir = -1;
  }
  if (['idle', 'charging', 'casting', 'waiting', 'bite', 'fight', 'caught'].includes(g.phase)) {
    g.dayFrac += dt / 300;
    if (g.dayFrac >= 1 && g.phase !== 'fight') { endDay(g); return; }
  }
  if (g.phase === 'charging') {
    g.power += g.powerDir * dt * 0.85;
    if (g.power >= 1) { g.power = 1; g.powerDir = -1; }
    if (g.power <= 0) { g.power = 0; g.powerDir = 1; }
  }
  if (g.phase === 'casting' && g.bobber) {
    g.bobber.vy += 620 * dt;
    g.bobber.y += g.bobber.vy * dt;
    if (g.bobber.y >= VIEW.waterY + 6) {
      g.bobber.y = VIEW.waterY + 6;
      g.bobber.landed = true;
      g.phase = 'waiting';
      const zone = g.bobber.zone;
      const tod = timeOfDay(g);
      const feeding = SPECIES.some(sp => sp.zone === zone && sp.times.includes(tod));
      g.waitTimer = (feeding ? 2.2 : 5.5) + g.rng() * 3.5;
      g.nibbleTimer = 0.8 + g.rng();
      sfx.plop();
      splash(g, g.bobber.x, 12);
      say(g, `${ZONES[zone].label}. ${feeding ? 'Something is feeding here...' : 'Quiet water. Maybe the wrong spot or hour.'}`);
    }
  }
  if (g.phase === 'waiting') {
    g.waitTimer -= dt;
    g.nibbleTimer -= dt;
    if (g.nibbleTimer <= 0) {
      g.nibbleTimer = 0.7 + g.rng() * 1.4;
      g.ripples.push({ x: g.bobber.x, r: 4, life: 1.1 });
      if (g.waitTimer < 1.6) sfx.nibble();
    }
    if (g.waitTimer <= 0) {
      g.phase = 'bite';
      g.biteWindow = 0.85;
      sfx.bite();
      splash(g, g.bobber.x, 22);
    }
  }
  if (g.phase === 'bite') {
    g.biteWindow -= dt;
    if (g.biteWindow <= 0) loseFish(g, 'It spat the hook and vanished. Strike when the bobber plunges!');
  }
  if (g.phase === 'fight' && g.fight) updateFight(g, dt);
  if (g.phase === 'caught' && g.catchCard) {
    g.catchCard.timer -= dt;
    if (g.catchCard.timer <= 0) { g.catchCard = null; g.fish = null; g.phase = 'idle'; }
  }
}

function updateFight(g, dt) {
  const f = g.fight;
  const sp = g.fish.species;
  f.runTimer -= dt;
  if (f.runTimer <= 0) {
    f.runTimer = 0.7 + g.rng() * 1.1;
    f.runDir = g.rng() < 0.62 ? 1 : -1;
  }
  const tired = 1 - f.stamina / f.maxStamina;
  const pull = sp.strength * (1 - tired * 0.55);
  if (f.reeling) {
    f.distance -= dt * (0.16 + tired * 0.14);
    f.tension += dt * (0.34 * pull + (f.runDir > 0 ? 0.3 : -0.05));
    f.stamina -= dt * (7 + tired * 6);
    if (Math.random() < 0.5) sfx.reel();
  } else {
    f.distance += dt * 0.05 * pull * (f.runDir > 0 ? 1 : -0.4);
    f.tension -= dt * 0.42;
    f.stamina -= dt * 1.6;
  }
  if (f.runDir > 0 && !f.reeling) f.tension += dt * 0.1 * pull;
  f.tension = Math.max(0.04, Math.min(1.15, f.tension));
  f.distance = Math.max(0, Math.min(1.05, f.distance));
  f.fishX = VIEW.pierX + 110 + f.distance * 820;
  f.fishDepth = Math.max(0.08, Math.min(0.92,
    f.fishDepth + Math.sin(g.time * 2.2) * dt * 0.12 * f.runDir));
  if (f.tension >= 1.12) return loseFish(g, 'The line snapped! Ease off when the fish runs.');
  if (f.distance >= 1.04) return loseFish(g, 'It reached the deep hole and shook free...');
  if (f.distance <= 0.02) return landCatch(g);
  if (f.stamina <= 0) f.distance -= dt * 0.3;
}
