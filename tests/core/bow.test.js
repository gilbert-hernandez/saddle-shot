import { describe, expect, it } from 'vitest';
import { RULES, SUB } from '../../src/config/rules.js';
import { MAX_DRAW, aimFor, aimOf, arrowPosition, buildArrow, drawRange, wobbleAmount } from '../../src/core/bow.js';
import { INPUT, createState, fingerprint, step } from '../../src/core/engine.js';
import { fixtureCourse, numbersIn, run } from './helpers.js';

const { minDrawTicks, fullDrawTicks, minRange, maxRange, arrowSpeed, wobble } = RULES.bow;
const [TROT, , GALLOP] = RULES.paceSpeeds;
const X = 176 * SUB;
const Y = 1000 * SUB;

/** @param {Partial<Parameters<typeof buildArrow>[0]>} shot */
const shoot = (shot) =>
  buildArrow({ side: 1, x: X, y: Y, speed: TROT, pace: 'trot', draw: fullDrawTicks, rng: 7, ...shot });

describe('bow rules', () => {
  it('ranges from minRange at the minimum draw to maxRange at full draw and past it', () => {
    expect(drawRange(minDrawTicks)).toBe(minRange * SUB);
    expect(drawRange(1)).toBe(minRange * SUB);
    expect(drawRange(fullDrawTicks)).toBe(maxRange * SUB);
    expect(drawRange(MAX_DRAW)).toBe(maxRange * SUB);
    const half = drawRange((minDrawTicks + fullDrawTicks) / 2);
    expect(half).toBeGreaterThan(minRange * SUB);
    expect(half).toBeLessThan(maxRange * SUB);
    for (let d = 1; d < fullDrawTicks; d += 1) expect(drawRange(d + 1)).toBeGreaterThanOrEqual(drawRange(d));
  });

  it('gives integers only', () => {
    for (let d = 0; d <= MAX_DRAW; d += 1) {
      expect(Number.isInteger(drawRange(d))).toBe(true);
      expect(Number.isInteger(wobbleAmount(d))).toBe(true);
      for (const n of numbersIn(shoot({ draw: d, rng: d * 31 }))) expect(Number.isInteger(n)).toBe(true);
    }
  });

  it('flies for a time set by the sideways distance only, drifting at the release speed', () => {
    const trot = shoot({ speed: TROT }).arrow;
    const gallop = shoot({ speed: GALLOP }).arrow;
    expect(trot.flight).toBe(Math.ceil((maxRange * SUB) / arrowSpeed));
    expect(gallop.flight).toBe(trot.flight);
    expect(trot.toX).toBe(X + maxRange * SUB);
    expect(gallop.toX).toBe(trot.toX);
    expect(trot.toY - Y).toBe(TROT * trot.flight);
    expect(gallop.toY - Y).toBe(GALLOP * gallop.flight);
    expect(shoot({ side: -1 }).arrow.toX).toBe(X - maxRange * SUB);
  });

  it('has no wobble and draws no random numbers at or before full draw', () => {
    expect(wobbleAmount(fullDrawTicks)).toBe(0);
    for (const draw of [minDrawTicks, 20, fullDrawTicks]) {
      const { arrow, rng } = shoot({ draw, rng: 99 });
      expect(rng).toBe(99);
      expect(arrow.toX).toBe(X + drawRange(draw));
    }
  });

  it('wobbles past full draw, growing to the cap', () => {
    expect(wobbleAmount(fullDrawTicks + wobble.den)).toBe(wobble.num);
    expect(wobbleAmount(MAX_DRAW)).toBe(wobble.max);
    expect(wobbleAmount(MAX_DRAW + 100)).toBe(wobble.max);
  });

  it('keeps wobbled landings within the cap, not always on the clean spot', () => {
    const clean = shoot({}).arrow;
    const cap = wobble.max * SUB;
    let shifted = 0;
    for (let seed = 0; seed < 200; seed += 1) {
      const { arrow, rng } = shoot({ draw: MAX_DRAW, rng: seed });
      expect(rng).not.toBe(seed);
      expect(Math.abs(arrow.toX - clean.toX)).toBeLessThanOrEqual(cap);
      const drift = TROT * arrow.flight;
      expect(Math.abs(arrow.toY - (Y + drift))).toBeLessThanOrEqual(cap);
      if (arrow.toX !== clean.toX || arrow.toY !== clean.toY) shifted += 1;
    }
    expect(shifted).toBeGreaterThan(150);
  });

  it('lands in the same spot for the same seed', () => {
    expect(shoot({ draw: MAX_DRAW, rng: 5 })).toEqual(shoot({ draw: MAX_DRAW, rng: 5 }));
  });

  it('interpolates its position between its endpoints', () => {
    const { arrow } = shoot({});
    expect(arrowPosition(arrow)).toEqual({ x: arrow.fromX, y: arrow.fromY });
    expect(arrowPosition({ ...arrow, age: arrow.flight })).toEqual({ x: arrow.toX, y: arrow.toY });
    const mid = arrowPosition({ ...arrow, age: arrow.flight >> 1 });
    expect(mid.x).toBeGreaterThan(arrow.fromX);
    expect(mid.x).toBeLessThan(arrow.toX);
  });
});

