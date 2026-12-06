import { describe, expect, it } from 'vitest';
import { createPlayer } from '../src/audio/player.js';
import { SOUND } from '../src/config/index.js';

/** @param {{loaded?: (key: string) => boolean, stored?: string | null}} [options] */
function fakes({ loaded = () => true, stored = null } = {}) {
  const calls = [];
  const handles = [];
  const manager = {
    play: (key, config) => calls.push(['play', key, config.volume]),
    add: (key) => {
      const handle = {
        key,
        playing: false,
        destroyed: false,
        play() {
          this.playing = true;
          calls.push(['add', key]);
        },
        stop() {
          this.playing = false;
        },
        destroy() {
          this.destroyed = true;
        },
      };
      handles.push(handle);
      return handle;
    },
    stopAll: () => calls.push(['stopAll']),
  };
  const data = new Map(stored === null ? [] : [[SOUND.storageKey, stored]]);
  const storage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
  let time = 0;
  const changes = [];
  const log = [];
  const player = createPlayer({
    manager,
    has: loaded,
    changed: (muted) => changes.push(muted),
    storage,
    now: () => time,
    log,
  });
  return { player, calls, handles, data, changes, log, advance: (ms) => (time += ms) };
}

describe('sound player', () => {
  it('drops sounds before the first input, and plays them after', () => {
    const { player, calls, log } = fakes();
    expect(player.play('uiSelect')).toBe(false);
    expect(calls).toEqual([]);
    player.unlock();
    expect(player.play('uiSelect')).toBe(true);
    expect(calls).toEqual([['play', 'uiSelect', SOUND.sounds.uiSelect.volume]]);
    expect(log.map((e) => e.key)).toEqual(['uiSelect']);
  });

  it('drops sounds while muted, and logs only the ones started', () => {
    const { player, calls, log } = fakes();
    player.unlock();
    player.setMuted(true);
    expect(player.play('crash')).toBe(false);
    player.setMuted(false);
    player.play('crash', 120);
    expect(calls.filter(([type]) => type === 'play')).toEqual([['play', 'crash', SOUND.sounds.crash.volume]]);
    expect(log).toEqual([{ key: 'crash', at: 120 }]);
  });

  it('stops everything when muting, saves the choice and tells the game', () => {
    const { player, calls, data, changes, handles } = fakes();
    player.unlock();
    player.play('bowDraw');
    player.setMuted();
    expect(player.muted()).toBe(true);
    expect(calls.at(-1)).toEqual(['stopAll']);
    expect(handles[0].destroyed).toBe(true);
    expect(data.get(SOUND.storageKey)).toBe('off');
    player.setMuted();
    expect(data.get(SOUND.storageKey)).toBe('on');
    expect(changes).toEqual([true, false]);
  });

  it('starts muted when the browser remembers it', () => {
    expect(fakes({ stored: 'off' }).player.muted()).toBe(true);
    expect(fakes({ stored: 'on' }).player.muted()).toBe(false);
    expect(fakes().player.muted()).toBe(false);
  });

  it("doesn't restart a sound within its gap", () => {
    const { player, log, advance } = fakes();
    player.unlock();
    const gap = SOUND.sounds.crowdCheer.gapMs;
    expect(player.play('crowdCheer')).toBe(true);
    advance(gap - 1);
    expect(player.play('crowdCheer')).toBe(false);
    advance(1);
    expect(player.play('crowdCheer')).toBe(true);
    // No gap: every start plays.
    expect(player.play('arrowMiss')).toBe(true);
    expect(player.play('arrowMiss')).toBe(true);
    expect(log.map((e) => e.key)).toEqual(['crowdCheer', 'crowdCheer', 'arrowMiss', 'arrowMiss']);
  });

  it('keeps the creak so a fire, a new draw or a stop ends it', () => {
    const { player, handles } = fakes();
    player.unlock();
    player.playTick({ sounds: ['bowDraw'], stopDraw: false }, 1);
    expect(handles[0].playing).toBe(true);
    player.playTick({ sounds: ['bowRelease'], stopDraw: true }, 2);
    expect(handles[0]).toMatchObject({ playing: false, destroyed: true });
    player.play('bowDraw');
    player.play('bowDraw');
    expect(handles[1].destroyed).toBe(true);
    expect(handles[2].playing).toBe(true);
    player.stopDraw();
    expect(handles[2].destroyed).toBe(true);
    player.stopDraw();
  });

  it("skips a sound that isn't loaded, and throws for an unknown key", () => {
    const { player, calls } = fakes({ loaded: (key) => key !== 'jump' });
    player.unlock();
    expect(player.play('jump')).toBe(false);
    expect(calls).toEqual([]);
    expect(() => player.play('noSuchSound')).toThrow(/Unknown sound/);
  });
});
