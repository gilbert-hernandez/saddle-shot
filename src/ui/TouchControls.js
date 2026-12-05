import Phaser from 'phaser';
import { createTouchTracker } from '../input/touch.js';
import { hasTouch } from '../input/touchDevice.js';
import { addText, isPlaceholder } from '../scenes/text.js';

// The touch controls (SS-16), drawn by the HUD over a ride: the thumb stick on the left, hold-to-draw
// L and R and jump on the right, and pause. Pointer events go to the pure tracker in
// src/input/touch.js; what it returns is pressed and released in the ride's input (the same object the
// keys feed) or opens the ride's pause menu. The stick and the L, R and jump buttons show on touch
// devices (phones and tablets) only, in either orientation; on a desktop the portrait strip stays
// empty. The pause button shows everywhere and takes a tap or a mouse click.

/** @typedef {{keyboard: {press: (code: string) => void, release: (code: string) => void}, openPause: () => void}} Ride */
/** @typedef {import('../layout/layout.js').Layout} Layout */

const BUTTONS = [
  { name: 'drawLeft', code: 'TouchDrawLeft', key: 'ui_touch_draw_left', label: 'L' },
  { name: 'drawRight', code: 'TouchDrawRight', key: 'ui_touch_draw_right', label: 'R' },
  { name: 'jump', code: 'TouchJump', key: 'ui_touch_jump', label: 'JUMP' },
];

export default class TouchControls {
  /**
   * @param {Phaser.Scene} scene the HUD
   * @param {() => Ride | null} ride the ride the controls drive
   */
  constructor(scene, ride) {
    this.scene = scene;
    this.ride = ride;
    this.shown = false;
    /** @type {Layout | null} */
    this.layout = null;
    this.tracker = createTouchTracker({
      steer: { x: -1, y: -1, width: 0, height: 0 },
      buttons: [],
      pause: { x: -1, y: -1, width: 0, height: 0 },
    });
    this.pad = scene.add.image(0, 0, 'ui_touch_pad');
    this.knob = scene.add.image(0, 0, 'ui_touch_knob');
    this.buttons = BUTTONS.map((b) => ({
      ...b,
      sprite: scene.add.sprite(0, 0, b.key, 0),
      text: isPlaceholder(scene, b.key) ? addText(scene, { x: 0, y: 0, size: 14 }, b.label) : null,
    }));
    this.pauseButton = scene.add.image(0, 0, 'ui_touch_pause');
    this.pauseText = isPlaceholder(scene, 'ui_touch_pause') ? addText(scene, { x: 0, y: 0, size: 14 }, 'II') : null;

    const { input, events } = scene;
    /** @param {(id: number, x: number, y: number) => import('../input/touch.js').TouchResult} handle */
    const on = (handle) => (/** @type {Phaser.Input.Pointer} */ pointer) => {
      this.apply(handle(pointer.id, pointer.x, pointer.y));
    };
    input.on(
      'pointerdown',
      on((id, x, y) => this.tracker.down(id, x, y)),
    );
    input.on(
      'pointermove',
      on((id, x, y) => this.tracker.move(id, x, y)),
    );
    input.on(
      'pointerup',
      on((id) => this.tracker.up(id)),
    );
    input.on(
      'pointerupoutside',
      on((id) => this.tracker.up(id)),
    );
    // A paused ride has already let go of everything; touches still down act again only once lifted
    // and touched again.
    events.on(Phaser.Scenes.Events.PAUSE, () => this.tracker.reset());
    events.on(Phaser.Scenes.Events.RESUME, () => this.tracker.reset());
  }

  /** @param {import('../input/touch.js').TouchResult} result */
  apply({ press, release, pause }) {
    const ride = this.ride();
    if (!ride) return;
    for (const code of release) ride.keyboard.release(code);
    for (const code of press) ride.keyboard.press(code);
    if (pause) ride.openPause();
  }

  /** @param {Layout} layout */
  place(layout) {
    this.layout = layout;
    const { touch } = layout;
    this.shown = hasTouch();
    const square = (/** @type {{x: number, y: number, hit: number}} */ at) => ({
      x: at.x,
      y: at.y,
      width: at.hit,
      height: at.hit,
    });
    // The pause button works everywhere (tap or click); the stick and buttons only where they show.
    const none = { x: -1, y: -1, width: 0, height: 0 };
    this.tracker.setZones({
      steer: this.shown ? touch.steer : none,
      buttons: this.shown ? this.buttons.map((b) => ({ ...square(touch[b.name]), code: b.code })) : [],
      pause: square(touch.pause),
    });
    for (const b of this.buttons) {
      const at = touch[b.name];
      b.sprite.setPosition(at.x, at.y).setVisible(this.shown);
      b.text?.setPosition(at.x, at.y).setVisible(this.shown);
    }
    this.pauseButton.setPosition(touch.pause.x, touch.pause.y);
    this.pauseText?.setPosition(touch.pause.x, touch.pause.y);
    if (!this.shown) this.apply(this.tracker.reset());
    this.update();
  }

  /** Draw the stick and the held buttons. Shows the controls once a touch is first seen. */
  update() {
    if (!this.layout) return;
    if (!this.shown && hasTouch()) this.place(this.layout);
    const stick = this.tracker.stick();
    const rest = this.layout.touch.pad;
    this.pad.setPosition(stick?.cx ?? rest.x, stick?.cy ?? rest.y).setVisible(this.shown);
    this.pad.setAlpha(stick ? 1 : 0.6);
    this.knob.setPosition(stick?.kx ?? rest.x, stick?.ky ?? rest.y).setVisible(this.shown);
    for (const b of this.buttons) b.sprite.setFrame(this.tracker.holds(b.code) ? 1 : 0);
    this.pauseButton.setAlpha(this.tracker.pausePressed() ? 0.6 : 1);
  }
}
