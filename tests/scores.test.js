import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SCORES } from '../src/config/records.js';
import { RULES_VERSION } from '../src/config/rules.js';
import { FLOW } from '../src/config/flow.js';
import {
  bestLine,
  readLastRecord,
  recordFileName,
  recordRun,
  scoreEntry,
  scoreMode,
  showBest,
} from '../src/score/scores.js';

// High scores (SS-14) through Arcade Scores v1, with a Map-backed storage and a stub parent window.

const ARCADE_CLIENT = join(homedir(), 'Arcade/resources/js/scores/client/arcade-scores.js');
const KEY = 'arcade.scores.v1.saddle-shot';

/** A localStorage stand-in. @returns {any} */
function memoryStorage() {
  const map = new Map();
  return {
    map,
    getItem: (/** @type {string} */ k) => (map.has(k) ? map.get(k) : null),
    setItem: (/** @type {string} */ k, /** @type {string} */ v) => void map.set(k, String(v)),
    removeItem: (/** @type {string} */ k) => void map.delete(k),
  };
}

/** A storage whose every call throws, like a blocked private window. */
const throwingStorage = {
  getItem() {
    throw new Error('blocked');
  },
  setItem() {
    throw new Error('blocked');
  },
};

/**
 * A run record as the game makes it, trimmed to what high scores read.
 * @param {{score?: number, ticks?: number, days?: number, landed?: number, hits?: number, rulesVersion?: number}} [over]
 * @returns {any}
 */
function record({ score = 170, ticks = 5580, days = 2, landed = 20, hits = 15, rulesVersion = RULES_VERSION } = {}) {
  return {
    format: 'saddle-shot-run',
    recordVersion: 1,
    gameVersion: '0.1.5',
    rulesVersion,
    seed: 12345,
    result: 'lost',
    score,
    ticks,
    days: [],
    totals: {
      days,
      landed,
      hits,
      accuracy: landed === 0 ? null : Math.floor((hits * 100) / landed),
      bullseyes: 4,
      deadCenters: 1,
      crowdPeak: 3,
      paceBonus: 96,
    },
  };
}

/** Options with no parent window. */
const alone = (storage) => ({ storage, target: null });