const { DRAW_LEFT: DL, DRAW_RIGHT: DR, SPUR } = INPUT;
const { reloadTicks } = RULES.bow;

/**
 * Play [mask, ticks] pairs on open ground; returns the final state and every event.
 * @param {[number, number][]} script
 */
function play(script, state = createState(1)) {
  const events = [];
  for (const [mask, ticks] of script) {
    const out = run(state, mask, ticks);
    state = out.state;
    events.push(...out.events);
  }
  return { state, events };
}

/** @param {any[]} events @param {string} type */
const ofType = (events, type) => events.filter((e) => e.type === type);

describe('bow in the engine', () => {
  it('starts a run with a full quiver and an idle bow', () => {
    const state = createState(1);
    expect(state.quiver).toBe(12);
    expect(state.bow).toEqual({ side: 0, draw: 0, reload: 0 });
    expect(state.arrows).toEqual([]);
    expect(state.picked).toEqual([]);
  });

  it('draws while held and fires on release', () => {
    const { state, events } = play([
      [DR, 30],
      [0, 1],
    ]);
    expect(ofType(events, 'drawStarted')).toEqual([{ type: 'drawStarted', tick: 0, side: 'right' }]);
    expect(ofType(events, 'fired')).toEqual([
      { type: 'fired', tick: 30, side: 'right', range: drawRange(30), quiver: 11, volley: false },
    ]);
    expect(state.quiver).toBe(11);
    expect(state.arrows).toHaveLength(1);
    expect(state.arrows[0].side).toBe(1);
    expect(state.bow).toEqual({ side: 0, draw: 0, reload: reloadTicks });
  });

  it('cancels a draw shorter than the minimum and keeps the arrow', () => {
    const { state, events } = play([
      [DL, minDrawTicks - 1],
      [0, 1],
    ]);
    expect(ofType(events, 'drawCancelled')).toEqual([{ type: 'drawCancelled', tick: minDrawTicks - 1, side: 'left' }]);
    expect(ofType(events, 'fired')).toEqual([]);
    expect(state.quiver).toBe(12);
    expect(state.bow.reload).toBe(0);
  });

  it('starts nothing when both sides are pressed together', () => {
    const { state, events } = play([
      [DL | DR, 30],
      [0, 1],
    ]);
    expect(events).toEqual([]);
    expect(state.quiver).toBe(12);
  });

  it('ignores the other side while drawing', () => {
    const { state, events } = play([
      [DL, 10],
      [DL | DR, 10],
      [DL, 10],
      [0, 1],
    ]);
    expect(ofType(events, 'drawStarted')).toHaveLength(1);
    expect(ofType(events, 'fired')).toEqual([
      { type: 'fired', tick: 30, side: 'left', range: drawRange(30), quiver: 11, volley: false },
    ]);
    expect(state.quiver).toBe(11);
  });

  it('ignores a press during the reload', () => {
    const { state, events } = play([
      [DR, 20],
      [0, 2],
      [DR, 5],
      [0, reloadTicks],
    ]);
    expect(ofType(events, 'drawStarted')).toHaveLength(1);
    expect(state.quiver).toBe(11);
  });

  it('starts a draw held through the reload on the first ready tick', () => {
    const { events } = play([
      [DR, 20],
      [0, 1],
      [DL, reloadTicks + 5],
    ]);
    const starts = ofType(events, 'drawStarted');
    expect(starts).toHaveLength(2);
    expect(starts[1]).toEqual({ type: 'drawStarted', tick: 20 + reloadTicks, side: 'left' });
  });

  it('empties the quiver in 12 shots, then reports a dry draw', () => {
    /** @type {[number, number][]} */
    const shot = [
      [DR, 10],
      [0, reloadTicks],
    ];
    const script = /** @type {[number, number][]} */ ([]);
    for (let i = 0; i < 12; i += 1) script.push(...shot);
    script.push([DR, 10], [0, 1]);
    const { state, events } = play(script);
    expect(ofType(events, 'fired').map((e) => e.quiver)).toEqual([11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]);
    expect(ofType(events, 'dryDraw')).toHaveLength(1);
    expect(ofType(events, 'drawStarted')).toHaveLength(12);
    expect(state.quiver).toBe(0);
  });

  it('lands each arrow its flight time after the fire tick, where it said it would', () => {
    const { state } = play([
      [DR, fullDrawTicks],
      [0, 1],
    ]);
    const [arrow] = state.arrows;
    const fireTick = fullDrawTicks;
    const { events } = play([[0, arrow.flight]], state);
    const landed = ofType(events, 'arrowLanded');
    expect(landed).toEqual([
      {
        type: 'arrowLanded',
        tick: fireTick + arrow.flight,
        side: 'right',
        x: arrow.toX,
        y: arrow.toY,
        offField: true, // 176 + 200 px from the middle of the trail is past the 352 px edge
      },
    ]);
    expect(landed[0].x - arrow.fromX).toBe(maxRange * SUB);
    const flown = play([[0, arrow.flight]], state).state;
    expect(flown.arrows).toEqual([]);
  });

  it('keeps an arrow on course when the pace changes in flight', () => {
    const fired = play([
      [DR, fullDrawTicks],
      [0, 1],
    ]).state;
    const [arrow] = fired.arrows;
    const calm = ofType(play([[0, arrow.flight]], fired).events, 'arrowLanded');
    const spurred = ofType(
      play(
        [
          [SPUR, 1],
          [0, 1],
          [SPUR, 1],
          [0, arrow.flight],
        ],
        fired,
      ).events,
      'arrowLanded',
    );
    expect(spurred[0].x).toBe(calm[0].x);
    expect(spurred[0].y).toBe(calm[0].y);
  });

  it('drifts farther ahead at Gallop than at Trot', () => {
    const atTrot = play([
      [DR, fullDrawTicks],
      [0, 1],
    ]).state.arrows[0];
    const galloping = play([
      [SPUR, 1],
      [0, 1],
      [SPUR, 1],
      [0, 120],
      [DR, fullDrawTicks],
      [0, 1],
    ]).state.arrows[0];
    expect(galloping.flight).toBe(atTrot.flight);
    expect(galloping.toX - galloping.fromX).toBe(atTrot.toX - atTrot.fromX);
    expect(galloping.toY - galloping.fromY).toBeGreaterThan(atTrot.toY - atTrot.fromY);
  });

  it('reports a full-draw shot left from the left trail edge as off the playfield', () => {
    const { state } = play([
      [INPUT.STEER_LEFT, 60],
      [DL | INPUT.STEER_LEFT, fullDrawTicks],
      [0, 1],
    ]);
    const { events } = play([[0, state.arrows[0].flight]], state);
    expect(ofType(events, 'arrowLanded')[0].offField).toBe(true);
    const near = play([
      [DR, 20],
      [0, 60],
    ]).events;
    expect(ofType(near, 'arrowLanded')[0].offField).toBe(false);
  });

  it('lands two arrows in flight in order', () => {
    const { events } = play([
      [DR, fullDrawTicks],
      [0, reloadTicks],
      [DL, fullDrawTicks],
      [0, 60],
    ]);
    const landed = ofType(events, 'arrowLanded');
    expect(landed.map((e) => e.side)).toEqual(['right', 'left']);
    expect(landed[0].tick).toBeLessThan(landed[1].tick);
  });

  it('replays an overheld shot to the same spot and draws on the run RNG only then', () => {
    const over = /** @type {[number, number][]} */ ([
      [DR, fullDrawTicks + 30],
      [0, 60],
    ]);
    const a = play(over);
    const b = play(over);
    expect(ofType(a.events, 'arrowLanded')).toEqual(ofType(b.events, 'arrowLanded'));
    expect(a.state.rng).not.toBe(createState(1).rng);
    const clean = play([
      [DR, fullDrawTicks],
      [0, 60],
    ]);
    expect(clean.state.rng).toBe(createState(1).rng);
  });
});

