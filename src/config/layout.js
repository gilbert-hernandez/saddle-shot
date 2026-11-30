// Screen sizes and where everything goes, in game pixels. (x, y) is the center of text, buttons and
// panels; `bottom` instead of `y` is measured up from the screen's bottom edge.
// Read it through src/layout/layout.js. Only landscape has positions until SS-16 adds portrait.
export const SCREENS = {
  landscape: { width: 960, height: 540 },
  // Portrait is as tall as the window's shape allows, within these (SS-16).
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
    },
    courseIntro: { day: { x: 480, y: 220, size: 56 }, subtitle: { x: 480, y: 290, size: 18 } },
    // The playfield is centered; the HUD sits in the side panels either side of it.
    // The rider's height on screen per pace, inside the bottom third (bottom <= 180): faster paces sit
    // lower so more of the course ahead shows. The camera eases between them (SS-8).
    course: {
      playfield: { x: 304, y: 0 },
      rider: { trot: { bottom: 168 }, canter: { bottom: 132 }, gallop: { bottom: 96 } },
    },
    ui: {
      leftPanel: { x: 152, y: 270, width: 304, height: 540 },
      rightPanel: { x: 808, y: 270, width: 304, height: 540 },
      day: { x: 152, y: 60, size: 24 },
      score: { x: 152, y: 110, size: 20 },
      horseshoes: { x: 152, y: 160, spacing: 24 },
      quiver: { x: 808, y: 60, size: 20 },
      pace: { x: 808, y: 110, size: 20 },
      // The crowd (SS-10): multiplier text, meter bar (frame center) and the Royal Volley notice.
      crowd: { x: 808, y: 160, size: 18 },
      crowdMeter: { x: 808, y: 190 },
      volley: { x: 808, y: 220, size: 16 },
      // The Bonus Range's countdown (SS-13), shown only during a range.
      timer: { x: 152, y: 210, size: 22 },
    },
    pause: { heading: { x: 480, y: 160, size: 40 }, resume: { x: 480, y: 260 }, quit: { x: 480, y: 330 } },
    // The Bonus Range's intro card (SS-13), drawn over the waiting range.
    bonusRange: {
      heading: { x: 480, y: 190, size: 40 },
      note: { x: 480, y: 240, size: 16 },
      time: { x: 480, y: 280, size: 20 },
      next: { x: 480, y: 360 },
    },
    tally: {
      panel: { x: 480, y: 270 },
      heading: { x: 480, y: 148, size: 32 },
      // Up to ten lines (SS-14): day score, five course stats, clean course, bonus range, range finish,
      // run score. They fit inside the 400×300 panel above the button (checked in tests/layout.test.js).
      lines: { x: 480, y: 180, size: 14, spacing: 18, max: 10 },
      next: { x: 480, y: 390 },
    },
    gameOver: {
      panel: { x: 480, y: 270 },
      heading: { x: 480, y: 180, size: 40 },
      score: { x: 480, y: 240, size: 22 },
      best: { x: 480, y: 272, size: 18 },
      again: { x: 480, y: 320 },
      title: { x: 480, y: 380 },
    },
  },
};
