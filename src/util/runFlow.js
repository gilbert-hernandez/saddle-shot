// Where the stub tournament goes next. Pure, so the day-walking is unit-tested. SS-12 replaces the
// stubs' use of it with the real tournament state.

/**
 * The scene after a course's tally.
 * @param {number} day the day just finished (1-based)
 * @param {number} days the tournament's length
 * @returns {{scene: 'CourseIntro', data: {day: number}} | {scene: 'GameOver', data: {result: 'won', score: number, day: number}}}
 */
export function afterTally(day, days) {
  return day < days
    ? { scene: 'CourseIntro', data: { day: day + 1 } }
    : { scene: 'GameOver', data: { result: 'won', score: 0, day } };
}

/** A day number from scene data, defaulting to Day 1. */
export function dayFrom(data) {
  const day = data?.day;
  return Number.isInteger(day) && day >= 1 ? day : 1;
}

/**
 * How a course has ended, once it has settled: `'finished'` when the rider crossed the finish line,
 * `'out'` when the last horseshoe was lost and the crash has played out, and null while it should
 * keep running. Waits for every arrow in flight to land, so the score is final.
 * @param {{finished: boolean, over: boolean, rider: {crash: number}, arrows: readonly unknown[]}} state
 * @returns {'finished' | 'out' | null}
 */
export function courseOutcome(state) {
  if (state.arrows.length > 0) return null;
  if (state.finished) return 'finished';
  if (state.over && state.rider.crash === 0) return 'out';
  return null;
}

/**
 * The course seed: the page's `seed` query parameter in development builds, when it is an unsigned
 * 32-bit integer, or else `fallback`.
 * @param {string} search the page's query string, e.g. `?seed=123`
 * @param {boolean} dev
 * @param {number} fallback
 */
export function seedFrom(search, dev, fallback) {
  if (!dev) return fallback;
  const raw = new URLSearchParams(search).get('seed');
  if (raw === null || !/^\d+$/.test(raw)) return fallback;
  const seed = Number(raw);
  return seed <= 0xffffffff ? seed : fallback;
}