describe('bow during crashes and after the run', () => {
  const barrel = fixtureCourse(['.....b.....']);

  /** Ticks until the rider (no input, middle lane) crashes into the barrel. */
  function crashTick() {
    let state = createState(1);
    for (;;) {
      const out = step(state, 0, barrel);
      if (out.events.some((e) => e.type === 'crashed')) return state.tick;
      state = out.state;
    }
  }

  /** @param {[number, number][]} script */
  const playOn = (script, state = createState(1)) => {
    const events = [];
    for (const [mask, ticks] of script) {
      const out = run(state, mask, ticks, barrel);
      state = out.state;
      events.push(...out.events);
    }
    return { state, events };
  };

  it('cancels a draw on a crash and keeps the arrow', () => {
    const t = crashTick();
    const { state, events } = playOn([[DR, t + 1]]);
    expect(ofType(events, 'crashed')).toHaveLength(1);
    expect(ofType(events, 'drawCancelled')).toEqual([{ type: 'drawCancelled', tick: t, side: 'right' }]);
    expect(state.quiver).toBe(12);
    expect(state.bow.side).toBe(0);
  });

  it("doesn't draw during a crash, or after it from a bit held through it, until pressed again", () => {
    const t = crashTick();
    const crash = RULES.crash.ticks;
    const held = playOn([
      [DR, t + 1 + crash + 30],
      [0, 1],
    ]);
    expect(ofType(held.events, 'drawStarted')).toHaveLength(1);
    expect(ofType(held.events, 'fired')).toEqual([]);
    expect(held.state.quiver).toBe(12);

    const tapped = playOn([
      [0, t + 1],
      [DL, 5],
      [0, 5],
      [DL, 10],
      [0, 1],
    ]);
    expect(ofType(tapped.events, 'drawStarted')).toEqual([]);

    const again = playOn(
      [
        [0, 1],
        [DR, 10],
        [0, 1],
      ],
      held.state,
    );
    expect(ofType(again.events, 'fired')).toHaveLength(1);
  });

  it('lands an arrow fired just before a crash, during the crash', () => {
    const t = crashTick();
    const fired = playOn([
      [DR, t - 1],
      [0, 1],
    ]).state;
    const [arrow] = fired.arrows;
    expect(arrow).toBeDefined();
    const { state, events } = playOn([[0, arrow.flight]], fired);
    expect(ofType(events, 'crashed')).toHaveLength(1);
    expect(state.rider.crash).toBeGreaterThan(0);
    expect(ofType(events, 'arrowLanded')).toEqual([
      expect.objectContaining({ x: arrow.toX, y: arrow.toY, tick: t - 1 + arrow.flight }),
    ]);
  });

  it('lands arrows after the run is over and starts no draws', () => {
    const fired = play([
      [DR, fullDrawTicks],
      [0, 1],
    ]).state;
    const over = { ...fired, over: true, bow: { ...fired.bow, reload: 0 } };
    const { state, events } = play(
      [
        [DR, 5],
        [0, 5],
        [DR, fired.arrows[0].flight],
      ],
      over,
    );
    expect(ofType(events, 'arrowLanded')).toHaveLength(1);
    expect(ofType(events, 'drawStarted')).toEqual([]);
    expect(ofType(events, 'dryDraw')).toEqual([]);
    expect(state.arrows).toEqual([]);
  });
});

