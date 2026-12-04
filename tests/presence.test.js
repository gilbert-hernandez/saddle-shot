import { EventEmitter } from 'node:events';
import { describe, expect, it } from 'vitest';
import { isAway, trackPresence } from '../src/input/presence.js';

const NAMES = { BLUR: 'blur', HIDDEN: 'hidden', FOCUS: 'focus', VISIBLE: 'visible' };

describe('presence', () => {
  it('starts present, goes away on blur or hidden, and comes back on focus or visible', () => {
    const events = new EventEmitter();
    const stop = trackPresence(events, NAMES);
    expect(isAway()).toBe(false);
    events.emit('blur');
    expect(isAway()).toBe(true);
    events.emit('focus');
    expect(isAway()).toBe(false);
    events.emit('hidden');
    expect(isAway()).toBe(true);
    events.emit('visible');
    expect(isAway()).toBe(false);
    stop();
  });

  it('stops following the events once stopped', () => {
    const events = new EventEmitter();
    trackPresence(events, NAMES)();
    events.emit('blur');
    expect(isAway()).toBe(false);
    expect(events.listenerCount('blur')).toBe(0);
  });
});
