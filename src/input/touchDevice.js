// Whether this is a touch device, a phone or tablet (SS-16), so the touch controls show only there.
// True when the browser's primary pointer is coarse (a finger), or once any touch event has been seen
// (a touchscreen laptop, once it is actually touched). Set up once, at boot. Without a browser (unit
// tests, the sim) it stays false.

let touch = false;

/**
 * Start following touch from now on. Returns a function that stops.
 * @param {{matchMedia?: (query: string) => {matches: boolean}, addEventListener: Function, removeEventListener: Function} | undefined} [win] usually `window`
 */
export function trackTouchDevice(win = globalThis.window) {
  touch = win?.matchMedia?.('(pointer: coarse)').matches ?? false;
  const seen = () => {
    touch = true;
  };
  const options = { capture: true, passive: true };
  win?.addEventListener('touchstart', seen, options);
  return () => win?.removeEventListener('touchstart', seen, options);
}

/** True on a touch device (phone or tablet), or once the screen has been touched. */
export function hasTouch() {
  return touch;
}
