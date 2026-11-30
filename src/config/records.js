// Run records and high scores (SS-14). Pure and import-free, so the core and Node scripts can read it.

export const REPLAY = {
  // What a run record says it is. Raise recordVersion when the record's shape changes.
  format: 'saddle-shot-run',
  recordVersion: 1,
  // The most ticks one recorded course or range may hold: ten minutes, far past any real ride.
  maxRideTicks: 36_000,
};

// Arcade Scores v1 (see README "High scores"). The mode is the prefix plus RULES_VERSION, so scores made
// under different rules never meet. lastRecordKey is the game's own key for the last run record.
export const SCORES = {
  slug: 'saddle-shot',
  modePrefix: 'tournament-r',
  lastRecordKey: 'saddle-shot.lastRecord',
};
