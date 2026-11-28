import Phaser from 'phaser';
import { FLOW } from '../config/index.js';
import { currentLayout } from '../layout/layout.js';
import { dayFrom } from '../util/runFlow.js';
import { addSceneLabel } from './sceneLabel.js';
import { addText, isPlaceholder } from './text.js';

// HUD overlay on top of Course: the side panels, with stub values except the horseshoes (SS-5), the
// quiver (SS-6) and the score (SS-7), which follow the Course scene's engine. The real HUD is SS-15.

/** How long the quiver shows EMPTY after a dry draw, ms. */
const EMPTY_FLASH_MS = 600;
export default class UIScene extends Phaser.Scene {
  constructor() {
    super('UI');
  }

  /** @param {{day?: number}} [data] */
  init(data) {
    this.day = dayFrom(data);
  }

  create() {
    const { ui } = currentLayout();
    for (const panel of [ui.leftPanel, ui.rightPanel]) {
      const image = this.add.image(panel.x, panel.y, 'ui_side_panel');
      if (isPlaceholder(this, 'ui_side_panel')) image.setTint(FLOW.panelTint);
    }
    this.dayText = addText(this, ui.day, `DAY ${this.day}`, { color: FLOW.accentColor });
    this.scoreText = addText(this, ui.score, 'SCORE 0');
    const { x, y, spacing } = ui.horseshoes;
    this.horseshoes = [0, 1, 2].map((i) => this.add.image(x + (i - 1) * spacing, y, 'ui_icon_horseshoe'));
    this.quiverText = addText(this, ui.quiver, 'QUIVER 12');
    this.crowdText = addText(this, ui.crowd, 'CROWD x1', { color: FLOW.mutedColor });
    this.add.image(ui.crowdMeter.x, ui.crowdMeter.y, 'ui_crowd_frame');
    addSceneLabel(this)?.setY(20);
  }

  update() {
    const course = /** @type {{engine?: {horseshoes: number, quiver: number, score: number}, dryDrawAt?: number}} */ (
      this.scene.get('Course')
    );
    const { engine } = course;
    if (!engine) return;
    this.horseshoes.forEach((icon, i) => icon.setVisible(i < engine.horseshoes));
    this.scoreText.setText(`SCORE ${engine.score}`);
    const empty = this.time.now - (course.dryDrawAt ?? -Infinity) < EMPTY_FLASH_MS;
    this.quiverText.setText(empty ? 'EMPTY' : `QUIVER ${engine.quiver}`);
  }
}
