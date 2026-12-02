// Mouse and keyboard for the garden: the pointer's plot and position, clicks that act
// on a plot, and keys for every tool (1-5 seeds, W can, H hand, X shovel, Space end day).
import { plotAt } from './render.js';

export const ACTION_NONE = 0;
export const ACTION_CLICK_PLOT = 1;
export const ACTION_END_DAY = 2;

export function createInput(canvas) {
  const mouse = { x: 0, y: 0, inside: false };
  let clickedPlot = -1;
  let endDayPressed = false;

  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.clientWidth,
      y: ((event.clientY - rect.top) / rect.height) * canvas.clientHeight,
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    const point = toCanvas(event);
    mouse.x = point.x;
    mouse.y = point.y;
    mouse.inside = true;
  });
  canvas.addEventListener('pointerleave', () => {
    mouse.inside = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const point = toCanvas(event);
    mouse.x = point.x;
    mouse.y = point.y;
    mouse.inside = true;
    clickedPlot = plotAt(point.x, point.y);
  });

  return {
    mouse,
    /** The plot just clicked (-1 when the click missed the beds, or no click yet). */
    takeClick() {
      const plot = clickedPlot;
      clickedPlot = -1;
      return plot;
    },
    /** True once when Space or Enter asked for the next day. */
    takeEndDay() {
      const pressed = endDayPressed;
      endDayPressed = false;
      return pressed;
    },
    /** Wire one key handler for the whole page; `keys` maps a key to a callback. */
    bindKeys(keys) {
      window.addEventListener('keydown', (event) => {
        if (event.key === ' ' || event.key === 'Enter') {
          endDayPressed = true;
          event.preventDefault();
          return;
        }
        const handler = keys[event.key.toLowerCase()];
        if (handler) handler();
      });
    },
  };
}
