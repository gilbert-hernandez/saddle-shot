import { SCREENS } from './layout.js';

// Display and debug tunables.
export const DISPLAY = {
  width: SCREENS.landscape.width,
  height: SCREENS.landscape.height,
  backgroundColor: '#1b1a14',
};

export const DEBUG = {
  // Scene labels and dev shortcuts in a course. On in `npm run dev`, off in builds.
  enabled: import.meta.env?.DEV ?? false,
  // Course keys (Phaser key names): end the course, or end the run. On the end screen, `record` saves
  // the last run record as a JSON file for `npm run replays` (SS-14).
  keys: { endCourse: 'T', gameOver: 'G', record: 'R' },
  hint: 'T end course · G game over · R save last record (end screen)',
};
