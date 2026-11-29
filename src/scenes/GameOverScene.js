import Phaser from 'phaser';
import { FLOW } from '../config/index.js';
import { currentLayout } from '../layout/layout.js';
import { createTournament } from '../core/tournament.js';
import Button from '../ui/Button.js';
import { addSceneLabel } from './sceneLabel.js';
import { runSeed } from './runSeed.js';
import { addText, isPlaceholder } from './text.js';

// The end screen: how the run ended (GAME OVER or TOURNAMENT WON) and the run score, from the
// tournament (SS-12), then PLAY AGAIN (or Enter) for a new tournament, or TITLE. The breakdown and
// personal best arrive in SS-14 and SS-15.

/** @typedef {'lost' | 'won'} Result */

export default class GameOverScene extends Phaser.Scene {
  constructor() {
    super('GameOver');
  }

  /** @param {{tournament?: import('../core/tournament.js').Tournament}} [data] */
  init(data) {
    const tournament = data?.tournament;
    /** @type {Result} */
    this.result = tournament?.result === 'won' ? 'won' : 'lost';
    this.score = tournament?.score ?? 0;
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
    this.leave('CourseIntro', { tournament: createTournament(runSeed()) });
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
