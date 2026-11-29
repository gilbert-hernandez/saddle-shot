import Phaser from 'phaser';
import { FLOW } from '../config/index.js';
import { currentLayout } from '../layout/layout.js';
import Button from '../ui/Button.js';
import { addSceneLabel } from './sceneLabel.js';
import { addText, isPlaceholder } from './text.js';

// The end screen (SS-9): how the course ended and its score, then PLAY AGAIN (or Enter) for a new
// Day 1, or TITLE. The breakdown and personal best arrive in SS-14 and SS-15.

/** @typedef {'finished' | 'out' | 'won'} Result */

export default class GameOverScene extends Phaser.Scene {
  constructor() {
    super('GameOver');
  }

  /** @param {{result?: Result, score?: number, day?: number}} [data] */
  init(data) {
    /** @type {Result} */
    this.result = data?.result === 'finished' || data?.result === 'won' ? data.result : 'out';
    this.score = Number.isInteger(data?.score) ? /** @type {number} */ (data?.score) : 0;
    this.left = false;
  }

  create() {
    const { gameOver } = currentLayout();
    const panel = this.add.image(gameOver.panel.x, gameOver.panel.y, 'ui_gameover_panel');
    if (isPlaceholder(this, 'ui_gameover_panel')) panel.setTint(FLOW.panelTint);
    this.headingText = addText(this, gameOver.heading, FLOW.endHeadings[this.result], { color: FLOW.accentColor });
    this.scoreText = addText(this, gameOver.score, `SCORE ${this.score}`);
    this.againButton = new Button(this, gameOver.again.x, gameOver.again.y, 'PLAY AGAIN', () => this.playAgain());
    this.titleButton = new Button(this, gameOver.title.x, gameOver.title.y, 'TITLE', () => this.leave('Title'));
    addSceneLabel(this);
    this.input.keyboard.on('keydown-ENTER', () => this.playAgain());
  }

  playAgain() {
    this.leave('CourseIntro', { day: 1 });
  }

  /**
   * @param {string} scene
   * @param {object} [data]
   */
  leave(scene, data) {
    if (this.left) return;
    this.left = true;
    this.scene.start(scene, data);
  }
}
