import { describe, expect, it } from 'vitest';
import { soundsForTick, thunkFor } from '../src/audio/sfxFor.js';
import { crowdLevel } from '../src/core/crowd.js';

const landed = (x = 100) => ({ type: 'arrowLanded', tick: 1, side: 'left', x, y: 0, offField: false });
const hit = (ring, deadCenter = false) => ({
  type: 'targetHit',
  tick: 1,
  kind: 'butt_large',
  key: 1,
  ring,
  deadCenter,
  crowd: 1,
  base: ring,
  points: ring,
  x: 0,
  y: 0,
  dx: 0,
  dy: 0,
});
const crowd = (from, to, reason) => ({
  type: 'crowdChanged',
  tick: 1,
  from,
  to,
  multiplier: crowdLevel(to),
  reason,
});
const fired = { type: 'fired', tick: 1, side: 'left', range: 50, quiver: 11, volley: false };
/** One tick's result for hand-made events. */
const tick = (events) => soundsForTick(/** @type {any} */ (events));
const sounds = (events) => tick(events).sounds;

describe('soundsForTick', () => {
  it('plays the thunk for each ring band', () => {
    expect([3, 6, 9].map((ring) => sounds([landed(), hit(ring)]))).toEqual([
      ['arrowThunkOuter'],
      ['arrowThunkMid'],
      ['arrowThunkInner'],
    ]);
    expect([1, 4, 5, 7, 8, 10].map(thunkFor)).toEqual([
      'arrowThunkOuter',
      'arrowThunkOuter',
      'arrowThunkMid',
      'arrowThunkMid',
      'arrowThunkInner',
      'arrowThunkInner',
    ]);
  });

  it('adds the bell for dead center, with no miss thud', () => {
    expect(sounds([landed(), hit(10, true)])).toEqual(['arrowThunkInner', 'bullseye']);
  });

  it('plays the miss thud for a landing with nothing under it', () => {
    expect(sounds([landed()])).toEqual(['arrowMiss']);
  });

  it('tells a miss from a hit when two arrows land on one tick', () => {
    expect(sounds([landed(), landed(), hit(6)])).toEqual(['arrowMiss', 'arrowThunkMid']);
    expect(sounds([landed(), hit(6), landed()])).toEqual(['arrowThunkMid', 'arrowMiss']);
  });

  it('plays the sting for a penalty hit, with no miss thud', () => {
    const penalty = { type: 'penaltyHit', tick: 1, kind: 'spectator', key: 2, points: 20, x: 0, y: 0 };
    expect(sounds([landed(), penalty, crowd(3, 0, 'penalty')])).toEqual(['penaltyHit', 'crowdGroan']);
  });

  it('plays one twang and one thunk for a Royal Volley', () => {
    const volley = { ...fired, volley: true };
    expect(sounds([volley, volley, volley])).toEqual(['bowRelease']);
    expect(sounds([landed(90), hit(2), landed(100), hit(3), landed(110), hit(4)])).toEqual(['arrowThunkOuter']);
  });

  it('starts the creak on a draw and stops it on a fire or a cancel', () => {
    expect(tick([{ type: 'drawStarted', tick: 1, side: 'left' }])).toEqual({
      sounds: ['bowDraw'],
      stopDraw: false,
    });
    expect(tick([fired])).toEqual({ sounds: ['bowRelease'], stopDraw: true });
  });

  it('stops the creak and crashes when a crash cancels a draw', () => {
    const events = [
      { type: 'drawCancelled', tick: 1, side: 'right' },
      { type: 'crashed', tick: 1, kind: 'barrel', horseshoes: 2 },
      crowd(4, 0, 'crash'),
    ];
    expect(tick(events)).toEqual({ sounds: ['crash', 'crowdGroan'], stopDraw: true });
  });

  it('cheers only when the multiplier goes up a level', () => {
    expect(sounds([landed(), hit(9), crowd(1, 2, 'hit')])).toEqual(['arrowThunkInner']);
    expect(sounds([landed(), hit(9), crowd(2, 3, 'hit')])).toEqual(['arrowThunkInner', 'crowdCheer']);
  });

  it("doesn't groan when a Royal Volley spends the meter", () => {
    expect(sounds([{ ...fired, volley: true }, crowd(12, 6, 'volley')])).toEqual(['bowRelease']);
  });

  it('plays the rider, pickup and flow sounds', () => {
    const t = (type, extra = {}) => ({ type, tick: 1, ...extra });
    expect(sounds([t('paceChanged', { from: 'trot', to: 'canter' })])).toEqual(['paceUp']);
    expect(sounds([t('paceChanged', { from: 'gallop', to: 'canter' })])).toEqual(['paceDown']);
    expect(sounds([t('jumped')])).toEqual(['jump']);
    expect(sounds([t('landed')])).toEqual(['land']);
    expect(sounds([t('enteredMud')])).toEqual(['mudSplash']);
    expect(sounds([t('dryDraw', { side: 'left' })])).toEqual(['bowDry']);
    expect(sounds([t('volleyReady')])).toEqual(['royalVolley']);
    expect(sounds([t('pickedUp', { kind: 'bundle', quiver: 12 })])).toEqual(['pickupArrows']);
    expect(sounds([t('finished')])).toEqual(['courseClear']);
    expect(sounds([t('outOfHorseshoes')])).toEqual(['gameOver']);
    expect(sounds([t('timeUp')])).toEqual(['timeUp']);
  });

  it('plays nothing for a target passed by, a respawn or an unknown event', () => {
    const events = [
      { type: 'targetMissed', tick: 1, kind: 'butt_large', key: 3 },
      { type: 'respawned', tick: 1 },
      { type: 'somethingNew', tick: 1 },
    ];
    expect(tick(events)).toEqual({ sounds: [], stopDraw: false });
  });
});
