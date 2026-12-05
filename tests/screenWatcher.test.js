import { afterEach, describe, expect, it } from 'vitest';
import { LAYOUT_EVENT, currentScreen, setScreen } from '../src/layout/layout.js';
import { createScreenWatcher } from '../src/layout/screenWatcher.js';

/** A stand-in game's scale manager that records resizes. */
function stubGame() {
  const resizes = [];
  return { resizes, scale: { setGameSize: (width, height) => resizes.push([width, height]) } };
}

describe('screen watcher (SS-16)', () => {
  afterEach(() => setScreen({ orientation: 'landscape', width: 960, height: 540 }));

  const setup = () => {
    const game = stubGame();
    const emitted = [];
    const size = { width: 1280, height: 720 };
    const watcher = createScreenWatcher(
      { scale: game.scale, events: { emit: (name, layout) => emitted.push([name, layout]) } },
      () => size,
    );
    return { game, emitted, size, watcher };
  };

  it('does nothing while the screen stays the same', () => {
    const { game, emitted, size, watcher } = setup();
    expect(watcher.check()).toBe(false);
    size.width = 1920;
    size.height = 1080;
    expect(watcher.check()).toBe(false);
    expect(game.resizes).toEqual([]);
    expect(emitted).toEqual([]);
  });

  it('resizes the game and announces the layout once on a rotation', () => {
    const { game, emitted, size, watcher } = setup();
    size.width = 390;
    size.height = 844;
    expect(watcher.check()).toBe(true);
    expect(watcher.check()).toBe(false);
    expect(game.resizes).toEqual([[360, 778]]);
    expect(emitted).toHaveLength(1);
    expect(emitted[0][0]).toBe(LAYOUT_EVENT);
    expect(emitted[0][1].screen).toEqual({ orientation: 'portrait', width: 360, height: 778 });
    expect(currentScreen().orientation).toBe('portrait');
  });

  it('follows a portrait height change, and ignores a window with no size', () => {
    const { game, emitted, size, watcher } = setup();
    size.width = 390;
    size.height = 844;
    watcher.check();
    size.height = 700;
    expect(watcher.check()).toBe(true);
    expect(game.resizes.at(-1)).toEqual([360, 646]);
    size.width = 0;
    expect(watcher.check()).toBe(false);
    expect(emitted).toHaveLength(2);
  });
});
