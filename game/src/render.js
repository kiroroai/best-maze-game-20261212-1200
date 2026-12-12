// Drawing the flooded cistern, the lantern light, the parchment map that
// inks itself as you walk, and every panel. Canvas only, no image files:
// walls, water, the cartographer and the hound are all drawn shapes.
import { PALETTE as P, VIEW, CONTROLS_TEXT, RULES } from './config.js';
import { cellHash } from './random.js';
import { key } from './maze.js';
import { formatTime, finalGrade } from './world.js';

const TOP_BAR = 66;
const MAZE_BOX = { x: 22, y: 84, w: 862, h: 614 };
const PANEL = { x: 902, y: 84, w: 356, h: 614 };

export function mazeGeometry(run) {
  const { cols, rows } = run.chamber.maze;
  const cell = Math.min(MAZE_BOX.w / cols, MAZE_BOX.h / rows);
  return {
    cell,
    x: MAZE_BOX.x + (MAZE_BOX.w - cell * cols) / 2,
    y: MAZE_BOX.y + (MAZE_BOX.h - cell * rows) / 2,
    w: cell * cols,
    h: cell * rows,
  };
}

export function cellFromPoint(run, point) {
  const geo = mazeGeometry(run);
  const cx = Math.floor((point.x - geo.x) / geo.cell);
  const cy = Math.floor((point.y - geo.y) / geo.cell);
  if (cx < 0 || cy < 0 || cx >= run.chamber.maze.cols || cy >= run.chamber.maze.rows) return null;
  return { x: cx, y: cy };
}

