import Phaser from 'phaser';
import { FLOW } from '../config/index.js';
import { currentLayout } from '../layout/layout.js';
import Button from '../ui/Button.js';
import { addSceneLabel } from './sceneLabel.js';
import { addText, isPlaceholder } from './text.js';

// Game over / tournament won stub: score, breakdown and personal best arrive in SS-14 and SS-15.
export default class GameOverScene extends Phaser.Scene {
  constructor() {
    super('GameOver');
  }

  /** @param {{won?: boolean}} [data] */
  init(data) {
    this.won = data?.won === true;
  }

  create() {
    const { gameOver } = currentLayout();
    const panel = this.add.image(gameOver.panel.x, gameOver.panel.y, 'ui_gameover_panel');
    if (isPlaceholder(this, 'ui_gameover_panel')) panel.setTint(FLOW.panelTint);
    addText(this, gameOver.heading, this.won ? 'TOURNAMENT WON' : 'GAME OVER', { color: FLOW.accentColor });
    addText(this, gameOver.score, 'SCORE 0');
    this.titleButton = new Button(this, gameOver.title.x, gameOver.title.y, 'TITLE', () => this.scene.start('Title'));
    addSceneLabel(this);
  }
}
