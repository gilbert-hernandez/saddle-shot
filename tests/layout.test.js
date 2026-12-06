import { describe, expect, it } from 'vitest';
import { asset } from '../src/assets/manifest.js';
import { COURSE, DISPLAY, FLOW, LAYOUT, RULES, SCREENS, trailColumnRange } from '../src/config/index.js';
import { currentLayout, currentScreen, layoutFor, screenFor, setScreen } from '../src/layout/layout.js';

describe('screens', () => {
  it('defines a 960x540 landscape screen used by the game config', () => {
    expect(SCREENS.landscape).toEqual({ width: 960, height: 540 });
    expect([DISPLAY.width, DISPLAY.height]).toEqual([960, 540]);
  });

  it('defines a portrait screen 360 wide and 640 to 780 tall', () => {
    expect(SCREENS.portrait).toEqual({ width: 360, minHeight: 640, maxHeight: 780 });
  });

  it('picks landscape for wide windows and fits portrait height within its range', () => {
    expect(screenFor(1920, 1080)).toEqual({ orientation: 'landscape', width: 960, height: 540 });
    expect(screenFor(390, 844)).toEqual({ orientation: 'portrait', width: 360, height: 778 });
    expect(screenFor(300, 2000)?.height).toBe(780);
    expect(screenFor(600, 800)?.height).toBe(640);
    expect(screenFor(0, 100)).toBeNull();
  });
});

describe('layout', () => {
  it('starts landscape without a window, and follows setScreen (SS-16)', () => {
    expect(currentLayout().screen.orientation).toBe('landscape');
    /** @type {import('../src/layout/layout.js').Screen} */
    const portrait = { orientation: 'portrait', width: 360, height: 700 };
    expect(setScreen(portrait)).toBe(true);
    expect(currentScreen()).toEqual(portrait);
    expect(currentLayout().screen).toEqual(portrait);
    expect(setScreen({ ...portrait })).toBe(false);
    expect(setScreen({ ...portrait, height: 640 })).toBe(true);
    expect(setScreen({ ...portrait, orientation: 'landscape', width: 960, height: 540 })).toBe(true);
    expect(currentLayout().screen.orientation).toBe('landscape');
  });

  it('turns bottom offsets into y', () => {
    const layout = currentLayout();
    expect(layout.title.version).toEqual({ x: 8, y: 540 - 8, size: 14 });
    expect(layout.course.rider.gallop.y).toBe(540 - LAYOUT.landscape.course.rider.gallop.bottom);
  });

  it('reads positions from the config', () => {
    expect(currentLayout().title.start).toEqual(LAYOUT.landscape.title.start);
  });

  it('measures the rider heights up from the playfield bottom', () => {
    const portrait = layoutFor({ orientation: 'portrait', width: 360, height: 640 });
    expect(portrait.course.playfield).toEqual({ x: 4, y: 104, width: 352, height: 640 - 104 - 160 });
    expect(portrait.course.rider.trot.y).toBe(
      portrait.course.playfield.height - LAYOUT.portrait.course.rider.trot.bottom,
    );
    expect(currentLayout().course.playfield).toEqual({ x: 304, y: 0, width: 352, height: 540 });
  });

  it('centers the 352 px playfield between the side panels', () => {
    const { course, ui } = currentLayout();
    expect(COURSE.width).toBe(352);
    expect(course.playfield.x).toBe((960 - COURSE.width) / 2);
    expect(ui.leftPanel.width).toBe(course.playfield.x);
    expect(ui.rightPanel.x - ui.rightPanel.width / 2).toBe(course.playfield.x + COURSE.width);
  });
});

describe('trail', () => {
  it('is the 3 middle columns of 11', () => {
    expect(trailColumnRange()).toEqual({ first: 4, last: 6 });
  });
});

describe('HUD horseshoes (SS-12)', () => {
  it('fits a row of the most horseshoes a run can hold inside the left panel, without overlapping', () => {
    const icon = asset('ui_icon_horseshoe').frameWidth;
    const { horseshoes, leftPanel } = LAYOUT.landscape.ui;
    const width = (RULES.horseshoes.max - 1) * horseshoes.spacing + icon;
    expect(horseshoes.spacing).toBeGreaterThanOrEqual(icon);
    expect(horseshoes.x - width / 2).toBeGreaterThanOrEqual(leftPanel.x - leftPanel.width / 2);
    expect(horseshoes.x + width / 2).toBeLessThanOrEqual(leftPanel.x + leftPanel.width / 2);
  });
});

