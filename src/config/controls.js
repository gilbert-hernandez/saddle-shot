import { INPUT } from '../core/input.js';

// Keyboard controls in a course, by key position (KeyboardEvent.code), so they sit in the same place
// on any keyboard layout. Esc (pause) and the debug keys are handled by the Course scene.
export const CONTROLS = {
  /** @type {Record<string, number>} code -> engine input bit */
  keys: {
    KeyA: INPUT.STEER_LEFT,
    ArrowLeft: INPUT.STEER_LEFT,
    KeyD: INPUT.STEER_RIGHT,
    ArrowRight: INPUT.STEER_RIGHT,
    KeyW: INPUT.SPUR,
    ArrowUp: INPUT.SPUR,
    KeyS: INPUT.REIN,
    ArrowDown: INPUT.REIN,
    KeyJ: INPUT.DRAW_LEFT,
    KeyK: INPUT.DRAW_RIGHT,
    Space: INPUT.JUMP,
  },
  // Keys the browser would scroll the page with (Phaser key names).
  captured: 'LEFT,RIGHT,UP,DOWN,SPACE',
};
