# Silt & Lantern

[![make.fun bounty](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/kiroroai/best-maze-game-20261212-1200/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/kiroroai/best-maze-game-20261212-1200/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)

A maze game about mapping a flooded cistern by lantern light, entered in
[make.fun's best maze game bounty](https://make.fun/bounty/best-maze-game-20261212-1200).

Three chambers, each a bigger seeded maze. Find the brass key, open the
sluice gate marked in amber, and keep the lantern fed: the oil is your
clock, every step is counted, and from the second chamber a mire hound
hunts the corridors, and sluice currents shove you along theirs. Explored
passages ink themselves onto the parchment
map panel as you wade. Tide coins raise your score, lamp-oil flasks buy
time, and chalk marks pin the junctions you mean to revisit.

## Play

Serve the `game/` folder with any static file server and open `index.html`
in a desktop browser. No network requests, no build step.

- WASD or arrow keys: wade
- Click a mapped corridor: walk there by the shortest route
- Right-click or C: drop or lift a chalk mark
- P: pause, M: sound, R: retry the chamber

## Layout

- `game/` the playable static game (`index.html` plus `src/` modules:
  config, random, maze, world, input, audio, render, shots, main)
- `screenshots/` real renders of the game, cover first
- `main.ts` the hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`
- `vendor/makefun-game.ts` the bounty kit library, unchanged

## License

MIT, see `LICENSE`.
