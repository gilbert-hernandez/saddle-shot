import Phaser from 'phaser';
import { DISPLAY, FLOW } from '../config/index.js';
import { currentLayout } from '../layout/layout.js';
import Button from '../ui/Button.js';
import { addSceneLabel } from './sceneLabel.js';
import { addText } from './text.js';

// Launched by a ride (Course, or BonusRange in SS-13), which is paused underneath along with its HUD.
export default class PauseScene extends Phaser.Scene {
  constructor() {
    super('Pause');
  }

  /** @param {{ride?: string}} [data] the key of the ride that opened it */
  init(data) {
    this.ride = data?.ride ?? 'Course';
  }

  create() {
    const { pause } = currentLayout();
    this.ready = false;
    this.left = false;
    this.add.rectangle(0, 0, DISPLAY.width, DISPLAY.height, 0x000000, 0.7).setOrigin(0);
    addText(this, pause.heading, 'PAUSED');
    this.resumeButton = new Button(this, pause.resume.x, pause.resume.y, 'RESUME', () => this.resume());
    this.quitButton = new Button(this, pause.quit.x, pause.quit.y, 'QUIT', () => this.quit());
    addSceneLabel(this)?.setY(36);
    this.input.keyboard.on('keydown-ESC', () => {
      if (this.ready) this.resume();
    });
    this.time.delayedCall(FLOW.pauseInputDelayMs, () => {
      this.ready = true;
    });
  }

  resume() {
    if (this.left) return;
    this.left = true;
    /** @type {any} */ (this.scene.get(this.ride)).closePause();
    this.scene.stop();
  }

  quit() {
    if (this.left) return;
    this.left = true;
    this.scene.stop('UI');
    this.scene.stop(this.ride);
    this.scene.start('Title');
  }
}