describe('aim prediction', () => {
  it('matches a clean release exactly, at any pace and draw up to full', () => {
    for (const speed of RULES.paceSpeeds) {
      for (const draw of [minDrawTicks, (minDrawTicks + fullDrawTicks) >> 1, fullDrawTicks]) {
        for (const side of /** @type {(-1 | 1)[]} */ ([-1, 1])) {
          const aim = aimFor({ side, x: X, y: Y, speed, draw });
          const { arrow } = shoot({ side, speed, draw });
          expect([arrow.toX, arrow.toY, arrow.flight]).toEqual([aim.x, aim.y, aim.flight]);
          expect(aim.wobble).toBe(0);
        }
      }
    }
  });

  it('matches the release in the engine, from the state the release tick leaves', () => {
    for (const spurs of [0, 2]) {
      for (const draw of [minDrawTicks, 20, fullDrawTicks]) {
        const before = play([
          [SPUR, 1],
          [0, 1],
          [SPUR, spurs > 1 ? 1 : 0],
          [0, 60],
          [DR, draw],
        ]).state;
        const out = step(before, 0, { objects: [] });
        const [arrow] = out.state.arrows;
        // The bow runs last in the step, so the rider and world it fired from are the new state's.
        const aim = aimFor({
          side: 1,
          x: out.state.rider.x,
          y: out.state.world.distance,
          speed: out.state.rider.speed,
          draw: before.bow.draw,
        });
        expect([arrow.toX, arrow.toY]).toEqual([aim.x, aim.y]);
      }
    }
  });

  it('reports the wobble past full draw, and every landing stays within it', () => {
    const draw = MAX_DRAW;
    const aim = aimFor({ side: 1, x: X, y: Y, speed: GALLOP, draw });
    expect(aim.wobble).toBe(wobbleAmount(draw));
    expect(aim.wobble).toBeGreaterThan(0);
    const amp = aim.wobble * SUB;
    let moved = 0;
    for (let seed = 1; seed <= 200; seed += 1) {
      const { arrow } = shoot({ speed: GALLOP, draw, rng: (seed * 2654435761) >>> 0 });
      expect(Math.abs(arrow.toX - aim.x)).toBeLessThanOrEqual(amp);
      // Forward: the wobble shift plus the flight change from the sideways shift.
      const extraFlight = arrow.flight - aim.flight;
      expect(Math.abs(arrow.toY - GALLOP * extraFlight - aim.y)).toBeLessThanOrEqual(amp);
      if (arrow.toX !== aim.x || arrow.toY !== aim.y) moved += 1;
    }
    expect(moved).toBeGreaterThan(0);
  });

  it('is null when the bow is idle or the rider is crashing', () => {
    const idle = createState(1);
    expect(aimOf(idle)).toBeNull();
    const drawing = play([[DR, 10]]).state;
    expect(aimOf(drawing)).toEqual(expect.objectContaining({ side: 1, wobble: 0 }));
    expect(aimOf({ ...drawing, rider: { ...drawing.rider, crash: 5 } })).toBeNull();
  });

  it('leaves the run alone', () => {
    const script = /** @type {[number, number][]} */ ([
      [DR, 50],
      [0, 30],
      [DL, 70],
      [0, 40],
    ]);
    const plain = play(script).state;
    let state = createState(1);
    for (const [mask, ticks] of script) {
      for (let i = 0; i < ticks; i += 1) {
        aimOf(state);
        state = step(state, mask, { objects: [] }).state;
      }
    }
    expect(fingerprint(state)).toBe(fingerprint(plain));
  });
});