export function buttonRects(run) {
  if (run.screen === 'title') return [{ id: 'start', x: 92, y: 532, w: 250, h: 56, label: 'Light the lantern' }];
  if (run.screen === 'paused') {
    return [
      { id: 'resume', x: 490, y: 392, w: 300, h: 54, label: 'Back to the water' },
      { id: 'restart', x: 490, y: 462, w: 300, h: 54, label: 'Start the run over' },
    ];
  }
  if (run.screen === 'failed') {
    return [
      { id: 'retry', x: 490, y: 420, w: 300, h: 54, label: 'Relight and retry chamber' },
      { id: 'restart', x: 490, y: 490, w: 300, h: 54, label: 'Start the run over' },
    ];
  }
  if (run.screen === 'won') return [{ id: 'restart', x: 490, y: 540, w: 300, h: 56, label: 'Map it again' }];
  return [
    { id: 'pause', x: 1158, y: 14, w: 44, h: 40, label: 'II' },
    { id: 'mute', x: 1212, y: 14, w: 44, h: 40, label: '♪' },
  ];
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, value, x, y, size, color, align = 'left', weight = '400', family = 'Georgia, serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

function drawWall(ctx, px, py, cell, cx, cy, dim) {
  ctx.fillStyle = P.stoneDark;
  ctx.fillRect(px, py, cell, cell);
  ctx.fillStyle = P.stone;
  ctx.fillRect(px + 1, py + cell * 0.22, cell - 2, cell * 0.76);
  ctx.fillStyle = P.stoneTop;
  ctx.fillRect(px + 1, py + 1, cell - 2, cell * 0.22);
  ctx.strokeStyle = P.stoneLine;
  ctx.lineWidth = 1;
  ctx.beginPath();
  const seamY = py + cell * (0.45 + cellHash(cx, cy, 3) * 0.25);
  ctx.moveTo(px + 2, seamY);
  ctx.lineTo(px + cell - 2, seamY);
  const seamX = px + cell * (0.3 + cellHash(cx, cy, 4) * 0.4);
  ctx.moveTo(seamX, py + cell * 0.24);
  ctx.lineTo(seamX, seamY);
  ctx.stroke();
  if (cellHash(cx, cy, 5) > 0.62) {
    ctx.fillStyle = P.moss;
    const mx = px + cell * (0.15 + cellHash(cx, cy, 6) * 0.6);
    const my = py + cell * (0.55 + cellHash(cx, cy, 7) * 0.3);
    ctx.beginPath();
    ctx.ellipse(mx, my, cell * 0.16, cell * 0.09, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  if (dim > 0) {
    ctx.fillStyle = `rgba(6,18,20,${dim})`;
    ctx.fillRect(px, py, cell, cell);
  }
}

function drawWater(ctx, px, py, cell, cx, cy, time, dim) {
  ctx.fillStyle = (cx + cy) % 2 ? P.water : P.waterLight;
  ctx.fillRect(px, py, cell, cell);
  ctx.strokeStyle = 'rgba(127,179,168,0.5)';
  ctx.lineWidth = 1.4;
  const ripple = cellHash(cx, cy, 8);
  if (ripple > 0.45) {
    const rx = px + cell * (0.25 + ripple * 0.5);
    const ry = py + cell * (0.3 + cellHash(cx, cy, 9) * 0.45);
    const wobble = Math.sin(time * 1.6 + ripple * 9) * cell * 0.03;
    ctx.beginPath();
    ctx.arc(rx, ry + wobble, cell * 0.14, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }
  if (cellHash(cx, cy, 10) > 0.86) {
    // A tuft of reeds where the wall meets the water.
    ctx.strokeStyle = P.moss;
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(px + cell * 0.5 + i * 4, py + cell * 0.92);
      ctx.quadraticCurveTo(px + cell * 0.5 + i * 7, py + cell * 0.55, px + cell * 0.5 + i * 10, py + cell * 0.34);
      ctx.stroke();
    }
  }
  if (dim > 0) {
    ctx.fillStyle = `rgba(6,18,20,${dim})`;
    ctx.fillRect(px, py, cell, cell);
  }
}

function drawKeyIcon(ctx, x, y, scale, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 3 * scale;
  ctx.beginPath();
  ctx.arc(x, y, 7 * scale, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 6 * scale, y + 4 * scale);
  ctx.lineTo(x + 17 * scale, y + 13 * scale);
  ctx.moveTo(x + 13 * scale, y + 9 * scale);
  ctx.lineTo(x + 17 * scale, y + 5 * scale);
  ctx.moveTo(x + 16 * scale, y + 12 * scale);
  ctx.lineTo(x + 20 * scale, y + 8 * scale);
  ctx.stroke();
}

function drawGate(ctx, px, py, cell, hasKey, time) {
  // Stairs up behind iron bars: the one amber-marked way out.
  ctx.fillStyle = '#2c4a4a';
  ctx.fillRect(px, py, cell, cell);
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = i % 2 ? P.stone : P.stoneTop;
    ctx.fillRect(px + cell * 0.14, py + cell * (0.72 - i * 0.2), cell * 0.72, cell * 0.16);
  }
  const glow = hasKey ? 0.55 + Math.sin(time * 3) * 0.2 : 0.22;
  ctx.fillStyle = `rgba(242,181,68,${glow})`;
  ctx.beginPath();
  ctx.ellipse(px + cell / 2, py + cell * 0.3, cell * 0.42, cell * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  // A shaft of daylight over the gate, so the way out reads at a glance
  // even across a dark chamber.
  const shaft = ctx.createLinearGradient(0, py - cell * 1.5, 0, py + cell);
  shaft.addColorStop(0, 'rgba(255,217,138,0)');
  shaft.addColorStop(1, `rgba(255,217,138,${hasKey ? 0.5 : 0.3})`);
  ctx.fillStyle = shaft;
  ctx.beginPath();
  ctx.moveTo(px + cell * 0.32, py - cell * 1.5);
  ctx.lineTo(px + cell * 0.68, py - cell * 1.5);
  ctx.lineTo(px + cell * 0.92, py + cell);
  ctx.lineTo(px + cell * 0.08, py + cell);
  ctx.closePath();
  ctx.fill();
  text(ctx, 'gate', px + cell / 2, py - cell * 0.28, Math.max(13, cell * 0.42), P.amberSoft, 'center', '700', 'Verdana, sans-serif');
  ctx.strokeStyle = '#22282a';
  ctx.lineWidth = Math.max(2, cell * 0.07);
  for (let i = 0; i < 4; i += 1) {
    const bx = px + cell * (0.2 + i * 0.2);
    ctx.beginPath();
    ctx.moveTo(bx, py + cell * 0.08);
    ctx.lineTo(bx, py + cell * 0.9);
    ctx.stroke();
  }
  ctx.strokeStyle = P.amber;
  ctx.lineWidth = Math.max(2, cell * 0.06);
  ctx.strokeRect(px + cell * 0.08, py + cell * 0.05, cell * 0.84, cell * 0.9);
  if (!hasKey) {
    ctx.fillStyle = P.brass;
    roundRect(ctx, px + cell * 0.38, py + cell * 0.42, cell * 0.24, cell * 0.2, 3);
    ctx.fill();
    ctx.strokeStyle = P.brass;
    ctx.lineWidth = Math.max(2, cell * 0.05);
    ctx.beginPath();
    ctx.arc(px + cell / 2, py + cell * 0.42, cell * 0.09, Math.PI, 0);
    ctx.stroke();
  }
}

function drawPickups(ctx, run, geo, time) {
  const { chamber } = run;
  const at = (cell) => ({ x: geo.x + (cell.x + 0.5) * geo.cell, y: geo.y + (cell.y + 0.5) * geo.cell });
  for (const coin of chamber.coins) {
    if (coin.taken || !chamber.explored.has(key(coin.x, coin.y))) continue;
    const p = at(coin);
    const bob = Math.sin(time * 2.4 + coin.x) * 1.6;
    ctx.fillStyle = P.shell;
    ctx.beginPath();
    ctx.arc(p.x, p.y + bob, geo.cell * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = P.brass;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y + bob, geo.cell * 0.12, 0.4, Math.PI * 1.7);
    ctx.stroke();
  }
  for (const flask of chamber.flasks) {
    if (flask.taken || !chamber.explored.has(key(flask.x, flask.y))) continue;
    const p = at(flask);
    ctx.fillStyle = P.flask;
    roundRect(ctx, p.x - geo.cell * 0.13, p.y - geo.cell * 0.08, geo.cell * 0.26, geo.cell * 0.34, 4);
    ctx.fill();
    ctx.fillStyle = P.parchmentDark;
    ctx.fillRect(p.x - geo.cell * 0.07, p.y - geo.cell * 0.22, geo.cell * 0.14, geo.cell * 0.14);
    ctx.fillStyle = P.amberSoft;
    ctx.fillRect(p.x - geo.cell * 0.09, p.y + geo.cell * 0.08, geo.cell * 0.18, geo.cell * 0.1);
  }
  if (!chamber.hasKey && chamber.explored.has(key(chamber.keyCell.x, chamber.keyCell.y))) {
    const p = at(chamber.keyCell);
    const pulse = 1 + Math.sin(time * 3.2) * 0.08;
    ctx.fillStyle = 'rgba(242,181,68,0.3)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, geo.cell * 0.42 * pulse, 0, Math.PI * 2);
    ctx.fill();
    drawKeyIcon(ctx, p.x - geo.cell * 0.18, p.y - geo.cell * 0.14, geo.cell / 34, P.amber);
  }
  ctx.strokeStyle = P.cream;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (const mark of chamber.chalk) {
    const p = at(mark);
    const s = geo.cell * 0.2;
    ctx.beginPath();
    ctx.moveTo(p.x - s, p.y - s);
    ctx.lineTo(p.x + s, p.y + s);
    ctx.moveTo(p.x + s, p.y - s);
    ctx.lineTo(p.x - s, p.y + s);
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
}

function drawPlayer(ctx, run, geo, time) {
  const player = run.chamber.player;
  if (player.invulnerable > 0 && Math.floor(time * 14) % 2 === 0 && run.screen === 'playing') return;
  const x = geo.x + player.x * geo.cell;
  const y = geo.y + player.y * geo.cell;
  const s = geo.cell * 1.22;
  const bob = player.moving ? Math.abs(Math.sin(player.phase)) * s * 0.06 : Math.sin(time * 2) * 1.2;
  // Splash rings at the boots.
  ctx.strokeStyle = 'rgba(168,216,200,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, y + s * 0.34, s * (0.3 + (player.moving ? Math.sin(player.phase) * 0.05 : 0)), s * 0.11, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Cloak.
  ctx.fillStyle = '#274e4a';
  ctx.beginPath();
  ctx.moveTo(x, y - s * 0.52 - bob);
  ctx.quadraticCurveTo(x + s * 0.34, y - s * 0.2 - bob, x + s * 0.3, y + s * 0.36);
  ctx.quadraticCurveTo(x, y + s * 0.46, x - s * 0.3, y + s * 0.36);
  ctx.quadraticCurveTo(x - s * 0.34, y - s * 0.2 - bob, x, y - s * 0.52 - bob);
  ctx.fill();
  ctx.strokeStyle = P.parchmentDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - s * 0.28, y + s * 0.3);
  ctx.quadraticCurveTo(x, y + s * 0.42, x + s * 0.28, y + s * 0.3);
  ctx.stroke();
  // Hood and face in shadow.
  ctx.fillStyle = '#1b3835';
  ctx.beginPath();
  ctx.arc(x, y - s * 0.34 - bob, s * 0.21, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c39a';
  ctx.beginPath();
  ctx.arc(x + player.facing * s * 0.04, y - s * 0.3 - bob, s * 0.12, 0, Math.PI * 2);
  ctx.fill();
  // The lantern, held toward the facing side: the amber accent.
  const lx = x + player.facing * s * 0.42;
  const ly = y - s * 0.02 - bob;
  ctx.strokeStyle = '#3a2c1c';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x + player.facing * s * 0.18, y - s * 0.12 - bob);
  ctx.lineTo(lx, ly - s * 0.16);
  ctx.stroke();
  ctx.fillStyle = '#3a2c1c';
  roundRect(ctx, lx - s * 0.11, ly - s * 0.16, s * 0.22, s * 0.3, 3);
  ctx.fill();
  ctx.fillStyle = P.amber;
  ctx.beginPath();
  ctx.arc(lx, ly, s * 0.075, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = P.amberSoft;
  ctx.beginPath();
  ctx.arc(lx, ly, s * 0.035, 0, Math.PI * 2);
  ctx.fill();
}

function drawHound(ctx, hound, geo) {
  const x = geo.x + hound.x * geo.cell;
  const y = geo.y + hound.y * geo.cell;
  const s = geo.cell * 1.18;
  const f = hound.facing;
  ctx.strokeStyle = 'rgba(168,216,200,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, y + s * 0.3, s * 0.42, s * 0.12, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#232a26';
  // Legs mid-stride.
  for (const [lx, swing] of [[-0.26, 1], [-0.12, -1], [0.18, -1], [0.3, 1]]) {
    ctx.fillRect(x + f * lx * s - 2, y + s * 0.08, 4.5, s * 0.26 + Math.sin(hound.phase) * swing * 3);
  }
  // Body, head, ears, tail.
  ctx.beginPath();
  ctx.ellipse(x, y - s * 0.02, s * 0.4, s * 0.21, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x + f * s * 0.44, y - s * 0.16, s * 0.2, s * 0.15, f * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + f * s * 0.34, y - s * 0.28);
  ctx.lineTo(x + f * s * 0.3, y - s * 0.48);
  ctx.lineTo(x + f * s * 0.46, y - s * 0.32);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#232a26';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - f * s * 0.38, y - s * 0.08);
  ctx.quadraticCurveTo(x - f * s * 0.58, y - s * 0.24, x - f * s * 0.52, y - s * 0.42);
  ctx.stroke();
  // Collar and eyes: the hound is findable in the dark.
  ctx.strokeStyle = P.danger;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + f * s * 0.3, y - s * 0.26);
  ctx.lineTo(x + f * s * 0.36, y + s * 0.02);
  ctx.stroke();
  ctx.fillStyle = P.amber;
  ctx.beginPath();
  ctx.arc(x + f * s * 0.5, y - s * 0.2, 2.6, 0, Math.PI * 2);
  ctx.fill();
}

function drawMaze(ctx, run, time, hoverCell) {
  const geo = mazeGeometry(run);
  const { chamber } = run;
  const { maze } = chamber;
  ctx.fillStyle = P.inkDeep;
  roundRect(ctx, MAZE_BOX.x - 6, MAZE_BOX.y - 6, MAZE_BOX.w + 12, MAZE_BOX.h + 12, 10);
  ctx.fill();
  ctx.strokeStyle = '#2a4a4c';
  ctx.lineWidth = 2;
  ctx.stroke();

  const player = chamber.player;
  for (let cy = 0; cy < maze.rows; cy += 1) {
    for (let cx = 0; cx < maze.cols; cx += 1) {
      const px = geo.x + cx * geo.cell;
      const py = geo.y + cy * geo.cell;
      const explored = chamber.explored.has(key(cx, cy));
      const dist = Math.hypot(cx + 0.5 - player.x, cy + 0.5 - player.y);
      let dim = 0.78;
      if (explored) dim = Math.min(0.34, Math.max(0, (dist - 1.6) * 0.11));
      if (maze.grid[cy][cx] === 1) drawWall(ctx, px, py, geo.cell, cx, cy, dim);
      else drawWater(ctx, px, py, geo.cell, cx, cy, time, dim);
    }
  }

  // Sluice currents: foam chevrons drifting the way the water shoves.
  ctx.strokeStyle = 'rgba(191,232,216,0.9)';
  ctx.lineWidth = Math.max(2, geo.cell * 0.07);
  ctx.lineCap = 'round';
  for (const current of chamber.currents) {
    if (!chamber.explored.has(key(current.x, current.y))) continue;
    const cx = geo.x + (current.x + 0.5) * geo.cell;
    const cy = geo.y + (current.y + 0.5) * geo.cell;
    const drift = ((time * 0.9 + current.x * 0.37) % 1 - 0.5) * geo.cell * 0.4;
    const tipX = cx + current.dir.x * (geo.cell * 0.22 + drift);
    const tipY = cy + current.dir.y * (geo.cell * 0.22 + drift);
    const back = geo.cell * 0.2;
    const side = geo.cell * 0.16;
    ctx.beginPath();
    ctx.moveTo(tipX - current.dir.x * back - current.dir.y * side, tipY - current.dir.y * back - current.dir.x * side);
    ctx.lineTo(tipX, tipY);
    ctx.lineTo(tipX - current.dir.x * back + current.dir.y * side, tipY - current.dir.y * back + current.dir.x * side);
    ctx.stroke();
  }
  ctx.lineCap = 'butt';

  const exitPx = geo.x + chamber.exit.x * geo.cell;
  const exitPy = geo.y + chamber.exit.y * geo.cell;
  if (chamber.explored.has(key(chamber.exit.x, chamber.exit.y))) {
    drawGate(ctx, exitPx, exitPy, geo.cell, chamber.hasKey, time);
  }

  // Click-route dotted line, so mouse walking reads as a chosen path.
  if (player.route.length) {
    ctx.fillStyle = 'rgba(246,236,212,0.85)';
    for (const cell of player.route) {
      ctx.beginPath();
      ctx.arc(geo.x + (cell.x + 0.5) * geo.cell, geo.y + (cell.y + 0.5) * geo.cell, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (hoverCell && chamber.explored.has(key(hoverCell.x, hoverCell.y))) {
    ctx.strokeStyle = 'rgba(246,236,212,0.75)';
    ctx.lineWidth = 2;
    ctx.strokeRect(geo.x + hoverCell.x * geo.cell + 2, geo.y + hoverCell.y * geo.cell + 2, geo.cell - 4, geo.cell - 4);
  }

  drawPickups(ctx, run, geo, time);
  for (const hound of chamber.hounds) {
    if (chamber.explored.has(key(Math.floor(hound.x), Math.floor(hound.y)))) drawHound(ctx, hound, geo);
  }

  // Lantern light: warm pool around the player, purpose is the light itself.
  const lx = geo.x + player.x * geo.cell;
  const ly = geo.y + player.y * geo.cell;
  const radius = geo.cell * (2.1 + chamber.oil / 55);
  const light = ctx.createRadialGradient(lx, ly, geo.cell * 0.3, lx, ly, radius);
  light.addColorStop(0, 'rgba(255,205,110,0.34)');
  light.addColorStop(0.6, 'rgba(242,181,68,0.13)');
  light.addColorStop(1, 'rgba(242,181,68,0)');
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.arc(lx, ly, radius, 0, Math.PI * 2);
  ctx.fill();

  drawPlayer(ctx, run, geo, time);
  return geo;
}

function drawMapPanel(ctx, run) {
  const { chamber } = run;
  const { maze } = chamber;
  ctx.fillStyle = P.parchment;
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 10);
  ctx.fill();
  ctx.strokeStyle = P.parchmentDark;
  ctx.lineWidth = 3;
  ctx.stroke();
  // Parchment stains, from the cell hash so they never move.
  for (let i = 0; i < 7; i += 1) {
    ctx.fillStyle = 'rgba(180,145,90,0.16)';
    ctx.beginPath();
    ctx.ellipse(
      PANEL.x + 40 + cellHash(i, 3, 21) * (PANEL.w - 80),
      PANEL.y + 40 + cellHash(i, 7, 22) * (PANEL.h - 80),
      26 + cellHash(i, 5, 23) * 40, 16 + cellHash(i, 9, 24) * 26,
      cellHash(i, 1, 25) * 3, 0, Math.PI * 2,
    );
    ctx.fill();
  }

  text(ctx, "Cartographer's map", PANEL.x + 24, PANEL.y + 32, 24, P.parchmentInk, 'left', '700');
  const mapped = Math.round((chamber.explored.size / (maze.cols * maze.rows)) * 100);
  text(ctx, `${mapped}% inked`, PANEL.x + 24, PANEL.y + 60, 16, '#8a5a14', 'left', '700', 'Verdana, sans-serif');

  const mapBox = { x: PANEL.x + 24, y: PANEL.y + 78, w: PANEL.w - 48, h: 258 };
  const cell = Math.min(mapBox.w / maze.cols, mapBox.h / maze.rows);
  const ox = mapBox.x + (mapBox.w - cell * maze.cols) / 2;
  const oy = mapBox.y + (mapBox.h - cell * maze.rows) / 2;
  ctx.fillStyle = 'rgba(203,179,126,0.45)';
  ctx.fillRect(ox - 5, oy - 5, cell * maze.cols + 10, cell * maze.rows + 10);
  for (let cy = 0; cy < maze.rows; cy += 1) {
    for (let cx = 0; cx < maze.cols; cx += 1) {
      if (!chamber.explored.has(key(cx, cy))) continue;
      ctx.fillStyle = maze.grid[cy][cx] === 1 ? '#7a5c38' : '#d9c491';
      ctx.fillRect(ox + cx * cell, oy + cy * cell, Math.ceil(cell), Math.ceil(cell));
    }
  }
  // The gate is always marked: the way out is worth finding, not guessing.
  const ex = ox + (chamber.exit.x + 0.5) * cell;
  const ey = oy + (chamber.exit.y + 0.5) * cell;
  ctx.fillStyle = P.amber;
  ctx.beginPath();
  ctx.arc(ex, ey, Math.max(7, cell * 0.62), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = P.parchmentInk;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'gate', ex, ey + Math.max(16, cell), 15, P.parchmentInk, 'center', '700', 'Verdana, sans-serif');
  if (!chamber.hasKey && chamber.explored.has(key(chamber.keyCell.x, chamber.keyCell.y))) {
    drawKeyIcon(ctx, ox + chamber.keyCell.x * cell, oy + chamber.keyCell.y * cell, 0.72, '#8a5a14');
  }
  ctx.strokeStyle = '#8a5a14';
  ctx.lineWidth = 2;
  for (const mark of chamber.chalk) {
    const mx = ox + (mark.x + 0.5) * cell;
    const my = oy + (mark.y + 0.5) * cell;
    ctx.beginPath();
    ctx.moveTo(mx - 4, my - 4);
    ctx.lineTo(mx + 4, my + 4);
    ctx.moveTo(mx + 4, my - 4);
    ctx.lineTo(mx - 4, my + 4);
    ctx.stroke();
  }
  const px = ox + chamber.player.x * cell;
  const py = oy + chamber.player.y * cell;
  ctx.fillStyle = '#274e4a';
  ctx.beginPath();
  ctx.arc(px, py, Math.max(5, cell * 0.42), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = P.cream;
  ctx.lineWidth = 2;
  ctx.stroke();

  let y = PANEL.y + 356;
  const objective = chamber.hasKey
    ? 'Key in hand. Reach the sluice gate.'
    : 'Find the brass key, then the gate.';
  text(ctx, 'Objective', PANEL.x + 24, y, 17, P.parchmentInk, 'left', '700', 'Verdana, sans-serif');
  text(ctx, objective, PANEL.x + 24, y + 26, 19, P.parchmentInk, 'left', '400');
  y += 56;
  const legend = [
    ['amber gate', P.amber],
    ['brass key', P.brass],
    ['tide coin +50', P.shell],
    ['lamp oil flask', P.flask],
    ['mire hound: costs oil', '#232a26'],
    ['sluice current pushes you', '#bfe8d8'],
  ];
  for (const [label, color] of legend) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(PANEL.x + 34, y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(74,58,34,0.6)';
    ctx.lineWidth = 1;
    ctx.stroke();
    text(ctx, label, PANEL.x + 54, y, 16.5, P.parchmentInk, 'left', '400', 'Verdana, sans-serif');
    y += 20;
  }
  y += 2;
  for (const line of CONTROLS_TEXT) {
    text(ctx, line, PANEL.x + 24, y, 15, 'rgba(74,58,34,0.85)', 'left', '400', 'Verdana, sans-serif');
    y += 19;
  }
}

function drawTopBar(ctx, run, muted) {
  ctx.fillStyle = P.inkDeep;
  ctx.fillRect(0, 0, VIEW.width, TOP_BAR);
  ctx.fillStyle = '#2a4a4c';
  ctx.fillRect(0, TOP_BAR - 2, VIEW.width, 2);
  text(ctx, 'Silt & Lantern', 24, 33, 27, P.cream, 'left', '700');
  text(ctx, run.chamber.spec.name, 252, 33, 19, P.muted, 'left', '400');

  const stat = (label, value, x) => {
    text(ctx, label, x, 20, 13, P.muted, 'left', '700', 'Verdana, sans-serif');
    text(ctx, value, x, 45, 25, P.cream, 'left', '700', 'Verdana, sans-serif');
  };
  stat('Time', formatTime(run.time), 560);
  stat('Steps', String(run.steps), 660);
  stat('Score', String(run.score), 752);
  stat('Coins', `${run.coinsTaken}`, 862);

  // Lantern oil: the run's real clock.
  text(ctx, 'Lantern oil', 936, 20, 13, P.muted, 'left', '700', 'Verdana, sans-serif');
  ctx.fillStyle = '#22383a';
  roundRect(ctx, 936, 32, 150, 18, 5);
  ctx.fill();
  const oil = run.chamber.oil / RULES.oilMax;
  ctx.fillStyle = oil < 0.25 ? P.danger : P.amber;
  if (oil > 0.01) {
    roundRect(ctx, 938, 34, 146 * oil, 14, 4);
    ctx.fill();
  }
  drawKeyIcon(ctx, 1108, 26, 0.95, run.chamber.hasKey ? P.amber : 'rgba(168,184,174,0.4)');

  for (const button of buttonRects(run)) {
    if (button.id !== 'pause' && button.id !== 'mute') continue;
    ctx.fillStyle = '#1a3336';
    roundRect(ctx, button.x, button.y, button.w, button.h, 7);
    ctx.fill();
    ctx.strokeStyle = '#35595b';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    const label = button.id === 'mute' && muted ? '×' : button.label;
    text(ctx, label, button.x + button.w / 2, button.y + button.h / 2 + 1, 19, P.cream, 'center', '700', 'Verdana, sans-serif');
  }
}

function drawToast(ctx, run) {
  if (!run.toast || run.toastTime <= 0 || run.screen !== 'playing') return;
  ctx.font = '400 20px Georgia, serif';
  const w = ctx.measureText(run.toast).width + 44;
  const x = (VIEW.width - w) / 2;
  const y = VIEW.height - 52;
  ctx.fillStyle = 'rgba(8,22,25,0.88)';
  roundRect(ctx, x, y, w, 40, 8);
  ctx.fill();
  ctx.strokeStyle = P.amber;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, run.toast, VIEW.width / 2, y + 21, 20, P.cream, 'center');
}

function drawButton(ctx, button) {
  ctx.fillStyle = P.amber;
  roundRect(ctx, button.x, button.y, button.w, button.h, 9);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  roundRect(ctx, button.x, button.y + button.h - 8, button.w, 8, 4);
  ctx.fill();
  text(ctx, button.label, button.x + button.w / 2, button.y + button.h / 2, 21, '#2c1e08', 'center', '700', 'Verdana, sans-serif');
}

function drawOverlay(ctx, run) {
  if (run.screen === 'playing') return;
  ctx.fillStyle = 'rgba(5,14,16,0.72)';
  ctx.fillRect(0, TOP_BAR, VIEW.width, VIEW.height - TOP_BAR);

  if (run.screen === 'title') {
    text(ctx, 'Silt & Lantern', 92, 196, 76, P.cream, 'left', '700');
    text(ctx, 'Map the flooded cistern by lantern light.', 96, 258, 27, P.amberSoft, 'left', '400');
    const lines = [
      'Three chambers, each a bigger maze. Find the brass key,',
      'open the sluice gate, and keep the lantern fed: the oil',
      'is your clock, every step is counted, and from the second',
      'chamber a mire hound hunts the corridors you mapped.',
    ];
    lines.forEach((line, i) => text(ctx, line, 96, 312 + i * 32, 21, P.cream, 'left', '400'));
    CONTROLS_TEXT.forEach((line, i) => {
      text(ctx, line, 96, 440 + i * 24, 17, P.muted, 'left', '400', 'Verdana, sans-serif');
    });
    for (const button of buttonRects(run)) drawButton(ctx, button);
    return;
  }

  const panel = { x: 400, y: 168, w: 480, h: 430 };
  ctx.fillStyle = P.parchment;
  roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 14);
  ctx.fill();
  ctx.strokeStyle = P.parchmentDark;
  ctx.lineWidth = 4;
  ctx.stroke();
  const cx = panel.x + panel.w / 2;

  if (run.screen === 'paused') {
    text(ctx, 'Paused', cx, panel.y + 78, 46, P.parchmentInk, 'center', '700');
    text(ctx, 'The water waits. So does the hound.', cx, panel.y + 132, 20, P.parchmentInk, 'center');
  } else if (run.screen === 'failed') {
    text(ctx, 'The lantern drowned', cx, panel.y + 72, 42, P.parchmentInk, 'center', '700');
    text(ctx, 'Out of oil in the dark, map half-inked.', cx, panel.y + 124, 20, P.parchmentInk, 'center');
    text(ctx, `Time ${formatTime(run.time)}   Steps ${run.steps}   Score ${run.score}`, cx, panel.y + 176, 21, P.parchmentInk, 'center', '700', 'Verdana, sans-serif');
  } else if (run.screen === 'won') {
    text(ctx, 'Out into daylight', cx, panel.y + 64, 46, P.parchmentInk, 'center', '700');
    text(ctx, finalGrade(run), cx, panel.y + 116, 24, '#8a5a14', 'center', '700');
    const rows = [
      ['Time', formatTime(run.time)],
      ['Steps', String(run.steps)],
      ['Tide coins', String(run.coinsTaken)],
      ['Score', String(run.score)],
    ];
    rows.forEach(([label, value], i) => {
      const y = panel.y + 178 + i * 44;
      text(ctx, label, panel.x + 90, y, 21, P.parchmentInk, 'left', '400', 'Verdana, sans-serif');
      text(ctx, value, panel.x + panel.w - 90, y, 24, P.parchmentInk, 'right', '700', 'Verdana, sans-serif');
    });
  }
  for (const button of buttonRects(run)) drawButton(ctx, button);
}

export function drawGame(ctx, run, time, hoverCell, muted) {
  ctx.fillStyle = P.ink;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawMaze(ctx, run, time, hoverCell);
  drawMapPanel(ctx, run);
  drawTopBar(ctx, run, muted);
  drawToast(ctx, run);
  drawOverlay(ctx, run);
}
