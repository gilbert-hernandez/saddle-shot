import { RULES } from '../config/rules.js';

// Ride stats (SS-14): what a course or a Bonus Range came to, counted from the events the engine
// already sends, so counting them never changes the engine state, its fingerprints or a score. The
// browser and the Node replay count with this same code, so their stats always agree.

/**
 * @typedef {object} RideStats
 * @property {number} landed arrows that landed (a Royal Volley's three arrows count as three)
 * @property {number} hits arrows that landed on a target
 * @property {number} bullseyes hits in the innermost ring
 * @property {number} deadCenters hits that scored the dead-center bonus
 * @property {number} crowdPeak the highest crowd multiplier reached, 1 at least
 * @property {number} paceBonus the points the pace multiplier added
 */

/** @returns {RideStats} */
export function createRideStats() {
  return { landed: 0, hits: 0, bullseyes: 0, deadCenters: 0, crowdPeak: 1, paceBonus: 0 };
}

/**
 * Add one tick's events to a ride's stats. Returns new stats (the same object when nothing counted).
 * A hit's pace bonus is its points minus what it would have scored at Trot with the same crowd
 * multiplier: hitPoints gives floor(base × pace) × crowd, so that is exactly the pace's share.
 * @param {RideStats} stats
 * @param {readonly import('./engine.js').Event[]} events
 * @returns {RideStats}
 */
export function addRideEvents(stats, events) {
  let next = stats;
  for (const event of events) {
    if (event.type === 'arrowLanded') {
      next = { ...next, landed: next.landed + 1 };
    } else if (event.type === 'targetHit') {
      next = {
        ...next,
        hits: next.hits + 1,
        bullseyes: next.bullseyes + (event.ring === RULES.targets.rings ? 1 : 0),
        deadCenters: next.deadCenters + (event.deadCenter ? 1 : 0),
        paceBonus: next.paceBonus + event.points - event.base * event.crowd,
      };
    } else if (event.type === 'crowdChanged' && event.multiplier > next.crowdPeak) {
      next = { ...next, crowdPeak: event.multiplier };
    }
  }
  return next;
}

/**
 * Target hits as a whole percent of arrows landed, rounded down; null when no arrow landed.
 * @param {Pick<RideStats, 'landed' | 'hits'>} stats
 * @returns {number | null}
 */
export function accuracy(stats) {
  return stats.landed === 0 ? null : Math.floor((stats.hits * 100) / stats.landed);
}

/**
 * Stats over several rides: counts add up, the crowd peak is the highest.
 * @param {RideStats} totals
 * @param {RideStats} stats
 * @returns {RideStats}
 */
export function addRunTotals(totals, stats) {
  return {
    landed: totals.landed + stats.landed,
    hits: totals.hits + stats.hits,
    bullseyes: totals.bullseyes + stats.bullseyes,
    deadCenters: totals.deadCenters + stats.deadCenters,
    crowdPeak: Math.max(totals.crowdPeak, stats.crowdPeak),
    paceBonus: totals.paceBonus + stats.paceBonus,
  };
}
