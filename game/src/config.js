// Silt & Lantern: tuning and palette in one place.
// Palette reason: a flooded cistern at night. Ink-teal stone walls and
// sandstone paths carry the maze, amber is the one accent and always
// means lantern light, oil and the keeper's scarf, and red appears only
// on the EXIT board and on danger. Each chamber sits deeper than the
// last, so its stone and water shift colder and darker as you descend.
export const VIEW = { width: 1280, height: 720 };

export const PALETTE = {
  ink: '#0b2226',
  inkDeep: '#06181c',
  cream: '#f3e5c3',
  parchment: '#ecd9ac',
  parchmentDark: '#d9bd82',
  amber: '#f2a93b',
  amberLight: '#ffd27a',
  amberDeep: '#b97a1c',
  brass: '#c98a1b',
  brassLight: '#f2b544',
  red: '#d63a2f',
  redDark: '#a8261d',
  hound: '#14181a',
  houndSheen: '#3d4a4c',
  muted: '#7d6a45',
};

export const DEPTHS = [
  {
    stone: '#2b6166', stoneDeep: '#173d42', stoneLight: '#408084',
    stoneDim: '#142f34', stoneDimDeep: '#0c2126',
    path: '#d8b57e', pathAlt: '#c9a56c', pathDim: '#6e5c3d', pathDimAlt: '#625134',
    water: 'rgba(64,145,150,0.24)',
  },
  {
    stone: '#25585e', stoneDeep: '#14353b', stoneLight: '#387277',
    stoneDim: '#11292f', stoneDimDeep: '#0a1e23',
    path: '#d2ad74', pathAlt: '#c19c60', pathDim: '#665637', pathDimAlt: '#5a4b2e',
    water: 'rgba(52,132,140,0.26)',
  },
  {
    stone: '#204f57', stoneDeep: '#102e35', stoneLight: '#30676f',
    stoneDim: '#0f262d', stoneDimDeep: '#081a1f',
    path: '#c7a56c', pathAlt: '#b69358', pathDim: '#5f5133', pathDimAlt: '#53462b',
    water: 'rgba(42,118,128,0.28)',
  },
];

export const CHAMBERS = [
  { name: 'Chamber I: The Shallows', cols: 21, rows: 15, oilDrain: 0.5, hounds: 0, coins: 8, oilFlasks: 2, braid: 0.1 },
  { name: 'Chamber II: The Sluice Rows', cols: 25, rows: 17, oilDrain: 0.58, hounds: 1, coins: 10, oilFlasks: 3, braid: 0.08 },
  { name: 'Chamber III: The Drowned Vault', cols: 29, rows: 19, oilDrain: 0.66, hounds: 2, coins: 12, oilFlasks: 3, braid: 0.07 },
];

export const RULES = {
  playerSpeed: 4.35, // cells per second
  houndSpeed: 3.55,
  revealRadius: 3.9, // cells the lantern inks onto the map
  oilMax: 100,
  oilFlaskOil: 34,
  houndOilCost: 16,
  coinScore: 50,
  keyScore: 100,
  chalkMax: 12,
  parSeconds: [75, 105, 140],
};

export const CONTROLS_TEXT = [
  'WASD or arrows: wade the corridors',
  'Click a mapped corridor: walk there',
  'Right-click or C: chalk a mark',
  'X: turn the crank, open a grate (needs crank)',
  'P: pause    M: sound    R: retry chamber',
];
