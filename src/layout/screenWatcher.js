import { LAYOUT_EVENT, currentLayout, screenFor, setScreen } from './layout.js';

// SS-16: follows the window and switches the game between landscape and portrait (or to a new
// portrait height) while it runs. It measures the game's element, which the page keeps inside the
// safe-area insets, picks the screen for its shape, resizes the game and announces the new layout on
// the game's events (scenes follow it through followLayout). Checks run at most once per frame.

/**
 * @typedef {{
 *   scale: {setGameSize: (width: number, height: number) => unknown},
 *   events: {emit: (name: string, ...args: any[]) => unknown},
 * }} GameLike
 */

/**
 * The decision part, without listeners: `check()` measures, and when the screen changed resizes the
 * game and emits the layout event. Returns whether it changed.
 * @param {GameLike} game
 * @param {() => {width: number, height: number}} measure
 */
export function createScreenWatcher(game, measure) {
  return {
    check() {
      const { width, height } = measure();
      const screen = screenFor(width, height);
      if (!screen || !setScreen(screen)) return false;
      game.scale.setGameSize(screen.width, screen.height);
      game.events.emit(LAYOUT_EVENT, currentLayout());
      return true;
    },
  };
}

/**
 * Start following the window: resizes, rotations and the visual viewport.
 * @param {GameLike} game
 * @param {HTMLElement} element the game's parent element
 * @param {Window} [win]
 */
export function watchScreen(game, element, win = window) {
  const watcher = createScreenWatcher(game, () => element.getBoundingClientRect());
  let queued = false;
  const schedule = () => {
    if (queued) return;
    queued = true;
    win.requestAnimationFrame(() => {
      queued = false;
      watcher.check();
    });
  };
  win.addEventListener('resize', schedule);
  win.addEventListener('orientationchange', schedule);
  win.visualViewport?.addEventListener('resize', schedule);
  schedule();
  return watcher;
}