describe('Tally (SS-14)', () => {
  it('fits its heading, ten lines and the button inside the panel, without overlapping', () => {
    const { panel, heading, lines, next } = LAYOUT.landscape.tally;
    const { frameWidth: panelWidth, frameHeight: panelHeight } = asset('ui_tally_panel');
    const button = asset('ui_button').frameHeight;
    const top = panel.y - panelHeight / 2;
    const bottom = panel.y + panelHeight / 2;
    expect(lines.max).toBe(10);
    expect(heading.y - heading.size / 2).toBeGreaterThanOrEqual(top);
    expect(heading.y + heading.size / 2).toBeLessThanOrEqual(lines.y - lines.size / 2);
    expect(lines.spacing).toBeGreaterThanOrEqual(lines.size);
    const lastLine = lines.y + (lines.max - 1) * lines.spacing + lines.size / 2;
    expect(lastLine).toBeLessThanOrEqual(next.y - button / 2);
    expect(next.y + button / 2).toBeLessThanOrEqual(bottom);
    expect(panelWidth).toBe(400);
  });
});

/** Rough width of monospace text: each character about 0.6 of the font size. */
const textWidth = (text, size) => Math.ceil(text.length * size * 0.6);

describe('HUD rows (SS-15)', () => {
  const { ui } = LAYOUT.landscape;
  /** @param {{x: number, width: number}} panel */
  const inside = (panel, left, right) => {
    expect(left).toBeGreaterThanOrEqual(panel.x - panel.width / 2);
    expect(right).toBeLessThanOrEqual(panel.x + panel.width / 2);
  };

  it('keeps every right-panel row inside the panel, top to bottom without overlapping', () => {
    const icon = asset('ui_icon_arrow').frameWidth;
    for (const { row, text } of [
      { row: ui.quiver, text: 'QUIVER 12' },
      { row: ui.pace, text: 'CANTER' },
    ]) {
      inside(ui.rightPanel, row.x + row.icon - icon / 2, row.x + textWidth(text, row.size) / 2);
      // The icon sits left of the text, clear of it.
      expect(row.x + row.icon + icon / 2).toBeLessThanOrEqual(row.x - textWidth(text, row.size) / 2);
    }
    const meter = asset('ui_draw_frame');
    const { scale } = ui.drawMeter;
    inside(
      ui.rightPanel,
      ui.drawMeter.x - (meter.frameWidth * scale) / 2,
      ui.drawMeter.x + (meter.frameWidth * scale) / 2,
    );
    inside(
      ui.rightPanel,
      ui.drawLabel.x - textWidth('DRAW L', ui.drawLabel.size) / 2,
      ui.drawLabel.x + textWidth('DRAW L', ui.drawLabel.size) / 2,
    );
    const rows = [ui.quiver.y, ui.pace.y, ui.crowd.y, ui.crowdMeter.y, ui.volley.y, ui.drawLabel.y, ui.drawMeter.y];
    for (let i = 1; i < rows.length; i += 1) expect(rows[i]).toBeGreaterThan(rows[i - 1]);
    expect(ui.drawMeter.y - (meter.frameHeight * scale) / 2).toBeGreaterThan(ui.drawLabel.y + ui.drawLabel.size / 2);
    expect(ui.drawLabel.y - ui.drawLabel.size / 2).toBeGreaterThan(ui.volley.y + ui.volley.size / 2);
  });
});

describe('course intro (SS-15)', () => {
  it('fits every hint across the screen, under the subtitle', () => {
    const { subtitle, hint } = LAYOUT.landscape.courseIntro;
    expect(hint.y - hint.size / 2).toBeGreaterThan(subtitle.y + subtitle.size / 2);
    for (const text of FLOW.introHints) expect(textWidth(text, hint.size)).toBeLessThanOrEqual(960 - 64);
  });
});

