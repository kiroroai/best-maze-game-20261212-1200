// Drawing the cistern: ink-teal stone walls, flooded sandstone paths,
// the keeper with a lit lantern, black mire hounds, the EXIT gate under
// a shaft of daylight, and the parchment map that fills in as corridors
// are walked. Canvas only, no image files.
// Explored ground sits in warm lantern light; unexplored ground is dim
// but its stone and path shapes stay readable, so the whole maze reads
// at a glance and the lit part is clearly the part you have walked.
import { PALETTE as P, DEPTHS, VIEW, CONTROLS_TEXT, RULES } from './config.js';
import { cellHash } from './random.js';
import { key } from './maze.js';
import { formatTime, finalGrade, gradeLetter, sluicePressure } from './world.js';

const TOP_BAR = 66;
const MAZE_BOX = { x: 18, y: 80, w: 880, h: 622 };
const PANEL = { x: 912, y: 80, w: 350, h: 622 };
const FONT_DISPLAY = 'Georgia, "Times New Roman", serif';
const FONT_BODY = 'Verdana, Geneva, sans-serif';
const REDUCED = typeof window !== 'undefined'
  && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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
  if (run.screen === 'title') return [{ id: 'start', x: 92, y: 532, w: 290, h: 58, label: 'Down into the cistern' }];
  if (run.screen === 'paused') {
    return [
      { id: 'resume', x: 490, y: 392, w: 300, h: 54, label: 'Back to the corridors' },
      { id: 'restart', x: 490, y: 462, w: 300, h: 54, label: 'Start the run over' },
    ];
  }
  if (run.screen === 'failed') {
    return [
      { id: 'retry', x: 490, y: 420, w: 300, h: 54, label: 'Retry this chamber' },
      { id: 'restart', x: 490, y: 490, w: 300, h: 54, label: 'Start the run over' },
    ];
  }
  if (run.screen === 'won') return [{ id: 'restart', x: 490, y: 540, w: 300, h: 56, label: 'Wade it again' }];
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

function depthOf(run) {
  return DEPTHS[run.chamberIndex];
}

