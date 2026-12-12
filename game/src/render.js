// Drawing the orchard: hedge walls with fruit, cream sand paths, the
// keeper in the red cap, orange foxes, the white EXIT gate, and the map
// panel that fills in as paths are walked. Canvas only, no image files.
// Unexplored hedge sits under pale morning mist, never darkness, so the
// whole maze reads at a glance and explored paths stand out saturated.
import { PALETTE as P, SEASONS, VIEW, CONTROLS_TEXT, RULES } from './config.js';
import { cellHash } from './random.js';
import { key } from './maze.js';
import { formatTime, finalGrade } from './world.js';

const TOP_BAR = 66;
const MAZE_BOX = { x: 18, y: 80, w: 880, h: 622 };
const PANEL = { x: 912, y: 80, w: 350, h: 622 };
const FONT_DISPLAY = 'Georgia, "Times New Roman", serif';
const FONT_BODY = 'Verdana, Geneva, sans-serif';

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
  if (run.screen === 'title') return [{ id: 'start', x: 92, y: 532, w: 270, h: 58, label: 'Into the orchard' }];
  if (run.screen === 'paused') {
    return [
      { id: 'resume', x: 490, y: 392, w: 300, h: 54, label: 'Back to the paths' },
      { id: 'restart', x: 490, y: 462, w: 300, h: 54, label: 'Start the run over' },
    ];
  }
  if (run.screen === 'failed') {
    return [
      { id: 'retry', x: 490, y: 420, w: 300, h: 54, label: 'Retry this orchard' },
      { id: 'restart', x: 490, y: 490, w: 300, h: 54, label: 'Start the run over' },
    ];
  }
  if (run.screen === 'won') return [{ id: 'restart', x: 490, y: 540, w: 300, h: 56, label: 'Walk it again' }];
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

function text(ctx, value, x, y, size, color, align = 'left', weight = '400', family = FONT_DISPLAY) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

function seasonOf(run) {
  return SEASONS[run.chamberIndex];
}

