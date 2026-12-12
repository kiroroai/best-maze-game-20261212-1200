// Screenshot staging. Each scene drives the real rules with a fixed clock:
// the cartographer walks actual routes, picks up the actual key, and the
// map inks itself exactly as it does in play. Nothing is faked on canvas.
import { createRun, startRun, loadChamber, stepRun, say, toggleChalk } from './world.js';
import { findRoute } from './maze.js';

const DT = 1 / 60;
const IDLE = { x: 0, y: 0 };

function walkRoute(run, target, maxSeconds = 90) {
  // A hound hit clears the player's route, exactly as in play, so staging
  // simply asks for the route again until the cartographer arrives.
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
    walkPartway(run, run.chamber.keyCell, 0.45);
    say(run, 'Find the brass key. The gate is marked in amber.', 99);
    return run;
  }

  if (name === 'cover') {
    loadChamber(run, 1);
    const coin = run.chamber.coins[0];
    if (coin) walkRoute(run, coin);
    walkRoute(run, run.chamber.keyCell);
    const flask = run.chamber.flasks[0];
    if (flask && !flask.taken) walkRoute(run, flask);
    walkPartway(run, run.chamber.exit, 0.8);
    toggleChalk(run, run.chamber.player.cell);
    run.chamber.player.invulnerable = 0;
    say(run, 'Key in hand. The hound has your scent.', 99);
    return run;
  }

  if (name === 'vault') {
    loadChamber(run, 2);
    const coin = run.chamber.coins[0];
    if (coin) walkRoute(run, coin);
    walkPartway(run, run.chamber.keyCell, 0.55);
    toggleChalk(run, run.chamber.player.cell);
    const flask = run.chamber.flasks[0];
    if (flask) walkRoute(run, flask);
    walkPartway(run, run.chamber.keyCell, 0.5);
    toggleChalk(run, run.chamber.player.cell);
    run.chamber.player.invulnerable = 0;
    say(run, 'Two hounds in the vault. Mind the oil.', 99);
    return run;
  }

  if (name === 'win') {
    for (let chamber = 0; chamber < 3; chamber += 1) {
      const coin = run.chamber.coins[1];
      if (coin) walkRoute(run, coin);
      walkRoute(run, run.chamber.keyCell);
      walkRoute(run, run.chamber.exit);
      if (run.screen !== 'playing') break;
    }
    return run;
  }

  // Default: the title over a fresh chamber.
  run.screen = 'title';
  return run;
}