function drawStone(ctx, px, py, cell, cx, cy, depth, explored) {
  ctx.fillStyle = explored ? depth.stone : depth.stoneDim;
  ctx.fillRect(px, py, cell, cell);
  // Brick courses: two rows per cell, seams offset by cell hash so the
  // wall reads as laid stone, not a flat block, and never shimmers.
  const seam = explored ? depth.stoneDeep : depth.stoneDimDeep;
  ctx.strokeStyle = seam;
  ctx.lineWidth = Math.max(1.2, cell * 0.04);
  ctx.beginPath();
  ctx.moveTo(px, py + cell * 0.5);
  ctx.lineTo(px + cell, py + cell * 0.5);
  const off = (cx + cy) % 2 ? 0.3 : 0.65;
  ctx.moveTo(px + cell * off, py);
  ctx.lineTo(px + cell * off, py + cell * 0.5);
  ctx.moveTo(px + cell * (1 - off), py + cell * 0.5);
  ctx.lineTo(px + cell * (1 - off), py + cell);
  ctx.stroke();
  // Wet top edge catching what light there is.
  ctx.fillStyle = explored ? depth.stoneLight : depth.stoneDim;
  ctx.fillRect(px, py, cell, Math.max(2, cell * 0.09));
  // Silt speckles and the odd moss patch in a corner.
  ctx.fillStyle = seam;
  for (let i = 0; i < 3; i += 1) {
    const sx = px + cell * (0.14 + cellHash(cx, cy, 70 + i) * 0.72);
    const sy = py + cell * (0.16 + cellHash(cx, cy, 74 + i) * 0.7);
    ctx.beginPath();
    ctx.arc(sx, sy, Math.max(1, cell * 0.03), 0, Math.PI * 2);
    ctx.fill();
  }
  if (explored && cellHash(cx, cy, 51) > 0.72) {
    ctx.fillStyle = 'rgba(88,150,120,0.5)';
    ctx.beginPath();
    ctx.ellipse(px + cell * (0.2 + cellHash(cx, cy, 52) * 0.6),
      py + cell * (0.72 + cellHash(cx, cy, 53) * 0.18),
      cell * 0.16, cell * 0.07, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPath(ctx, px, py, cell, cx, cy, depth, explored) {
  const alt = (cx + cy) % 2;
  ctx.fillStyle = explored
    ? (alt ? depth.path : depth.pathAlt)
    : (alt ? depth.pathDim : depth.pathDimAlt);
  ctx.fillRect(px, py, cell, cell);
  // Flood water over the sandstone: a teal sheen with a ripple arc, so
  // corridors read wet even where the lantern has not reached.
  ctx.fillStyle = depth.water;
  ctx.beginPath();
  ctx.ellipse(px + cell * 0.5, py + cell * 0.64, cell * 0.42, cell * 0.25, 0, 0, Math.PI * 2);
  ctx.fill();
  if (cellHash(cx, cy, 62) > 0.45) {
    ctx.strokeStyle = explored ? 'rgba(240,250,245,0.45)' : 'rgba(190,220,215,0.22)';
    ctx.lineWidth = Math.max(1.1, cell * 0.035);
    const rx = px + cell * (0.3 + cellHash(cx, cy, 60) * 0.4);
    const ry = py + cell * (0.48 + cellHash(cx, cy, 61) * 0.3);
    ctx.beginPath();
    ctx.arc(rx, ry, cell * 0.16, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }
  // Sand grit above the waterline.
  ctx.fillStyle = explored ? 'rgba(120,90,45,0.45)' : 'rgba(40,32,18,0.4)';
  for (let i = 0; i < 2; i += 1) {
    const sx = px + cell * (0.15 + cellHash(cx, cy, 64 + i) * 0.7);
    const sy = py + cell * (0.12 + cellHash(cx, cy, 66 + i) * 0.25);
    ctx.beginPath();
    ctx.arc(sx, sy, Math.max(1, cell * 0.028), 0, Math.PI * 2);
    ctx.fill();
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

function drawCoinIcon(ctx, x, y, r) {
  ctx.fillStyle = P.brassLight;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = P.amberDeep;
  ctx.lineWidth = Math.max(1.6, r * 0.18);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.68, 0, Math.PI * 2);
  ctx.lineWidth = Math.max(1.2, r * 0.12);
  ctx.stroke();
  // Tide wave stamped across the coin.
  ctx.strokeStyle = P.amberDeep;
  ctx.lineWidth = Math.max(1.4, r * 0.16);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.45, y + r * 0.05);
  ctx.quadraticCurveTo(x - r * 0.22, y - r * 0.32, x, y + r * 0.05);
  ctx.quadraticCurveTo(x + r * 0.22, y + r * 0.4, x + r * 0.45, y + r * 0.05);
  ctx.stroke();
  ctx.lineCap = 'butt';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(x - r * 0.38, y - r * 0.42, r * 0.18, 0, Math.PI * 2);
  ctx.fill();
}

function drawOilFlaskIcon(ctx, x, y, s) {
  ctx.fillStyle = 'rgba(120,190,190,0.75)';
  roundRect(ctx, x - s * 0.32, y - s * 0.28, s * 0.64, s * 0.76, s * 0.16);
  ctx.fill();
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = Math.max(1.6, s * 0.07);
  ctx.stroke();
  // Amber oil inside, filled to the shoulder.
  ctx.fillStyle = P.amber;
  roundRect(ctx, x - s * 0.24, y - s * 0.02, s * 0.48, s * 0.42, s * 0.1);
  ctx.fill();
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(x - s * 0.2, y - s * 0.46, s * 0.4, s * 0.2);
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = Math.max(1.2, s * 0.05);
  ctx.strokeRect(x - s * 0.2, y - s * 0.46, s * 0.4, s * 0.2);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillRect(x - s * 0.2, y - s * 0.2, s * 0.09, s * 0.5);
}

function drawCrankIcon(ctx, x, y, s) {
  // Rusted sluice wheel: rim, spokes, hub and a handle knob.
  ctx.strokeStyle = '#9a5a34';
  ctx.lineWidth = Math.max(2.4, s * 0.14);
  ctx.beginPath();
  ctx.arc(x, y, s * 0.42, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = Math.max(2, s * 0.1);
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * s * 0.42, y + Math.sin(a) * s * 0.42);
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
  ctx.fillStyle = '#6e3f22';
  ctx.beginPath();
  ctx.arc(x, y, s * 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = Math.max(1.2, s * 0.05);
  ctx.stroke();
  ctx.fillStyle = '#6e3f22';
  ctx.beginPath();
  ctx.arc(x + s * 0.42, y - s * 0.1, s * 0.13, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawChalkIcon(ctx, x, y, s) {
  // Chalk cross on the stone, drawn twice with a jitter so it reads as
  // hand chalk, not print.
  ctx.strokeStyle = 'rgba(11,34,38,0.55)';
  ctx.lineWidth = Math.max(2.4, s * 0.2);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - s * 0.42, y - s * 0.4 + 2);
  ctx.lineTo(x + s * 0.42, y + s * 0.44 + 2);
  ctx.moveTo(x + s * 0.42, y - s * 0.4 + 2);
  ctx.lineTo(x - s * 0.42, y + s * 0.44 + 2);
  ctx.stroke();
  ctx.strokeStyle = '#fdf6e0';
  ctx.lineWidth = Math.max(2, s * 0.16);
  ctx.beginPath();
  ctx.moveTo(x - s * 0.42, y - s * 0.42);
  ctx.lineTo(x + s * 0.4, y + s * 0.42);
  ctx.moveTo(x + s * 0.42, y - s * 0.4);
  ctx.lineTo(x - s * 0.4, y + s * 0.44);
  ctx.stroke();
  ctx.lineCap = 'butt';
}

function drawLanternIcon(ctx, x, y, s) {
  const glow = ctx.createRadialGradient(x, y, 0, x, y, s * 1.5);
  glow.addColorStop(0, 'rgba(255,190,80,0.55)');
  glow.addColorStop(1, 'rgba(255,190,80,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, s * 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = P.amberLight;
  roundRect(ctx, x - s * 0.34, y - s * 0.42, s * 0.68, s * 0.84, s * 0.1);
  ctx.fill();
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = Math.max(1.8, s * 0.1);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, y - s * 0.42);
  ctx.lineTo(x, y - s * 0.66);
  ctx.stroke();
  ctx.fillStyle = P.ink;
  ctx.fillRect(x - s * 0.42, y - s * 0.52, s * 0.84, s * 0.12);
  ctx.fillRect(x - s * 0.42, y + s * 0.4, s * 0.84, s * 0.12);
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath();
  ctx.ellipse(x, y + s * 0.05, s * 0.15, s * 0.26, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawGate(ctx, px, py, cell, hasKey, time) {
  const cx = px + cell / 2;
  // Shaft of daylight falling on the gate: the way out is the one place
  // real daylight reaches, so it stays findable from anywhere.
  const shaft = ctx.createLinearGradient(cx, py - cell * 2.2, cx, py + cell);
  shaft.addColorStop(0, 'rgba(255,240,200,0.34)');
  shaft.addColorStop(1, 'rgba(255,240,200,0.05)');
  ctx.fillStyle = shaft;
  ctx.beginPath();
  ctx.moveTo(cx - cell * 0.34, py - cell * 2.2);
  ctx.lineTo(cx + cell * 0.34, py - cell * 2.2);
  ctx.lineTo(cx + cell * 0.85, py + cell);
  ctx.lineTo(cx - cell * 0.85, py + cell);
  ctx.closePath();
  ctx.fill();
  const pulse = hasKey && !REDUCED ? 1 + Math.sin(time * 3) * 0.06 : 1;
  ctx.fillStyle = 'rgba(255,226,160,0.66)';
  ctx.beginPath();
  ctx.arc(cx, py + cell * 0.42, cell * 0.62 * pulse, 0, Math.PI * 2);
  ctx.fill();
  // Stone posts and arch, taller than the wall around them.
  ctx.fillStyle = '#2c5a5e';
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = Math.max(1.8, cell * 0.05);
  for (const side of [-1, 1]) {
    const postX = cx + side * cell * 0.46 - cell * 0.11;
    roundRect(ctx, postX, py - cell * 0.42, cell * 0.22, cell * 1.42, cell * 0.04);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#3a7378';
    ctx.fillRect(postX, py - cell * 0.42, cell * 0.22, cell * 0.12);
    ctx.fillStyle = '#2c5a5e';
  }
  ctx.beginPath();
  ctx.arc(cx, py - cell * 0.18, cell * 0.46, Math.PI, 0);
  ctx.lineWidth = Math.max(4, cell * 0.14);
  ctx.strokeStyle = '#2c5a5e';
  ctx.stroke();
  ctx.lineWidth = Math.max(1.6, cell * 0.04);
  ctx.strokeStyle = P.ink;
  ctx.beginPath();
  ctx.arc(cx, py - cell * 0.18, cell * 0.53, Math.PI, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, py - cell * 0.18, cell * 0.39, Math.PI, 0);
  ctx.stroke();
  // Iron bars, swung aside once the key turns.
  const open = hasKey ? 0.6 : 0;
  ctx.strokeStyle = '#10181b';
  ctx.lineWidth = Math.max(2.6, cell * 0.075);
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i += 1) {
    const sx = px + cell * (0.24 + i * 0.17) + open * cell * 0.11 * i;
    ctx.beginPath();
    ctx.moveTo(sx, py + cell * 0.12);
    ctx.lineTo(sx, py + cell * 0.96);
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
  ctx.fillStyle = '#10181b';
  ctx.fillRect(px + cell * 0.14, py + cell * 0.5, cell * 0.72, cell * 0.09);
  if (!hasKey) {
    ctx.fillStyle = P.brassLight;
    roundRect(ctx, cx - cell * 0.14, py + cell * 0.56, cell * 0.28, cell * 0.24, 3);
    ctx.fill();
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = Math.max(1.8, cell * 0.05);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, py + cell * 0.56, cell * 0.11, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = P.ink;
    ctx.beginPath();
    ctx.arc(cx, py + cell * 0.67, cell * 0.05, 0, Math.PI * 2);
    ctx.fill();
  }
  // EXIT board above the arch, readable from across the contact sheet.
  const boardW = cell * 1.72;
  const boardH = Math.max(22, cell * 0.58);
  const boardY = py - cell * 1.18;
  ctx.fillStyle = P.red;
  roundRect(ctx, cx - boardW / 2, boardY, boardW, boardH, 5);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.6;
  ctx.stroke();
  text(ctx, 'EXIT', cx, boardY + boardH / 2 + 1, boardH * 0.74, '#ffffff', 'center', '700', FONT_BODY);
}

function drawPickups(ctx, run, geo, time) {
  const { chamber } = run;
  const at = (cell) => ({ x: geo.x + (cell.x + 0.5) * geo.cell, y: geo.y + (cell.y + 0.5) * geo.cell });
  for (const coin of chamber.coins) {
    if (coin.taken || !chamber.explored.has(key(coin.x, coin.y))) continue;
    const p = at(coin);
    const bob = REDUCED ? 0 : Math.sin(time * 2.4 + coin.x) * 1.6;
    drawCoinIcon(ctx, p.x, p.y + bob, geo.cell * 0.3);
  }
  for (const flask of chamber.oilFlasks) {
    if (flask.taken || !chamber.explored.has(key(flask.x, flask.y))) continue;
    const p = at(flask);
    ctx.fillStyle = 'rgba(255,183,80,0.3)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, geo.cell * 0.46, 0, Math.PI * 2);
    ctx.fill();
    drawOilFlaskIcon(ctx, p.x, p.y, geo.cell * 0.78);
  }
  const crank = chamber.crankCell;
  if (crank && !crank.taken && chamber.explored.has(key(crank.x, crank.y))) {
    const p = at(crank);
    ctx.fillStyle = 'rgba(243,229,195,0.85)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, geo.cell * 0.48, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 2.4;
    ctx.stroke();
    drawCrankIcon(ctx, p.x, p.y, geo.cell * 0.72);
  }
  // The brass key glints over the stone from anywhere: worth finding,
  // and the detour to reach it is the game.
  if (!chamber.hasKey) {
    const p = at(chamber.keyCell);
    const pulse = REDUCED ? 1 : 1 + Math.sin(time * 3.2) * 0.08;
    ctx.fillStyle = 'rgba(255,246,221,0.94)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, geo.cell * 0.52 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = P.brass;
    ctx.lineWidth = 3;
    ctx.stroke();
    drawKeyIcon(ctx, p.x - geo.cell * 0.19, p.y - geo.cell * 0.17, geo.cell / 38, '#9a6508');
  }
  for (const mark of chamber.chalkMarks) {
    const p = at(mark);
    drawChalkIcon(ctx, p.x, p.y, geo.cell * 0.62);
  }
}

function drawPlayer(ctx, run, geo, time) {
  const player = run.chamber.player;
  if (player.invulnerable > 0 && Math.floor(time * 14) % 2 === 0 && run.screen === 'playing') return;
  const x = geo.x + player.x * geo.cell;
  const y = geo.y + player.y * geo.cell;
  // The keeper stands nearly two and a half corridors tall: the one
  // figure every screenshot must find in under a second.
  const s = geo.cell * 2.38;
  const f = player.facing;
  const bob = REDUCED ? 0 : (player.moving ? Math.abs(Math.sin(player.phase)) * s * 0.045 : Math.sin(time * 2) * 1.2);
  const swing = player.moving && !REDUCED ? Math.sin(player.phase) * s * 0.08 : 0;
  // Ripple rings where the boots stand in the flood, plus a warm ring
  // of lantern light on the water so the keeper's ground is unmistakable.
  ctx.strokeStyle = 'rgba(255,190,80,0.75)';
  ctx.lineWidth = Math.max(2.4, s * 0.035);
  ctx.beginPath();
  ctx.ellipse(x, y + s * 0.44, s * 0.44, s * 0.135, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(220,245,240,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, y + s * 0.44, s * 0.36, s * 0.11, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(6,24,28,0.35)';
  ctx.beginPath();
  ctx.ellipse(x, y + s * 0.42, s * 0.3, s * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
  // Boots and waders, mid-stride.
  ctx.fillStyle = '#24343a';
  ctx.fillRect(x - s * 0.16 + swing, y + s * 0.14, s * 0.13, s * 0.26);
  ctx.fillRect(x + s * 0.04 - swing, y + s * 0.14, s * 0.13, s * 0.26);
  ctx.fillStyle = '#10181b';
  roundRect(ctx, x - s * 0.19 + swing, y + s * 0.37, s * 0.19, s * 0.09, 3);
  ctx.fill();
  roundRect(ctx, x + s * 0.01 - swing, y + s * 0.37, s * 0.19, s * 0.09, 3);
  ctx.fill();
  // Hooded cloak, ink-teal with a pale outline so the silhouette holds
  // against both lit sandstone and dark stone.
  ctx.fillStyle = '#1f4d52';
  ctx.beginPath();
  ctx.moveTo(x - s * 0.27, y + s * 0.2 - bob);
  ctx.quadraticCurveTo(x - s * 0.3, y - s * 0.34 - bob, x, y - s * 0.4 - bob);
  ctx.quadraticCurveTo(x + s * 0.3, y - s * 0.34 - bob, x + s * 0.27, y + s * 0.2 - bob);
  ctx.quadraticCurveTo(x, y + s * 0.3 - bob, x - s * 0.27, y + s * 0.2 - bob);
  ctx.closePath();
  ctx.fill();
  // Pale outline first, dark edge inside it: the silhouette holds on
  // lit sandstone and on dark stone at contact-sheet size.
  ctx.strokeStyle = '#f3e5c3';
  ctx.lineWidth = Math.max(3, s * 0.05);
  ctx.stroke();
  ctx.strokeStyle = '#0a1e22';
  ctx.lineWidth = Math.max(1.6, s * 0.028);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,210,122,0.5)';
  ctx.lineWidth = Math.max(1.4, s * 0.025);
  ctx.beginPath();
  ctx.moveTo(x - s * 0.24, y + s * 0.16 - bob);
  ctx.quadraticCurveTo(x - s * 0.27, y - s * 0.3 - bob, x - s * 0.05, y - s * 0.38 - bob);
  ctx.stroke();
  // Amber scarf: the one warm accent on the keeper, matching the lantern.
  ctx.fillStyle = P.amber;
  roundRect(ctx, x - s * 0.2, y - s * 0.3 - bob, s * 0.4, s * 0.11, s * 0.05);
  ctx.fill();
  ctx.strokeStyle = P.amberDeep;
  ctx.lineWidth = Math.max(1.4, s * 0.028);
  ctx.stroke();
  ctx.fillStyle = P.amber;
  ctx.beginPath();
  ctx.moveTo(x - f * s * 0.14, y - s * 0.2 - bob);
  ctx.lineTo(x - f * s * 0.3, y + s * 0.04 - bob + swing * 0.5);
  ctx.lineTo(x - f * s * 0.08, y + s * 0.02 - bob);
  ctx.closePath();
  ctx.fill();
  // Arm reaching to the lantern on the facing side.
  const lx = x + f * s * 0.5;
  const ly = y - s * 0.02 - bob;
  ctx.strokeStyle = '#173d42';
  ctx.lineWidth = s * 0.11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + f * s * 0.2, y - s * 0.22 - bob);
  ctx.lineTo(lx - f * s * 0.04, ly - s * 0.16);
  ctx.stroke();
  ctx.strokeStyle = '#f2c094';
  ctx.lineWidth = s * 0.07;
  ctx.beginPath();
  ctx.moveTo(x - f * s * 0.24, y - s * 0.2 - bob);
  ctx.lineTo(x - f * s * 0.36, y + s * 0.04 - bob - swing * 0.6);
  ctx.stroke();
  ctx.lineCap = 'butt';
  drawLanternIcon(ctx, lx, ly, s * 0.46);
  // Head inside the hood.
  ctx.fillStyle = '#f2c094';
  ctx.beginPath();
  ctx.arc(x + f * s * 0.03, y - s * 0.47 - bob, s * 0.19, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0a1e22';
  ctx.lineWidth = Math.max(1.8, s * 0.035);
  ctx.stroke();
  ctx.fillStyle = '#173d42';
  ctx.beginPath();
  ctx.arc(x - f * s * 0.02, y - s * 0.52 - bob, s * 0.21, Math.PI * 0.75, Math.PI * 2.05);
  ctx.quadraticCurveTo(x + f * s * 0.16, y - s * 0.34 - bob, x + f * s * 0.1, y - s * 0.5 - bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = P.ink;
  ctx.beginPath();
  ctx.arc(x + f * s * 0.1, y - s * 0.47 - bob, s * 0.028, 0, Math.PI * 2);
  ctx.arc(x + f * s * 0.19, y - s * 0.47 - bob, s * 0.028, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#a85b2a';
  ctx.lineWidth = Math.max(1.6, s * 0.03);
  ctx.beginPath();
  ctx.arc(x + f * s * 0.12, y - s * 0.4 - bob, s * 0.06, Math.PI * 0.1, Math.PI * 0.8);
  ctx.stroke();
  // Key in the free hand once found, held high.
  if (run.chamber.hasKey) {
    drawKeyIcon(ctx, x - f * s * 0.48, y - s * 0.28 - bob, s / 88, P.brassLight);
  }
}

function drawHound(ctx, hound, geo, time) {
  const x = geo.x + hound.x * geo.cell;
  const y = geo.y + hound.y * geo.cell;
  // Nearly as tall as the keeper: a threat you spot before it spots you.
  const s = geo.cell * 2.16;
  const f = hound.facing;
  ctx.strokeStyle = 'rgba(220,245,240,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, y + s * 0.36, s * 0.5, s * 0.12, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(6,24,28,0.4)';
  ctx.beginPath();
  ctx.ellipse(x, y + s * 0.34, s * 0.44, s * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();
  // Long wet tail, low behind.
  ctx.strokeStyle = P.hound;
  ctx.lineWidth = s * 0.09;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - f * s * 0.4, y - s * 0.08);
  ctx.quadraticCurveTo(x - f * s * 0.66, y - s * 0.2, x - f * s * 0.78, y + s * 0.06);
  ctx.stroke();
  ctx.lineCap = 'butt';
  // Legs mid-stride.
  ctx.fillStyle = P.hound;
  for (const [lx, swing] of [[-0.3, 1], [-0.14, -1], [0.2, -1], [0.34, 1]]) {
    ctx.fillRect(x + f * lx * s - s * 0.04, y + s * 0.08,
      s * 0.08, s * 0.26 + (REDUCED ? 0 : Math.sin(hound.phase) * swing * s * 0.05));
  }
  // Body: near-black silhouette with a wet sheen along the back, so it
  // reads as a hound on lit sandstone and on dark stone alike.
  ctx.fillStyle = P.hound;
  ctx.beginPath();
  ctx.ellipse(x, y - s * 0.05, s * 0.46, s * 0.25, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = P.houndSheen;
  ctx.lineWidth = Math.max(1.8, s * 0.035);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(190,225,220,0.65)';
  ctx.lineWidth = Math.max(1.6, s * 0.03);
  ctx.beginPath();
  ctx.ellipse(x - f * s * 0.04, y - s * 0.12, s * 0.36, s * 0.16, 0, Math.PI * 1.08, Math.PI * 1.72);
  ctx.stroke();
  // Head: tall ears, long snout, red eyes, teeth.
  const hx = x + f * s * 0.52;
  const hy = y - s * 0.28;
  ctx.fillStyle = P.hound;
  for (const ear of [-0.13, 0.1]) {
    ctx.beginPath();
    ctx.moveTo(hx + f * ear * s - s * 0.1, hy - s * 0.08);
    ctx.lineTo(hx + f * ear * s, hy - s * 0.42);
    ctx.lineTo(hx + f * ear * s + s * 0.12, hy - s * 0.06);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = P.houndSheen;
    ctx.lineWidth = Math.max(1.4, s * 0.028);
    ctx.stroke();
  }
  ctx.fillStyle = P.hound;
  ctx.beginPath();
  ctx.ellipse(hx, hy, s * 0.23, s * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = P.houndSheen;
  ctx.lineWidth = Math.max(1.8, s * 0.035);
  ctx.stroke();
  // Red collar: the one warning colour on the hound, matching its eyes.
  ctx.strokeStyle = P.red;
  ctx.lineWidth = Math.max(3.4, s * 0.06);
  ctx.beginPath();
  ctx.moveTo(hx - f * s * 0.2, hy - s * 0.14);
  ctx.lineTo(hx - f * s * 0.12, hy + s * 0.2);
  ctx.stroke();
  ctx.fillStyle = P.hound;
  ctx.beginPath();
  ctx.moveTo(hx + f * s * 0.08, hy - s * 0.04);
  ctx.lineTo(hx + f * s * 0.42, hy + s * 0.08);
  ctx.lineTo(hx + f * s * 0.06, hy + s * 0.18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 3; i += 1) {
    const tx = hx + f * s * (0.2 + i * 0.08);
    ctx.beginPath();
    ctx.moveTo(tx, hy + s * 0.1);
    ctx.lineTo(tx + f * s * 0.035, hy + s * 0.1);
    ctx.lineTo(tx + f * s * 0.017, hy + s * 0.17);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#000000';
  ctx.beginPath();
  ctx.arc(hx + f * s * 0.42, hy + s * 0.07, s * 0.045, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = P.red;
  ctx.beginPath();
  ctx.arc(hx + f * s * 0.1, hy - s * 0.06, s * 0.058, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(hx + f * s * 0.118, hy - s * 0.08, s * 0.018, 0, Math.PI * 2);
  ctx.fill();
  if (hound.hunting) {
    const markY = hy - s * 0.72 + (REDUCED ? 0 : Math.sin(time * 6) * 2);
    ctx.font = `700 ${s * 0.52}px ${FONT_BODY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(3, s * 0.07);
    ctx.strokeText('!', hx, markY);
    text(ctx, '!', hx, markY, s * 0.52, P.red, 'center', '700', FONT_BODY);
  }
}

function drawMaze(ctx, run, time, hoverCell) {
  const geo = mazeGeometry(run);
  const { chamber } = run;
  const { maze } = chamber;
  const depth = depthOf(run);
  ctx.fillStyle = depth.stoneDimDeep;
  roundRect(ctx, MAZE_BOX.x - 6, MAZE_BOX.y - 6, MAZE_BOX.w + 12, MAZE_BOX.h + 12, 12);
  ctx.fill();
  ctx.strokeStyle = P.amberDeep;
  ctx.lineWidth = 3;
  ctx.stroke();

  const player = chamber.player;
  for (let cy = 0; cy < maze.rows; cy += 1) {
    for (let cx = 0; cx < maze.cols; cx += 1) {
      const px = geo.x + cx * geo.cell;
      const py = geo.y + cy * geo.cell;
      const explored = chamber.explored.has(key(cx, cy));
      if (maze.grid[cy][cx] === 1) drawStone(ctx, px, py, geo.cell, cx, cy, depth, explored);
      else drawPath(ctx, px, py, geo.cell, cx, cy, depth, explored);
      if (!explored) {
        // Dim, never black: the maze shape stays readable, the lit
        // ground is plainly the ground already walked.
        ctx.fillStyle = 'rgba(6,24,28,0.28)';
        ctx.fillRect(px, py, geo.cell, geo.cell);
      } else {
        const dist = Math.hypot(cx + 0.5 - player.x, cy + 0.5 - player.y);
        const fade = Math.min(0.2, Math.max(0, (dist - 3) * 0.035));
        if (fade > 0) {
          ctx.fillStyle = `rgba(6,24,28,${fade})`;
          ctx.fillRect(px, py, geo.cell, geo.cell);
        }
      }
    }
  }

  // Sluice currents: bold pale chevrons drifting the way the water
  // shoves, dark-outlined so they read on lit and dim ground alike.
  for (const pass of [[P.ink, 0.13], ['#cfeee8', 0.09]]) {
    ctx.strokeStyle = pass[0];
    ctx.lineWidth = Math.max(3, geo.cell * pass[1]);
    ctx.lineCap = 'round';
    for (const current of chamber.currents) {
      const cx = geo.x + (current.x + 0.5) * geo.cell;
      const cy = geo.y + (current.y + 0.5) * geo.cell;
      const drift = REDUCED ? 0 : ((time * 0.9 + current.x * 0.37) % 1 - 0.5) * geo.cell * 0.36;
      for (const off of [-0.16, 0.14]) {
        const tipX = cx + current.dir.x * (geo.cell * (0.2 + off) + drift) - current.dir.y * geo.cell * off * 0.4;
        const tipY = cy + current.dir.y * (geo.cell * (0.2 + off) + drift) - current.dir.x * geo.cell * off * 0.4;
        const back = geo.cell * 0.2;
        const side = geo.cell * 0.17;
        ctx.beginPath();
        ctx.moveTo(tipX - current.dir.x * back - current.dir.y * side, tipY - current.dir.y * back - current.dir.x * side);
        ctx.lineTo(tipX, tipY);
        ctx.lineTo(tipX - current.dir.x * back + current.dir.y * side, tipY - current.dir.y * back + current.dir.x * side);
        ctx.stroke();
      }
    }
  }
  ctx.lineCap = 'butt';

  // The gate stands taller than the stone: always in sight, always the goal.
  drawGate(ctx, geo.x + chamber.exit.x * geo.cell, geo.y + chamber.exit.y * geo.cell,
    geo.cell, chamber.hasKey, time);

  // Click-route dotted line, so mouse walking reads as a chosen path.
  if (player.route.length) {
    ctx.fillStyle = P.amber;
    for (const cell of player.route) {
      ctx.beginPath();
      ctx.arc(geo.x + (cell.x + 0.5) * geo.cell, geo.y + (cell.y + 0.5) * geo.cell, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = P.ink;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }
  if (hoverCell && chamber.explored.has(key(hoverCell.x, hoverCell.y))) {
    ctx.strokeStyle = P.amber;
    ctx.lineWidth = 2.6;
    ctx.strokeRect(geo.x + hoverCell.x * geo.cell + 2, geo.y + hoverCell.y * geo.cell + 2, geo.cell - 4, geo.cell - 4);
  }

  drawPickups(ctx, run, geo, time);

  // Lantern light pool: one warm radial falloff centred on the keeper,
  // clipped to the maze box. This is the accent doing its one job.
  const lx = geo.x + player.x * geo.cell;
  const ly = geo.y + player.y * geo.cell;
  const radius = geo.cell * 4.4;
  ctx.save();
  roundRect(ctx, MAZE_BOX.x - 6, MAZE_BOX.y - 6, MAZE_BOX.w + 12, MAZE_BOX.h + 12, 12);
  ctx.clip();
  const pool = ctx.createRadialGradient(lx, ly, geo.cell * 0.4, lx, ly, radius);
  pool.addColorStop(0, 'rgba(255,190,80,0.44)');
  pool.addColorStop(0.55, 'rgba(255,170,60,0.2)');
  pool.addColorStop(1, 'rgba(255,170,60,0)');
  ctx.fillStyle = pool;
  ctx.fillRect(lx - radius, ly - radius, radius * 2, radius * 2);
  ctx.restore();

  for (const hound of chamber.hounds) drawHound(ctx, hound, geo, time);
  drawPlayer(ctx, run, geo, time);
  return geo;
}

// One chamber seal: a wax disc stamped with the chamber numeral, filled
// amber once that chamber's EXIT has been opened, hollow until then.
function drawSeal(ctx, x, y, r, numeral, earned) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = earned ? P.amber : 'rgba(11,34,38,0.08)';
  ctx.fill();
  ctx.strokeStyle = earned ? P.amberDeep : 'rgba(11,34,38,0.45)';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.72, 0, Math.PI * 2);
  ctx.strokeStyle = earned ? 'rgba(138,90,20,0.8)' : 'rgba(11,34,38,0.3)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  text(ctx, numeral, x, y + 1, r * 0.92, earned ? P.ink : 'rgba(11,34,38,0.45)',
    'center', '700');
}

function drawMapPanel(ctx, run) {
  const { chamber } = run;
  const { maze } = chamber;
  ctx.fillStyle = P.parchment;
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 12);
  ctx.fill();
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 3;
  ctx.stroke();
  // Water stains on the parchment, kept clear of the text block.
  ctx.fillStyle = 'rgba(185,150,90,0.25)';
  ctx.beginPath();
  ctx.ellipse(PANEL.x + PANEL.w - 40, PANEL.y + 120, 34, 58, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(PANEL.x + 36, PANEL.y + PANEL.h - 30, 52, 24, -0.2, 0, Math.PI * 2);
  ctx.fill();

  text(ctx, 'Cistern map', PANEL.x + 22, PANEL.y + 30, 24, P.ink, 'left', '700');
  const mapped = Math.round((chamber.explored.size / (maze.cols * maze.rows)) * 100);
  text(ctx, `${mapped}% mapped`, PANEL.x + PANEL.w - 22, PANEL.y + 30, 24, P.redDark, 'right', '700', FONT_BODY);
  // Fill bar under the title: the map filling up is the progress.
  ctx.fillStyle = P.parchmentDark;
  roundRect(ctx, PANEL.x + 22, PANEL.y + 50, PANEL.w - 44, 12, 6);
  ctx.fill();
  ctx.fillStyle = P.amberDeep;
  if (mapped > 0) {
    roundRect(ctx, PANEL.x + 22, PANEL.y + 50, (PANEL.w - 44) * (mapped / 100), 12, 6);
    ctx.fill();
  }

  const mapBox = { x: PANEL.x + 22, y: PANEL.y + 74, w: PANEL.w - 44, h: 192 };
  const cell = Math.min(mapBox.w / maze.cols, mapBox.h / maze.rows);
  const ox = mapBox.x + (mapBox.w - cell * maze.cols) / 2;
  const oy = mapBox.y + (mapBox.h - cell * maze.rows) / 2;
  ctx.fillStyle = '#e2cb96';
  ctx.fillRect(ox - 5, oy - 5, cell * maze.cols + 10, cell * maze.rows + 10);
  ctx.strokeStyle = 'rgba(11,34,38,0.4)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(ox - 5, oy - 5, cell * maze.cols + 10, cell * maze.rows + 10);
  for (let cy = 0; cy < maze.rows; cy += 1) {
    for (let cx = 0; cx < maze.cols; cx += 1) {
      if (!chamber.explored.has(key(cx, cy))) continue;
      ctx.fillStyle = maze.grid[cy][cx] === 1 ? '#1d454b' : '#f7ead0';
      ctx.fillRect(ox + cx * cell, oy + cy * cell, Math.ceil(cell), Math.ceil(cell));
    }
  }
  // The walked route, inked in red over the parchment as it is walked:
  // the map does not just fill in, it remembers where your boots went.
  if (chamber.trail.length > 1) {
    ctx.strokeStyle = 'rgba(168,38,29,0.85)';
    ctx.lineWidth = Math.max(2.6, cell * 0.3);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    chamber.trail.forEach((step, i) => {
      const tx = ox + (step.x + 0.5) * cell;
      const ty = oy + (step.y + 0.5) * cell;
      if (i === 0) ctx.moveTo(tx, ty);
      else ctx.lineTo(tx, ty);
    });
    ctx.stroke();
    ctx.lineCap = 'butt';
  }
  // Small finds already mapped: coins, flasks and the crank as dots.
  const mapDot = (cellAt, color, r) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(ox + (cellAt.x + 0.5) * cell, oy + (cellAt.y + 0.5) * cell, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 1.4;
    ctx.stroke();
  };
  for (const coin of chamber.coins) {
    if (!coin.taken && chamber.explored.has(key(coin.x, coin.y))) mapDot(coin, P.brassLight, 4.6);
  }
  for (const flask of chamber.oilFlasks) {
    if (!flask.taken && chamber.explored.has(key(flask.x, flask.y))) mapDot(flask, '#4d9a9e', 4.6);
  }
  if (chamber.crankCell && !chamber.crankCell.taken
    && chamber.explored.has(key(chamber.crankCell.x, chamber.crankCell.y))) {
    mapDot(chamber.crankCell, '#9a5a34', 5.2);
  }
  // The gate is always marked: the way out is worth finding, not guessing.
  const ex = ox + (chamber.exit.x + 0.5) * cell;
  const ey = oy + (chamber.exit.y + 0.5) * cell;
  ctx.fillStyle = P.red;
  roundRect(ctx, ex - 22, ey - 11, 44, 22, 4);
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
  for (const mark of chamber.chalkMarks) {
    const mx = ox + (mark.x + 0.5) * cell;
    const my = oy + (mark.y + 0.5) * cell;
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(mx - 5, my - 5);
    ctx.lineTo(mx + 5, my + 5);
    ctx.moveTo(mx + 5, my - 5);
    ctx.lineTo(mx - 5, my + 5);
    ctx.stroke();
    ctx.lineCap = 'butt';
  }
  for (const hound of chamber.hounds) {
    const hx = ox + hound.x * cell;
    const hy = oy + hound.y * cell;
    ctx.fillStyle = P.hound;
    ctx.beginPath();
    ctx.arc(hx, hy, Math.max(6, cell * 0.42), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = P.red;
    ctx.lineWidth = 2.2;
    ctx.stroke();
  }
  const px = ox + chamber.player.x * cell;
  const py = oy + chamber.player.y * cell;
  ctx.strokeStyle = 'rgba(242,169,59,0.65)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(px, py, Math.max(11, cell * 0.78), 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = P.amber;
  ctx.beginPath();
  ctx.arc(px, py, Math.max(7.5, cell * 0.54), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 2.6;
  ctx.stroke();

  let y = PANEL.y + 282;
  const objective = chamber.hasKey
    ? 'Key in hand. Reach the EXIT.'
    : 'Find the brass key, then EXIT.';
  text(ctx, 'Objective', PANEL.x + 22, y, 15, P.muted, 'left', '700', FONT_BODY);
  text(ctx, objective, PANEL.x + 22, y + 22, 20, P.ink, 'left', '700');

  // Chamber seals and the fresh-trail streak: progress you can read
  // without opening anything. Seals fill at each EXIT, the streak
  // counts corridors never stood in and breaks on backtracking.
  y += 50;
  text(ctx, 'Chamber seals', PANEL.x + 22, y, 14, P.muted, 'left', '700', FONT_BODY);
  ['I', 'II', 'III'].forEach((numeral, i) => {
    drawSeal(ctx, PANEL.x + 44 + i * 46, y + 28, 17, numeral, run.seals[i]);
  });
  text(ctx, 'Fresh trail', PANEL.x + 186, y, 14, P.muted, 'left', '700', FONT_BODY);
  text(ctx, `x${chamber.streak}`, PANEL.x + 186, y + 28, 32, P.redDark, 'left', '700', FONT_BODY);
  text(ctx, `best x${run.bestStreak}`, PANEL.x + 262, y + 32, 14.5, P.muted, 'left', '400', FONT_BODY);

  // Sluice pressure gauge: currents shove harder as this fills, so the
  // bar tells you when to cross against the flow and when to ride it.
  y += 60;
  const pressure = sluicePressure(run);
  const pressureWord = pressure > 0.78 ? 'SURGE: ride it'
    : pressure > 0.45 ? 'rising' : 'slack: cross now';
  text(ctx, 'Sluice pressure', PANEL.x + 22, y, 14, P.muted, 'left', '700', FONT_BODY);
  text(ctx, pressureWord, PANEL.x + PANEL.w - 22, y, 14.5,
    pressure > 0.78 ? P.redDark : P.ink, 'right', '700', FONT_BODY);
  ctx.fillStyle = P.parchmentDark;
  roundRect(ctx, PANEL.x + 22, y + 12, PANEL.w - 44, 14, 7);
  ctx.fill();
  ctx.fillStyle = pressure > 0.78 ? P.red : '#2a7a82';
  roundRect(ctx, PANEL.x + 22, y + 12, Math.max(14, (PANEL.w - 44) * pressure), 14, 7);
  ctx.fill();
  ctx.strokeStyle = 'rgba(11,34,38,0.45)';
  ctx.lineWidth = 1.6;
  for (const tick of [0.25, 0.5, 0.75]) {
    const tx = PANEL.x + 22 + (PANEL.w - 44) * tick;
    ctx.beginPath();
    ctx.moveTo(tx, y + 12);
    ctx.lineTo(tx, y + 26);
    ctx.stroke();
  }
  y += 44;
  const legend = [
    ['EXIT gate', (x, yy) => {
      ctx.fillStyle = P.red;
      roundRect(ctx, x - 15, yy - 9, 30, 18, 3);
      ctx.fill();
      text(ctx, 'EXIT', x, yy + 1, 11, '#ffffff', 'center', '700', FONT_BODY);
    }],
    ['brass key', (x, yy) => drawKeyIcon(ctx, x - 9, yy - 7, 0.72, P.brass)],
    ['coin +50', (x, yy) => drawCoinIcon(ctx, x, yy, 11)],
    ['oil flask', (x, yy) => drawOilFlaskIcon(ctx, x, yy, 24)],
    ['crank: X grate', (x, yy) => drawCrankIcon(ctx, x, yy, 24)],
    ['hound: -oil', (x, yy) => {
      ctx.fillStyle = P.hound;
      ctx.beginPath();
      ctx.ellipse(x - 3, yy + 3, 13, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + 11, yy - 3, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + 6, yy - 8);
      ctx.lineTo(x + 8, yy - 17);
      ctx.lineTo(x + 12, yy - 9);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + 13, yy - 1);
      ctx.lineTo(x + 21, yy + 2);
      ctx.lineTo(x + 12, yy + 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = P.red;
      ctx.beginPath();
      ctx.arc(x + 12, yy - 5, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }],
    ['current pushes', (x, yy) => {
      ctx.strokeStyle = '#2a7a82';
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
  legend.push(['chalk mark', (x, yy) => drawChalkIcon(ctx, x, yy, 17)]);
  legend.forEach(([label, drawIcon], i) => {
    const colX = PANEL.x + (i % 2 === 0 ? 22 : 186);
    const rowY = y + Math.floor(i / 2) * 22;
    drawIcon(colX + 16, rowY);
    text(ctx, label, colX + 40, rowY, 14.5, P.ink, 'left', '400', FONT_BODY);
  });
  y += Math.ceil(legend.length / 2) * 22 + 10;
  for (const line of CONTROLS_TEXT) {
    text(ctx, line, PANEL.x + 22, y, 13, P.muted, 'left', '400', FONT_BODY);
    y += 16;
  }
}

function drawTopBar(ctx, run, muted) {
  ctx.fillStyle = P.inkDeep;
  ctx.fillRect(0, 0, VIEW.width, TOP_BAR);
  ctx.fillStyle = P.amber;
  ctx.fillRect(0, TOP_BAR - 3, VIEW.width, 3);
  text(ctx, 'Silt & Lantern', 22, 33, 29, P.cream, 'left', '700');
  text(ctx, run.chamber.spec.name, 232, 34, 17, '#a8c8c2', 'left', '400', FONT_BODY);

  const stat = (label, value, x) => {
    text(ctx, label, x, 18, 13, '#8fb3ad', 'left', '700', FONT_BODY);
    text(ctx, value, x, 45, 27, '#ffffff', 'left', '700', FONT_BODY);
  };
  stat('Time', formatTime(run.time), 512);
  stat('Steps', String(run.steps), 616);
  stat('Score', String(run.score), 716);
  drawCoinIcon(ctx, 838, 36, 15);
  text(ctx, String(run.coinsTaken), 860, 38, 27, '#ffffff', 'left', '700', FONT_BODY);

  // Lantern oil: the run's real clock, lantern at the end of the bar,
  // then key and crank in their own slots so nothing overlaps.
  text(ctx, 'Lantern oil', 902, 18, 13, '#8fb3ad', 'left', '700', FONT_BODY);
  ctx.fillStyle = '#1d3a3f';
  roundRect(ctx, 902, 32, 96, 18, 6);
  ctx.fill();
  const oil = run.chamber.oil / RULES.oilMax;
  ctx.fillStyle = oil < 0.3 ? P.red : P.amber;
  if (oil > 0.01) {
    roundRect(ctx, 904, 34, 92 * oil, 14, 5);
    ctx.fill();
  }
  drawLanternIcon(ctx, 1016, 38, 15);
  drawKeyIcon(ctx, 1044, 27, 0.85, run.chamber.hasKey ? P.brassLight : 'rgba(168,200,194,0.35)');
  if (run.chamber.crank > 0) drawCrankIcon(ctx, 1104, 36, 24);

  for (const button of buttonRects(run)) {
    if (button.id !== 'pause' && button.id !== 'mute') continue;
    ctx.fillStyle = '#14353b';
    roundRect(ctx, button.x, button.y, button.w, button.h, 7);
    ctx.fill();
    ctx.strokeStyle = P.amberDeep;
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
  // Centred on the maze, not the screen, so it never covers the keeper
  // or a hound standing in the right-hand corridors.
  const centre = MAZE_BOX.x + MAZE_BOX.w / 2;
  const x = centre - w / 2;
  const y = VIEW.height - 54;
  ctx.fillStyle = P.ink;
  roundRect(ctx, x, y, w, 42, 10);
  ctx.fill();
  ctx.strokeStyle = P.amber;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  text(ctx, run.toast, centre, y + 22, 20, P.cream, 'center', '700', FONT_BODY);
}

function drawButton(ctx, button) {
  ctx.fillStyle = P.amber;
  roundRect(ctx, button.x, button.y, button.w, button.h, 10);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  roundRect(ctx, button.x, button.y + button.h - 8, button.w, 8, 4);
  ctx.fill();
  ctx.strokeStyle = P.amberDeep;
  ctx.lineWidth = 2;
  roundRect(ctx, button.x, button.y, button.w, button.h, 10);
  ctx.stroke();
  text(ctx, button.label, button.x + button.w / 2, button.y + button.h / 2, 21, P.ink, 'center', '700', FONT_BODY);
}

function drawOverlay(ctx, run) {
  if (run.screen === 'playing') return;
  if (run.screen === 'title') {
    ctx.fillStyle = 'rgba(6,24,28,0.93)';
    ctx.fillRect(0, TOP_BAR, 640, VIEW.height - TOP_BAR);
    ctx.fillStyle = P.amber;
    ctx.fillRect(640, TOP_BAR, 5, VIEW.height - TOP_BAR);
    text(ctx, 'Silt & Lantern', 92, 188, 72, P.cream, 'left', '700');
    text(ctx, 'A flooded cistern maze by lantern light.', 96, 248, 26, P.amber, 'left', '700');
    const lines = [
      'Three chambers, three seals, each a deeper dark.',
      'Find the brass key, open the EXIT gate, and gather',
      'tide coins before the lantern oil runs out. Mire',
      'hounds patrol the later corridors, sluice pressure',
      'turns currents into a shove, and a fresh trail of',
      'never-walked corridors pays for nerve.',
    ];
    lines.forEach((line, i) => text(ctx, line, 96, 304 + i * 31, 21, P.cream, 'left', '400'));
    text(ctx, 'WASD or click a mapped corridor to walk. C chalks, X cranks.', 96, 486, 16.5, '#a8c8c2', 'left', '400', FONT_BODY);
    for (const button of buttonRects(run)) drawButton(ctx, button);
    return;
  }
  ctx.fillStyle = 'rgba(6,24,28,0.55)';
  ctx.fillRect(0, TOP_BAR, VIEW.width, VIEW.height - TOP_BAR);

  const panel = { x: 400, y: 158, w: 480, h: 440 };
  ctx.fillStyle = P.parchment;
  roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 16);
  ctx.fill();
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 4;
  ctx.stroke();
  const cx = panel.x + panel.w / 2;

  const sealRow = (y) => {
    ['I', 'II', 'III'].forEach((numeral, i) => {
      drawSeal(ctx, cx - 56 + i * 56, y, 21, numeral, run.seals[i]);
    });
  };

  if (run.screen === 'paused') {
    text(ctx, 'Paused', cx, panel.y + 84, 48, P.ink, 'center', '700');
    text(ctx, 'The hound waits. So does the water.', cx, panel.y + 140, 21, P.ink, 'center');
    sealRow(panel.y + 196);
    text(ctx, `Fresh trail x${run.chamber.streak}   best x${run.bestStreak}`,
      cx, panel.y + 244, 20, P.ink, 'center', '700', FONT_BODY);
  } else if (run.screen === 'failed') {
    drawLanternIcon(ctx, cx, panel.y + 44, 22);
    text(ctx, 'The lantern went out', cx, panel.y + 96, 42, P.ink, 'center', '700');
    text(ctx, 'Out of oil, map half drawn.', cx, panel.y + 142, 21, P.ink, 'center');
    sealRow(panel.y + 190);
    text(ctx, `Time ${formatTime(run.time)}   Steps ${run.steps}   Score ${run.score}`, cx, panel.y + 240, 22, P.ink, 'center', '700', FONT_BODY);
    text(ctx, `Best fresh trail x${run.bestStreak}   Coins ${run.coinsTaken}`,
      cx, panel.y + 276, 20, P.ink, 'center', '400', FONT_BODY);
  } else if (run.screen === 'won') {
    drawCoinIcon(ctx, panel.x + 52, panel.y + 58, 17);
    // The verdict as a wax seal: one letter, stamped red.
    ctx.beginPath();
    ctx.arc(panel.x + panel.w - 58, panel.y + 58, 34, 0, Math.PI * 2);
    ctx.fillStyle = P.red;
    ctx.fill();
    ctx.strokeStyle = P.redDark;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(panel.x + panel.w - 58, panel.y + 58, 26, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, gradeLetter(run), panel.x + panel.w - 58, panel.y + 60, 38, '#ffffff', 'center', '700');
    text(ctx, 'Out into daylight', cx - 14, panel.y + 60, 40, P.ink, 'center', '700');
    text(ctx, finalGrade(run), cx, panel.y + 108, 24, P.redDark, 'center', '700');
    sealRow(panel.y + 148);
    const mapped = Math.round((run.chamber.explored.size
      / (run.chamber.maze.cols * run.chamber.maze.rows)) * 100);
    const rows = [
      ['Time', formatTime(run.time)],
      ['Steps', String(run.steps)],
      ['Tide coins', String(run.coinsTaken)],
      ['Lantern oil left', `${Math.round(run.finalOil ?? run.chamber.oil)}%`],
      ['Vault mapped', `${mapped}%`],
      ['Best fresh trail', `x${run.bestStreak}`],
      ['Score', String(run.score)],
    ];
    rows.forEach(([label, value], i) => {
      const y = panel.y + 192 + i * 29.5;
      const last = i === rows.length - 1;
      text(ctx, label, panel.x + 96, y, 21, P.ink, 'left', last ? '700' : '400', FONT_BODY);
      text(ctx, value, panel.x + panel.w - 96, y, last ? 30 : 25,
        last ? P.redDark : P.ink, 'right', '700', FONT_BODY);
    });
  }
  for (const button of buttonRects(run)) drawButton(ctx, button);
}

export function drawGame(ctx, run, time, hoverCell, muted) {
  ctx.fillStyle = P.inkDeep;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawMaze(ctx, run, time, hoverCell);
  drawMapPanel(ctx, run);
  drawTopBar(ctx, run, muted);
  drawToast(ctx, run);
  drawOverlay(ctx, run);
}
