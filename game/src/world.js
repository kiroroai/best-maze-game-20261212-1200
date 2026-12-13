// Run state and rules: three chambers, the lantern oil clock, the brass
// key, the EXIT gate, tide coins, chalk marks, the sluice crank, sluice
// currents and the mire hounds. Clearing a chamber earns its seal, a
// fresh-trail streak rewards corridors never walked before, and sluice
// pressure rises and falls on a fixed cycle, changing how hard the
// currents shove. Rendering reads this state only.
import { CHAMBERS, RULES } from './config.js';
import {
  generateMaze, isOpen, distancesFrom, findRoute, openCells, deadEnds, farthestCell, key,
} from './maze.js';

export function createRun(seed = 20261212) {
  const run = {
    seed,
    chamberIndex: 0,
    screen: 'title', // title | playing | paused | failed | won
    time: 0,
    steps: 0,
    score: 0,
    coinsTaken: 0,
    seals: [false, false, false], // one per chamber, earned at its EXIT
    bestStreak: 0,
    finalOil: null, // oil left in the lantern when the last gate opened
    toast: null,
    toastTime: 0,
    chamber: null,
  };
  loadChamber(run, 0, true);
  return run;
}

export function loadChamber(run, index, keepRunTotals = false) {
  const spec = CHAMBERS[index];
  const maze = generateMaze(spec.cols, spec.rows, run.seed + index * 7919, spec.braid);
  const rng = maze.rng;
  const start = { x: 1, y: 1 };
  const fromStart = distancesFrom(maze, start);
  const exit = farthestCell(fromStart).cell;
  const fromExit = distancesFrom(maze, exit);

  // The key hangs where the detour hurts most: far from both the entrance
  // and the gate, with a preference for dead ends worth checking.
  const ends = new Set(deadEnds(maze).map((c) => key(c.x, c.y)));
  let keyCell = start;
  let keyScore = -1;
  for (const cell of openCells(maze)) {
    if (cell.x === start.x && cell.y === start.y) continue;
    if (cell.x === exit.x && cell.y === exit.y) continue;
    const score = (fromStart.get(key(cell.x, cell.y)) || 0)
      + (fromExit.get(key(cell.x, cell.y)) || 0)
      + (ends.has(key(cell.x, cell.y)) ? 14 : 0);
    if (score > keyScore) {
      keyScore = score;
      keyCell = cell;
    }
  }

  const taken = new Set([key(start.x, start.y), key(exit.x, exit.y), key(keyCell.x, keyCell.y)]);
  const scatter = (count, minFromStart) => {
    const placed = [];
    const candidates = rng.shuffle(openCells(maze).filter((cell) => {
      return !taken.has(key(cell.x, cell.y))
        && (fromStart.get(key(cell.x, cell.y)) || 0) >= minFromStart;
    }));
    for (const cell of candidates) {
      if (placed.length >= count) break;
      if (placed.some((p) => Math.abs(p.x - cell.x) + Math.abs(p.y - cell.y) < 4)) continue;
      placed.push(cell);
      taken.add(key(cell.x, cell.y));
    }
    return placed;
  };

  const hounds = [];
  const houndSpawns = scatter(spec.hounds, Math.floor(spec.cols * 0.7));
  for (const spawn of houndSpawns) {
    hounds.push({
      x: spawn.x + 0.5, y: spawn.y + 0.5,
      cell: { ...spawn }, route: [], repath: rng.range(0, 0.6),
      facing: 1, phase: rng.range(0, 6), hunting: false,
    });
  }

  // Sluice currents: one-way water that shoves the keeper along a corridor.
  // They change which route is cheap, so they sit on straight runs from
  // second chamber on, marked with drifting chevrons.
  const currents = [];
  if (index > 0) {
    const candidates = rng.shuffle(openCells(maze).filter((cell) => {
      return !taken.has(key(cell.x, cell.y))
        && (fromStart.get(key(cell.x, cell.y)) || 0) >= 8;
    }));
    for (const cell of candidates) {
      if (currents.length >= 5 + index * 2) break;
      const dirs = [
        { x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 },
      ].filter((d) => isOpen(maze, cell.x + d.x, cell.y + d.y) && isOpen(maze, cell.x + d.x * 2, cell.y + d.y * 2));
      if (!dirs.length) continue;
      if (currents.some((c) => Math.abs(c.x - cell.x) + Math.abs(c.y - cell.y) < 5)) continue;
      currents.push({ ...cell, dir: rng.pick(dirs) });
      taken.add(key(cell.x, cell.y));
    }
  }

  // One rusted sluice crank per chamber: a single turn that opens the
  // grate cell ahead and rewrites the route home.
  const crankCells = scatter(1, 6);

  run.chamberIndex = index;
  run.chamber = {
    spec,
    maze,
    start,
    exit,
    keyCell,
    hasKey: false,
    gateOpen: false,
    currents,
    coins: scatter(spec.coins, 5).map((cell) => ({ ...cell, taken: false })),
    oilFlasks: scatter(spec.oilFlasks, 7).map((cell) => ({ ...cell, taken: false })),
    crankCell: crankCells.length ? { ...crankCells[0], taken: false } : null,
    crank: 0,
    hounds,
    explored: new Set(),
    visited: new Set([key(start.x, start.y)]), // cells actually stood in
    trail: [{ ...start }], // the walked route, inked on the map
    streak: 0, // consecutive steps into never-visited corridors
    chalkMarks: [],
    oil: RULES.oilMax,
    chamberTime: 0,
    chamberSteps: 0,
    player: {
      x: start.x + 0.5, y: start.y + 0.5,
      cell: { ...start }, facing: 1, lastDir: { x: 1, y: 0 },
      moving: false, phase: 0,
      route: [], invulnerable: 0, knockX: 0, knockY: 0,
    },
  };
  if (!keepRunTotals) {
    // A fresh chamber keeps the run clock and score; only oil refills.
  }
  revealAround(run);
  return run.chamber;
}

