import { crowdLevel } from '../core/crowd.js';

// The crowd cheers (SS-18) when its multiplier goes up a level: spectators cheer faster and the HUD's
// crowd meter flashes. Read from the event alone (the meter before and after), so a replay cheers
// at the same moments.

/**
 * True for a `crowdChanged` that raised the crowd multiplier.
 * @param {import('../core/engine.js').Event} event
 */
export function crowdLevelUp(event) {
  return event.type === 'crowdChanged' && event.multiplier > crowdLevel(event.from);
}
