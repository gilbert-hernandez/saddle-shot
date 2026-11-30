import { describe, expect, it } from 'vitest';
import { asset } from '../src/assets/manifest.js';
import { COURSE, DISPLAY, LAYOUT, RULES, SCREENS, trailColumnRange } from '../src/config/index.js';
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
