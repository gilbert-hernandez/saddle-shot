import Phaser from 'phaser';
import { COURSE, FLOW } from '../config/index.js';
import { currentLayout } from '../layout/layout.js';
import Button from '../ui/Button.js';
import { afterTally, dayFrom } from '../util/runFlow.js';
import { addSceneLabel } from './sceneLabel.js';
import { addText, isPlaceholder } from './text.js';

// Course tally stub: the real breakdown arrives in SS-14 and SS-15.
const LINES = ['ACCURACY 0%', 'BULLSEYES 0', 'CROWD PEAK x1', 'PACE BONUS 0', 'CLEAN COURSE 0'];

export default class TallyScene extends Phaser.Scene {
  constructor() {
    super('Tally');
  }

  /** @param {{day?: number}} [data] */
  init(data) {
    this.day = dayFrom(data);
    this.left = false;
  }

  create() {
    const { tally } = currentLayout();
    const panel = this.add.image(tally.panel.x, tally.panel.y, 'ui_tally_panel');
    if (isPlaceholder(this, 'ui_tally_panel')) panel.setTint(FLOW.panelTint);
    addText(this, tally.heading, `DAY ${this.day} TALLY`, { color: FLOW.accentColor });
    LINES.forEach((line, i) => addText(this, { ...tally.lines, y: tally.lines.y + i * tally.lines.spacing }, line));
    this.nextButton = new Button(this, tally.next.x, tally.next.y, 'CONTINUE', () => this.next());
    addSceneLabel(this);
    this.input.keyboard.on('keydown-ENTER', () => this.next());
  }

  next() {
    if (this.left) return;
    this.left = true;
    const { scene, data } = afterTally(this.day, COURSE.days);
    this.scene.start(scene, data);
  }
}
