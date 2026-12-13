// Lantern Cove species table: every fish the cove holds, where it feeds,
// when it feeds, how it fights and what the market pays for it.
export const SPECIES = [
  { id: 'minnow', name: 'Glass Minnow', zone: 'shallows', times: ['dawn', 'day', 'dusk'],
    weight: [0.05, 0.3], length: [8, 16], price: 2, strength: 0.25, stamina: 20,
    body: '#bfe3ea', belly: '#eef9fb', fin: '#7fb8c9', shape: 'slim', rarity: 'common' },
  { id: 'perch', name: 'Reed Perch', zone: 'shallows', times: ['dawn', 'day'],
    weight: [0.3, 1.1], length: [18, 34], price: 6, strength: 0.45, stamina: 34,
    body: '#7fae5a', belly: '#e8e3b0', fin: '#c96f3b', shape: 'deep', stripes: true, rarity: 'common' },
  { id: 'trout', name: 'Ember Trout', zone: 'channel', times: ['dawn', 'dusk'],
    weight: [0.5, 2.4], length: [26, 52], price: 14, strength: 0.7, stamina: 48,
    body: '#8a6f8e', belly: '#f2d8c9', fin: '#e07a4a', shape: 'slim', spots: true, rarity: 'uncommon' },
  { id: 'bass', name: 'Lantern Bass', zone: 'channel', times: ['day', 'dusk'],
    weight: [0.8, 3.6], length: [30, 58], price: 18, strength: 0.85, stamina: 58,
    body: '#4e7d6b', belly: '#dfe8c8', fin: '#33584a', shape: 'deep', rarity: 'uncommon' },
  { id: 'eel', name: 'Velvet Eel', zone: 'deep', times: ['dusk', 'night'],
    weight: [0.6, 2.8], length: [55, 110], price: 22, strength: 0.8, stamina: 66,
    body: '#3c4a63', belly: '#8fa3bf', fin: '#2a3448', shape: 'eel', rarity: 'uncommon' },
  { id: 'catfish', name: 'Mudbeard Catfish', zone: 'deep', times: ['day', 'dusk', 'night'],
    weight: [2.0, 9.5], length: [45, 95], price: 30, strength: 1.15, stamina: 90,
    body: '#5d5a72', belly: '#cfc9dd', fin: '#43405a', shape: 'catfish', rarity: 'rare' },
  { id: 'koi', name: 'Paper Koi', zone: 'shallows', times: ['dawn'],
    weight: [1.0, 4.2], length: [35, 70], price: 65, strength: 0.9, stamina: 62,
    body: '#f4ede1', belly: '#ffffff', fin: '#e8b4a0', shape: 'deep', patches: true, rarity: 'rare' },
  { id: 'pike', name: 'Glass Pike', zone: 'channel', times: ['dawn', 'day'],
    weight: [1.5, 6.0], length: [50, 95], price: 42, strength: 1.05, stamina: 72,
    body: '#6b8f7a', belly: '#e6efdc', fin: '#47624f', shape: 'pike', spots: true, rarity: 'rare' },
  { id: 'golden', name: 'Golden Carp of the Cove', zone: 'deep', times: ['dawn', 'dusk'],
    weight: [3.0, 8.0], length: [55, 90], price: 180, strength: 1.3, stamina: 110,
    body: '#e8a83c', belly: '#fbe3a1', fin: '#c47a1e', shape: 'deep', glow: true, rarity: 'legendary' },
  { id: 'boot', name: 'Old Boot', zone: 'any', times: ['dawn', 'day', 'dusk', 'night'],
    weight: [0.4, 0.4], length: [28, 28], price: 1, strength: 0.1, stamina: 6,
    body: '#6e5136', belly: '#8a6a48', fin: '#543d28', shape: 'boot', rarity: 'junk' },
];

export const ZONES = {
  shallows: { label: 'Reed Shallows', depth: 0.32 },
  channel: { label: 'Lantern Channel', depth: 0.58 },
  deep: { label: 'The Deep Hole', depth: 0.86 },
};

export function zoneForDistance(frac) {
  if (frac < 0.38) return 'shallows';
  if (frac < 0.72) return 'channel';
  return 'deep';
}

export function speciesFor(zone, timeOfDay, bait, rng) {
  const pool = [];
  for (const sp of SPECIES) {
    if (sp.zone !== 'any' && sp.zone !== zone) continue;
    if (!sp.times.includes(timeOfDay)) continue;
    let w = sp.rarity === 'common' ? 30 : sp.rarity === 'uncommon' ? 16
      : sp.rarity === 'rare' ? 6 : sp.rarity === 'legendary' ? 1.2 : 4;
    if (bait === 'glowworm' && (sp.id === 'eel' || sp.id === 'golden')) w *= 3;
    if (bait === 'corn' && (sp.id === 'koi' || sp.id === 'perch')) w *= 3;
    if (bait === 'spinner' && (sp.id === 'pike' || sp.id === 'trout')) w *= 3;
    pool.push([sp, w]);
  }
  let total = pool.reduce((s, p) => s + p[1], 0);
  let roll = rng() * total;
  for (const [sp, w] of pool) { roll -= w; if (roll <= 0) return sp; }
  return pool[0][0];
}

export function rollFish(sp, rng) {
  const t = Math.pow(rng(), 1.6);
  const weight = sp.weight[0] + t * (sp.weight[1] - sp.weight[0]);
  const length = sp.length[0] + t * (sp.length[1] - sp.length[0]);
  const value = Math.max(1, Math.round(sp.price * (0.5 + weight / sp.weight[1])));
  return { species: sp, weight, length, value, trophy: t > 0.85 };
}
