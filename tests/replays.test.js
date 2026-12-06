import { afterEach, describe, expect, it } from 'vitest';
import { RULES, RULES_VERSION } from '../src/config/rules.js';
import { bumpMessage, checkStored, readStored } from '../scripts/replayCheck.js';

// The rules-version guard (SS-14): the bot's stored run records must still verify under the rules
// version they were made with, so `npm test` fails when a change moves scores without a bump.

const canter = { ...RULES.scoring.pace.canter };

afterEach(() => {
  RULES.scoring.pace.canter = { ...canter };
});

describe('stored run records', () => {
  const stored = readStored();

  it('include a lost run past Day 1 and the furthest bot run', () => {
    const names = stored.map((s) => s.name);
    expect(names).toEqual(['best.json', 'lost.json']);
    const lost = stored.find((s) => s.name === 'lost.json');
    expect(lost?.record.result).toBe('lost');
    expect(lost?.record.days.length).toBeGreaterThanOrEqual(2);
  });

  it('still verify under this rules version', () => {
    const { checked, changed } = checkStored(stored);
    expect(changed).toEqual([]);
    expect(checked).toEqual(stored.filter((s) => s.rulesVersion === RULES_VERSION).map((s) => s.name));
    expect(checked.length).toBeGreaterThan(0);
  });

  it('fail, naming the file and asking for a bump, when a scoring value changes without one', () => {
    RULES.scoring.pace.canter = { num: 2, den: 1 };
    const { changed } = checkStored(stored);
    expect(changed.length).toBeGreaterThan(0);
    expect(changed[0]).toMatch(/^best\.json: Day 1 range/);
    const message = bumpMessage(changed);
    expect(message).toContain(`RULES_VERSION is still ${RULES_VERSION}`);
    expect(message).toContain('Raise RULES_VERSION');
  });

  it('skip records made under another rules version', () => {
    const old = stored.map((s) => ({ ...s, rulesVersion: RULES_VERSION - 1 }));
    expect(checkStored(old)).toEqual({
      checked: [],
      changed: [],
      skipped: [`best.json (rules version ${RULES_VERSION - 1})`, `lost.json (rules version ${RULES_VERSION - 1})`],
    });
  });
});
