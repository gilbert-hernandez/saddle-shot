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
  // Touch (SS-16): virtual codes that the touch controls press and release in the same input as the
  // keys, so touch makes the same per-tick masks, taps and double taps as the keyboard.
  /** @type {Record<string, number>} code -> engine input bit */
  touch: {
    TouchSteerLeft: INPUT.STEER_LEFT,
    TouchSteerRight: INPUT.STEER_RIGHT,
    TouchSpur: INPUT.SPUR,
    TouchRein: INPUT.REIN,
    TouchDrawLeft: INPUT.DRAW_LEFT,
    TouchDrawRight: INPUT.DRAW_RIGHT,
    TouchJump: INPUT.JUMP,
  },
  // The thumb stick, in game px from where the touch began: sideways past `deadZone` steers; up or
  // down past `paceAt` holds spur or rein (the engine acts on the press, so come back and push again
  // to change pace again); the knob is drawn no further than `radius` from the center.
  stick: { deadZone: 10, paceAt: 28, radius: 40 },
};

/** Every code a ride's input takes: the keys and the touch controls' virtual codes. */
export const RIDE_KEYS = { ...CONTROLS.keys, ...CONTROLS.touch };
