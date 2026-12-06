// Menu and scene-flow tunables.
export const FLOW = {
  fontFamily: 'monospace',
  textColor: '#ffffff',
  mutedColor: '#a8a29e',
  accentColor: '#fbbf24',
  // Text on david's parchment (SS-17: HUD panels, Tally and end panels, buttons), in ink from the
  // SS-21 palette. The light colors above stay for placeholders and dark screens.
  ink: { text: '#1b1420', muted: '#4a2c22', accent: '#8e1b25' },
  // Headings on the Tally and end panels' ribbons: cream with the ink outline.
  ribbonColor: '#fff4dc',
  // Light text over the title art gets an ink outline so it reads over grass and dirt.
  outline: { color: '#1b1420', thickness: 4 },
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
  // The end screen's breakdown (SS-15): one row per day ridden (course score, Bonus Range points or
  // `notRidden`) under a header, and the run summary. The stats lines reuse the Tally's labels.
  end: {
    day: 'DAY',
    course: 'COURSE',
    range: 'RANGE',
    notRidden: '-',
    cleanCourses: 'CLEAN COURSES',
    rangesFinished: 'RANGES FINISHED',
  },
  // The pause menu's buttons (SS-15).
  pause: { resume: 'RESUME', restart: 'RESTART', quit: 'QUIT' },
  // The SOUND toggle's label (SS-19), on the title screen and the pause menu.
  sound: { on: 'SOUND: ON', off: 'SOUND: OFF' },
  // The HUD's draw meter label (SS-15): `DRAW`, or `DRAW L` / `DRAW R` while drawing.
  draw: 'DRAW',
  // One rules hint per day, shown on its course intro (SS-15). Index 0 is Day 1.
  introHints: [
    'Hold J or K to draw, release to fire. Lead your target.',
    'Pennants score double. Inner rings build the crowd.',
    'Swinging targets sway. Heralds and banners cost points.',
    'Targets ride on carts. Rival riders share the trail.',
    'Riders carry targets up the trail. Aim where they will be.',
    'Gallop doubles your points, if you can keep up.',
    'Final day. Finish the course and its range to win.',
  ],
  // The HUD's ROYAL VOLLEY notice blinks: shown this long, hidden this long.
  volleyBlinkMs: 250,
  hint: 'A/D steer · W/S pace · J/K hold to draw · Space jump · Esc pause · M sound',
};
