// Boot and loop: fixed-step rules, one canvas, pointer and keyboard wired
// to the world. A ?shot= parameter stages a screenshot scene instead of
// starting at the title, driving the same rules a player would.
import { createRun, startRun, stepRun, walkTo, toggleRibbon, cutHedge, retryChamber } from './world.js';
import { drawGame, cellFromPoint, buttonRects } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const audio = createAudio();
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

if (shot) document.body.classList.add('shot');
let run = shot ? stageShot(shot) : createRun();
let hoverCell = null;
let last = performance.now();
let accumulator = 0;
const STEP = 1 / 60;

function pressButton(id) {
  audio.unlock();
  if (id === 'start' || id === 'restart') startRun(run);
  else if (id === 'resume') run.screen = 'playing';
  else if (id === 'retry') retryChamber(run);
  else if (id === 'pause' && run.screen === 'playing') run.screen = 'paused';
  else if (id === 'mute') audio.toggleMute();
}

const input = createInput(canvas, {
  unlockAudio: () => audio.unlock(),
  confirm() {
    if (run.screen === 'title' || run.screen === 'won') pressButton('start');
    else if (run.screen === 'failed') pressButton('retry');
    else if (run.screen === 'paused') pressButton('resume');
  },
  pause() {
    if (run.screen === 'playing') run.screen = 'paused';
    else if (run.screen === 'paused') run.screen = 'playing';
  },
  mute: () => audio.toggleMute(),
  retry() {
    if (run.screen === 'playing' || run.screen === 'failed') retryChamber(run);
  },
  ribbonAtPlayer() {
    if (run.screen === 'playing') toggleRibbon(run, run.chamber.player.cell);
  },
  snipHedge() {
    if (run.screen === 'playing' && cutHedge(run)) audio.play('shears');
  },
  hover(point) {
    hoverCell = cellFromPoint(run, point);
  },
  click(point) {
    for (const button of buttonRects(run)) {
      if (point.x >= button.x && point.x <= button.x + button.w
        && point.y >= button.y && point.y <= button.y + button.h) {
        pressButton(button.id);
        return;
      }
    }
    if (run.screen !== 'playing') return;
    const cell = cellFromPoint(run, point);
    if (cell) walkTo(run, cell);
  },
  ribbonAt(point) {
    if (run.screen !== 'playing') return;
    const cell = cellFromPoint(run, point);
    if (cell) toggleRibbon(run, cell);
  },
});

function frame(now) {
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  accumulator += elapsed;
  // A staged screenshot scene holds its pose: rules already ran to stage it.
  while (!shot && accumulator >= STEP) {
    const events = stepRun(run, input.direction(), STEP);
    for (const event of events) audio.play(event);
    accumulator -= STEP;
  }
  drawGame(ctx, run, now / 1000, hoverCell, audio.muted);
  window.requestAnimationFrame(frame);
}

window.requestAnimationFrame(frame);