export function startRun(run) {
  run.time = 0;
  run.steps = 0;
  run.score = 0;
  run.coinsTaken = 0;
  run.seals = [false, false, false];
  run.bestStreak = 0;
  run.finalOil = null;
  loadChamber(run, 0);
  run.screen = 'playing';
  say(run, 'Find the brass key. The gate is marked EXIT.');
}

export function say(run, text, seconds = 3.4) {
  run.toast = text;
  run.toastTime = seconds;
}

function revealAround(run) {
  const { chamber } = run;
  const p = chamber.player;
  const radius = RULES.revealRadius;
  const minX = Math.max(0, Math.floor(p.x - radius - 1));
  const maxX = Math.min(chamber.maze.cols - 1, Math.ceil(p.x + radius + 1));
  const minY = Math.max(0, Math.floor(p.y - radius - 1));
  const maxY = Math.min(chamber.maze.rows - 1, Math.ceil(p.y + radius + 1));
  for (let y = minY; y <= maxY; y += 1) {
    for (let x = minX; x <= maxX; x += 1) {
      const dx = x + 0.5 - p.x;
      const dy = y + 0.5 - p.y;
      if (dx * dx + dy * dy <= radius * radius) chamber.explored.add(key(x, y));
    }
  }
}

function blocked(maze, x, y) {
  // Circle against stone cells, sampled at the four shoulders.
  const r = 0.3;
  const corners = [
    [x - r, y - r], [x + r, y - r], [x - r, y + r], [x + r, y + r],
  ];
  return corners.some(([cx, cy]) => !isOpen(maze, Math.floor(cx), Math.floor(cy)));
}

