import Phaser from 'phaser';
import { FLOW } from '../config/index.js';
import { followLayout } from '../layout/followLayout.js';
import { createTournament } from '../core/tournament.js';
import Button from '../ui/Button.js';
import { addSoundButton } from '../ui/SoundButton.js';
import { runSeed } from './runSeed.js';
import { addSceneLabel } from './sceneLabel.js';
import { addText, placeText } from './text.js';

// Launched by a ride (Course, or BonusRange in SS-13), which is paused underneath along with its HUD:
// by Esc, or by focus loss (SS-15). RESUME (or Esc) carries on; RESTART (SS-15) abandons the run for a
// new tournament at the Day 1 intro, on a new run seed; QUIT abandons it for the title. An abandoned
// run never reaches the end screen, so it records nothing (SS-14). SOUND (SS-19) mutes or unmutes.
export default class PauseScene extends Phaser.Scene {
  constructor() {
    super('Pause');
  }

  /** @param {{ride?: string}} [data] the key of the ride that opened it */
  init(data) {
    this.ride = data?.ride ?? 'Course';
  }

  create() {
    this.ready = false;
    this.left = false;
    this.dimmer = this.add.rectangle(0, 0, 1, 1, 0x000000, 0.7).setOrigin(0);
    this.headingText = addText(this, { x: 0, y: 0 }, 'PAUSED');
    const labels = FLOW.pause;
    this.resumeButton = new Button(this, 0, 0, labels.resume, () => this.resume());
    this.restartButton = new Button(this, 0, 0, labels.restart, () =>
      this.abandon('CourseIntro', { tournament: createTournament(runSeed()) }),
    );
    this.quitButton = new Button(this, 0, 0, labels.quit, () => this.abandon('Title'), { click: 'uiBack' });
    // SS-19: mutes or unmutes and leaves the menu open.
    this.soundButton = addSoundButton(this);
    // SS-16: placed for the screen in use, and again on a screen change (a rotation opens Pause).
    followLayout(this, ({ pause, screen }) => {
      this.dimmer.setSize(screen.width, screen.height);
      placeText(this.headingText, pause.heading);
      this.resumeButton.setPosition(pause.resume.x, pause.resume.y);
      this.restartButton.setPosition(pause.restart.x, pause.restart.y);
      this.quitButton.setPosition(pause.quit.x, pause.quit.y);
      this.soundButton.setPosition(pause.sound.x, pause.sound.y);
    });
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
