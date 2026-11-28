// Where the stub tournament goes next. Pure, so the day-walking is unit-tested. SS-12 replaces the
// stubs' use of it with the real tournament state.

/**
 * The scene after a course's tally.
 * @param {number} day the day just finished (1-based)
 * @param {number} days the tournament's length
 * @returns {{scene: 'CourseIntro', data: {day: number}} | {scene: 'GameOver', data: {won: true}}}
 */
export function afterTally(day, days) {
  return day < days ? { scene: 'CourseIntro', data: { day: day + 1 } } : { scene: 'GameOver', data: { won: true } };
}

/** A day number from scene data, defaulting to Day 1. */
export function dayFrom(data) {
  const day = data?.day;
  return Number.isInteger(day) && day >= 1 ? day : 1;
}
