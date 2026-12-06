import Phaser from 'phaser';
import { sound } from '../audio/player.js';
import { FLOW } from '../config/index.js';

const KEY = 'ui_button';
const FRAMES = { normal: 0, hover: 1, pressed: 2 };

/**
 * A menu button using the `ui_button` sheet. Acts when a press that began on it is released on it.
 * SS-19: a mouse moving onto it ticks (a touch doesn't, since the tap plays its own sound), and acting
 * plays `click`: the confirm sound by default, 'uiBack' for buttons that leave, or null for a button
 * that plays its own.
 */
export default class Button extends Phaser.GameObjects.Container {
  /**
   * @param {Phaser.Scene} scene
   * @param {number} x center x
   * @param {number} y center y
   * @param {string} label
   * @param {() => void} onClick
   * @param {{click?: string | null}} [options]
   */
  constructor(scene, x, y, label, onClick, { click = 'uiSelect' } = {}) {
    super(scene, x, y);
    this.armed = false;
    this.over = false;
    this.placeholder = (scene.registry.get('placeholders') ?? []).includes(KEY);
    this.image = scene.add.sprite(0, 0, KEY, FRAMES.normal);
    this.label = scene.add
      .text(0, 0, label, {
        fontFamily: FLOW.fontFamily,
        fontSize: '18px',
        // Ink on david's parchment button (SS-17), white on the placeholder's tinted one.
        color: this.placeholder ? FLOW.textColor : FLOW.ink.text,
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    this.add([this.image, this.label]);
    scene.add.existing(this);

    const set = (changes) => {
      Object.assign(this, changes);
      this.refresh();
    };
    this.image.setInteractive({ useHandCursor: true });
    this.image.on('pointerover', (/** @type {Phaser.Input.Pointer} */ pointer) => {
      if (!pointer.wasTouch) sound().play('uiMove');
      set({ over: true });
    });
    this.image.on('pointerout', () => set({ over: false }));
    this.image.on('pointerdown', () => set({ armed: true }));
    this.image.on('pointerup', () => {
      const act = this.armed;
      set({ armed: false });
      if (!act) return;
      if (click) sound().play(click);
      onClick();
    });
    // A release anywhere else cancels the press. The button's own pointerup runs first.
    const disarm = () => this.armed && set({ armed: false });
    scene.input.on('pointerup', disarm);
    scene.input.on('pointerupoutside', disarm);
    this.once(Phaser.GameObjects.Events.DESTROY, () => {
      scene.input.off('pointerup', disarm);
      scene.input.off('pointerupoutside', disarm);
    });
    this.refresh();
  }

  refresh() {
    const state = this.over ? (this.armed ? 'pressed' : 'hover') : 'normal';
    this.image.setFrame(FRAMES[state]);
    if (this.placeholder) this.image.setTint(FLOW.buttonTints[state]);
  }
}
