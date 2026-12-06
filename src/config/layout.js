// Screen sizes and where everything goes, in game pixels. (x, y) is the center of text, buttons and
// panels; `bottom` instead of `y` is measured up from the screen's bottom edge, so it follows the
// portrait height. `wrap` is the width text wraps at. Read it through src/layout/layout.js.
// SS-16: both screens have positions. The playfield is the exception to the centers rule: (x, y) is
// its top-left corner, and its height is what is left of the screen after `below` px under it. The
// rider heights are measured up from the playfield's bottom edge.
export const SCREENS = {
  landscape: { width: 960, height: 540 },
  // Portrait is as tall as the window's shape allows, within these.
  portrait: { width: 360, minHeight: 640, maxHeight: 780 },
};

export const LAYOUT = {
  landscape: {
    preload: { bar: { x: 480, y: 270, width: 320, height: 16 }, text: { x: 480, y: 246, size: 16 } },
    title: {
      logo: { x: 480, y: 170, size: 64 },
      start: { x: 480, y: 330 },
      best: { x: 480, y: 400, size: 18 },
      hint: { x: 480, y: 460, size: 14 },
      debugHint: { x: 480, y: 484, size: 12 },
      version: { x: 8, bottom: 8, size: 14 },
      // The SOUND toggle (SS-19), in the top-right corner, clear of the logo.
      sound: { x: 870, y: 40 },
    },
    // The course intro: the day, "of 7" and the day's rules hint (SS-15).
    courseIntro: {
      day: { x: 480, y: 220, size: 56 },
      subtitle: { x: 480, y: 290, size: 18 },
      hint: { x: 480, y: 350, size: 16 },
    },
    // The playfield is centered; the HUD sits in the side panels either side of it.
    // The rider's height on screen per pace, inside the bottom third (bottom <= 180): faster paces sit
    // lower so more of the course ahead shows. The camera eases between them (SS-8).
    course: {
      playfield: { x: 304, y: 0, width: 352, below: 0 },
      rider: { trot: { bottom: 168 }, canter: { bottom: 132 }, gallop: { bottom: 96 } },
    },
    ui: {
      leftPanel: { x: 152, y: 270, width: 304, height: 540 },
      rightPanel: { x: 808, y: 270, width: 304, height: 540 },
      day: { x: 152, y: 60, size: 24 },
      score: { x: 152, y: 110, size: 20 },
      horseshoes: { x: 152, y: 160, spacing: 24 },
      // Quiver and pace carry their icon (SS-15), `icon` px left of the text's center.
      quiver: { x: 808, y: 60, size: 20, icon: -76 },
      pace: { x: 808, y: 110, size: 20, icon: -64 },
      // The crowd (SS-10): multiplier text, meter bar (frame center) and the Royal Volley notice.
      crowd: { x: 808, y: 160, size: 18 },
      crowdMeter: { x: 808, y: 190 },
      volley: { x: 808, y: 220, size: 16 },
      // The draw meter (SS-15): DRAW / DRAW L / DRAW R, and the bar (frame center) drawn at `scale`.
      drawLabel: { x: 808, y: 264, size: 18 },
      drawMeter: { x: 808, y: 294, scale: 2 },
      // The Bonus Range's countdown (SS-13), shown only during a range.
      timer: { x: 152, y: 210, size: 22 },
    },
    pause: {
      heading: { x: 480, y: 150, size: 40 },
      resume: { x: 480, y: 240 },
      restart: { x: 480, y: 300 },
      quit: { x: 480, y: 360 },
      sound: { x: 480, y: 420 },
    },
    // The Bonus Range's intro card (SS-13), drawn over the waiting range.
    bonusRange: {
      heading: { x: 480, y: 190, size: 40 },
      note: { x: 480, y: 240, size: 16 },
      time: { x: 480, y: 280, size: 20 },
      next: { x: 480, y: 360 },
    },
    tally: {
      panel: { x: 480, y: 270 },
      // On the panel art's ribbon (SS-17): its band is centered 21 px below the panel's top.
      heading: { x: 480, y: 141, size: 22 },
      // Up to ten lines (SS-14): day score, five course stats, clean course, bonus range, range finish,
      // run score. They fit inside the 400×300 Tally panel above the button (checked in tests/layout.test.js).
      lines: { x: 480, y: 180, size: 14, spacing: 18, max: 10 },
      next: { x: 480, y: 390 },
    },
    // The end screen (SS-15): heading, score and best line, then the breakdown: the day rows (a
    // header and up to seven days, centered on `days.x`) and the run summary (up to seven lines,
    // left-aligned at `summary.x`), then the buttons side by side. They fit inside the 600×420 panel
    // (checked in tests/layout.test.js).
    gameOver: {
      panel: { x: 480, y: 270 },
      heading: { x: 480, y: 81, size: 24 },
      score: { x: 480, y: 144, size: 22 },
      best: { x: 480, y: 172, size: 16 },
      days: { x: 344, y: 210, size: 14, spacing: 20, max: 8 },
      summary: { x: 520, y: 210, size: 14, spacing: 20, max: 7 },
      again: { x: 380, y: 424 },
      title: { x: 580, y: 424 },
    },
    // Touch controls (SS-16), drawn on touch devices only: the steer zone fills the left panel under
    // the HUD rows, the buttons sit in the right panel under the draw meter. `hit` is the touch area's
    // side; the stick rests at `pad` when not held.
    touch: {
      steer: { x: 152, y: 400, width: 304, height: 280 },
      pad: { x: 152, y: 410 },
      jump: { x: 808, y: 370, hit: 72 },
      drawLeft: { x: 744, y: 460, hit: 72 },
      drawRight: { x: 872, y: 460, hit: 72 },
      pause: { x: 936, y: 24, hit: 40 },
    },
  },

  // Portrait (SS-16): 360 wide, 640 to 780 tall. A HUD top bar, the playfield at 1× and a touch
  // controls strip at the bottom. Menus stack in one column. Checked at both heights in
  // tests/layout.test.js.
  portrait: {
    preload: { bar: { x: 180, y: 320, width: 280, height: 16 }, text: { x: 180, y: 296, size: 16 } },
    title: {
      logo: { x: 180, y: 170, size: 40, small: true },
      start: { x: 180, y: 320 },
      best: { x: 180, y: 384, size: 16 },
      hint: { x: 180, y: 440, size: 12, wrap: 320 },
      debugHint: { x: 180, y: 500, size: 10, wrap: 320 },
      version: { x: 8, bottom: 8, size: 12 },
      sound: { x: 268, y: 36 },
    },
    courseIntro: {
      day: { x: 180, y: 220, size: 48 },
      subtitle: { x: 180, y: 280, size: 18 },
      hint: { x: 180, y: 340, size: 16, wrap: 320 },
    },
    course: {
      playfield: { x: 4, y: 104, width: 352, below: 160 },
      rider: { trot: { bottom: 112 }, canter: { bottom: 92 }, gallop: { bottom: 72 } },
    },
    ui: {
      topBar: { x: 180, y: 52, width: 360, height: 104 },
      touchBar: { x: 180, bottom: 80, width: 360, height: 160 },
      day: { x: 44, y: 16, size: 16 },
      score: { x: 156, y: 16, size: 16 },
      horseshoes: { x: 56, y: 42, spacing: 18 },
      quiver: { x: 276, y: 16, size: 14, icon: -52 },
      pace: { x: 192, y: 42, size: 14, icon: -44 },
      crowd: { x: 288, y: 42, size: 14 },
      crowdMeter: { x: 88, y: 66 },
      volley: { x: 104, y: 90, size: 12 },
      drawLabel: { x: 212, y: 66, size: 12 },
      drawMeter: { x: 292, y: 66, scale: 1 },
      timer: { x: 276, y: 90, size: 14 },
    },
    pause: {
      heading: { x: 180, y: 150, size: 40 },
      resume: { x: 180, y: 240 },
      restart: { x: 180, y: 300 },
      quit: { x: 180, y: 360 },
      sound: { x: 180, y: 420 },
    },
    bonusRange: {
      heading: { x: 180, y: 190, size: 32 },
      note: { x: 180, y: 240, size: 16 },
      time: { x: 180, y: 280, size: 20 },
      next: { x: 180, y: 360 },
    },
    tally: {
      panel: { x: 180, y: 320 },
      heading: { x: 180, y: 191, size: 20 },
      lines: { x: 180, y: 224, size: 12, spacing: 17, max: 10 },
      next: { x: 180, y: 434 },
    },
    gameOver: {
      panel: { x: 180, y: 320 },
      heading: { x: 180, y: 61, size: 20 },
      score: { x: 180, y: 108, size: 20 },
      best: { x: 180, y: 134, size: 14 },
      days: { x: 180, y: 164, size: 12, spacing: 17, max: 8 },
      summary: { x: 60, y: 306, size: 12, spacing: 17, max: 7 },
      again: { x: 180, y: 480 },
      title: { x: 180, y: 540 },
    },
    // The touch controls fill the strip under the playfield: the steer zone is its left half; L and R
    // side by side at the bottom right, jump above and between them. Pause sits in the top bar.
    touch: {
      steer: { x: 90, bottom: 80, width: 180, height: 160 },
      pad: { x: 90, bottom: 80 },
      jump: { x: 264, bottom: 116, hit: 72 },
      drawLeft: { x: 222, bottom: 44, hit: 72 },
      drawRight: { x: 306, bottom: 44, hit: 72 },
      pause: { x: 340, y: 20, hit: 32 },
    },
  },
};
