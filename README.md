# Orchard Gate

[![make.fun bounty](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/kiroroai/best-maze-game-20261212-1200/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/kiroroai/best-maze-game-20261212-1200/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)

A hedge maze game in full daylight, entered in
[make.fun's best maze game bounty](https://make.fun/bounty/best-maze-game-20261212-1200).

Three orchards, each a bigger seeded maze and a different season: spring
green, honey yellow noon, then autumn orange. You are the keeper in the
red cap, basket on your arm. Find the brass key where the detour hurts
most, open the white EXIT gate, and gather apples along the way. The
daylight is your clock, every step is counted, and from the second
orchard a fox patrols the paths while wind gusts shove you off route.
Explored paths fill in on the orchard map as you walk. Sun jars buy
daylight, red ribbons mark the junctions you mean to revisit, and one
pair of hedge shears per orchard snips a single gap through a hedge
wall, a shortcut the fox can use too.

## Play

Serve the `game/` folder with any static file server and open `index.html`
in a desktop browser. No network requests, no build step.

- WASD or arrow keys: walk the paths
- Click a mapped path: walk there by the shortest route
- Right-click or C: tie or untie a red ribbon
- X: snip the hedge ahead (needs the shears)
- P: pause, M: sound, R: retry the orchard

## Layout

- `game/` the playable static game (`index.html` plus `src/` modules:
  config, random, maze, world, input, audio, render, shots, main)
- `screenshots/` real renders of the game, cover first
- `main.ts` the hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`
- `vendor/makefun-game.ts` the bounty kit library, unchanged

## License

MIT, see `LICENSE`.