function moveActor(run, actor, dx, dy, dt, speed) {
  const { maze } = run.chamber;
  const length = Math.hypot(dx, dy);
  if (length < 0.001) return false;
  const vx = (dx / length) * speed * dt;
  const vy = (dy / length) * speed * dt;
  let moved = false;
  if (!blocked(maze, actor.x + vx, actor.y)) {
    actor.x += vx;
    moved = true;
  }
  if (!blocked(maze, actor.x, actor.y + vy)) {
    actor.y += vy;
    moved = true;
  }
  if (Math.abs(dx) > 0.05) actor.facing = dx > 0 ? 1 : -1;
  if (actor.lastDir && (Math.abs(dx) > 0.05 || Math.abs(dy) > 0.05)) {
    actor.lastDir = Math.abs(dx) >= Math.abs(dy)
      ? { x: dx > 0 ? 1 : -1, y: 0 }
      : { x: 0, y: dy > 0 ? 1 : -1 };
  }
  return moved;
}

export function walkTo(run, cell) {
  const { chamber } = run;
  if (!chamber.explored.has(key(cell.x, cell.y))) {
    say(run, 'That corridor is not on your map yet.');
    return false;
  }
  const route = findRoute(chamber.maze, chamber.player.cell, cell);
  if (!route || route.length < 2) return false;
  chamber.player.route = route.slice(1);
  return true;
}

export function toggleChalk(run, cell) {
  const { chamber } = run;
  const at = chamber.chalkMarks.findIndex((c) => c.x === cell.x && c.y === cell.y);
  if (at >= 0) {
    chamber.chalkMarks.splice(at, 1);
    return;
  }
  if (chamber.chalkMarks.length >= RULES.chalkMax) {
    say(run, 'No chalk left. Right-click a mark to wipe it.');
    return;
  }
  if (isOpen(chamber.maze, cell.x, cell.y)) chamber.chalkMarks.push({ ...cell });
}

// Open the grate cell the keeper faces. One crank, one new gap:
// the route home gets shorter and the hound gets it too.
export function turnCrank(run) {
  const { chamber } = run;
  if (run.screen !== 'playing') return false;
  if (chamber.crank <= 0) {
    say(run, 'No crank. Find the one left in this chamber.');
    return false;
  }
  const p = chamber.player;
  const tx = p.cell.x + p.lastDir.x;
  const ty = p.cell.y + p.lastDir.y;
  const { maze } = chamber;
  if (tx <= 0 || ty <= 0 || tx >= maze.cols - 1 || ty >= maze.rows - 1
    || maze.grid[ty][tx] !== 1) {
    say(run, 'Face a stone wall to open a grate through it.');
    return false;
  }
  maze.grid[ty][tx] = 0;
  chamber.crank -= 1;
  chamber.explored.add(key(tx, ty));
  say(run, 'The grate grinds open, for you and the hound.');
  return true;
}

function followRoute(run, actor, dt, speed) {
  const target = actor.route[0];
  if (!target) return false;
  const dx = target.x + 0.5 - actor.x;
  const dy = target.y + 0.5 - actor.y;
  if (Math.hypot(dx, dy) < 0.09) {
    actor.route.shift();
    return actor.route.length > 0;
  }
  return moveActor(run, actor, dx, dy, dt, speed);
}

function stepHound(run, hound, dt, events) {
  const { chamber } = run;
  const player = chamber.player;
  const distToPlayer = Math.hypot(player.x - hound.x, player.y - hound.y);
  hound.hunting = distToPlayer < 6.5;
  hound.repath -= dt;
  if (hound.repath <= 0) {
    hound.repath = hound.hunting ? 0.45 : 1.6;
    let goal = player.cell;
    if (!hound.hunting) {
      const cells = openCells(chamber.maze);
      goal = cells[Math.floor(Math.abs(Math.sin(run.time * 1.7 + hound.phase)) * cells.length) % cells.length];
    }
    const route = findRoute(chamber.maze, hound.cell, goal);
    hound.route = route ? route.slice(1) : [];
  }
  const speed = RULES.houndSpeed * (hound.hunting ? 1 : 0.62);
  const before = { x: hound.x, y: hound.y };
  followRoute(run, hound, dt, speed);
  hound.cell = { x: Math.floor(hound.x), y: Math.floor(hound.y) };
  if (Math.hypot(hound.x - before.x, hound.y - before.y) > 0.001) {
    hound.phase += dt * 9;
  }
  if (distToPlayer < 0.62 && player.invulnerable <= 0) {
    player.invulnerable = 1.6;
    chamber.oil = Math.max(0, chamber.oil - RULES.houndOilCost);
    const away = Math.atan2(player.y - hound.y, player.x - hound.x);
    player.knockX = Math.cos(away) * 3.4;
    player.knockY = Math.sin(away) * 3.4;
    player.route = [];
    say(run, 'The mire hound slams your lantern. Oil spills.');
    events.push('houndHit');
  }
}