beforeEach(() => {
  vi.stubGlobal('location', { origin: 'http://localhost:5177' });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('the Arcade client copy', () => {
  it.skipIf(!existsSync(ARCADE_CLIENT))('is identical to the Arcade reference client', () => {
    expect(readFileSync(new URL('../src/score/arcadeScores.js', import.meta.url), 'utf8')).toBe(
      readFileSync(ARCADE_CLIENT, 'utf8'),
    );
  });

  it('names its source and protocol version in its header', () => {
    const text = readFileSync(new URL('../src/score/arcadeScores.js', import.meta.url), 'utf8');
    expect(text.split('\n').slice(0, 3).join('\n')).toMatch(/protocol v1[\s\S]*Source: arcade repo/);
  });
});

describe('score entries', () => {
  it('use one mode per rules version', () => {
    expect(scoreMode(6)).toBe('tournament-r6');
    expect(scoreEntry(record()).mode).toBe(`tournament-r${RULES_VERSION}`);
  });

  it('carry the score, game version, time from ticks and eight whole-number stats', () => {
    const entry = scoreEntry(record());
    expect(entry).toEqual({
      game: 'saddle-shot',
      mode: `tournament-r${RULES_VERSION}`,
      score: 170,
      gameVersion: '0.1.5',
      timeMs: 93000,
      stats: {
        accuracy: 75,
        bullseyes: 4,
        deadCenters: 1,
        crowdPeak: 3,
        paceBonus: 96,
        days: 2,
        seed: 12345,
        rulesVersion: RULES_VERSION,
      },
    });
    for (const [key, value] of Object.entries(entry.stats)) {
      expect(key).toMatch(/^[A-Za-z0-9]+$/);
      expect(Number.isSafeInteger(value)).toBe(true);
    }
  });

  it('leave accuracy out when no arrow landed', () => {
    const { stats } = scoreEntry(record({ landed: 0, hits: 0 }));
    expect(stats).not.toHaveProperty('accuracy');
    expect(Object.keys(stats)).toHaveLength(7);
  });

  it('round the time down', () => {
    expect(scoreEntry(record({ ticks: 61 })).timeMs).toBe(1016);
  });
});

describe('bests', () => {
  it('make the first run a new best, shown afterwards', () => {
    const storage = memoryStorage();
    expect(showBest(RULES_VERSION, alone(storage))).toBeNull();
    expect(recordRun(record({ score: 300 }), alone(storage))).toEqual({ best: 300, isNew: true });
    expect(showBest(RULES_VERSION, alone(storage))).toBe(300);
  });

  it('keep a higher best, and a tie is not a new best', () => {
    const storage = memoryStorage();
    recordRun(record({ score: 450 }), alone(storage));
    expect(recordRun(record({ score: 300 }), alone(storage))).toEqual({ best: 450, isNew: false });
    expect(recordRun(record({ score: 450 }), alone(storage))).toEqual({ best: 450, isNew: false });
    expect(showBest(RULES_VERSION, alone(storage))).toBe(450);
  });

  it('never compare across rules versions', () => {
    const storage = memoryStorage();
    recordRun(record({ score: 450, rulesVersion: 6 }), alone(storage));
    expect(showBest(7, alone(storage))).toBeNull();
    expect(recordRun(record({ score: 300, rulesVersion: 7 }), alone(storage))).toEqual({ best: 300, isNew: true });
    expect(showBest(6, alone(storage))).toBe(450);
  });

  it('write only the Arcade key for saddle-shot and the last record', () => {
    const storage = memoryStorage();
    const run = record();
    recordRun(run, alone(storage));
    expect([...storage.map.keys()].sort()).toEqual([KEY, SCORES.lastRecordKey].sort());
    expect(readLastRecord(alone(storage))).toEqual(run);
    const stored = JSON.parse(storage.map.get(KEY));
    expect(stored.pending).toHaveLength(1);
    expect(stored.pending[0]).toMatchObject({ v: 1, game: 'saddle-shot', score: 170, timeMs: 93000 });
  });
});

describe('the Arcade page', () => {
  it('gets one arcade:score message when the game is framed', () => {
    const storage = memoryStorage();
    const target = { postMessage: vi.fn() };
    recordRun(record(), { storage, target });
    expect(target.postMessage).toHaveBeenCalledTimes(1);
    const [message, origin] = target.postMessage.mock.calls[0];
    expect(origin).toBe('http://localhost:5177');
    expect(message).toMatchObject({ type: 'arcade:score', game: 'saddle-shot', score: 170 });
    expect(message.id).toBe(JSON.parse(storage.map.get(KEY)).pending[0].id);
  });

  it('gets nothing when the game is standalone', () => {
    const storage = memoryStorage();
    recordRun(record(), alone(storage));
    expect(JSON.parse(storage.map.get(KEY)).pending).toHaveLength(1);
  });
});

describe('storage failures', () => {
  it.each([
    ['throws', () => throwingStorage],
    [
      'holds bad JSON',
      () => {
        const s = memoryStorage();
        s.map.set(KEY, '{not json');
        s.map.set(SCORES.lastRecordKey, '{not json');
        return s;
      },
    ],
    ['is missing', () => null],
  ])('show no best and never throw when storage %s, and still post when framed', (_name, make) => {
    const storage = /** @type {any} */ (make());
    const target = { postMessage: vi.fn() };
    expect(showBest(RULES_VERSION, { storage, target: null })).toBeNull();
    expect(readLastRecord({ storage })).toBeNull();
    const result = recordRun(record(), { storage, target });
    expect(result.isNew).toBe(storage === null || storage === throwingStorage ? false : true);
    expect(target.postMessage).toHaveBeenCalledTimes(1);
  });
});

describe('end screen helpers', () => {
  it('show NEW BEST, BEST n, or nothing when no best can be read', () => {
    expect(bestLine({ best: 520, isNew: true }, FLOW)).toBe('NEW BEST');
    expect(bestLine({ best: 450, isNew: false }, FLOW)).toBe('BEST 450');
    expect(bestLine({ best: null, isNew: false }, FLOW)).toBeNull();
  });

  it('name the downloaded record after its seed and score', () => {
    expect(recordFileName({ seed: 12345, score: 170 })).toBe('saddle-shot-12345-170.json');
  });
});
