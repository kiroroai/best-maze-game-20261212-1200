// Screenshot staging. Each scene drives the real rules with a fixed clock:
// the keeper walks actual routes, picks up the actual key and crank, and
// the map fills itself exactly as it does in play. Nothing is faked.
import { createRun, startRun, stepRun, say, toggleChalk } from './world.js';
import { findRoute } from './maze.js';

const DT = 1 / 60;
const IDLE = { x: 0, y: 0 };

function walkRoute(run, target, maxSeconds = 90) {
  // A hound bump clears the keeper's route, exactly as in play, so staging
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
    // The Shallows, early: map part filled, brass key glinting on the
    // ground ahead, EXIT gate marked, no hound yet.
    walkPartway(run, run.chamber.keyCell, 0.4);
    say(run, 'Find the brass key. The gate is marked EXIT.', 99);
    return run;
  }

  if (name === 'cover') {
    // The Sluice Rows mid-run: chamber I seal earned on the way in, tide
    // coins gathered, crank in hand, key taken, mire hound on the
    // corridors, map well filled with its red trail, EXIT in frame.
    walkRoute(run, run.chamber.keyCell);
    walkRoute(run, run.chamber.exit);
    const coin = run.chamber.coins[0];
    if (coin) walkRoute(run, coin);
    if (run.chamber.crankCell) walkRoute(run, run.chamber.crankCell);
    walkRoute(run, run.chamber.keyCell);
    const flask = run.chamber.oilFlasks[0];
    if (flask && !flask.taken) walkRoute(run, flask);
    walkPartway(run, run.chamber.exit, 0.7);
    // Chalk on the corridor ahead, where the keeper will see it.
    const ahead = findRoute(run.chamber.maze, run.chamber.player.cell, run.chamber.exit);
    toggleChalk(run, ahead && ahead[3] ? ahead[3] : run.chamber.player.cell);
    run.chamber.player.invulnerable = 0;
    say(run, 'Key in hand. The hound has your scent.', 99);
    return run;
  }

  if (name === 'vault') {
    // The Drowned Vault, two seals earned, late and low on oil: a long
    // route through two coins and the key, chalk at the junctions,
    // hounds closing in. The oil gauge is low because the walk really
    // took that long.
    for (let chamber = 0; chamber < 2; chamber += 1) {
      walkRoute(run, run.chamber.keyCell);
      walkRoute(run, run.chamber.exit);
    }
    const coin = run.chamber.coins[0];
    if (coin) walkRoute(run, coin);
    walkPartway(run, run.chamber.keyCell, 0.55);
    toggleChalk(run, run.chamber.player.cell);
    walkRoute(run, run.chamber.keyCell);
    const farCoin = run.chamber.coins.find((c) => !c.taken);
    if (farCoin) walkRoute(run, farCoin);
    walkPartway(run, run.chamber.exit, 0.45);
    toggleChalk(run, run.chamber.player.cell);
    run.chamber.player.invulnerable = 0;
    say(run, 'Two mire hounds. Mind the lantern oil.', 99);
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
