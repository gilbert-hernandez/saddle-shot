import Phaser from 'phaser';
import { sound } from '../audio/player.js';
import { DEBUG, FLOW, RULES_VERSION } from '../config/index.js';
import { followLayout } from '../layout/followLayout.js';
import { runRecord } from '../core/record.js';
import { createTournament } from '../core/tournament.js';
import { bestLine, readLastRecord, recordFileName, recordRun, showBest } from '../score/scores.js';
import Button from '../ui/Button.js';
import { endBreakdown } from '../util/runFlow.js';
import { addSceneLabel } from './sceneLabel.js';
import { runSeed } from './runSeed.js';
import { addText, colorsOn, isPlaceholder, placeText } from './text.js';

// The end screen: how the run ended (GAME OVER or TOURNAMENT WON), the run score and the best line,
// from the tournament (SS-12), then PLAY AGAIN (or Enter) for a new tournament, or TITLE.
// SS-14: a recordable run leaves a run record; its score is recorded through Arcade Scores v1 (stored,
// and posted to the Arcade page when framed) and the end screen shows NEW BEST or BEST. A run that
// isn't recordable records nothing and only shows the saved best. In dev builds, R saves the last
// run record as a JSON file. SS-15: the run breakdown, a row per day ridden on the left and the run
// summary on the right, with PLAY AGAIN and TITLE side by side under it. SS-16: in portrait the
// summary goes under the day rows and the buttons stack; a screen change re-places everything and
// never records again (recording happens once, in init).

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
    this.breakdown = tournament ? endBreakdown(tournament, FLOW.end, FLOW.tally) : null;
    this.left = false;
    /** The run's record, or null when it isn't recordable (or there is no finished tournament). */
    this.record = tournament ? runRecord(tournament, __APP_VERSION__) : null;
    /** What recording it did: the best in its mode afterwards and whether this run set it. */
    this.recorded = this.record ? recordRun(this.record) : { best: showBest(RULES_VERSION), isNew: false };
  }

  create() {
    const at = { x: 0, y: 0 };
    this.panel = this.add.image(0, 0, 'ui_gameover_panel');
    // Both panels are parchment once delivered (SS-17), so one set of colors fits both.
    const colors = colorsOn(this, 'ui_gameover_panel');
    const plain = { color: colors.text };
    this.headingText = addText(this, at, FLOW.endHeadings[this.result], colors.heading);
    this.scoreText = addText(this, at, `SCORE ${this.score}`, plain);
    const best = bestLine(this.recorded, FLOW);
    this.bestText = best === null ? null : addText(this, at, best, { color: colors.accent });
    const rows = this.breakdown ? [this.breakdown.header, ...this.breakdown.days] : [];
    this.dayTexts = rows.map((row, i) => addText(this, at, row, { color: i === 0 ? colors.muted : colors.text }));
    this.summaryTexts = (this.breakdown?.summary ?? []).map((text) => addText(this, at, text, plain).setOrigin(0, 0.5));
    this.againButton = new Button(this, 0, 0, 'PLAY AGAIN', () => this.playAgain());
    this.titleButton = new Button(this, 0, 0, 'TITLE', () => this.leave('Title'), { click: 'uiBack' });
    followLayout(this, (layout) => this.place(layout));
    addSceneLabel(this);
    this.input.keyboard.on('keydown-ENTER', () => {
      if (!this.left) sound().play('uiSelect');
      this.playAgain();
    });
    if (DEBUG.enabled) this.input.keyboard.on(`keydown-${DEBUG.keys.record}`, () => this.downloadRecord());
  }

  /** @param {import('../layout/layout.js').Layout} layout */
  place({ gameOver, screen }) {
    const key = screen.orientation === 'portrait' ? 'ui_gameover_panel_portrait' : 'ui_gameover_panel';
    this.panel.setTexture(key).setPosition(gameOver.panel.x, gameOver.panel.y);
    if (isPlaceholder(this, key)) this.panel.setTint(FLOW.panelTint);
    else this.panel.clearTint();
    placeText(this.headingText, gameOver.heading);
    placeText(this.scoreText, gameOver.score);
    if (this.bestText) placeText(this.bestText, gameOver.best);
    const { days, summary } = gameOver;
    /** @param {{x: number, y: number, size: number, spacing: number}} row @param {number} i */
    const line = (row, i) => ({ ...row, y: row.y + i * row.spacing });
    this.dayTexts.forEach((text, i) => placeText(text, line(days, i)));
    this.summaryTexts.forEach((text, i) => placeText(text, line(summary, i)).setAlign('left'));
    this.againButton.setPosition(gameOver.again.x, gameOver.again.y);
    this.titleButton.setPosition(gameOver.title.x, gameOver.title.y);
  }

  /** Dev key R: save the last run record as a JSON file, when there is one. */
  downloadRecord() {
    const record = readLastRecord();
    if (!record) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(record)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = recordFileName(record);
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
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
