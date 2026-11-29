import Phaser from 'phaser';
import { FLOW } from '../config/index.js';
import { currentLayout } from '../layout/layout.js';
import Button from '../ui/Button.js';
import { tallyLines, tournamentFrom } from '../util/runFlow.js';
import { runSeed } from './runSeed.js';
import { addSceneLabel } from './sceneLabel.js';
import { addText, isPlaceholder } from './text.js';

// Course tally: the day's score, the clean-course horseshoe, the Bonus Range's points and finish
// (SS-13) and the run score, from the tournament (SS-12). The full breakdown arrives in SS-14 and SS-15.

export default class TallyScene extends Phaser.Scene {
  constructor() {
    super('Tally');
  }

  /** @param {Parameters<typeof tournamentFrom>[0]} [data] */
  init(data) {
    this.tournament = tournamentFrom(data, runSeed());
    this.day = this.tournament.days.at(-1)?.day ?? this.tournament.day;
    this.left = false;
  }

  create() {
    const { tally } = currentLayout();
    const panel = this.add.image(tally.panel.x, tally.panel.y, 'ui_tally_panel');
    if (isPlaceholder(this, 'ui_tally_panel')) panel.setTint(FLOW.panelTint);
    addText(this, tally.heading, `DAY ${this.day} TALLY`, { color: FLOW.accentColor });
    const lines = this.tournament.days.length > 0 ? tallyLines(this.tournament, FLOW.tally) : [];
    this.lineTexts = lines.map((line, i) =>
      addText(this, { ...tally.lines, y: tally.lines.y + i * tally.lines.spacing }, line),
    );
    this.nextButton = new Button(this, tally.next.x, tally.next.y, 'CONTINUE', () => this.next());
    addSceneLabel(this);
    this.input.keyboard.on('keydown-ENTER', () => this.next());
  }

  next() {
    if (this.left) return;
    this.left = true;
    this.scene.start('CourseIntro', { tournament: this.tournament });
  }
}