function collectAt(run, events) {
  const { chamber } = run;
  const cell = chamber.player.cell;
  if (!chamber.hasKey && cell.x === chamber.keyCell.x && cell.y === chamber.keyCell.y) {
    chamber.hasKey = true;
    run.score += RULES.keyScore;
    say(run, 'Key in hand. Reach the EXIT.');
    events.push('key');
  }
  for (const coin of chamber.coins) {
    if (!coin.taken && coin.x === cell.x && coin.y === cell.y) {
      coin.taken = true;
      run.coinsTaken += 1;
      run.score += RULES.coinScore;
      events.push('coin');
    }
  }
  for (const jar of chamber.oilFlasks) {
    if (!jar.taken && jar.x === cell.x && jar.y === cell.y) {
      jar.taken = true;
      chamber.oil = Math.min(RULES.oilMax, chamber.oil + RULES.oilFlaskOil);
      say(run, 'An oil flask. The lantern steadies.');
      events.push('oilFlask');
    }
  }
  const crank = chamber.crankCell;
  if (crank && !crank.taken && crank.x === cell.x && crank.y === cell.y) {
    crank.taken = true;
    chamber.crank += 1;
    say(run, 'Sluice crank. Face stone and press X to open a grate.');
    events.push('crank');
  }
  if (cell.x === chamber.exit.x && cell.y === chamber.exit.y) {
    if (!chamber.hasKey) {
      if (run.toastTime <= 0) say(run, 'The EXIT gate is locked. It wants the brass key.');
      events.push('locked');
    } else if (!chamber.gateOpen) {
      chamber.gateOpen = true;
      events.push('gate');
      clearChamber(run, events);
    }
  }
}

// Sluice pressure on a fixed 22 second cycle, 0 slack to 1 surging.
// Currents shove harder as it rises, so the gauge is a timing tool:
// cross against the flow while it is low, ride it while it is high.
export function sluicePressure(run) {
  return 0.5 + 0.5 * Math.sin(run.chamber.chamberTime * (Math.PI * 2 / 22) - 1.2);
}

function clearChamber(run, events) {
  run.seals[run.chamberIndex] = true;
  run.finalOil = run.chamber.oil;
  const par = RULES.parSeconds[run.chamberIndex];
  const timeBonus = Math.max(0, Math.round((par - run.chamber.chamberTime) * 4));
  const oilBonus = Math.round(run.chamber.oil * 2);
  run.score += 300 + timeBonus + oilBonus;
  if (run.chamberIndex >= CHAMBERS.length - 1) {
    run.screen = 'won';
    events.push('won');
    return;
  }
  const next = run.chamberIndex + 1;
  loadChamber(run, next);
  const depth = ['Shallow water, and no hound yet.', 'Deeper rows. A mire hound patrols.', 'The vault, and two hounds.'][next];
  say(run, `${CHAMBERS[next].name}. ${depth}`, 4);
  events.push('chamber');
}

