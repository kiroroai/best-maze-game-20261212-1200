// Run state and rules: three orchards, the daylight clock, the brass key,
// the white EXIT gate, apples, red ribbons, hedge shears, wind gusts and
// the foxes. Rendering reads this state; nothing here touches the canvas.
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
    applesTaken: 0,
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

  const foxes = [];
  const foxSpawns = scatter(spec.foxes, Math.floor(spec.cols * 0.7));
  for (const spawn of foxSpawns) {
    foxes.push({
      x: spawn.x + 0.5, y: spawn.y + 0.5,
      cell: { ...spawn }, route: [], repath: rng.range(0, 0.6),
      facing: 1, phase: rng.range(0, 6), hunting: false,
    });
  }

  // Wind gusts: one-way air that shoves the keeper along a path. They
  // change which route is cheap, so they sit on straight runs from the
  // second orchard on, marked with drifting chevrons.
  const gusts = [];
  if (index > 0) {
    const candidates = rng.shuffle(openCells(maze).filter((cell) => {
      return !taken.has(key(cell.x, cell.y))
        && (fromStart.get(key(cell.x, cell.y)) || 0) >= 8;
    }));
    for (const cell of candidates) {
      if (gusts.length >= 5 + index * 2) break;
      const dirs = [
        { x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 },
      ].filter((d) => isOpen(maze, cell.x + d.x, cell.y + d.y) && isOpen(maze, cell.x + d.x * 2, cell.y + d.y * 2));
      if (!dirs.length) continue;
      if (gusts.some((c) => Math.abs(c.x - cell.x) + Math.abs(c.y - cell.y) < 5)) continue;
      gusts.push({ ...cell, dir: rng.pick(dirs) });
      taken.add(key(cell.x, cell.y));
    }
  }

  // One pair of hedge shears per orchard: a single snip that opens the
  // hedge cell ahead and rewrites the route home.
  const shearsCells = scatter(1, 6);

  run.chamberIndex = index;
  run.chamber = {
    spec,
    maze,
    start,
    exit,
    keyCell,
    hasKey: false,
    gateOpen: false,
    gusts,
    apples: scatter(spec.apples, 5).map((cell) => ({ ...cell, taken: false })),
    sunJars: scatter(spec.sunJars, 7).map((cell) => ({ ...cell, taken: false })),
    shearsCell: shearsCells.length ? { ...shearsCells[0], taken: false } : null,
    shears: 0,
    foxes,
    explored: new Set(),
    ribbons: [],
    daylight: RULES.daylightMax,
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
    // A fresh orchard keeps the run clock and score; only daylight refills.
  }
  revealAround(run);
  return run.chamber;
}

export function startRun(run) {
  run.time = 0;
  run.steps = 0;
  run.score = 0;
  run.applesTaken = 0;
  loadChamber(run, 0);
  run.screen = 'playing';
  say(run, 'Find the brass key. The white gate is marked EXIT.');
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
  // Circle against hedge cells, sampled at the four shoulders.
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
    say(run, 'That path is not on your map yet.');
    return false;
  }
  const route = findRoute(chamber.maze, chamber.player.cell, cell);
  if (!route || route.length < 2) return false;
  chamber.player.route = route.slice(1);
  return true;
}

export function toggleRibbon(run, cell) {
  const { chamber } = run;
  const at = chamber.ribbons.findIndex((c) => c.x === cell.x && c.y === cell.y);
  if (at >= 0) {
    chamber.ribbons.splice(at, 1);
    return;
  }
  if (chamber.ribbons.length >= RULES.ribbonMax) {
    say(run, 'Your ribbon spool is empty. Right-click a ribbon to untie it.');
    return;
  }
  if (isOpen(chamber.maze, cell.x, cell.y)) chamber.ribbons.push({ ...cell });
}

