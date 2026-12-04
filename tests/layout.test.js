import { describe, expect, it } from 'vitest';
import { asset } from '../src/assets/manifest.js';
import { COURSE, DISPLAY, FLOW, LAYOUT, RULES, SCREENS, trailColumnRange } from '../src/config/index.js';
import { currentLayout, layoutFor, screenFor } from '../src/layout/layout.js';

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
  it('is landscape until SS-16', () => {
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

  it('has no portrait positions yet', () => {
    expect(() => layoutFor({ orientation: 'portrait', width: 360, height: 640 })).toThrow(/portrait/);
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
