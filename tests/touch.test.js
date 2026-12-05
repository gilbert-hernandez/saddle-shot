import { describe, expect, it } from 'vitest';
import { CONTROLS } from '../src/config/controls.js';
import { createTouchTracker, stickCodes } from '../src/input/touch.js';

const { deadZone, paceAt, radius } = CONTROLS.stick;
const zones = {
  steer: { x: 90, y: 600, width: 180, height: 160 },
  buttons: [
    { code: 'TouchDrawLeft', x: 230, y: 640, width: 64, height: 64 },
    { code: 'TouchDrawRight', x: 310, y: 640, width: 64, height: 64 },
    { code: 'TouchJump', x: 270, y: 568, width: 64, height: 64 },
  ],
  pause: { x: 340, y: 20, width: 32, height: 32 },
};
const none = { press: [], release: [], pause: false };

describe('stickCodes', () => {
  it('holds nothing inside the dead zone', () => {
    expect(stickCodes(deadZone, 0)).toEqual(new Set());
    expect(stickCodes(-5, paceAt)).toEqual(new Set());
  });

  it('steers left and right past the dead zone', () => {
    expect(stickCodes(-deadZone - 1, 0)).toEqual(new Set(['TouchSteerLeft']));
    expect(stickCodes(30, 0)).toEqual(new Set(['TouchSteerRight']));
  });

  it('spurs up and reins down past the pace threshold, together with steering', () => {
    expect(stickCodes(0, -paceAt - 1)).toEqual(new Set(['TouchSpur']));
    expect(stickCodes(0, paceAt + 1)).toEqual(new Set(['TouchRein']));
    expect(stickCodes(30, -40)).toEqual(new Set(['TouchSteerRight', 'TouchSpur']));
  });
});

describe('touch tracker', () => {
  it('steers by dragging and lets go when the thumb lifts', () => {
    const t = createTouchTracker(zones);
    expect(t.down(1, 90, 600)).toEqual(none);
    expect(t.move(1, 60, 600).press).toEqual(['TouchSteerLeft']);
    expect(t.move(1, 120, 600)).toEqual({ press: ['TouchSteerRight'], release: ['TouchSteerLeft'], pause: false });
    expect(t.up(1).release).toEqual(['TouchSteerRight']);
  });

  it('spurs again only after coming back toward the middle', () => {
    const t = createTouchTracker(zones);
    t.down(1, 90, 600);
    expect(t.move(1, 90, 560).press).toEqual(['TouchSpur']);
    expect(t.move(1, 90, 550)).toEqual(none); // still held: one press
    expect(t.move(1, 90, 600).release).toEqual(['TouchSpur']);
    expect(t.move(1, 90, 560).press).toEqual(['TouchSpur']);
  });

  it('centers the stick where the touch began and clamps the knob to the radius', () => {
    const t = createTouchTracker(zones);
    expect(t.stick()).toBeNull();
    t.down(1, 50, 620);
    t.move(1, 50 + radius * 3, 620);
    expect(t.stick()).toEqual({ cx: 50, cy: 620, kx: 50 + radius, ky: 620 });
  });

  it('keeps steering when the thumb drifts out of the zone', () => {
    const t = createTouchTracker(zones);
    t.down(1, 90, 600);
    t.move(1, 400, 100);
    expect(t.holds('TouchSteerRight')).toBe(true);
  });

  it('keeps a draw while the touch slides off its button', () => {
    const t = createTouchTracker(zones);
    expect(t.down(2, 230, 640).press).toEqual(['TouchDrawLeft']);
    expect(t.move(2, 100, 400)).toEqual(none);
    expect(t.holds('TouchDrawLeft')).toBe(true);
    expect(t.up(2).release).toEqual(['TouchDrawLeft']);
  });

  it('holds a button touched twice until both touches lift', () => {
    const t = createTouchTracker(zones);
    t.down(1, 300, 640);
    expect(t.down(2, 320, 650)).toEqual(none);
    expect(t.up(1)).toEqual(none);
    expect(t.up(2).release).toEqual(['TouchDrawRight']);
  });

  it('steers, draws and jumps at once', () => {
    const t = createTouchTracker(zones);
    t.down(1, 90, 600);
    t.move(1, 120, 600);
    t.down(2, 310, 640);
    t.down(3, 270, 568);
    expect(['TouchSteerRight', 'TouchDrawRight', 'TouchJump'].map((c) => t.holds(c))).toEqual([true, true, true]);
  });

  it('pauses on the release of the pause button, not the press', () => {
    const t = createTouchTracker(zones);
    expect(t.down(1, 340, 20)).toEqual(none);
    expect(t.pausePressed()).toBe(true);
    expect(t.up(1)).toEqual({ ...none, pause: true });
  });

  it('claims nothing outside every zone, and only one stick at a time', () => {
    const t = createTouchTracker(zones);
    t.down(1, 180, 200);
    expect(t.move(1, 0, 0)).toEqual(none);
    t.down(2, 90, 600);
    t.down(3, 60, 600);
    expect(t.move(3, 0, 600)).toEqual(none);
    expect(t.stick()?.cx).toBe(90);
  });

  it('releases everything on reset', () => {
    const t = createTouchTracker(zones);
    t.down(1, 90, 600);
    t.move(1, 40, 560);
    t.down(2, 230, 640);
    expect(new Set(t.reset().release)).toEqual(new Set(['TouchSteerLeft', 'TouchSpur', 'TouchDrawLeft']));
    expect(t.stick()).toBeNull();
    expect(t.up(2)).toEqual(none);
  });

  it('uses new zones after setZones', () => {
    const t = createTouchTracker(zones);
    t.setZones({ ...zones, buttons: [{ code: 'TouchJump', x: 800, y: 370, width: 64, height: 64 }] });
    expect(t.down(1, 800, 370).press).toEqual(['TouchJump']);
  });
});
