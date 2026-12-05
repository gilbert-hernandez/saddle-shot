import { CONTROLS } from '../config/controls.js';

// Turns key presses into the engine's per-tick input mask. No Phaser and no clock: the ride scene
// feeds it key events and asks for one mask per tick. The touch controls (SS-16) press and release
// virtual codes (CONTROLS.touch) in the same object, so touch gets the same taps, double taps and
// releases; a key and a touch for one bit act as one, like two keys.

export default class KeyboardInput {
  /** @param {Record<string, number>} [keys] code -> input bit */
  constructor(keys = CONTROLS.keys) {
    this.keys = keys;
    this.releaseAll();
  }

  /** Forgets held keys and unused taps. A key still down acts again only once pressed again. */
  releaseAll() {
    /** Codes held down. @type {Set<string>} */
    this.held = new Set();
    /** Bits pressed since the last tick, so a tap shorter than a tick still counts. */
    this.tapped = 0;
    /** The last mask handed out. */
    this.last = 0;
  }

  /**
   * @param {string} code KeyboardEvent.code
   * @param {boolean} [repeat] the system's auto-repeat, which is ignored
   */
  press(code, repeat = false) {
    const bit = this.keys[code];
    if (!bit || repeat || this.held.has(code)) return;
    // A second code for a bit that is already held (A then ←, J then the L button) is not a new press.
    const already = (this.heldMask() & bit) !== 0;
    this.held.add(code);
    if (!already) this.tapped |= bit;
  }

  /** @param {string} code */
  release(code) {
    this.held.delete(code);
  }

  /** Bits of the keys held now. */
  heldMask() {
    let mask = 0;
    for (const code of this.held) mask |= this.keys[code];
    return mask;
  }

  /**
   * The mask for the next tick: held keys plus taps since the last call. Call once per tick.
   * The engine sees a press only when a bit turns on, so a key pressed again while its bit was in the
   * last mask (a quick double tap, or a draw let go and taken up again within a tick) is left out for
   * one tick and sent on the next, keeping both presses.
   */
  mask() {
    const again = this.tapped & this.last;
    const mask = (this.heldMask() | this.tapped) & ~again;
    this.tapped = again;
    this.last = mask;
    return mask;
  }
}
