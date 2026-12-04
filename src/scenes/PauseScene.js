import Phaser from 'phaser';
import { DISPLAY, FLOW } from '../config/index.js';
import { currentLayout } from '../layout/layout.js';
import { createTournament } from '../core/tournament.js';
import Button from '../ui/Button.js';
import { runSeed } from './runSeed.js';
import { addSceneLabel } from './sceneLabel.js';
import { addText } from './text.js';

// Launched by a ride (Course, or BonusRange in SS-13), which is paused underneath along with its HUD:
// by Esc, or by focus loss (SS-15). RESUME (or Esc) carries on; RESTART (SS-15) abandons the run for a
// new tournament at the Day 1 intro, on a new run seed; QUIT abandons it for the title. An abandoned
// run never reaches the end screen, so it records nothing (SS-14).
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
    const labels = FLOW.pause;
    this.resumeButton = new Button(this, pause.resume.x, pause.resume.y, labels.resume, () => this.resume());
    this.restartButton = new Button(this, pause.restart.x, pause.restart.y, labels.restart, () =>
      this.abandon('CourseIntro', { tournament: createTournament(runSeed()) }),
    );
    this.quitButton = new Button(this, pause.quit.x, pause.quit.y, labels.quit, () => this.abandon('Title'));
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

  /**
   * Stop the ride and its HUD and start `scene`: the run is abandoned.
   * @param {string} scene
   * @param {object} [data]
   */
  abandon(scene, data) {
    if (this.left) return;
    this.left = true;
    this.scene.stop('UI');
    this.scene.stop(this.ride);
    this.scene.start(scene, data);
  }
}