describe('end screen (SS-15)', () => {
  it('fits the heading, the breakdown and the buttons inside the panel, without overlapping', () => {
    const { panel, heading, score, best, days, summary, again, title } = LAYOUT.landscape.gameOver;
    const { frameWidth, frameHeight } = asset('ui_gameover_panel');
    const { frameWidth: buttonWidth, frameHeight: buttonHeight } = asset('ui_button');
    const left = panel.x - frameWidth / 2;
    const right = panel.x + frameWidth / 2;
    const top = panel.y - frameHeight / 2;
    const bottom = panel.y + frameHeight / 2;
    expect([frameWidth, frameHeight]).toEqual([600, 420]);
    expect(top).toBeGreaterThanOrEqual(0);
    expect(bottom).toBeLessThanOrEqual(540);
    expect(heading.y - heading.size / 2).toBeGreaterThanOrEqual(top);
    expect(score.y - score.size / 2).toBeGreaterThanOrEqual(heading.y + heading.size / 2);
    expect(best.y - best.size / 2).toBeGreaterThanOrEqual(score.y + score.size / 2);
    expect(days.y - days.size / 2).toBeGreaterThanOrEqual(best.y + best.size / 2);
    expect(summary.y).toBe(days.y);

    // A header and seven day rows, 18 characters each, centered on days.x.
    expect(days.max).toBe(8);
    const rowWidth = textWidth('DAY  COURSE  RANGE', days.size);
    expect(days.x - rowWidth / 2).toBeGreaterThanOrEqual(left);
    expect(days.x + rowWidth / 2).toBeLessThan(summary.x);
    // Up to seven summary lines, left-aligned at summary.x.
    expect(summary.max).toBe(7);
    const longest = Math.max(
      ...['CLEAN COURSES 7', 'RANGES FINISHED 7', 'ACCURACY 100%', 'DEAD CENTERS 999', 'PACE BONUS 99999'].map((t) =>
        textWidth(t, summary.size),
      ),
    );
    expect(summary.x + longest).toBeLessThanOrEqual(right);
    const lowest = Math.max(
      days.y + (days.max - 1) * days.spacing + days.size / 2,
      summary.y + (summary.max - 1) * summary.spacing + summary.size / 2,
    );
    expect(days.spacing).toBeGreaterThanOrEqual(days.size);
    expect(summary.spacing).toBeGreaterThanOrEqual(summary.size);

    // The buttons side by side under it.
    expect(again.y).toBe(title.y);
    expect(lowest).toBeLessThanOrEqual(again.y - buttonHeight / 2);
    expect(again.y + buttonHeight / 2).toBeLessThanOrEqual(bottom);
    expect(again.x + buttonWidth / 2).toBeLessThan(title.x - buttonWidth / 2);
    expect(again.x - buttonWidth / 2).toBeGreaterThanOrEqual(left);
    expect(title.x + buttonWidth / 2).toBeLessThanOrEqual(right);
  });
});

describe('pause menu (SS-15)', () => {
  it('stacks RESUME, RESTART and QUIT under the heading without overlapping', () => {
    const { heading, resume, restart, quit } = LAYOUT.landscape.pause;
    const button = asset('ui_button').frameHeight;
    expect(resume.y - button / 2).toBeGreaterThanOrEqual(heading.y + heading.size / 2);
    expect(restart.y - resume.y).toBeGreaterThanOrEqual(button);
    expect(quit.y - restart.y).toBeGreaterThanOrEqual(button);
    expect(quit.y + button / 2).toBeLessThanOrEqual(540);
  });
});

/** A rectangle's edges from its center and size. */
const box = (x, y, width, height) => ({
  left: x - width / 2,
  right: x + width / 2,
  top: y - height / 2,
  bottom: y + height / 2,
});
const overlaps = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
const within = (inner, outer) => {
  expect(inner.left).toBeGreaterThanOrEqual(outer.left);
  expect(inner.right).toBeLessThanOrEqual(outer.right);
  expect(inner.top).toBeGreaterThanOrEqual(outer.top);
  expect(inner.bottom).toBeLessThanOrEqual(outer.bottom);
};
/** The box of a line of centered text, wrapped at `wrap` when given (monospace estimate). */
const textBox = (at, text) => {
  const size = at.size ?? 18;
  const perLine = at.wrap ? Math.floor(at.wrap / (size * 0.6)) : Infinity;
  const words = text.split(' ');
  const lines = [''];
  for (const word of words) {
    const next = lines.at(-1) ? `${lines.at(-1)} ${word}` : word;
    if (next.length > perLine && lines.at(-1)) lines.push(word);
    else lines[lines.length - 1] = next;
  }
  const width = Math.max(...lines.map((l) => textWidth(l, size)));
  return box(at.x, at.y, width, lines.length * size * 1.2);
};
const touchButtons = (touch) => [touch.jump, touch.drawLeft, touch.drawRight];

