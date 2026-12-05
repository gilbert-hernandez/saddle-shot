import { CONTROLS } from '../config/controls.js';

// Touch controls as pure logic (SS-16): no Phaser and no clock. The touch controls in the HUD forward
// pointer downs, moves and ups here and apply what comes back (virtual codes to press and release in
// the ride's input, and a pause request), so the engine sees the same masks a keyboard makes.

/** @typedef {{x: number, y: number, width: number, height: number}} Rect a rectangle by its center */
/** @typedef {Rect & {code: string}} ButtonZone */
/** @typedef {{steer: Rect, buttons: ButtonZone[], pause: Rect}} TouchZones */
/** @typedef {{press: string[], release: string[], pause: boolean}} TouchResult */
/** @typedef {{deadZone: number, paceAt: number, radius: number}} StickConfig */

/**
 * The codes a thumb stick holds for a drag offset from where the touch began.
 * @param {number} dx
 * @param {number} dy screen y, so up is negative
 * @param {StickConfig} [stick]
 * @returns {Set<string>}
 */
export function stickCodes(dx, dy, stick = CONTROLS.stick) {
  const codes = new Set();
  if (dx < -stick.deadZone) codes.add('TouchSteerLeft');
  else if (dx > stick.deadZone) codes.add('TouchSteerRight');
  if (dy < -stick.paceAt) codes.add('TouchSpur');
  else if (dy > stick.paceAt) codes.add('TouchRein');
  return codes;
}

/**
 * @param {Rect} rect
 * @param {number} x
 * @param {number} y
 */
export function inRect(rect, x, y) {
  return Math.abs(x - rect.x) <= rect.width / 2 && Math.abs(y - rect.y) <= rect.height / 2;
}

/**
 * Tracks touches by pointer id. A touch claims what it lands on (the pause button, a button's code,
 * or the steer zone, whose stick centers where it landed) and keeps that claim until it lifts, even if
 * it drifts out. A code held by two touches is released when the last one lifts.
 * @param {TouchZones} zones
 * @param {StickConfig} [stick]
 */
export function createTouchTracker(zones, stick = CONTROLS.stick) {
  let current = zones;
  /** @type {Map<number, {kind: 'stick' | 'button' | 'pause', codes: Set<string>, cx: number, cy: number, x: number, y: number}>} */
  const pointers = new Map();
  /** How many touches hold each code. @type {Map<string, number>} */
  const counts = new Map();

  /** @returns {TouchResult} */
  const result = () => ({ press: [], release: [], pause: false });

  /**
   * Swap a pointer's held codes for `next`, recording presses and releases.
   * @param {{codes: Set<string>}} pointer
   * @param {Set<string>} next
   * @param {TouchResult} out
   */
  function hold(pointer, next, out) {
    for (const code of pointer.codes) {
      if (next.has(code)) continue;
      const n = (counts.get(code) ?? 1) - 1;
      if (n <= 0) {
        counts.delete(code);
        out.release.push(code);
      } else counts.set(code, n);
    }
    for (const code of next) {
      if (pointer.codes.has(code)) continue;
      const n = (counts.get(code) ?? 0) + 1;
      counts.set(code, n);
      if (n === 1) out.press.push(code);
    }
    pointer.codes = next;
  }

  const stickPointer = () => [...pointers.values()].find((p) => p.kind === 'stick');

  return {
    /** @param {TouchZones} next zones for a new layout */
    setZones(next) {
      current = next;
    },

    /** @returns {TouchResult} */
    down(id, x, y) {
      const out = result();
      if (pointers.has(id)) return out;
      if (inRect(current.pause, x, y)) {
        pointers.set(id, { kind: 'pause', codes: new Set(), cx: x, cy: y, x, y });
        return out;
      }
      const button = current.buttons.find((b) => inRect(b, x, y));
      if (button) {
        const pointer = { kind: /** @type {const} */ ('button'), codes: new Set(), cx: x, cy: y, x, y };
        pointers.set(id, pointer);
        hold(pointer, new Set([button.code]), out);
        return out;
      }
      if (inRect(current.steer, x, y) && !stickPointer()) {
        pointers.set(id, { kind: 'stick', codes: new Set(), cx: x, cy: y, x, y });
      }
      return out;
    },

    /** @returns {TouchResult} */
    move(id, x, y) {
      const out = result();
      const pointer = pointers.get(id);
      if (!pointer) return out;
      pointer.x = x;
      pointer.y = y;
      if (pointer.kind === 'stick') hold(pointer, stickCodes(x - pointer.cx, y - pointer.cy, stick), out);
      return out;
    },

    /** @returns {TouchResult} */
    up(id) {
      const out = result();
      const pointer = pointers.get(id);
      if (!pointer) return out;
      hold(pointer, new Set(), out);
      pointers.delete(id);
      // On the release, not the press: the thumb is off the screen when the pause menu shows.
      if (pointer.kind === 'pause') out.pause = true;
      return out;
    },

    /** Forget every touch and release every code. @returns {TouchResult} */
    reset() {
      const out = result();
      for (const pointer of pointers.values()) hold(pointer, new Set(), out);
      pointers.clear();
      counts.clear();
      return out;
    },

    /** The stick's center and knob (clamped to the radius) while a touch holds it, or null. */
    stick() {
      const pointer = stickPointer();
      if (!pointer) return null;
      const dx = pointer.x - pointer.cx;
      const dy = pointer.y - pointer.cy;
      const length = Math.hypot(dx, dy);
      const k = length > stick.radius ? stick.radius / length : 1;
      return { cx: pointer.cx, cy: pointer.cy, kx: pointer.cx + dx * k, ky: pointer.cy + dy * k };
    },

    /** True while at least one touch holds `code`. */
    holds(code) {
      return counts.has(code);
    },

    /** True while a touch is down on the pause button. */
    pausePressed() {
      return [...pointers.values()].some((p) => p.kind === 'pause');
    },
  };
}
