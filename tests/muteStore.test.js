import { describe, expect, it } from 'vitest';
import { loadMuted, saveMuted } from '../src/audio/muteStore.js';
import { SOUND } from '../src/config/index.js';

function memoryStorage() {
  const data = new Map();
  return {
    data,
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
  };
}

const throwing = {
  getItem() {
    throw new Error('SecurityError');
  },
  setItem() {
    throw new Error('QuotaExceededError');
  },
};

describe('mute storage', () => {
  it('is not muted when nothing is saved', () => {
    expect(loadMuted(memoryStorage())).toBe(false);
    expect(loadMuted(null)).toBe(false);
  });

  it('round-trips the choice under the configured key', () => {
    const storage = memoryStorage();
    expect(saveMuted(true, storage)).toBe(true);
    expect(storage.data.get(SOUND.storageKey)).toBe('off');
    expect(loadMuted(storage)).toBe(true);
    saveMuted(false, storage);
    expect(loadMuted(storage)).toBe(false);
  });

  it('treats a throwing storage as empty and never throws', () => {
    expect(loadMuted(throwing)).toBe(false);
    expect(saveMuted(true, throwing)).toBe(false);
    expect(saveMuted(true, null)).toBe(false);
  });
});
