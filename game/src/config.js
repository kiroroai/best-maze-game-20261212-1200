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
    stone: '#27595e', stoneDeep: '#173d42', stoneLight: '#3a7378',
    stoneDim: '#1a3a3f', stoneDimDeep: '#102a2f',
    path: '#cdb083', pathAlt: '#bfa06f', pathDim: '#6e5c3d', pathDimAlt: '#625134',
    water: 'rgba(64,145,150,0.35)',
  },
  {
    stone: '#215055', stoneDeep: '#14353b', stoneLight: '#326a6e',
    stoneDim: '#163338', stoneDimDeep: '#0e262b',
    path: '#c6a878', pathAlt: '#b6965f', pathDim: '#665637', pathDimAlt: '#5a4b2e',
    water: 'rgba(52,132,140,0.38)',
  },
  {
    stone: '#1c474f', stoneDeep: '#102e35', stoneLight: '#2b5f66',
    stoneDim: '#122c32', stoneDimDeep: '#0a2126',
    path: '#bda06f', pathAlt: '#ad8e57', pathDim: '#5f5133', pathDimAlt: '#53462b',
    water: 'rgba(42,118,128,0.42)',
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
