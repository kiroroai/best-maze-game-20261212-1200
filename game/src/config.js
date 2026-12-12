// Orchard Gate: tuning and palette in one place.
// Palette reason: a fruit orchard hedge maze in full daylight. Cream sand
// paths against deep green hedge read instantly at any size, red is the
// one accent and always means the same things: the keeper's cap, apples,
// ribbons and the EXIT board. Each orchard shifts season, so the three
// mazes look different before a single corridor is read: fresh spring
// green, honey yellow noon, then autumn orange.
export const VIEW = { width: 1280, height: 720 };

export const PALETTE = {
  ink: '#173d20',
  inkDeep: '#0f2c16',
  cream: '#fff6dd',
  creamDark: '#f0dcab',
  paper: '#fffaf0',
  red: '#d63a2f',
  redDark: '#a8261d',
  brass: '#c98a1b',
  brassLight: '#f2b544',
  sun: '#ffb703',
  sky: '#bfe3f2',
  fox: '#e86a17',
  foxDark: '#b34a0c',
  muted: '#5c725f',
};

export const SEASONS = [
  {
    hedge: '#2e7d32', hedgeDeep: '#1b4d22', hedgeLight: '#57a75a',
    path: '#f7e8c3', pathAlt: '#f1dcab', fruit: '#d63a2f', flower: '#ffffff',
    mist: 'rgba(255,250,230,0.62)',
  },
  {
    hedge: '#6f8f1f', hedgeDeep: '#44550f', hedgeLight: '#a9b93a',
    path: '#fbeec0', pathAlt: '#f4dd96', fruit: '#ffd60a', flower: '#ffb703',
    mist: 'rgba(255,248,214,0.60)',
  },
  {
    hedge: '#b85c1e', hedgeDeep: '#7a3410', hedgeLight: '#e08a2e',
    path: '#f6dfba', pathAlt: '#ecc894', fruit: '#c1272d', flower: '#e86a17',
    mist: 'rgba(255,240,220,0.58)',
  },
];

export const CHAMBERS = [
  { name: 'Orchard 1: Spring Rows', cols: 21, rows: 15, daylightDrain: 0.5, foxes: 0, apples: 8, sunJars: 2, braid: 0.1 },
  { name: 'Orchard 2: Honey Noon', cols: 25, rows: 17, daylightDrain: 0.58, foxes: 1, apples: 10, sunJars: 3, braid: 0.08 },
  { name: 'Orchard 3: Autumn Rows', cols: 29, rows: 19, daylightDrain: 0.66, foxes: 2, apples: 12, sunJars: 3, braid: 0.07 },
];

export const RULES = {
  playerSpeed: 4.35, // cells per second
  foxSpeed: 3.55,
  revealRadius: 3.9, // cells the keeper maps onto the orchard map
  daylightMax: 100,
  sunJarDaylight: 34,
  foxDaylightCost: 16,
  appleScore: 50,
  keyScore: 100,
  ribbonMax: 12,
  parSeconds: [75, 105, 140],
};

export const CONTROLS_TEXT = [
  'WASD or arrows: walk the paths',
  'Click a mapped path: walk there',
  'Right-click or C: tie a red ribbon',
  'X: snip the hedge ahead (needs shears)',
  'P: pause    M: sound    R: retry orchard',
];
