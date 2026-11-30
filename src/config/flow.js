// Menu and scene-flow tunables.
export const FLOW = {
  fontFamily: 'monospace',
  textColor: '#ffffff',
  mutedColor: '#a8a29e',
  accentColor: '#fbbf24',
  buttonTints: { normal: 0x6b4f2a, hover: 0xa47a3c, pressed: 0x4a361c },
  panelTint: 0x3f3524,
  // Esc is ignored this long after Pause opens, so one press can't open and close it.
  pauseInputDelayMs: 150,
  // The course intro moves on by itself after this long (or on Enter, Space or a click).
  introMs: 2000,
  // After a course or range ends (and the last arrows land), the next screen opens after this long.
  endDelayMs: 1000,
  // End screen headings by result.
  endHeadings: { lost: 'GAME OVER', won: 'TOURNAMENT WON' },
  // High scores (SS-14): the best in the current score mode, on the title and the end screen.
  best: 'BEST',
  newBest: 'NEW BEST',
  // The Tally's lines (SS-12): the day's score, the course's stats (SS-14), the clean-course horseshoe,
  // the Bonus Range's points and whether it was finished (SS-13), and the run score.
  tally: {
    dayScore: 'DAY SCORE',
    accuracy: 'ACCURACY',
    noAccuracy: '-', // no arrow landed
    bullseyes: 'BULLSEYES',
    deadCenters: 'DEAD CENTERS',
    crowdPeak: 'CROWD PEAK',
    paceBonus: 'PACE BONUS',
    clean: 'CLEAN COURSE',
    range: 'BONUS RANGE',
    rangeFinish: 'RANGE FINISH',
    rangeMissed: 'NO', // the range ended on a crash or the clock
    runScore: 'RUN SCORE',
    given: '+1 HORSESHOE', // clean, horseshoe added
    full: 'YES', // clean, but the run already held the most horseshoes
    crashed: 'NO',
  },
  // The HUD's ROYAL VOLLEY notice blinks: shown this long, hidden this long.
  volleyBlinkMs: 250,
  hint: 'A/D steer · W/S pace · J/K hold to draw · Space jump · Esc pause',
};
