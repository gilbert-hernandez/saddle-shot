import { LAYOUT, SCREENS } from '../config/layout.js';

/** @typedef {{orientation: 'portrait' | 'landscape', width: number, height: number}} Screen */
/** @typedef {typeof LAYOUT.landscape & {screen: Screen}} Layout */

/**
 * The game's size for a window of this size, or null if the window has no size. Portrait height
 * follows the window's shape, within the configured range. Not used for switching until SS-16.
 * @returns {Screen | null}
 */
export function screenFor(width, height) {
  if (!(width > 0 && height > 0)) return null;
  if (width >= height) return { orientation: 'landscape', ...SCREENS.landscape };
  const { width: across, minHeight, maxHeight } = SCREENS.portrait;
  // Even, so centers are whole pixels.
  const fitting = Math.floor((across * height) / width / 2) * 2;
  return { orientation: 'portrait', width: across, height: Math.min(maxHeight, Math.max(minHeight, fitting)) };
}

/** Turns every `bottom` into a `y` measured from the top. */
function resolve(part, height) {
  if (typeof part !== 'object' || part === null) return part;
  const out = {};
  for (const [key, value] of Object.entries(part)) {
    if (key === 'bottom') out.y = height - value;
    else out[key] = resolve(value, height);
  }
  return out;
}

/**
 * Where everything goes on a screen.
 * @param {Screen} screen
 * @returns {Layout}
 */
export function layoutFor(screen) {
  const parts = LAYOUT[screen.orientation];
  if (!parts) throw new Error(`No layout for ${screen.orientation} yet`);
  return /** @type {Layout} */ ({ screen, ...resolve(parts, screen.height) });
}

/** The layout in use. Always landscape until SS-16 adds orientation switching. */
export function currentLayout() {
  return layoutFor({ orientation: 'landscape', ...SCREENS.landscape });
}
