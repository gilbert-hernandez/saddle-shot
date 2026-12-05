import { describe, expect, it } from 'vitest';
import { hasTouch, trackTouchDevice } from '../src/input/touchDevice.js';

/** A stand-in for window: a primary pointer and listeners a test can fire. */
function stubWindow(coarse) {
  const listeners = new Map();
  return {
    listeners,
    matchMedia: (query) => ({ matches: query === '(pointer: coarse)' && coarse }),
    addEventListener: (name, fn) => listeners.set(name, fn),
    removeEventListener: (name) => listeners.delete(name),
  };
}

describe('touch device', () => {
  it('is true when the primary pointer is a finger (phone or tablet)', () => {
    const stop = trackTouchDevice(stubWindow(true));
    expect(hasTouch()).toBe(true);
    stop();
  });

  it('is false with a mouse (desktop, touchscreen laptop) until the screen is touched', () => {
    const win = stubWindow(false);
    const stop = trackTouchDevice(win);
    expect(hasTouch()).toBe(false);
    win.listeners.get('touchstart')();
    expect(hasTouch()).toBe(true);
    stop();
    expect(win.listeners.size).toBe(0);
  });

  it('is false without a browser', () => {
    trackTouchDevice(undefined)();
    expect(hasTouch()).toBe(false);
  });
});
