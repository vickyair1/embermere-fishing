// Embermere species, spots, gear and the day's errands.
// Every name, fish and place here is invented for this game.

export const SPECIES = [
  { id: 'minnow',   name: 'Ember Minnow',    depth: 0.18, size: [0.08, 0.22], kg: [0.05, 0.3],  coins: 4,   fight: 0.25, bite: 1.5, hue: '#ffb347', belly: '#ffe3b3', fin: '#e07b2a', pattern: 'stripe',  hours: [5, 21],  spots: ['pier', 'reeds', 'falls'], note: 'Bold at dawn, first to any crumb.' },
  { id: 'perch',    name: 'Copper Perch',    depth: 0.34, size: [0.2, 0.45],  kg: [0.3, 1.1],   coins: 11,  fight: 0.45, bite: 1.15, hue: '#d97b3f', belly: '#f6c48b', fin: '#8a3b1d', pattern: 'bars',    hours: [6, 20],  spots: ['pier', 'reeds', 'wreck'], note: 'Hunts the pier shadows in a pack.' },
  { id: 'dace',     name: 'Silver Dace',     depth: 0.26, size: [0.18, 0.4],  kg: [0.2, 0.8],   coins: 9,   fight: 0.4,  bite: 1.2, hue: '#b8c9d4', belly: '#eef6fa', fin: '#6d8a99', pattern: 'shine',   hours: [5, 19],  spots: ['reeds', 'falls'], note: 'Flashes silver when it turns.' },
  { id: 'trout',    name: 'Glass Trout',     depth: 0.42, size: [0.3, 0.65],  kg: [0.6, 2.2],   coins: 22,  fight: 0.7,  bite: 0.9, hue: '#7fb6a4', belly: '#dff2e4', fin: '#3d7a68', pattern: 'spots',   hours: [5, 11],  spots: ['falls', 'reeds'], note: 'Only feeds while the falls run cold.' },
  { id: 'bream',    name: 'Lantern Bream',   depth: 0.55, size: [0.35, 0.7],  kg: [0.8, 2.6],   coins: 26,  fight: 0.6,  bite: 0.85, hue: '#c9a44a', belly: '#f3df9e', fin: '#8f6d24', pattern: 'scales',  hours: [16, 23], spots: ['pier', 'wreck'], note: 'Its flank catches lamplight at dusk.' },
  { id: 'pike',     name: 'Reed Pike',       depth: 0.4,  size: [0.55, 1.05], kg: [1.4, 4.5],   coins: 44,  fight: 0.95, bite: 0.7, hue: '#5d7d4a', belly: '#d8e6bd', fin: '#33491f', pattern: 'mottle',  hours: [6, 18],  spots: ['reeds', 'wreck'], note: 'Waits like a fallen branch, then lunges.' },
  { id: 'catfish',  name: 'Mudwhisker',      depth: 0.82, size: [0.6, 1.2],   kg: [2.0, 6.5],   coins: 58,  fight: 1.05, bite: 0.65, hue: '#5a5f7a', belly: '#b9bdd1', fin: '#33364d', pattern: 'whiskers', hours: [18, 24], spots: ['wreck', 'deep'], note: 'Feels the bait before it sees it.' },
  { id: 'eel',      name: 'Velvet Eel',      depth: 0.7,  size: [0.7, 1.3],   kg: [1.0, 3.4],   coins: 52,  fight: 0.9,  bite: 0.6, hue: '#3e6b6b', belly: '#a8cfc4', fin: '#22403f', pattern: 'ribbon',  hours: [19, 24], spots: ['deep', 'wreck'], note: 'Ties itself in knots around the line.' },
  { id: 'koi',      name: 'Ember Koi',       depth: 0.3,  size: [0.45, 0.85], kg: [1.2, 3.8],   coins: 95,  fight: 0.8,  bite: 0.4, hue: '#e8e2d4', belly: '#fffaf0', fin: '#c8402a', pattern: 'koi',     hours: [7, 19],  spots: ['pier', 'falls'], note: 'The pier keeper swears it grants luck.' },
  { id: 'sturgeon', name: 'Slate Sturgeon',  depth: 0.88, size: [0.9, 1.7],   kg: [5, 14],      coins: 130, fight: 1.35, bite: 0.45, hue: '#6b7686', belly: '#c3cad4', fin: '#3c434f', pattern: 'plates',  hours: [5, 23],  spots: ['deep'], note: 'Older than the pier, heavier than pride.' },
  { id: 'moonfish', name: 'Moonmoth Fish',   depth: 0.22, size: [0.4, 0.8],   kg: [0.9, 2.8],   coins: 150, fight: 0.85, bite: 0.35, hue: '#cfd6f2', belly: '#f4f6ff', fin: '#7d86c4', pattern: 'moon',    hours: [20, 24], spots: ['deep', 'falls'], note: 'Rises only when the moon touches water.' },
  { id: 'leviathan', name: 'Old Emberback',  depth: 0.62, size: [1.5, 2.4],   kg: [12, 30],     coins: 400, fight: 1.8,  bite: 0.18, hue: '#8a3b2e', belly: '#e8b48a', fin: '#4d1f16', pattern: 'ember',   hours: [17, 22], spots: ['deep'], note: 'One per season. The whole lake knows.' },
];