describe('portrait layout (SS-16)', () => {
  for (const height of [640, 780]) {
    describe(`at 360x${height}`, () => {
      const layout = layoutFor({ orientation: 'portrait', width: 360, height });
      const screen = box(180, height / 2, 360, height);
      const { ui, course, touch } = layout;
      const top = box(ui.topBar.x, ui.topBar.y, ui.topBar.width, ui.topBar.height);
      const strip = box(ui.touchBar.x, ui.touchBar.y, ui.touchBar.width, ui.touchBar.height);
      const { playfield } = course;
      const field = {
        left: playfield.x,
        right: playfield.x + playfield.width,
        top: playfield.y,
        bottom: playfield.y + playfield.height,
      };

      it('tiles the screen with the top bar, the 1x playfield and the strip', () => {
        expect([top.top, top.bottom]).toEqual([0, playfield.y]);
        expect(field.bottom).toBe(strip.top);
        expect(strip.bottom).toBe(height);
        expect([top.left, top.right, strip.left, strip.right]).toEqual([0, 360, 0, 360]);
        expect(playfield).toMatchObject({ x: 4, width: COURSE.width });
        expect(asset('ui_top_bar')).toMatchObject({ frameWidth: ui.topBar.width, frameHeight: ui.topBar.height });
        expect(asset('ui_touch_bar')).toMatchObject({ frameWidth: ui.touchBar.width, frameHeight: ui.touchBar.height });
      });

      it('keeps the rider in the bottom third of the playfield, lower at faster paces', () => {
        const ys = RULES.paces.map((pace) => course.rider[pace].y);
        for (const y of ys) {
          expect(y).toBeGreaterThanOrEqual((playfield.height * 2) / 3);
          expect(y + 24).toBeLessThanOrEqual(playfield.height);
        }
        expect(ys[1]).toBeGreaterThan(ys[0]);
        expect(ys[2]).toBeGreaterThan(ys[1]);
      });

      it('keeps every HUD item inside the top bar without overlapping', () => {
        const icon = asset('ui_icon_arrow').frameWidth;
        const shoe = asset('ui_icon_horseshoe').frameWidth;
        const crowd = asset('ui_crowd_frame');
        const draw = asset('ui_draw_frame');
        const pause = box(touch.pause.x, touch.pause.y, touch.pause.hit, touch.pause.hit);
        const items = {
          day: textBox(ui.day, 'RANGE'),
          score: textBox(ui.score, 'SCORE 99999'),
          quiver: textBox(ui.quiver, 'QUIVER 12'),
          quiverIcon: box(ui.quiver.x + ui.quiver.icon, ui.quiver.y, icon, icon),
          horseshoes: box(
            ui.horseshoes.x,
            ui.horseshoes.y,
            (RULES.horseshoes.max - 1) * ui.horseshoes.spacing + shoe,
            shoe,
          ),
          pace: textBox(ui.pace, 'CANTER'),
          paceIcon: box(ui.pace.x + ui.pace.icon, ui.pace.y, icon, icon),
          crowd: textBox(ui.crowd, 'CROWD ×5'),
          crowdMeter: box(ui.crowdMeter.x, ui.crowdMeter.y, crowd.frameWidth, crowd.frameHeight),
          drawLabel: textBox(ui.drawLabel, 'DRAW L'),
          drawMeter: box(
            ui.drawMeter.x,
            ui.drawMeter.y,
            draw.frameWidth * ui.drawMeter.scale,
            draw.frameHeight * ui.drawMeter.scale,
          ),
          volley: textBox(ui.volley, 'ROYAL VOLLEY'),
          timer: textBox(ui.timer, 'TIME 18'),
          pause,
        };
        const entries = Object.entries(items);
        for (const [name, item] of entries) {
          expect(item.left, name).toBeGreaterThanOrEqual(0);
          expect(item.right, name).toBeLessThanOrEqual(360);
          expect(item.top, name).toBeGreaterThanOrEqual(0);
          expect(item.bottom, name).toBeLessThanOrEqual(top.bottom);
        }
        for (let i = 0; i < entries.length; i += 1) {
          for (let j = i + 1; j < entries.length; j += 1) {
            expect(overlaps(entries[i][1], entries[j][1]), `${entries[i][0]} / ${entries[j][0]}`).toBe(false);
          }
        }
      });

      it('keeps the touch controls inside the strip, apart from each other', () => {
        const steer = box(touch.steer.x, touch.steer.y, touch.steer.width, touch.steer.height);
        within(steer, strip);
        const pad = asset('ui_touch_pad');
        within(box(touch.pad.x, touch.pad.y, pad.frameWidth, pad.frameHeight), steer);
        const buttons = touchButtons(touch).map((b) => box(b.x, b.y, b.hit, b.hit));
        for (const [i, b] of buttons.entries()) {
          within(b, strip);
          expect(overlaps(b, steer)).toBe(false);
          for (const other of buttons.slice(i + 1)) expect(overlaps(b, other)).toBe(false);
        }
        expect(touchButtons(touch).every((b) => b.hit >= asset('ui_touch_jump').frameWidth)).toBe(true);
      });

      it('keeps every menu on screen', () => {
        const { title, courseIntro, pause, bonusRange, preload } = layout;
        const button = asset('ui_button');
        const buttonBox = (at) => box(at.x, at.y, button.frameWidth, button.frameHeight);
        within(
          box(title.logo.x, title.logo.y, asset('ui_logo_small').frameWidth, asset('ui_logo_small').frameHeight),
          screen,
        );
        within(textBox(title.logo, 'SADDLE SHOT'), screen);
        within(buttonBox(title.start), screen);
        within(textBox(title.best, 'BEST 99999'), screen);
        within(textBox(title.hint, FLOW.hint), screen);
        within(textBox(title.debugHint, 'dev: T end course · G game over · R save last record (end screen)'), screen);
        within(textBox(courseIntro.day, 'DAY 7'), screen);
        for (const hint of FLOW.introHints) within(textBox(courseIntro.hint, hint), screen);
        expect(textBox(courseIntro.hint, FLOW.introHints[0]).top).toBeGreaterThan(
          courseIntro.subtitle.y + courseIntro.subtitle.size / 2,
        );
        within(textBox(pause.heading, 'PAUSED'), screen);
        for (const at of [pause.resume, pause.restart, pause.quit, bonusRange.next]) within(buttonBox(at), screen);
        expect(pause.restart.y - pause.resume.y).toBeGreaterThanOrEqual(button.frameHeight);
        expect(pause.quit.y - pause.restart.y).toBeGreaterThanOrEqual(button.frameHeight);
        within(textBox(bonusRange.heading, 'BONUS RANGE'), screen);
        within(box(preload.bar.x, preload.bar.y, preload.bar.width, preload.bar.height), screen);
      });

      it('fits the Tally inside its portrait panel', () => {
        const { panel, heading, lines, next } = layout.tally;
        const art = asset('ui_tally_panel_portrait');
        const frame = box(panel.x, panel.y, art.frameWidth, art.frameHeight);
        within(frame, screen);
        within(textBox(heading, 'DAY 7 TALLY'), frame);
        const longest = 'BONUS RANGE 9999 · RANGE FINISH NO';
        within(textBox({ ...lines, y: lines.y + (lines.max - 1) * lines.spacing }, longest), frame);
        expect(lines.y + (lines.max - 1) * lines.spacing + lines.size / 2).toBeLessThanOrEqual(
          next.y - asset('ui_button').frameHeight / 2,
        );
        within(box(next.x, next.y, asset('ui_button').frameWidth, asset('ui_button').frameHeight), frame);
      });

      it('fits the end screen inside its portrait panel, breakdown above the summary and the buttons stacked', () => {
        const { panel, heading, score, best, days, summary, again, title } = layout.gameOver;
        const art = asset('ui_gameover_panel_portrait');
        const frame = box(panel.x, panel.y, art.frameWidth, art.frameHeight);
        const button = asset('ui_button');
        within(frame, screen);
        within(textBox(heading, 'TOURNAMENT WON'), frame);
        expect(score.y - score.size / 2).toBeGreaterThanOrEqual(heading.y + heading.size / 2);
        expect(best.y - best.size / 2).toBeGreaterThanOrEqual(score.y + score.size / 2);
        expect(days.y - days.size / 2).toBeGreaterThanOrEqual(best.y + best.size / 2);
        within(textBox({ ...days, y: days.y + (days.max - 1) * days.spacing }, 'DAY  COURSE  RANGE'), frame);
        const lastDay = days.y + (days.max - 1) * days.spacing + days.size / 2;
        expect(summary.y - summary.size / 2).toBeGreaterThanOrEqual(lastDay);
        const longest = textWidth('RANGES FINISHED 7', summary.size);
        expect(summary.x).toBeGreaterThanOrEqual(frame.left);
        expect(summary.x + longest).toBeLessThanOrEqual(frame.right);
        const lastLine = summary.y + (summary.max - 1) * summary.spacing + summary.size / 2;
        expect(lastLine).toBeLessThanOrEqual(again.y - button.frameHeight / 2);
        expect(title.y - again.y).toBeGreaterThanOrEqual(button.frameHeight);
        within(box(title.x, title.y, button.frameWidth, button.frameHeight), frame);
      });
    });
  }
});

