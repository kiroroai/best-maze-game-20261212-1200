// Run state and rules: chambers, lantern oil, the brass key, the sluice
// gate, tide coins, chalk marks and the mire hounds. Rendering reads this
// state; nothing here touches the canvas.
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

  // The key hides where the detour hurts most: far from both the entrance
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

  // Sluice currents: one-way water that shoves the cartographer along a
  // corridor. They change which route is cheap, so they are placed on
  // straight runs from the second chamber on.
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
    flasks: scatter(spec.flasks, 7).map((cell) => ({ ...cell, taken: false })),
    hounds,
    explored: new Set(),
    chalk: [],
    oil: RULES.oilMax,
    chamberTime: 0,
    chamberSteps: 0,
    player: {
      x: start.x + 0.5, y: start.y + 0.5,
      cell: { ...start }, facing: 1, moving: false, phase: 0,
      route: [], invulnerable: 0, knockX: 0, knockY: 0,
    },
  };
  if (!keepRunTotals) {
    // A fresh chamber keeps the run clock and score; only the lantern refills.
  }
  revealAround(run);
  return run.chamber;
}

export function startRun(run) {
  run.time = 0;
  run.steps = 0;
  run.score = 0;
  run.coinsTaken = 0;
  loadChamber(run, 0);
  run.screen = 'playing';
  say(run, 'Find the brass key. The gate is marked in amber.');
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
  // Circle against wall cells, sampled at the four shoulders.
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
  const at = chamber.chalk.findIndex((c) => c.x === cell.x && c.y === cell.y);
  if (at >= 0) {
    chamber.chalk.splice(at, 1);
    return;
  }
  if (chamber.chalk.length >= RULES.chalkMax) {
    say(run, 'Your chalk is worn to a stub. Right-click a mark to lift it.');
    return;
  }
  if (isOpen(chamber.maze, cell.x, cell.y)) chamber.chalk.push({ ...cell });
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
    say(run, 'The mire hound shakes your lantern. Oil spills.');
    events.push('houndHit');
  }
}

function collectAt(run, events) {
  const { chamber } = run;
  const cell = chamber.player.cell;
  if (!chamber.hasKey && cell.x === chamber.keyCell.x && cell.y === chamber.keyCell.y) {
    chamber.hasKey = true;
    run.score += RULES.keyScore;
    say(run, 'Brass key in hand. Now the sluice gate, marked in amber.');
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
  for (const flask of chamber.flasks) {
    if (!flask.taken && flask.x === cell.x && flask.y === cell.y) {
      flask.taken = true;
      chamber.oil = Math.min(RULES.oilMax, chamber.oil + RULES.flaskOil);
      say(run, 'Lamp oil. The flame stands up again.');
      events.push('flask');
    }
  }
  if (cell.x === chamber.exit.x && cell.y === chamber.exit.y) {
    if (!chamber.hasKey) {
      if (run.toastTime <= 0) say(run, 'The sluice gate is locked. It wants the brass key.');
      events.push('locked');
    } else if (!chamber.gateOpen) {
      chamber.gateOpen = true;
      events.push('gate');
      clearChamber(run, events);
    }
  }
}

function clearChamber(run, events) {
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
  say(run, `${CHAMBERS[next].name}. The water is deeper here.`, 4);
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
  // A sluice current under the boots shoves along its corridor, route or
  // no route: crossing one against the flow is slow, riding it is free.
  const current = chamber.currents.find((c) => c.x === player.cell.x && c.y === player.cell.y);
  if (current) {
    moveActor(run, player, current.dir.x, current.dir.y, dt, 1.7);
    player.moving = true;
    if (run.toastTime <= 0) say(run, 'A sluice current takes your boots.', 1.6);
  }
  if (player.moving) player.phase += dt * 10;

  player.cell = { x: Math.floor(player.x), y: Math.floor(player.y) };
  if (player.cell.x !== beforeCell.x || player.cell.y !== beforeCell.y) {
    run.steps += 1;
    chamber.chamberSteps += 1;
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
  say(run, `${CHAMBERS[index].name}, again. The map remembers nothing.`);
}

export function formatTime(seconds) {
  const whole = Math.floor(seconds);
  const mins = Math.floor(whole / 60);
  const secs = whole % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function finalGrade(run) {
  const totalPar = RULES.parSeconds.reduce((a, b) => a + b, 0);
  if (run.time <= totalPar * 0.8 && run.coinsTaken >= 18) return 'Master cartographer';
  if (run.time <= totalPar) return 'Steady lantern';
  if (run.time <= totalPar * 1.35) return 'Damp but thorough';
  return 'Out, eventually';
}
