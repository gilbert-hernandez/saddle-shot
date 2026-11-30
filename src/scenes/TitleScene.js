import Phaser from 'phaser';
import { DEBUG, FLOW, RULES_VERSION } from '../config/index.js';
import { currentLayout } from '../layout/layout.js';
import { createTournament } from '../core/tournament.js';
import { showBest } from '../score/scores.js';
import Button from '../ui/Button.js';
import { versionLabel } from '../util/version.js';
import { addSceneLabel } from './sceneLabel.js';
import { runSeed } from './runSeed.js';
import { addText, isPlaceholder } from './text.js';

export default class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create() {
    const { title } = currentLayout();
    const muted = { color: FLOW.mutedColor };

    if (!isPlaceholder(this, 'ui_title_bg')) this.add.image(0, 0, 'ui_title_bg').setOrigin(0);
    if (isPlaceholder(this, 'ui_logo')) addText(this, title.logo, 'SADDLE SHOT', { color: FLOW.accentColor });
    else this.add.image(title.logo.x, title.logo.y, 'ui_logo');
    this.startButton = new Button(this, title.start.x, title.start.y, 'START', () => this.start());
    // The best in this rules version's score mode (SS-14), when one can be read.
    const best = showBest(RULES_VERSION);
    this.bestText =
      best === null ? null : addText(this, title.best, `${FLOW.best} ${best}`, { color: FLOW.accentColor });
    addText(this, title.hint, FLOW.hint, muted);
    if (DEBUG.enabled) addText(this, title.debugHint, `dev: ${DEBUG.hint}`, muted);
    this.versionText = this.add
      .text(title.version.x, title.version.y, versionLabel(__APP_VERSION__, __APP_COMMIT__, import.meta.env.DEV), {
        fontFamily: FLOW.fontFamily,
        fontSize: `${title.version.size}px`,
        color: FLOW.mutedColor,
      })
      .setOrigin(0, 1);
    addSceneLabel(this);
    this.input.keyboard.on('keydown-ENTER', () => this.start());
    this.input.keyboard.on('keydown-SPACE', () => this.start());
  }

  start() {
    // A new tournament (SS-12): Day 1 on a new run seed.
    this.scene.start('CourseIntro', { tournament: createTournament(runSeed()) });
  }
}