function drawHedge(ctx, px, py, cell, cx, cy, season) {
  ctx.fillStyle = season.hedgeDeep;
  ctx.fillRect(px, py, cell, cell);
  // Leafy blobs: three overlapping crowns per cell, placed by cell hash
  // so the hedge never shimmers between frames.
  const blobs = [
    [0.3, 0.34, 0.31], [0.68, 0.3, 0.28], [0.5, 0.66, 0.34], [0.22, 0.72, 0.24], [0.8, 0.7, 0.25],
  ];
  blobs.forEach(([bx, by, br], i) => {
    const jx = (cellHash(cx, cy, 30 + i) - 0.5) * cell * 0.14;
    const jy = (cellHash(cx, cy, 40 + i) - 0.5) * cell * 0.14;
    ctx.fillStyle = i % 2 ? season.hedge : season.hedgeLight;
    ctx.beginPath();
    ctx.arc(px + bx * cell + jx, py + by * cell + jy, br * cell, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.strokeStyle = season.hedgeDeep;
  ctx.lineWidth = Math.max(1.4, cell * 0.045);
  ctx.beginPath();
  ctx.arc(px + cell * 0.5, py + cell * 0.52, cell * 0.42, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  // Dark leaf speckles so crowns read as foliage, not billiard balls.
  ctx.fillStyle = season.hedgeDeep;
  for (let i = 0; i < 4; i += 1) {
    const lx = px + cell * (0.14 + cellHash(cx, cy, 70 + i) * 0.72);
    const ly = py + cell * (0.14 + cellHash(cx, cy, 74 + i) * 0.72);
    ctx.beginPath();
    ctx.ellipse(lx, ly, cell * 0.07, cell * 0.04, cellHash(cx, cy, 78 + i) * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Fruit in the hedge: red apples, lemons or persimmons by season.
  if (cellHash(cx, cy, 51) > 0.55) {
    const fx = px + cell * (0.22 + cellHash(cx, cy, 52) * 0.56);
    const fy = py + cell * (0.24 + cellHash(cx, cy, 53) * 0.5);
    ctx.fillStyle = season.fruit;
    ctx.beginPath();
    ctx.arc(fx, fy, Math.max(2.6, cell * 0.1), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.arc(fx - cell * 0.03, fy - cell * 0.035, Math.max(1, cell * 0.032), 0, Math.PI * 2);
    ctx.fill();
  }
  if (cellHash(cx, cy, 54) > 0.78) {
    ctx.fillStyle = season.flower;
    const fx = px + cell * (0.2 + cellHash(cx, cy, 55) * 0.6);
    const fy = py + cell * (0.2 + cellHash(cx, cy, 56) * 0.6);
    for (let p = 0; p < 5; p += 1) {
      const a = (p / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(fx + Math.cos(a) * cell * 0.07, fy + Math.sin(a) * cell * 0.07, cell * 0.055, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = P.sun;
    ctx.beginPath();
    ctx.arc(fx, fy, cell * 0.045, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPath(ctx, px, py, cell, cx, cy, season) {
  ctx.fillStyle = (cx + cy) % 2 ? season.path : season.pathAlt;
  ctx.fillRect(px, py, cell, cell);
  // Sand speckles and the odd flat stepping stone.
  ctx.fillStyle = 'rgba(160,120,60,0.35)';
  for (let i = 0; i < 3; i += 1) {
    const sx = px + cell * (0.15 + cellHash(cx, cy, 60 + i) * 0.7);
    const sy = py + cell * (0.15 + cellHash(cx, cy, 64 + i) * 0.7);
    ctx.beginPath();
    ctx.arc(sx, sy, Math.max(1, cell * 0.028), 0, Math.PI * 2);
    ctx.fill();
  }
  if (cellHash(cx, cy, 68) > 0.82) {
    ctx.fillStyle = 'rgba(190,170,140,0.8)';
    ctx.beginPath();
    ctx.ellipse(px + cell * 0.5, py + cell * 0.55, cell * 0.24, cell * 0.15, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,95,60,0.55)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  if (cellHash(cx, cy, 69) > 0.86) {
    // Grass tuft where path meets hedge.
    ctx.strokeStyle = season.hedge;
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(px + cell * 0.5 + i * 4, py + cell * 0.94);
      ctx.quadraticCurveTo(px + cell * 0.5 + i * 7, py + cell * 0.62, px + cell * 0.5 + i * 10, py + cell * 0.44);
      ctx.stroke();
    }
  }
}

function drawKeyIcon(ctx, x, y, scale, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 4.2 * scale;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x, y, 8 * scale, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 7 * scale, y + 5 * scale);
  ctx.lineTo(x + 20 * scale, y + 16 * scale);
  ctx.moveTo(x + 15 * scale, y + 11 * scale);
  ctx.lineTo(x + 20 * scale, y + 6 * scale);
  ctx.moveTo(x + 19 * scale, y + 15 * scale);
  ctx.lineTo(x + 24 * scale, y + 10 * scale);
  ctx.stroke();
  ctx.lineCap = 'butt';
}

function drawAppleIcon(ctx, x, y, r) {
  ctx.fillStyle = P.red;
  ctx.beginPath();
  ctx.arc(x - r * 0.42, y + r * 0.18, r * 0.72, 0, Math.PI * 2);
  ctx.arc(x + r * 0.42, y + r * 0.18, r * 0.72, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = P.redDark;
  ctx.lineWidth = Math.max(1.4, r * 0.16);
  ctx.beginPath();
  ctx.arc(x, y + r * 0.22, r * 0.95, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = Math.max(1.6, r * 0.2);
  ctx.beginPath();
  ctx.moveTo(x, y - r * 0.35);
  ctx.quadraticCurveTo(x + r * 0.15, y - r * 0.8, x + r * 0.4, y - r * 0.95);
  ctx.stroke();
  ctx.fillStyle = '#2e7d32';
  ctx.beginPath();
  ctx.ellipse(x + r * 0.55, y - r * 0.72, r * 0.5, r * 0.24, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.beginPath();
  ctx.arc(x - r * 0.45, y - r * 0.05, r * 0.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawSunJarIcon(ctx, x, y, s) {
  ctx.fillStyle = 'rgba(191,227,242,0.85)';
  roundRect(ctx, x - s * 0.34, y - s * 0.3, s * 0.68, s * 0.78, s * 0.14);
  ctx.fill();
  ctx.strokeStyle = '#5b7d8c';
  ctx.lineWidth = Math.max(1.6, s * 0.07);
  ctx.stroke();
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(x - s * 0.26, y - s * 0.46, s * 0.52, s * 0.18);
  // The bottled sun inside.
  ctx.fillStyle = P.sun;
  ctx.beginPath();
  ctx.arc(x, y + s * 0.1, s * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e07b00';
  ctx.lineWidth = Math.max(1.6, s * 0.08);
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * s * 0.3, y + s * 0.1 + Math.sin(a) * s * 0.3);
    ctx.lineTo(x + Math.cos(a) * s * 0.42, y + s * 0.1 + Math.sin(a) * s * 0.42);
    ctx.stroke();
  }
}

function drawShearsIcon(ctx, x, y, s) {
  ctx.strokeStyle = '#3c4a52';
  ctx.lineWidth = Math.max(2, s * 0.11);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - s * 0.42, y - s * 0.5);
  ctx.lineTo(x + s * 0.34, y + s * 0.28);
  ctx.moveTo(x + s * 0.42, y - s * 0.5);
  ctx.lineTo(x - s * 0.34, y + s * 0.28);
  ctx.stroke();
  ctx.strokeStyle = P.red;
  ctx.lineWidth = Math.max(2.2, s * 0.13);
  ctx.beginPath();
  ctx.arc(x - s * 0.42, y + s * 0.44, s * 0.2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + s * 0.42, y + s * 0.44, s * 0.2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineCap = 'butt';
}

function drawRibbonIcon(ctx, x, y, s) {
  ctx.fillStyle = P.red;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - s * 0.62, y - s * 0.42);
  ctx.lineTo(x - s * 0.62, y + s * 0.42);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + s * 0.62, y - s * 0.42);
  ctx.lineTo(x + s * 0.62, y + s * 0.42);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = P.redDark;
  ctx.beginPath();
  ctx.arc(x, y, s * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = P.red;
  ctx.lineWidth = Math.max(2, s * 0.14);
  ctx.beginPath();
  ctx.moveTo(x - s * 0.1, y + s * 0.18);
  ctx.lineTo(x - s * 0.34, y + s * 0.72);
  ctx.moveTo(x + s * 0.1, y + s * 0.18);
  ctx.lineTo(x + s * 0.34, y + s * 0.72);
  ctx.stroke();
}

function drawGate(ctx, px, py, cell, hasKey, time) {
  const cx = px + cell / 2;
  // Sun disc behind the arch: the exit is the brightest thing in frame.
  const pulse = hasKey ? 1 + Math.sin(time * 3) * 0.05 : 1;
  ctx.fillStyle = P.sun;
  ctx.beginPath();
  ctx.arc(cx, py + cell * 0.34, cell * 0.46 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e07b00';
  ctx.lineWidth = Math.max(2, cell * 0.06);
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2 + 0.3;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * cell * 0.52, py + cell * 0.34 + Math.sin(a) * cell * 0.52);
    ctx.lineTo(cx + Math.cos(a) * cell * 0.68, py + cell * 0.34 + Math.sin(a) * cell * 0.68);
    ctx.stroke();
  }
  // White picket gate with an arch, taller than the hedge around it.
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = Math.max(1.6, cell * 0.045);
  for (const side of [-1, 1]) {
    const postX = cx + side * cell * 0.42 - cell * 0.09;
    roundRect(ctx, postX, py - cell * 0.34, cell * 0.18, cell * 1.3, cell * 0.05);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + side * cell * 0.42, py - cell * 0.4, cell * 0.13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(cx, py - cell * 0.1, cell * 0.42, Math.PI, 0);
  ctx.lineWidth = Math.max(3, cell * 0.11);
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  ctx.lineWidth = Math.max(1.4, cell * 0.04);
  ctx.strokeStyle = P.ink;
  ctx.beginPath();
  ctx.arc(cx, py - cell * 0.1, cell * 0.48, Math.PI, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, py - cell * 0.1, cell * 0.36, Math.PI, 0);
  ctx.stroke();
  // Picket slats, swung open once the key turns.
  const open = hasKey ? 0.55 : 0;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = Math.max(1.2, cell * 0.035);
  for (let i = 0; i < 4; i += 1) {
    const sx = px + cell * (0.2 + i * 0.17) + open * cell * 0.1 * i;
    roundRect(ctx, sx, py + cell * 0.3, cell * 0.1, cell * 0.62, cell * 0.03);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(px + cell * 0.16, py + cell * 0.46, cell * 0.68, cell * 0.09);
  ctx.strokeRect(px + cell * 0.16, py + cell * 0.46, cell * 0.68, cell * 0.09);
  if (!hasKey) {
    ctx.fillStyle = P.brassLight;
    roundRect(ctx, cx - cell * 0.13, py + cell * 0.56, cell * 0.26, cell * 0.22, 3);
    ctx.fill();
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = Math.max(1.6, cell * 0.045);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, py + cell * 0.56, cell * 0.1, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = P.ink;
    ctx.beginPath();
    ctx.arc(cx, py + cell * 0.66, cell * 0.045, 0, Math.PI * 2);
    ctx.fill();
  }
  // EXIT board above the arch, readable from across the contact sheet.
  const boardW = cell * 1.5;
  const boardH = Math.max(20, cell * 0.52);
  const boardY = py - cell * 1.02;
  ctx.fillStyle = P.red;
  roundRect(ctx, cx - boardW / 2, boardY, boardW, boardH, 5);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  text(ctx, 'EXIT', cx, boardY + boardH / 2 + 1, boardH * 0.72, '#ffffff', 'center', '700', FONT_BODY);
}

function drawPickups(ctx, run, geo, time) {
  const { chamber } = run;
  const at = (cell) => ({ x: geo.x + (cell.x + 0.5) * geo.cell, y: geo.y + (cell.y + 0.5) * geo.cell });
  for (const apple of chamber.apples) {
    if (apple.taken || !chamber.explored.has(key(apple.x, apple.y))) continue;
    const p = at(apple);
    const bob = Math.sin(time * 2.4 + apple.x) * 1.6;
    drawAppleIcon(ctx, p.x, p.y + bob, geo.cell * 0.3);
  }
  for (const jar of chamber.sunJars) {
    if (jar.taken || !chamber.explored.has(key(jar.x, jar.y))) continue;
    const p = at(jar);
    ctx.fillStyle = 'rgba(255,183,3,0.28)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, geo.cell * 0.44, 0, Math.PI * 2);
    ctx.fill();
    drawSunJarIcon(ctx, p.x, p.y, geo.cell * 0.72);
  }
  const shears = chamber.shearsCell;
  if (shears && !shears.taken && chamber.explored.has(key(shears.x, shears.y))) {
    const p = at(shears);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, geo.cell * 0.46, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = P.red;
    ctx.lineWidth = 2.4;
    ctx.stroke();
    drawShearsIcon(ctx, p.x, p.y - geo.cell * 0.04, geo.cell * 0.62);
  }
  // The brass key glints over the hedge from anywhere: worth finding,
  // and the detour to reach it is the game.
  if (!chamber.hasKey) {
    const p = at(chamber.keyCell);
    const pulse = 1 + Math.sin(time * 3.2) * 0.08;
    ctx.fillStyle = 'rgba(255,246,221,0.92)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, geo.cell * 0.5 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = P.brass;
    ctx.lineWidth = 3;
    ctx.stroke();
    drawKeyIcon(ctx, p.x - geo.cell * 0.24, p.y - geo.cell * 0.2, geo.cell / 30, '#9a6508');
  }
  for (const mark of chamber.ribbons) {
    const p = at(mark);
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y + geo.cell * 0.42);
    ctx.lineTo(p.x, p.y - geo.cell * 0.3);
    ctx.stroke();
    drawRibbonIcon(ctx, p.x, p.y - geo.cell * 0.34, geo.cell * 0.42);
  }
}

function drawPlayer(ctx, run, geo, time) {
  const player = run.chamber.player;
  if (player.invulnerable > 0 && Math.floor(time * 14) % 2 === 0 && run.screen === 'playing') return;
  const x = geo.x + player.x * geo.cell;
  const y = geo.y + player.y * geo.cell;
  const s = geo.cell * 1.55;
  const f = player.facing;
  const bob = player.moving ? Math.abs(Math.sin(player.phase)) * s * 0.05 : Math.sin(time * 2) * 1.2;
  const swing = player.moving ? Math.sin(player.phase) * s * 0.09 : 0;
  // Ground shadow.
  ctx.fillStyle = 'rgba(23,61,32,0.28)';
  ctx.beginPath();
  ctx.ellipse(x, y + s * 0.42, s * 0.34, s * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();
  // Boots and legs, mid-stride.
  ctx.fillStyle = '#31517d';
  ctx.fillRect(x - s * 0.17 + swing, y + s * 0.16, s * 0.14, s * 0.24);
  ctx.fillRect(x + s * 0.04 - swing, y + s * 0.16, s * 0.14, s * 0.24);
  ctx.fillStyle = '#5b3a1e';
  roundRect(ctx, x - s * 0.2 + swing, y + s * 0.37, s * 0.2, s * 0.09, 3);
  ctx.fill();
  roundRect(ctx, x + s * 0.01 - swing, y + s * 0.37, s * 0.2, s * 0.09, 3);
  ctx.fill();
  // Overalls and yellow shirt.
  ctx.fillStyle = '#31517d';
  roundRect(ctx, x - s * 0.24, y - s * 0.14 - bob, s * 0.48, s * 0.36, s * 0.08);
  ctx.fill();
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = Math.max(1.6, s * 0.035);
  ctx.stroke();
  ctx.fillStyle = '#ffb703';
  roundRect(ctx, x - s * 0.26, y - s * 0.34 - bob, s * 0.52, s * 0.24, s * 0.09);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#31517d';
  ctx.fillRect(x - s * 0.2, y - s * 0.34 - bob, s * 0.1, s * 0.22);
  ctx.fillRect(x + s * 0.1, y - s * 0.34 - bob, s * 0.1, s * 0.22);
  // Arms.
  ctx.strokeStyle = '#f2c094';
  ctx.lineWidth = s * 0.11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - s * 0.26, y - s * 0.26 - bob);
  ctx.lineTo(x - s * 0.38, y + s * 0.02 - bob + swing * 0.6);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + s * 0.26, y - s * 0.26 - bob);
  ctx.lineTo(x + s * 0.38, y + s * 0.02 - bob - swing * 0.6);
  ctx.stroke();
  ctx.lineCap = 'butt';
  // Basket of apples on the facing side.
  const bx = x + f * s * 0.44;
  const by = y + s * 0.14 - bob;
  drawAppleIcon(ctx, bx - s * 0.09, by - s * 0.16, s * 0.13);
  drawAppleIcon(ctx, bx + s * 0.1, by - s * 0.15, s * 0.13);
  ctx.fillStyle = '#a9743a';
  ctx.beginPath();
  ctx.moveTo(bx - s * 0.22, by - s * 0.08);
  ctx.lineTo(bx + s * 0.22, by - s * 0.08);
  ctx.lineTo(bx + s * 0.16, by + s * 0.2);
  ctx.lineTo(bx - s * 0.16, by + s * 0.2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = Math.max(1.6, s * 0.035);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(bx - s * 0.2, by + s * 0.05);
  ctx.lineTo(bx + s * 0.2, by + s * 0.05);
  ctx.stroke();
  // Head, hair, red cap with the brim toward facing.
  ctx.fillStyle = '#f2c094';
  ctx.beginPath();
  ctx.arc(x, y - s * 0.5 - bob, s * 0.21, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = Math.max(1.6, s * 0.035);
  ctx.stroke();
  ctx.fillStyle = '#4a2c14';
  ctx.beginPath();
  ctx.arc(x - f * s * 0.05, y - s * 0.56 - bob, s * 0.19, Math.PI * 0.9, Math.PI * 1.9);
  ctx.fill();
  ctx.fillStyle = P.ink;
  ctx.beginPath();
  ctx.arc(x + f * s * 0.08, y - s * 0.5 - bob, s * 0.028, 0, Math.PI * 2);
  ctx.arc(x + f * s * 0.17, y - s * 0.5 - bob, s * 0.028, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#a85b2a';
  ctx.lineWidth = Math.max(1.6, s * 0.03);
  ctx.beginPath();
  ctx.arc(x + f * s * 0.1, y - s * 0.42 - bob, s * 0.07, Math.PI * 0.1, Math.PI * 0.8);
  ctx.stroke();
  ctx.fillStyle = P.red;
  ctx.beginPath();
  ctx.arc(x, y - s * 0.58 - bob, s * 0.22, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = P.redDark;
  ctx.lineWidth = Math.max(1.6, s * 0.035);
  ctx.stroke();
  ctx.fillStyle = P.redDark;
  roundRect(ctx, x + f * s * 0.08 - (f < 0 ? s * 0.3 : 0), y - s * 0.62 - bob, s * 0.38, s * 0.07, 3);
  ctx.fill();
  // Key in hand once found, held high on the free side.
  if (run.chamber.hasKey) {
    drawKeyIcon(ctx, x - f * s * 0.42, y - s * 0.3 - bob, s / 46, '#9a6508');
  }
}

function drawFox(ctx, fox, geo, time) {
  const x = geo.x + fox.x * geo.cell;
  const y = geo.y + fox.y * geo.cell;
  const s = geo.cell * 1.5;
  const f = fox.facing;
  ctx.fillStyle = 'rgba(23,61,32,0.28)';
  ctx.beginPath();
  ctx.ellipse(x, y + s * 0.34, s * 0.46, s * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();
  // Bushy tail with a white tip, up behind.
  ctx.fillStyle = P.fox;
  ctx.beginPath();
  ctx.ellipse(x - f * s * 0.52, y - s * 0.18, s * 0.3, s * 0.16, f * -0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = P.foxDark;
  ctx.lineWidth = Math.max(1.6, s * 0.035);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(x - f * s * 0.72, y - s * 0.34, s * 0.15, s * 0.1, f * -0.7, 0, Math.PI * 2);
  ctx.fill();
  // Legs, black socks, mid-stride.
  ctx.fillStyle = '#2b2b2b';
  for (const [lx, swing] of [[-0.3, 1], [-0.14, -1], [0.2, -1], [0.34, 1]]) {
    ctx.fillRect(x + f * lx * s - s * 0.035, y + s * 0.1, s * 0.07, s * 0.24 + Math.sin(fox.phase) * swing * s * 0.05);
  }
  // Body with a white belly.
  ctx.fillStyle = P.fox;
  ctx.beginPath();
  ctx.ellipse(x, y - s * 0.04, s * 0.44, s * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = P.foxDark;
  ctx.lineWidth = Math.max(1.8, s * 0.04);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(x + f * s * 0.08, y + s * 0.08, s * 0.3, s * 0.13, 0, 0, Math.PI * 2);
  ctx.fill();
  // Head: ears with black tips, white cheeks, pointed snout.
  const hx = x + f * s * 0.5;
  const hy = y - s * 0.26;
  ctx.fillStyle = P.fox;
  for (const ear of [-0.12, 0.1]) {
    ctx.beginPath();
    ctx.moveTo(hx + f * ear * s - s * 0.09, hy - s * 0.1);
    ctx.lineTo(hx + f * ear * s, hy - s * 0.38);
    ctx.lineTo(hx + f * ear * s + s * 0.11, hy - s * 0.08);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2b2b2b';
    ctx.beginPath();
    ctx.moveTo(hx + f * ear * s - s * 0.045, hy - s * 0.24);
    ctx.lineTo(hx + f * ear * s, hy - s * 0.38);
    ctx.lineTo(hx + f * ear * s + s * 0.055, hy - s * 0.22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = P.fox;
  }
  ctx.beginPath();
  ctx.ellipse(hx, hy, s * 0.22, s * 0.19, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(hx + f * s * 0.05, hy + s * 0.02);
  ctx.lineTo(hx + f * s * 0.34, hy + s * 0.1);
  ctx.lineTo(hx + f * s * 0.02, hy + s * 0.18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2b2b2b';
  ctx.beginPath();
  ctx.arc(hx + f * s * 0.34, hy + s * 0.09, s * 0.045, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(hx + f * s * 0.1, hy - s * 0.05, s * 0.04, 0, Math.PI * 2);
  ctx.fill();
  if (fox.hunting) {
    text(ctx, '!', hx, hy - s * 0.62 + Math.sin(time * 6) * 2, s * 0.42, P.red, 'center', '700', FONT_BODY);
  }
}

function drawMaze(ctx, run, time, hoverCell) {
  const geo = mazeGeometry(run);
  const { chamber } = run;
  const { maze } = chamber;
  const season = seasonOf(run);
  ctx.fillStyle = season.hedgeDeep;
  roundRect(ctx, MAZE_BOX.x - 6, MAZE_BOX.y - 6, MAZE_BOX.w + 12, MAZE_BOX.h + 12, 12);
  ctx.fill();
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 3;
  ctx.stroke();

  const player = chamber.player;
  for (let cy = 0; cy < maze.rows; cy += 1) {
    for (let cx = 0; cx < maze.cols; cx += 1) {
      const px = geo.x + cx * geo.cell;
      const py = geo.y + cy * geo.cell;
      if (maze.grid[cy][cx] === 1) drawHedge(ctx, px, py, geo.cell, cx, cy, season);
      else drawPath(ctx, px, py, geo.cell, cx, cy, season);
      // Pale mist over ground not yet walked: the maze shape stays
      // readable, explored paths are the saturated ones.
      const explored = chamber.explored.has(key(cx, cy));
      if (!explored) {
        ctx.fillStyle = season.mist;
        ctx.fillRect(px, py, geo.cell, geo.cell);
      } else {
        const dist = Math.hypot(cx + 0.5 - player.x, cy + 0.5 - player.y);
        const fade = Math.min(0.16, Math.max(0, (dist - 3) * 0.03));
        if (fade > 0) {
          ctx.fillStyle = `rgba(255,250,230,${fade})`;
          ctx.fillRect(px, py, geo.cell, geo.cell);
        }
      }
    }
  }

  // Wind gusts: bold sky chevrons drifting the way the air shoves.
  ctx.strokeStyle = '#2f7fb8';
  ctx.lineWidth = Math.max(3, geo.cell * 0.1);
  ctx.lineCap = 'round';
  for (const gust of chamber.gusts) {
    const cx = geo.x + (gust.x + 0.5) * geo.cell;
    const cy = geo.y + (gust.y + 0.5) * geo.cell;
    const drift = ((time * 0.9 + gust.x * 0.37) % 1 - 0.5) * geo.cell * 0.36;
    for (const off of [-0.16, 0.14]) {
      const tipX = cx + gust.dir.x * (geo.cell * (0.2 + off) + drift) - gust.dir.y * geo.cell * off * 0.4;
      const tipY = cy + gust.dir.y * (geo.cell * (0.2 + off) + drift) - gust.dir.x * geo.cell * off * 0.4;
      const back = geo.cell * 0.2;
      const side = geo.cell * 0.17;
      ctx.beginPath();
      ctx.moveTo(tipX - gust.dir.x * back - gust.dir.y * side, tipY - gust.dir.y * back - gust.dir.x * side);
      ctx.lineTo(tipX, tipY);
      ctx.lineTo(tipX - gust.dir.x * back + gust.dir.y * side, tipY - gust.dir.y * back + gust.dir.x * side);
      ctx.stroke();
    }
  }
  ctx.lineCap = 'butt';

  // The gate stands taller than the hedge: always in sight, always the goal.
  drawGate(ctx, geo.x + chamber.exit.x * geo.cell, geo.y + chamber.exit.y * geo.cell,
    geo.cell, chamber.hasKey, time);

  // Click-route dotted line, so mouse walking reads as a chosen path.
  if (player.route.length) {
    ctx.fillStyle = P.red;
    for (const cell of player.route) {
      ctx.beginPath();
      ctx.arc(geo.x + (cell.x + 0.5) * geo.cell, geo.y + (cell.y + 0.5) * geo.cell, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (hoverCell && chamber.explored.has(key(hoverCell.x, hoverCell.y))) {
    ctx.strokeStyle = P.red;
    ctx.lineWidth = 2.4;
    ctx.strokeRect(geo.x + hoverCell.x * geo.cell + 2, geo.y + hoverCell.y * geo.cell + 2, geo.cell - 4, geo.cell - 4);
  }

  drawPickups(ctx, run, geo, time);
  for (const fox of chamber.foxes) drawFox(ctx, fox, geo, time);
  drawPlayer(ctx, run, geo, time);
  return geo;
}

function drawMapPanel(ctx, run) {
  const { chamber } = run;
  const { maze } = chamber;
  const season = seasonOf(run);
  ctx.fillStyle = P.paper;
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 12);
  ctx.fill();
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 3;
  ctx.stroke();

  text(ctx, 'Orchard map', PANEL.x + 22, PANEL.y + 30, 23, P.ink, 'left', '700');
  const mapped = Math.round((chamber.explored.size / (maze.cols * maze.rows)) * 100);
  text(ctx, `${mapped}% mapped`, PANEL.x + PANEL.w - 22, PANEL.y + 30, 24, P.redDark, 'right', '700', FONT_BODY);
  // Fill bar under the title: the map filling up is the progress.
  ctx.fillStyle = P.creamDark;
  roundRect(ctx, PANEL.x + 22, PANEL.y + 50, PANEL.w - 44, 12, 6);
  ctx.fill();
  ctx.fillStyle = season.hedge;
  if (mapped > 0) {
    roundRect(ctx, PANEL.x + 22, PANEL.y + 50, (PANEL.w - 44) * (mapped / 100), 12, 6);
    ctx.fill();
  }

  const mapBox = { x: PANEL.x + 22, y: PANEL.y + 74, w: PANEL.w - 44, h: 218 };
  const cell = Math.min(mapBox.w / maze.cols, mapBox.h / maze.rows);
  const ox = mapBox.x + (mapBox.w - cell * maze.cols) / 2;
  const oy = mapBox.y + (mapBox.h - cell * maze.rows) / 2;
  ctx.fillStyle = '#efe3c2';
  ctx.fillRect(ox - 5, oy - 5, cell * maze.cols + 10, cell * maze.rows + 10);
  ctx.strokeStyle = 'rgba(23,61,32,0.35)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(ox - 5, oy - 5, cell * maze.cols + 10, cell * maze.rows + 10);
  for (let cy = 0; cy < maze.rows; cy += 1) {
    for (let cx = 0; cx < maze.cols; cx += 1) {
      if (!chamber.explored.has(key(cx, cy))) continue;
      ctx.fillStyle = maze.grid[cy][cx] === 1 ? season.hedgeDeep : '#f7e8c3';
      ctx.fillRect(ox + cx * cell, oy + cy * cell, Math.ceil(cell), Math.ceil(cell));
    }
  }
  // The gate is always marked: the way out is worth finding, not guessing.
  const ex = ox + (chamber.exit.x + 0.5) * cell;
  const ey = oy + (chamber.exit.y + 0.5) * cell;
  ctx.fillStyle = P.red;
  roundRect(ctx, ex - 21, ey - 11, 42, 22, 4);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'EXIT', ex, ey + 1, 14, '#ffffff', 'center', '700', FONT_BODY);
  if (!chamber.hasKey) {
    const kx = ox + (chamber.keyCell.x + 0.5) * cell;
    const ky = oy + (chamber.keyCell.y + 0.5) * cell;
    ctx.fillStyle = 'rgba(255,246,221,0.95)';
    ctx.beginPath();
    ctx.arc(kx, ky, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = P.brass;
    ctx.lineWidth = 2;
    ctx.stroke();
    drawKeyIcon(ctx, kx - 8, ky - 7, 0.62, '#9a6508');
  }
  for (const mark of chamber.ribbons) {
    drawRibbonIcon(ctx, ox + (mark.x + 0.5) * cell, oy + (mark.y + 0.5) * cell, 9);
  }
  for (const fox of chamber.foxes) {
    const fx = ox + fox.x * cell;
    const fy = oy + fox.y * cell;
    ctx.fillStyle = P.fox;
    ctx.beginPath();
    ctx.arc(fx, fy, Math.max(6, cell * 0.42), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  const px = ox + chamber.player.x * cell;
  const py = oy + chamber.player.y * cell;
  ctx.fillStyle = P.red;
  ctx.beginPath();
  ctx.arc(px, py, Math.max(7, cell * 0.5), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.6;
  ctx.stroke();

  let y = PANEL.y + 314;
  const objective = chamber.hasKey
    ? 'Key in hand. Reach the EXIT.'
    : 'Find the brass key, then EXIT.';
  text(ctx, 'Objective', PANEL.x + 22, y, 16, P.muted, 'left', '700', FONT_BODY);
  text(ctx, objective, PANEL.x + 22, y + 25, 19, P.ink, 'left', '700');
  y += 54;
  const legend = [
    ['EXIT gate', (x, yy) => {
      ctx.fillStyle = P.red;
      roundRect(ctx, x - 15, yy - 9, 30, 18, 3);
      ctx.fill();
      text(ctx, 'EXIT', x, yy + 1, 11, '#ffffff', 'center', '700', FONT_BODY);
    }],
    ['brass key', (x, yy) => drawKeyIcon(ctx, x - 9, yy - 7, 0.72, P.brass)],
    ['apple +50', (x, yy) => drawAppleIcon(ctx, x, yy, 11)],
    ['sun jar: more daylight', (x, yy) => drawSunJarIcon(ctx, x, yy, 24)],
    ['shears: X snips a hedge gap', (x, yy) => drawShearsIcon(ctx, x, yy - 2, 22)],
    ['fox: bumps daylight away', (x, yy) => {
      ctx.fillStyle = P.fox;
      ctx.beginPath();
      ctx.ellipse(x - 14, yy - 5, 8, 4.5, -0.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(x - 19, yy - 9, 4, 2.6, -0.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = P.fox;
      ctx.beginPath();
      ctx.ellipse(x - 2, yy + 3, 12, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + 11, yy - 3, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + 6, yy - 8);
      ctx.lineTo(x + 8, yy - 16);
      ctx.lineTo(x + 12, yy - 9);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(x + 12, yy - 1);
      ctx.lineTo(x + 20, yy + 2);
      ctx.lineTo(x + 11, yy + 4);
      ctx.closePath();
      ctx.fill();
    }],
    ['wind gust pushes you', (x, yy) => {
      ctx.strokeStyle = '#2f7fb8';
      ctx.lineWidth = 3.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - 12, yy - 7);
      ctx.lineTo(x + 2, yy);
      ctx.lineTo(x - 12, yy + 7);
      ctx.moveTo(x - 2, yy - 7);
      ctx.lineTo(x + 12, yy);
      ctx.lineTo(x - 2, yy + 7);
      ctx.stroke();
      ctx.lineCap = 'butt';
    }],
  ];
  for (const [label, drawIcon] of legend) {
    drawIcon(PANEL.x + 38, y);
    text(ctx, label, PANEL.x + 66, y, 16.5, P.ink, 'left', '400', FONT_BODY);
    y += 23;
  }
  y += 6;
  for (const line of CONTROLS_TEXT) {
    text(ctx, line, PANEL.x + 22, y, 14, P.muted, 'left', '400', FONT_BODY);
    y += 18;
  }
}

function drawTopBar(ctx, run, muted) {
  ctx.fillStyle = P.inkDeep;
  ctx.fillRect(0, 0, VIEW.width, TOP_BAR);
  ctx.fillStyle = P.red;
  ctx.fillRect(0, TOP_BAR - 3, VIEW.width, 3);
  text(ctx, 'Orchard Gate', 22, 33, 29, P.cream, 'left', '700');
  text(ctx, run.chamber.spec.name, 218, 34, 18, '#cfe3c8', 'left', '400', FONT_BODY);

  const stat = (label, value, x) => {
    text(ctx, label, x, 18, 13, '#a9c4a4', 'left', '700', FONT_BODY);
    text(ctx, value, x, 45, 27, '#ffffff', 'left', '700', FONT_BODY);
  };
  stat('Time', formatTime(run.time), 512);
  stat('Steps', String(run.steps), 616);
  stat('Score', String(run.score), 716);
  drawAppleIcon(ctx, 836, 36, 15);
  text(ctx, String(run.applesTaken), 858, 38, 27, '#ffffff', 'left', '700', FONT_BODY);

  // Daylight: the run's real clock, sun at the end of the bar.
  text(ctx, 'Daylight', 916, 18, 13, '#a9c4a4', 'left', '700', FONT_BODY);
  ctx.fillStyle = '#274d31';
  roundRect(ctx, 916, 32, 128, 18, 6);
  ctx.fill();
  const daylight = run.chamber.daylight / RULES.daylightMax;
  ctx.fillStyle = daylight < 0.25 ? '#e86a17' : P.sun;
  if (daylight > 0.01) {
    roundRect(ctx, 918, 34, 124 * daylight, 14, 5);
    ctx.fill();
  }
  ctx.fillStyle = P.sun;
  ctx.beginPath();
  ctx.arc(1058, 41, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e07b00';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(1058 + Math.cos(a) * 13, 41 + Math.sin(a) * 13);
    ctx.lineTo(1058 + Math.cos(a) * 17, 41 + Math.sin(a) * 17);
    ctx.stroke();
  }
  drawKeyIcon(ctx, 1086, 26, 0.9, run.chamber.hasKey ? P.brassLight : 'rgba(207,227,200,0.35)');
  if (run.chamber.shears > 0) drawShearsIcon(ctx, 1128, 36, 22);

  for (const button of buttonRects(run)) {
    if (button.id !== 'pause' && button.id !== 'mute') continue;
    ctx.fillStyle = '#1e4429';
    roundRect(ctx, button.x, button.y, button.w, button.h, 7);
    ctx.fill();
    ctx.strokeStyle = '#3f6b47';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    const label = button.id === 'mute' && muted ? '×' : button.label;
    text(ctx, label, button.x + button.w / 2, button.y + button.h / 2 + 1, 19, P.cream, 'center', '700', FONT_BODY);
  }
}

function drawToast(ctx, run) {
  if (!run.toast || run.toastTime <= 0 || run.screen !== 'playing') return;
  ctx.font = `700 20px ${FONT_BODY}`;
  const w = ctx.measureText(run.toast).width + 48;
  const x = (VIEW.width - w) / 2;
  const y = VIEW.height - 54;
  ctx.fillStyle = P.paper;
  roundRect(ctx, x, y, w, 42, 10);
  ctx.fill();
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  text(ctx, run.toast, VIEW.width / 2, y + 22, 20, P.ink, 'center', '700', FONT_BODY);
}

function drawButton(ctx, button) {
  ctx.fillStyle = P.red;
  roundRect(ctx, button.x, button.y, button.w, button.h, 10);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  roundRect(ctx, button.x, button.y + button.h - 8, button.w, 8, 4);
  ctx.fill();
  ctx.strokeStyle = P.redDark;
  ctx.lineWidth = 2;
  roundRect(ctx, button.x, button.y, button.w, button.h, 10);
  ctx.stroke();
  text(ctx, button.label, button.x + button.w / 2, button.y + button.h / 2, 21, '#ffffff', 'center', '700', FONT_BODY);
}

function drawOverlay(ctx, run) {
  if (run.screen === 'playing') return;
  if (run.screen === 'title') {
    ctx.fillStyle = 'rgba(255,246,221,0.88)';
    ctx.fillRect(0, TOP_BAR, 640, VIEW.height - TOP_BAR);
    ctx.fillStyle = P.red;
    ctx.fillRect(640, TOP_BAR, 5, VIEW.height - TOP_BAR);
    text(ctx, 'Orchard Gate', 92, 188, 78, P.ink, 'left', '700');
    text(ctx, 'A hedge maze in full daylight.', 96, 250, 28, P.redDark, 'left', '700');
    const lines = [
      'Three orchards, each a bigger hedge maze. Find the',
      'brass key, open the white EXIT gate, and gather',
      'apples before the daylight runs out. Foxes patrol',
      'the later rows, wind gusts shove you off route, and',
      'one pair of shears can snip a gap of your own.',
    ];
    lines.forEach((line, i) => text(ctx, line, 96, 304 + i * 31, 21, P.ink, 'left', '400'));
    text(ctx, 'WASD or click a mapped path to walk. C ties a ribbon, X snips.', 96, 486, 17, P.muted, 'left', '400', FONT_BODY);
    for (const button of buttonRects(run)) drawButton(ctx, button);
    return;
  }
  ctx.fillStyle = 'rgba(23,61,32,0.45)';
  ctx.fillRect(0, TOP_BAR, VIEW.width, VIEW.height - TOP_BAR);

  const panel = { x: 400, y: 158, w: 480, h: 440 };
  ctx.fillStyle = P.paper;
  roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 16);
  ctx.fill();
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 4;
  ctx.stroke();
  const cx = panel.x + panel.w / 2;

  if (run.screen === 'paused') {
    text(ctx, 'Paused', cx, panel.y + 84, 48, P.ink, 'center', '700');
    text(ctx, 'The fox waits. So does the sun.', cx, panel.y + 140, 21, P.ink, 'center');
  } else if (run.screen === 'failed') {
    text(ctx, 'The sun went down', cx, panel.y + 78, 44, P.ink, 'center', '700');
    text(ctx, 'Out of daylight, map half drawn.', cx, panel.y + 130, 21, P.ink, 'center');
    text(ctx, `Time ${formatTime(run.time)}   Steps ${run.steps}   Score ${run.score}`, cx, panel.y + 184, 22, P.ink, 'center', '700', FONT_BODY);
  } else if (run.screen === 'won') {
    drawAppleIcon(ctx, cx - 210, panel.y + 60, 17);
    drawAppleIcon(ctx, cx + 210, panel.y + 60, 17);
    text(ctx, 'Out the orchard gate', cx, panel.y + 64, 42, P.ink, 'center', '700');
    text(ctx, finalGrade(run), cx, panel.y + 116, 25, P.redDark, 'center', '700');
    const rows = [
      ['Time', formatTime(run.time)],
      ['Steps', String(run.steps)],
      ['Apples', String(run.applesTaken)],
      ['Score', String(run.score)],
    ];
    rows.forEach(([label, value], i) => {
      const y = panel.y + 178 + i * 46;
      text(ctx, label, panel.x + 96, y, 22, P.ink, 'left', '400', FONT_BODY);
      text(ctx, value, panel.x + panel.w - 96, y, 26, P.ink, 'right', '700', FONT_BODY);
    });
  }
  for (const button of buttonRects(run)) drawButton(ctx, button);
}

export function drawGame(ctx, run, time, hoverCell, muted) {
  ctx.fillStyle = '#dceccb';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawMaze(ctx, run, time, hoverCell);
  drawMapPanel(ctx, run);
  drawTopBar(ctx, run, muted);
  drawToast(ctx, run);
  drawOverlay(ctx, run);
}
