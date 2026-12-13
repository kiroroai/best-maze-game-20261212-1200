# Silt & Lantern

[![make.fun bounty](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/kiroroai/best-maze-game-20261212-1200/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/kiroroai/best-maze-game-20261212-1200/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)

A flooded cistern maze game by lantern light, entered in
[make.fun's best maze game bounty](https://make.fun/bounty/best-maze-game-20261212-1200).

Three chambers, each a bigger seeded maze and a deeper, colder dark:
the Shallows, the Sluice Rows, then the Drowned Vault. You are the
keeper, lantern in hand. Find the brass key where the detour hurts
most, open the EXIT gate under its red board and shaft of daylight,
and gather tide coins along the way. The lantern oil is your clock,
every step is counted, and from the second chamber a mire hound
patrols the corridors while sluice currents shove you off route.
Explored corridors fill in on the cartographer's map as you walk, with
your walked route inked in red across the parchment. Oil flasks buy
lantern light, chalk marks note the junctions you mean to revisit, and
one rusted sluice crank per chamber opens a single grate shortcut
through the stone, a gap the hound can use too. Each chamber cleared
earns its seal, a fresh-trail streak pays score for corridors never
walked before and breaks when you backtrack, and the sluice pressure
gauge shows the currents gathering strength: cross against the flow
while it is slack, ride it while it surges. The run ends with a graded
verdict, S to C, over your time, steps, coins, oil left and best trail.

## Play

Serve the `game/` folder with any static file server and open `index.html`
in a desktop browser. No network requests, no build step.

- WASD or arrow keys: wade the corridors
- Click a mapped corridor: walk there by the shortest route
- Right-click or C: chalk or wipe a mark
- X: turn the crank, open the grate ahead (needs the crank)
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
