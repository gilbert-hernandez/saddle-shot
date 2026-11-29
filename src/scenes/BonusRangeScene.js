import Phaser from 'phaser';
import { FLOW } from '../config/index.js';
import { currentLayout } from '../layout/layout.js';
import Button from '../ui/Button.js';
import { tournamentFrom } from '../util/runFlow.js';
import { runSeed } from './runSeed.js';
import { addSceneLabel } from './sceneLabel.js';
import { addText } from './text.js';

// Bonus Range stub: the timed gauntlet arrives in SS-13. It passes the tournament (SS-12) on unchanged.
export default class BonusRangeScene extends Phaser.Scene {
  constructor() {
    super('BonusRange');
  }

  /** @param {Parameters<typeof tournamentFrom>[0]} [data] */
  init(data) {
    this.tournament = tournamentFrom(data, runSeed());
    // The day just ridden: the tournament has already moved on to the next.
    this.day = this.tournament.days.at(-1)?.day ?? this.tournament.day;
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
    this.scene.start('Tally', { tournament: this.tournament });
  }
}
