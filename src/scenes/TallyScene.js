import Phaser from 'phaser';
import { sound } from '../audio/player.js';
import { FLOW } from '../config/index.js';
import { followLayout } from '../layout/followLayout.js';
import Button from '../ui/Button.js';
import { tallyLines, tournamentFrom } from '../util/runFlow.js';
import { runSeed } from './runSeed.js';
import { addSceneLabel } from './sceneLabel.js';
import { addText, colorsOn, isPlaceholder, placeText } from './text.js';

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
    const at = { x: 0, y: 0 };
    this.panel = this.add.image(0, 0, 'ui_tally_panel');
    // Both panels are parchment once delivered (SS-17), so one set of colors fits both.
    const colors = colorsOn(this, 'ui_tally_panel');
    this.headingText = addText(this, at, `DAY ${this.day} TALLY`, colors.heading);
    const lines = this.tournament.days.length > 0 ? tallyLines(this.tournament, FLOW.tally) : [];
    this.lineTexts = lines.map((line) => addText(this, at, line, { color: colors.text }));
    this.nextButton = new Button(this, 0, 0, 'CONTINUE', () => this.next());
    // SS-16: placed for the screen in use (portrait has its own panel), and again on a screen change.
    followLayout(this, ({ tally, screen }) => {
      const key = screen.orientation === 'portrait' ? 'ui_tally_panel_portrait' : 'ui_tally_panel';
      this.panel.setTexture(key).setPosition(tally.panel.x, tally.panel.y);
      if (isPlaceholder(this, key)) this.panel.setTint(FLOW.panelTint);
      else this.panel.clearTint();
      placeText(this.headingText, tally.heading);
      this.lineTexts.forEach((text, i) =>
        placeText(text, { ...tally.lines, y: tally.lines.y + i * tally.lines.spacing }),
      );
      this.nextButton.setPosition(tally.next.x, tally.next.y);
    });
    addSceneLabel(this);
    this.input.keyboard.on('keydown-ENTER', () => {
      if (!this.left) sound().play('uiSelect');
      this.next();
    });
  }

  next() {
    if (this.left) return;
    this.left = true;
    this.scene.start('CourseIntro', { tournament: this.tournament });
  }
}
