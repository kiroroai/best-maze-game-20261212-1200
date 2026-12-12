// Silt & Lantern: tuning and palette in one place.
// Palette reason: a flooded stone cistern at night. Ink-teal water, warm
// sandstone walls, parchment for the map, and one amber accent that always
// means the same thing: lantern light, the key, and the way out.
export const VIEW = { width: 1280, height: 720 };

export const PALETTE = {
  ink: '#0d2226',
  inkDeep: '#081619',
  water: '#1b525b',
  waterLight: '#25666e',
  waterFoam: '#7fb3a8',
  stone: '#977a55',
  stoneTop: '#c09a68',
  stoneDark: '#5f4a33',
  stoneLine: '#4a3826',
  moss: '#4d7a52',
  parchment: '#e8d9b0',
  parchmentDark: '#cbb37e',
  parchmentInk: '#4a3a22',
  amber: '#f2b544',
  amberSoft: '#ffd98a',
  brass: '#d99a35',
  shell: '#f4e3c2',
  flask: '#57a773',
  danger: '#c4503c',
  cream: '#f6ecd4',
  muted: '#a8b8ae',
};

export const CHAMBERS = [
  { name: 'Chamber I: The Shallows', cols: 21, rows: 15, oilDrain: 0.5, hounds: 0, coins: 8, flasks: 2, braid: 0.1 },
  { name: 'Chamber II: The Sluice Rows', cols: 25, rows: 17, oilDrain: 0.58, hounds: 1, coins: 10, flasks: 3, braid: 0.08 },
  { name: 'Chamber III: The Drowned Vault', cols: 29, rows: 19, oilDrain: 0.66, hounds: 2, coins: 12, flasks: 3, braid: 0.07 },
];

export const RULES = {
  playerSpeed: 4.35, // cells per second
  houndSpeed: 3.55,
  revealRadius: 3.9, // cells the lantern inks onto the map
  oilMax: 100,
  flaskOil: 34,
  houndOilCost: 16,
  coinScore: 50,
  keyScore: 100,
  chalkMax: 12,
  parSeconds: [75, 105, 140],
};

export const CONTROLS_TEXT = [
  'WASD or arrows: wade',
  'Click a corridor: walk there',
  'Right-click or C: chalk mark',
  'P: pause    M: sound    R: retry chamber',
];
