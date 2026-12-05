import { LAYOUT, SCREENS } from '../config/layout.js';

// The screen in use and where everything goes on it (SS-16: landscape or portrait, chosen from the
// window's shape and switched while the game runs by src/layout/screenWatcher.js).

/** The game event a screen change is announced on, with the new layout. */
export const LAYOUT_EVENT = 'layout';

/** @typedef {{orientation: 'portrait' | 'landscape', width: number, height: number}} Screen */
/** @typedef {{x: number, y: number, width: number, height: number}} Playfield */
/**
 * Every part a scene reads. Parts only one screen has (the landscape side panels, the portrait top
 * bar and strip) are optional.
 * @typedef {typeof LAYOUT.landscape & {
 *   screen: Screen,
 *   course: {playfield: Playfield, rider: Record<string, {y: number}>},
 *   ui: typeof LAYOUT.landscape.ui & {topBar?: any, touchBar?: any},
 *   title: typeof LAYOUT.landscape.title & {logo: {small?: boolean}, hint: {wrap?: number}, debugHint: {wrap?: number}},
 *   courseIntro: typeof LAYOUT.landscape.courseIntro & {hint: {wrap?: number}},
 * }} Layout
 */

/**
 * The game's size for a window of this size, or null if the window has no size. Portrait height
 * follows the window's shape, within the configured range.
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

/** Turns every `bottom` into a `y` measured from the top of a box `height` tall. */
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
  if (!parts) throw new Error(`No layout for ${screen.orientation}`);
  const { course, ...rest } = parts;
  const { x, y, width, below } = course.playfield;
  const playfield = { x, y, width, height: screen.height - y - below };
  // The rider's heights are measured up from the playfield's bottom, in the playfield camera's view.
  const resolved = {
    course: { playfield, rider: resolve(course.rider, playfield.height) },
    ...resolve(rest, screen.height),
  };
  return /** @type {Layout} */ ({ screen, ...resolved });
}

/** The tallest playfield any screen can have, so ground strips never leave a gap after a rotation. */
export function tallestPlayfield() {
  const landscape = layoutFor({ orientation: 'landscape', ...SCREENS.landscape });
  const portrait = layoutFor({
    orientation: 'portrait',
    width: SCREENS.portrait.width,
    height: SCREENS.portrait.maxHeight,
  });
  return Math.max(landscape.course.playfield.height, portrait.course.playfield.height);
}

/** The screen a game without a window (unit tests, the sim, Node) starts with. */
const LANDSCAPE = /** @type {Screen} */ ({ orientation: 'landscape', ...SCREENS.landscape });

/** @type {Screen} */
let current = (typeof window !== 'undefined' && screenFor(window.innerWidth, window.innerHeight)) || { ...LANDSCAPE };

/** The screen in use. */
export function currentScreen() {
  return current;
}

/**
 * Use a new screen from now on. Returns true when it differs from the one in use.
 * @param {Screen} screen
 */
export function setScreen(screen) {
  const changed =
    screen.orientation !== current.orientation || screen.width !== current.width || screen.height !== current.height;
  current = { ...screen };
  return changed;
}

/** The layout in use. */
export function currentLayout() {
  return layoutFor(current);
}
