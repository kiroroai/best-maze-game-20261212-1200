// Maze generation and route finding. A chamber is a grid of wall (1) and
// corridor (0) cells carved by a recursive backtracker, then braided a
// little so a wrong turn can loop back instead of always dead-ending.
import { makeRng } from './random.js';

export const DIRS = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];

export function key(x, y) {
  return `${x},${y}`;
}

export function generateMaze(cols, rows, seed, braid) {
  const rng = makeRng(seed);
  const grid = Array.from({ length: rows }, () => Array(cols).fill(1));
  const stack = [{ x: 1, y: 1 }];
  grid[1][1] = 0;
  while (stack.length) {
    const cell = stack[stack.length - 1];
    const options = DIRS
      .map((d) => ({ x: cell.x + d.x * 2, y: cell.y + d.y * 2, dx: d.x, dy: d.y }))
      .filter((c) => c.x > 0 && c.y > 0 && c.x < cols - 1 && c.y < rows - 1 && grid[c.y][c.x] === 1);
    if (!options.length) {
      stack.pop();
      continue;
    }
    const next = rng.pick(options);
    grid[cell.y + next.dy][cell.x + next.dx] = 0;
    grid[next.y][next.x] = 0;
    stack.push({ x: next.x, y: next.y });
  }
  // Braiding: knock through a few walls between two corridors so the hound
  // and the player both get alternate routes, not one forced line.
  for (let y = 1; y < rows - 1; y += 1) {
    for (let x = 1; x < cols - 1; x += 1) {
      if (grid[y][x] !== 1) continue;
      const horizontal = grid[y][x - 1] === 0 && grid[y][x + 1] === 0;
      const vertical = grid[y - 1][x] === 0 && grid[y + 1][x] === 0;
      if ((horizontal || vertical) && rng.next() < braid) grid[y][x] = 0;
    }
  }
  return { grid, cols, rows, rng };
}

export function isOpen(maze, x, y) {
  return x >= 0 && y >= 0 && x < maze.cols && y < maze.rows && maze.grid[y][x] === 0;
}

// Breadth-first distances from one corridor cell to every reachable cell.
export function distancesFrom(maze, start) {
  const dist = new Map([[key(start.x, start.y), 0]]);
  const queue = [start];
  for (let head = 0; head < queue.length; head += 1) {
    const cell = queue[head];
    const d = dist.get(key(cell.x, cell.y));
    for (const dir of DIRS) {
      const nx = cell.x + dir.x;
      const ny = cell.y + dir.y;
      if (isOpen(maze, nx, ny) && !dist.has(key(nx, ny))) {
        dist.set(key(nx, ny), d + 1);
        queue.push({ x: nx, y: ny });
      }
    }
  }
  return dist;
}

// Shortest corridor route between two cells, as a list of cells to walk.
export function findRoute(maze, from, to) {
  if (!isOpen(maze, to.x, to.y)) return null;
  const parent = new Map([[key(from.x, from.y), null]]);
  const queue = [from];
  for (let head = 0; head < queue.length; head += 1) {
    const cell = queue[head];
    if (cell.x === to.x && cell.y === to.y) break;
    for (const dir of DIRS) {
      const nx = cell.x + dir.x;
      const ny = cell.y + dir.y;
      if (isOpen(maze, nx, ny) && !parent.has(key(nx, ny))) {
        parent.set(key(nx, ny), cell);
        queue.push({ x: nx, y: ny });
      }
    }
  }
  if (!parent.has(key(to.x, to.y))) return null;
  const route = [];
  let cell = to;
  while (cell) {
    route.push(cell);
    cell = parent.get(key(cell.x, cell.y));
  }
  return route.reverse();
}

export function openCells(maze) {
  const cells = [];
  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      if (maze.grid[y][x] === 0) cells.push({ x, y });
    }
  }
  return cells;
}

export function deadEnds(maze) {
  return openCells(maze).filter((cell) => {
    const exits = DIRS.filter((d) => isOpen(maze, cell.x + d.x, cell.y + d.y)).length;
    return exits === 1;
  });
}

export function farthestCell(dist) {
  let best = null;
  let bestDist = -1;
  for (const [k, d] of dist) {
    if (d > bestDist) {
      bestDist = d;
      const [x, y] = k.split(',').map(Number);
      best = { x, y };
    }
  }
  return { cell: best, dist: bestDist };
}