export const SPOTS = [
  { id: 'pier',  name: 'Lantern Pier',   unlock: 0,   depthName: 'shallow shelf', tint: 0,    blurb: 'Warm planks, bold little fish.' },
  { id: 'reeds', name: 'Reed Hollow',    unlock: 60,  depthName: 'reed beds',     tint: 1,    blurb: 'Pike wait where the reeds bend.' },
  { id: 'falls', name: 'Glass Falls',    unlock: 160, depthName: 'cold plunge',   tint: 2,    blurb: 'Trout hold in the white water.' },
  { id: 'wreck', name: 'Sunken Cart',    unlock: 320, depthName: 'wreck shadow',  tint: 3,    blurb: 'Big shapes circle the old cart.' },
  { id: 'deep',  name: 'Ember Deep',     unlock: 600, depthName: 'the deep',      tint: 4,    blurb: 'Where Old Emberback sleeps.' },
];

export const GEAR = [
  { id: 'rod',  name: 'Rod',  tiers: ['Willow switch', 'Split cane', 'Emberglass rod', 'Moonthread rod'],
    costs: [0, 70, 220, 550], blurb: 'Longer casts, gentler tension.' },
  { id: 'line', name: 'Line', tiers: ['Hemp twine', 'Waxed silk', 'Braided reed', 'Starwire'],
    costs: [0, 55, 180, 460], blurb: 'Holds when a big fish runs.' },
  { id: 'lure', name: 'Lure', tiers: ['Bread crumb', 'Copper spoon', 'Glow moth', 'Ember heart'],
    costs: [0, 65, 210, 520], blurb: 'Rarer fish notice you sooner.' },
  { id: 'reel', name: 'Reel', tiers: ['Wooden spool', 'Brass reel', 'Swiftwind reel', 'Tidecaller reel'],
    costs: [0, 60, 195, 500], blurb: 'Win back line while it rests.' },
];

export const ERRANDS = [
  { id: 'e1', text: 'Catch 5 fish before dark', goal: 5, kind: 'count', reward: 40 },
  { id: 'e2', text: 'Land a fish over 2 kg', goal: 2, kind: 'weight', reward: 60 },
  { id: 'e3', text: 'Catch 3 different species', goal: 3, kind: 'species', reward: 75 },
  { id: 'e4', text: 'Earn 250 coins in one day', goal: 250, kind: 'coins', reward: 120 },
  { id: 'e5', text: 'Land a rare fish (koi or rarer)', goal: 1, kind: 'rare', reward: 180 },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

// Weighted pick: spot, hour, cast distance (depth zone) and lure tier all matter.
export function pickSpecies(rng, spotId, hour, castDepth, lureTier) {
  let total = 0;
  const weights = SPECIES.map((s) => {
    if (!s.spots.includes(spotId)) return 0;
    const inHours = hour >= s.hours[0] && hour <= s.hours[1];
    let w = s.bite * (inHours ? 1 : 0.12);
    const depthGap = Math.abs(s.depth - castDepth);
    w *= Math.max(0.15, 1.25 - depthGap * 1.6);
    if (s.coins >= 90) w *= 0.55 + lureTier * 0.45;
    total += w;
    return w;
  });
  let roll = rng() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

export function rollCatch(rng, species) {
  const t = Math.pow(rng(), 1.35);
  const size = species.size[0] + (species.size[1] - species.size[0]) * t;
  const kg = species.kg[0] + (species.kg[1] - species.kg[0]) * t;
  const coins = Math.round(species.coins * (0.55 + t * 1.15));
  const stars = t > 0.93 ? 3 : t > 0.72 ? 2 : t > 0.4 ? 1 : 0;
  return { species: species.id, size, kg, coins, stars, t };
}
