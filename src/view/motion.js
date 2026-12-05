// Whether the player asked for reduced motion (SS-18): the browser's `prefers-reduced-motion: reduce`.
// Screen shakes and hit-stops are skipped while it is on; every other effect plays as usual. Set up
// once, at boot, and kept current when the setting changes. Without a browser (unit tests, the sim)
// it stays false.

const QUERY = '(prefers-reduced-motion: reduce)';

let reduced = false;

/**
 * Start following the reduced-motion setting from now on. Returns a function that stops.
 * @param {{matchMedia?: (query: string) => {matches: boolean, addEventListener?: Function, removeEventListener?: Function}} | undefined} [win] usually `window`
 */
export function trackReducedMotion(win = globalThis.window) {
  const media = win?.matchMedia?.(QUERY);
  reduced = media?.matches ?? false;
  const changed = (/** @type {{matches: boolean}} */ event) => {
    reduced = event.matches;
  };
  media?.addEventListener?.('change', changed);
  return () => media?.removeEventListener?.('change', changed);
}

/** True while the browser prefers reduced motion. */
export function reducedMotion() {
  return reduced;
}