describe('landscape touch controls (SS-16)', () => {
  const { ui, touch, course } = currentLayout();
  const field = box(course.playfield.x + course.playfield.width / 2, 270, course.playfield.width, 540);
  const hudRows = [
    textBox(ui.day, 'RANGE'),
    textBox(ui.score, 'SCORE 99999'),
    box(ui.horseshoes.x, ui.horseshoes.y, 120, 16),
    textBox(ui.timer, 'TIME 18'),
    textBox(ui.quiver, 'QUIVER 12'),
    textBox(ui.pace, 'CANTER'),
    textBox(ui.crowd, 'CROWD ×5'),
    box(ui.crowdMeter.x, ui.crowdMeter.y, 160, 16),
    textBox(ui.volley, 'ROYAL VOLLEY'),
    textBox(ui.drawLabel, 'DRAW L'),
    box(ui.drawMeter.x, ui.drawMeter.y, 64 * ui.drawMeter.scale, 12 * ui.drawMeter.scale),
  ];
  const zones = [
    box(touch.steer.x, touch.steer.y, touch.steer.width, touch.steer.height),
    ...[...touchButtons(touch), touch.pause].map((b) => box(b.x, b.y, b.hit, b.hit)),
  ];

  it('keeps every touch zone on screen and clear of the HUD rows and the playfield', () => {
    for (const zone of zones) {
      within(zone, box(480, 270, 960, 540));
      expect(overlaps(zone, field)).toBe(false);
      for (const row of hudRows) expect(overlaps(zone, row)).toBe(false);
    }
    for (const [i, zone] of zones.entries())
      for (const other of zones.slice(i + 1)) expect(overlaps(zone, other)).toBe(false);
  });
});

