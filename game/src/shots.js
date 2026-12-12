// Screenshot staging. Each scene drives the real rules with a fixed clock:
// the keeper walks actual routes, picks up the actual key and shears, and
// the map fills itself exactly as it does in play. Nothing is faked.
import { createRun, startRun, loadChamber, stepRun, say, toggleRibbon } from './world.js';
import { findRoute } from './maze.js';

const DT = 1 / 60;
const IDLE = { x: 0, y: 0 };

function walkRoute(run, target, maxSeconds = 90) {
  // A fox bump clears the keeper's route, exactly as in play, so staging
  // simply asks for the route again until the keeper arrives.
  const chamberIndex = run.chamberIndex;
  for (let attempt = 0; attempt < 8; attempt += 1) {
    if (run.screen !== 'playing' || run.chamberIndex !== chamberIndex) return;
    const cell = run.chamber.player.cell;
    if (cell.x === target.x && cell.y === target.y) return;
    const route = findRoute(run.chamber.maze, cell, target);
    if (!route) return;
    run.chamber.player.route = route.slice(1);
    let guard = Math.floor(maxSeconds / DT);
    while (run.chamber.player.route.length && run.screen === 'playing'
      && run.chamberIndex === chamberIndex && guard > 0) {
      stepRun(run, IDLE, DT);
      guard -= 1;
    }
  }
}

function walkPartway(run, target, fraction) {
  const route = findRoute(run.chamber.maze, run.chamber.player.cell, target);
  if (!route || route.length < 3) return;
  const stop = route[Math.max(1, Math.floor(route.length * fraction))];
  walkRoute(run, stop);
}

export function stageShot(name) {
  const run = createRun();
  startRun(run);

  if (name === 'start') {
    // Spring rows, early: map part filled, key glinting, gate marked.
    walkPartway(run, run.chamber.keyCell, 0.45);
    say(run, 'Find the brass key. The white gate is marked EXIT.', 99);
    return run;
  }

  if (name === 'cover') {
    // Honey noon mid-run: apples gathered, shears in hand, key taken,
    // fox on the paths, map well filled, EXIT gate in frame.
    loadChamber(run, 1);
    const apple = run.chamber.apples[0];
    if (apple) walkRoute(run, apple);
    if (run.chamber.shearsCell) walkRoute(run, run.chamber.shearsCell);
    walkRoute(run, run.chamber.keyCell);
    const jar = run.chamber.sunJars[0];
    if (jar && !jar.taken) walkRoute(run, jar);
    walkPartway(run, run.chamber.exit, 0.55);
    // Ribbon on the path ahead, where the keeper will see it, not underfoot.
    const ahead = findRoute(run.chamber.maze, run.chamber.player.cell, run.chamber.exit);
    toggleRibbon(run, ahead && ahead[3] ? ahead[3] : run.chamber.player.cell);
    run.chamber.player.invulnerable = 0;
    say(run, 'Key in hand. A fox has your scent.', 99);
    return run;
  }

  if (name === 'autumn') {
    // Autumn rows: two foxes, ribbons tied, wind gusts on the paths.
    loadChamber(run, 2);
    const apple = run.chamber.apples[0];
    if (apple) walkRoute(run, apple);
    walkPartway(run, run.chamber.keyCell, 0.55);
    toggleRibbon(run, run.chamber.player.cell);
    const jar = run.chamber.sunJars[0];
    if (jar) walkRoute(run, jar);
    walkPartway(run, run.chamber.keyCell, 0.5);
    toggleRibbon(run, run.chamber.player.cell);
    run.chamber.player.invulnerable = 0;
    say(run, 'Two foxes in the autumn rows. Mind the daylight.', 99);
    return run;
  }

  if (name === 'win') {
    for (let chamber = 0; chamber < 3; chamber += 1) {
      const apple = run.chamber.apples[1];
      if (apple) walkRoute(run, apple);
      walkRoute(run, run.chamber.keyCell);
      walkRoute(run, run.chamber.exit);
      if (run.screen !== 'playing') break;
    }
    return run;
  }

  // Default: the title over a fresh orchard.
  run.screen = 'title';
  return run;
}
