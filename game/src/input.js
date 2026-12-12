// Keyboard and mouse. Keys give a direction; a click on a mapped path
// asks the world for a route; right-click ties or unties a red ribbon;
// X snips the hedge ahead when the keeper carries shears.
export function createInput(canvas, hooks) {
  const held = new Set();
  const directionKeys = {
    ArrowUp: [0, -1], KeyW: [0, -1],
    ArrowDown: [0, 1], KeyS: [0, 1],
    ArrowLeft: [-1, 0], KeyA: [-1, 0],
    ArrowRight: [1, 0], KeyD: [1, 0],
  };

  window.addEventListener('keydown', (event) => {
    if (directionKeys[event.code]) {
      held.add(event.code);
      event.preventDefault();
    }
    if (event.repeat) return;
    if (event.code === 'Enter' || event.code === 'Space') hooks.confirm();
    if (event.code === 'KeyP' || event.code === 'Escape') hooks.pause();
    if (event.code === 'KeyM') hooks.mute();
    if (event.code === 'KeyR') hooks.retry();
    if (event.code === 'KeyC') hooks.ribbonAtPlayer();
    if (event.code === 'KeyX') hooks.snipHedge();
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => held.clear());

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  canvas.addEventListener('pointermove', (event) => hooks.hover(canvasPoint(event)));
  canvas.addEventListener('pointerdown', (event) => {
    hooks.unlockAudio();
    const point = canvasPoint(event);
    if (event.button === 2) hooks.ribbonAt(point);
    else hooks.click(point);
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    direction() {
      let x = 0;
      let y = 0;
      for (const code of held) {
        const [dx, dy] = directionKeys[code];
        x += dx;
        y += dy;
      }
      const length = Math.hypot(x, y) || 1;
      return { x: x / length, y: y / length };
    },
  };
}