describe('SOUND button (SS-19)', () => {
  const button = asset('ui_button');
  const buttonBox = (at) => box(at.x, at.y, button.frameWidth, button.frameHeight);
  const screens = [
    { orientation: 'landscape', width: 960, height: 540, logo: 'ui_logo' },
    { orientation: 'portrait', width: 360, height: 640, logo: 'ui_logo_small' },
    { orientation: 'portrait', width: 360, height: 780, logo: 'ui_logo_small' },
  ];
  for (const { logo, ...size } of screens) {
    describe(`at ${size.width}x${size.height}`, () => {
      const layout = layoutFor(/** @type {any} */ (size));
      const screen = box(size.width / 2, size.height / 2, size.width, size.height);
      const { title, pause } = layout;

      it('keeps the title SOUND button on screen, clear of everything else on the title', () => {
        const sound = buttonBox(title.sound);
        within(sound, screen);
        within(textBox({ ...title.sound, size: 18 }, FLOW.sound.off), sound);
        const others = {
          logo: box(title.logo.x, title.logo.y, asset(logo).frameWidth, asset(logo).frameHeight),
          logoText: textBox(title.logo, 'SADDLE SHOT'),
          start: buttonBox(title.start),
          best: textBox(title.best, 'BEST 99999'),
          hint: textBox(title.hint, FLOW.hint),
          version: box(title.version.x + 100, title.version.y - 8, 200, 16),
        };
        for (const [name, other] of Object.entries(others)) expect(overlaps(sound, other), name).toBe(false);
      });

      it('stacks the pause SOUND button under QUIT, on screen', () => {
        within(buttonBox(pause.sound), screen);
        expect(pause.sound.y - pause.quit.y).toBeGreaterThanOrEqual(button.frameHeight);
        expect(pause.sound.x).toBe(pause.quit.x);
      });
    });
  }
});