// One fixed step of the run. `input` is a unit-ish direction from the
// keyboard; a mouse route takes over when no key is held. Returns the
// sound-worthy events that happened, in order.
export function stepRun(run, input, dt) {
  const events = [];
  if (run.toastTime > 0) run.toastTime -= dt;
  if (run.screen !== 'playing') return events;
  const { chamber } = run;
  const player = chamber.player;

  run.time += dt;
  chamber.chamberTime += dt;
  chamber.oil = Math.max(0, chamber.oil - chamber.spec.oilDrain * dt);
  if (chamber.oil <= 0) {
    run.screen = 'failed';
    events.push('dark');
    return events;
  }
  if (player.invulnerable > 0) player.invulnerable -= dt;

  const beforeCell = { ...player.cell };
  player.moving = false;
  if (Math.abs(player.knockX) > 0.05 || Math.abs(player.knockY) > 0.05) {
    moveActor(run, player, player.knockX, player.knockY, dt, Math.hypot(player.knockX, player.knockY));
    player.knockX *= Math.pow(0.0018, dt);
    player.knockY *= Math.pow(0.0018, dt);
    player.moving = true;
  } else if (input.x !== 0 || input.y !== 0) {
    player.route = [];
    player.moving = moveActor(run, player, input.x, input.y, dt, RULES.playerSpeed);
  } else if (player.route.length) {
    player.moving = followRoute(run, player, dt, RULES.playerSpeed);
  }
  // A sluice current underfoot shoves along its corridor, route or no
  // route: crossing against the flow is slow, riding it is free.
  const current = chamber.currents.find((c) => c.x === player.cell.x && c.y === player.cell.y);
  if (current) {
    moveActor(run, player, current.dir.x, current.dir.y, dt, 1.05 + sluicePressure(run) * 1.7);
    player.moving = true;
    if (run.toastTime <= 0) say(run, 'The sluice current takes your boots.', 1.6);
  }
  if (player.moving) player.phase += dt * 10;

  player.cell = { x: Math.floor(player.x), y: Math.floor(player.y) };
  if (player.cell.x !== beforeCell.x || player.cell.y !== beforeCell.y) {
    run.steps += 1;
    chamber.chamberSteps += 1;
    chamber.trail.push({ ...player.cell });
    // Fresh trail: stepping into a corridor never stood in this chamber
    // builds the streak, backtracking over your own route breaks it.
    // Every 20 fresh steps in a row pays 25 score.
    const cellKey = key(player.cell.x, player.cell.y);
    if (!chamber.visited.has(cellKey)) {
      chamber.visited.add(cellKey);
      chamber.streak += 1;
      run.bestStreak = Math.max(run.bestStreak, chamber.streak);
      if (chamber.streak % 20 === 0) {
        run.score += 25;
        events.push('streak');
      }
    } else {
      chamber.streak = 0;
    }
    events.push('step');
  }
  revealAround(run);
  collectAt(run, events);
  if (run.screen === 'playing') {
    for (const hound of chamber.hounds) stepHound(run, hound, dt, events);
  }
  return events;
}

export function retryChamber(run) {
  const index = run.chamberIndex;
  loadChamber(run, index);
  run.screen = 'playing';
  say(run, `${CHAMBERS[index].name}, again. The map starts blank.`);
}

export function formatTime(seconds) {
  const whole = Math.floor(seconds);
  const mins = Math.floor(whole / 60);
  const secs = whole % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function finalGrade(run) {
  const totalPar = RULES.parSeconds.reduce((a, b) => a + b, 0);
  if (run.time <= totalPar * 0.8 && run.coinsTaken >= 18) return 'Keeper of the cistern, first class';
  if (run.time <= totalPar) return 'Steady keeper';
  if (run.time <= totalPar * 1.35) return 'Scratched but thorough';
  return 'Out into daylight, eventually';
}

// The same verdict as a single letter for the wax seal on the win card.
export function gradeLetter(run) {
  const totalPar = RULES.parSeconds.reduce((a, b) => a + b, 0);
  if (run.time <= totalPar * 0.8 && run.coinsTaken >= 18) return 'S';
  if (run.time <= totalPar) return 'A';
  if (run.time <= totalPar * 1.35) return 'B';
  return 'C';
}
