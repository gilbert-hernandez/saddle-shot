import { describe, expect, it } from 'vitest';
import { CONTROLS } from '../src/config/controls.js';
import { INPUT } from '../src/core/input.js';
import KeyboardInput from '../src/input/keyboard.js';

describe('keyboard input', () => {
  it('maps the course keys to engine bits', () => {
    expect(CONTROLS.keys).toEqual({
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
    });
    expect(CONTROLS.keys.KeyQ).toBeUndefined();
    expect(CONTROLS.keys.KeyE).toBeUndefined();
  });

  it('sets a held key on every tick until released', () => {
    const input = new KeyboardInput();
    input.press('KeyD');
    expect([input.mask(), input.mask(), input.mask()]).toEqual([
      INPUT.STEER_RIGHT,
      INPUT.STEER_RIGHT,
      INPUT.STEER_RIGHT,
    ]);
    input.release('KeyD');
    expect(input.mask()).toBe(0);
  });

  it('keeps a tap shorter than a tick for the next tick only', () => {
    const input = new KeyboardInput();
    input.press('KeyW');
    input.release('KeyW');
    expect(input.mask()).toBe(INPUT.SPUR);
    expect(input.mask()).toBe(0);
  });

  it('ignores auto-repeat and duplicate presses', () => {
    const input = new KeyboardInput();
    input.press('KeyW');
    expect(input.mask()).toBe(INPUT.SPUR);
    input.press('KeyW', true);
    input.press('KeyW');
    input.release('KeyW');
    expect(input.mask()).toBe(0);
  });

  it('holds a bit while any of its keys is down', () => {
    const input = new KeyboardInput();
    input.press('KeyA');
    input.press('ArrowLeft');
    input.mask();
    input.release('KeyA');
    expect(input.mask()).toBe(INPUT.STEER_LEFT);
    input.release('ArrowLeft');
    expect(input.mask()).toBe(0);
  });

  it('ignores keys that are not controls', () => {
    const input = new KeyboardInput();
    for (const code of ['KeyQ', 'KeyE', 'Escape', 'Enter', 'KeyT']) input.press(code);
    expect(input.mask()).toBe(0);
  });

  it('sets both draw bits when J and K are pressed on one tick', () => {
    const input = new KeyboardInput();
    input.press('KeyJ');
    input.press('KeyK');
    expect(input.mask()).toBe(INPUT.DRAW_LEFT | INPUT.DRAW_RIGHT);
  });

  it('forgets held keys and taps on releaseAll; a key still down acts only once pressed again', () => {
    const input = new KeyboardInput();
    input.press('KeyD');
    input.press('Space');
    input.releaseAll();
    expect(input.mask()).toBe(0);
    // Still physically down: the system only repeats it, which is ignored.
    input.press('KeyD', true);
    expect(input.mask()).toBe(0);
    // Its keyup arrives later and is harmless; a new press acts again.
    input.release('KeyD');
    input.press('KeyD');
    expect(input.mask()).toBe(INPUT.STEER_RIGHT);
  });

  it('keeps a second tap that would run into the first apart by one tick', () => {
    const input = new KeyboardInput();
    input.press('KeyW');
    input.release('KeyW');
    expect(input.mask()).toBe(INPUT.SPUR);
    input.press('KeyW');
    input.release('KeyW');
    // Two SPUR ticks in a row would be one press to the engine: a gap, then the second press.
    expect([input.mask(), input.mask(), input.mask()]).toEqual([0, INPUT.SPUR, 0]);
  });

  it('lets go of a held draw for a tick when it is released and taken up again between ticks', () => {
    const input = new KeyboardInput();
    input.press('KeyK');
    expect(input.mask()).toBe(INPUT.DRAW_RIGHT);
    input.release('KeyK');
    input.press('KeyK');
    expect([input.mask(), input.mask()]).toEqual([0, INPUT.DRAW_RIGHT]);
  });

  it('leaves other bits alone while one waits', () => {
    const input = new KeyboardInput();
    input.press('KeyW');
    input.release('KeyW');
    input.mask();
    input.press('KeyW');
    input.release('KeyW');
    input.press('KeyD');
    expect([input.mask(), input.mask()]).toEqual([INPUT.STEER_RIGHT, INPUT.STEER_RIGHT | INPUT.SPUR]);
  });
});
