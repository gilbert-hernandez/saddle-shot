import { describe, expect, it } from 'vitest';
import { reducedMotion, trackReducedMotion } from '../src/view/motion.js';

/** A stand-in for window whose reduced-motion query a test can change. */
function stubWindow(matches) {
  const listeners = new Map();
  const media = {
    matches,
    addEventListener: (name, fn) => listeners.set(name, fn),
    removeEventListener: (name) => listeners.delete(name),
  };
  return {
    listeners,
    matchMedia: (query) => (query === '(prefers-reduced-motion: reduce)' ? media : { matches: false }),
  };
}

describe('reduced motion (SS-18)', () => {
  it('follows the browser setting', () => {
    const stop = trackReducedMotion(stubWindow(true));
    expect(reducedMotion()).toBe(true);
    stop();
    trackReducedMotion(stubWindow(false))();
    expect(reducedMotion()).toBe(false);
  });

  it('changes when the setting changes, until stopped', () => {
    const win = stubWindow(false);
    const stop = trackReducedMotion(win);
    win.listeners.get('change')({ matches: true });
    expect(reducedMotion()).toBe(true);
    win.listeners.get('change')({ matches: false });
    expect(reducedMotion()).toBe(false);
    stop();
    expect(win.listeners.size).toBe(0);
  });

  it('is false without a browser', () => {
    trackReducedMotion(undefined)();
    expect(reducedMotion()).toBe(false);
  });
});
