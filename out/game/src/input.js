// Keyboard and mouse. Held keys walk and jump, held mouse buttons mine and place, the pointer aims
// at a cell and 1 to 5 chooses a block. One-shot presses (start, pause, restart) are queued as bit
// flags and taken once by the loop.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

export function createInput(canvas, view) {
  const held = new Set();
  const mouse = { x: view.width / 2, y: view.height / 2, dig: false, place: false };
  let actions = 0;
  let slot = -1;

  function point(event) {
    const box = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - box.left) / box.width) * view.width;
    mouse.y = ((event.clientY - box.top) / box.height) * view.height;
  }

  window.addEventListener('keydown', (event) => {
    if (['Space', 'Enter'].includes(event.code) && !event.repeat) actions |= ACTION_CONFIRM;
    if (['KeyP', 'Escape'].includes(event.code) && !event.repeat) actions |= ACTION_PAUSE;
    if (/^Digit[1-5]$/.test(event.code)) slot = Number(event.code.slice(5)) - 1;
    held.add(event.code);
    if (event.code.startsWith('Arrow') || event.code === 'Space') event.preventDefault();
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => {
    held.clear();
    mouse.dig = false;
    mouse.place = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener('pointermove', point);
  canvas.addEventListener('pointerdown', (event) => {
    point(event);
    if (event.button === 0) mouse.dig = true;
    if (event.button === 2) mouse.place = true;
    actions |= ACTION_CONFIRM;
    canvas.setPointerCapture?.(event.pointerId);
  });
  canvas.addEventListener('pointerup', (event) => {
    if (event.button === 0) mouse.dig = false;
    if (event.button === 2) mouse.place = false;
  });
  canvas.addEventListener('pointercancel', () => {
    mouse.dig = false;
    mouse.place = false;
  });

  return {
    mouse,
    move() {
      const left = held.has('KeyA') || held.has('ArrowLeft');
      const right = held.has('KeyD') || held.has('ArrowRight');
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    jump() {
      return held.has('KeyW') || held.has('ArrowUp') || held.has('Space');
    },
    takeSlot() {
      const taken = slot;
      slot = -1;
      return taken;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    releaseClicks() {
      mouse.dig = false;
      mouse.place = false;
    },
  };
}
