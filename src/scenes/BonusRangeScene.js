import Phaser from 'phaser';
import { FLOW } from '../config/index.js';
import { currentLayout } from '../layout/layout.js';
import Button from '../ui/Button.js';
import { dayFrom } from '../util/runFlow.js';
import { addSceneLabel } from './sceneLabel.js';
import { addText } from './text.js';

// Bonus Range stub: the timed gauntlet arrives in SS-13.
export default class BonusRangeScene extends Phaser.Scene {
  constructor() {
    super('BonusRange');
  }

  /** @param {{day?: number}} [data] */
  init(data) {
    this.day = dayFrom(data);
    this.left = false;
  }

  create() {
    const { bonusRange } = currentLayout();
    addText(this, bonusRange.heading, 'BONUS RANGE', { color: FLOW.accentColor });
    addText(this, bonusRange.note, `after Day ${this.day}`, { color: FLOW.mutedColor });
    this.nextButton = new Button(this, bonusRange.next.x, bonusRange.next.y, 'CONTINUE', () => this.next());
    addSceneLabel(this);
    this.input.keyboard.on('keydown-ENTER', () => this.next());
  }

  next() {
    if (this.left) return;
    this.left = true;
    this.scene.start('Tally', { day: this.day });
  }
}