// Snip the hedge cell the keeper faces. One pair of shears, one new gap:
// the route home gets shorter and the fox gets it too.
export function cutHedge(run) {
  const { chamber } = run;
  if (run.screen !== 'playing') return false;
  if (chamber.shears <= 0) {
    say(run, 'No shears. Find the pair left in this orchard.');
    return false;
  }
  const p = chamber.player;
  const tx = p.cell.x + p.lastDir.x;
  const ty = p.cell.y + p.lastDir.y;
  const { maze } = chamber;
  if (tx <= 0 || ty <= 0 || tx >= maze.cols - 1 || ty >= maze.rows - 1
    || maze.grid[ty][tx] !== 1) {
    say(run, 'Face a hedge wall to snip a gap through it.');
    return false;
  }
  maze.grid[ty][tx] = 0;
  chamber.shears -= 1;
  chamber.explored.add(key(tx, ty));
  say(run, 'Snip. A new gap in the hedge, for you and the fox.');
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

function stepFox(run, fox, dt, events) {
  const { chamber } = run;
  const player = chamber.player;
  const distToPlayer = Math.hypot(player.x - fox.x, player.y - fox.y);
  fox.hunting = distToPlayer < 6.5;
  fox.repath -= dt;
  if (fox.repath <= 0) {
    fox.repath = fox.hunting ? 0.45 : 1.6;
    let goal = player.cell;
    if (!fox.hunting) {
      const cells = openCells(chamber.maze);
      goal = cells[Math.floor(Math.abs(Math.sin(run.time * 1.7 + fox.phase)) * cells.length) % cells.length];
    }
    const route = findRoute(chamber.maze, fox.cell, goal);
    fox.route = route ? route.slice(1) : [];
  }
  const speed = RULES.foxSpeed * (fox.hunting ? 1 : 0.62);
  const before = { x: fox.x, y: fox.y };
  followRoute(run, fox, dt, speed);
  fox.cell = { x: Math.floor(fox.x), y: Math.floor(fox.y) };
  if (Math.hypot(fox.x - before.x, fox.y - before.y) > 0.001) {
    fox.phase += dt * 9;
  }
  if (distToPlayer < 0.62 && player.invulnerable <= 0) {
    player.invulnerable = 1.6;
    chamber.daylight = Math.max(0, chamber.daylight - RULES.foxDaylightCost);
    const away = Math.atan2(player.y - fox.y, player.x - fox.x);
    player.knockX = Math.cos(away) * 3.4;
    player.knockY = Math.sin(away) * 3.4;
    player.route = [];
    say(run, 'The fox bumps your basket. Daylight slips away.');
    events.push('foxHit');
  }
}

function collectAt(run, events) {
  const { chamber } = run;
  const cell = chamber.player.cell;
  if (!chamber.hasKey && cell.x === chamber.keyCell.x && cell.y === chamber.keyCell.y) {
    chamber.hasKey = true;
    run.score += RULES.keyScore;
    say(run, 'Brass key in hand. Now the white EXIT gate.');
    events.push('key');
  }
  for (const apple of chamber.apples) {
    if (!apple.taken && apple.x === cell.x && apple.y === cell.y) {
      apple.taken = true;
      run.applesTaken += 1;
      run.score += RULES.appleScore;
      events.push('apple');
    }
  }
  for (const jar of chamber.sunJars) {
    if (!jar.taken && jar.x === cell.x && jar.y === cell.y) {
      jar.taken = true;
      chamber.daylight = Math.min(RULES.daylightMax, chamber.daylight + RULES.sunJarDaylight);
      say(run, 'A sun jar. The afternoon stretches a little.');
      events.push('sunJar');
    }
  }
  const shears = chamber.shearsCell;
  if (shears && !shears.taken && shears.x === cell.x && shears.y === cell.y) {
    shears.taken = true;
    chamber.shears += 1;
    say(run, 'Hedge shears. Face a hedge and press X to snip a gap.');
    events.push('shears');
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

function clearChamber(run, events) {
  const par = RULES.parSeconds[run.chamberIndex];
  const timeBonus = Math.max(0, Math.round((par - run.chamber.chamberTime) * 4));
  const daylightBonus = Math.round(run.chamber.daylight * 2);
  run.score += 300 + timeBonus + daylightBonus;
  if (run.chamberIndex >= CHAMBERS.length - 1) {
    run.screen = 'won';
    events.push('won');
    return;
  }
  const next = run.chamberIndex + 1;
  loadChamber(run, next);
  const season = ['Spring is fresh and forgiving.', 'Honey noon. A fox patrols these rows.', 'Autumn rows, and two foxes.'][next];
  say(run, `${CHAMBERS[next].name}. ${season}`, 4);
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
  chamber.daylight = Math.max(0, chamber.daylight - chamber.spec.daylightDrain * dt);
  if (chamber.daylight <= 0) {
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
  // A wind gust underfoot shoves along its path, route or no route:
  // crossing one against the wind is slow, riding it is free.
  const gust = chamber.gusts.find((c) => c.x === player.cell.x && c.y === player.cell.y);
  if (gust) {
    moveActor(run, player, gust.dir.x, gust.dir.y, dt, 1.7);
    player.moving = true;
    if (run.toastTime <= 0) say(run, 'A wind gust takes your cap brim.', 1.6);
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
    for (const fox of chamber.foxes) stepFox(run, fox, dt, events);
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
  if (run.time <= totalPar * 0.8 && run.applesTaken >= 18) return 'Orchard keeper, first class';
  if (run.time <= totalPar) return 'Steady keeper';
  if (run.time <= totalPar * 1.35) return 'Scratched but thorough';
  return 'Out before dark, eventually';
}
