import Phaser from 'phaser';
import { DEBUG, FLOW, RULES_VERSION } from '../config/index.js';
import { currentLayout } from '../layout/layout.js';
import { runRecord } from '../core/record.js';
import { createTournament } from '../core/tournament.js';
import { bestLine, readLastRecord, recordFileName, recordRun, showBest } from '../score/scores.js';
import Button from '../ui/Button.js';
import { endBreakdown } from '../util/runFlow.js';
import { addSceneLabel } from './sceneLabel.js';
import { runSeed } from './runSeed.js';
import { addText, isPlaceholder } from './text.js';

// The end screen: how the run ended (GAME OVER or TOURNAMENT WON), the run score and the best line,
// from the tournament (SS-12), then PLAY AGAIN (or Enter) for a new tournament, or TITLE.
// SS-14: a recordable run leaves a run record; its score is recorded through Arcade Scores v1 (stored,
// and posted to the Arcade page when framed) and the end screen shows NEW BEST or BEST. A run that
// isn't recordable records nothing and only shows the saved best. In dev builds, R saves the last
// run record as a JSON file. SS-15: the run breakdown, a row per day ridden on the left and the run
// summary on the right, with PLAY AGAIN and TITLE side by side under it.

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
    const { gameOver } = currentLayout();
    const panel = this.add.image(gameOver.panel.x, gameOver.panel.y, 'ui_gameover_panel');
    if (isPlaceholder(this, 'ui_gameover_panel')) panel.setTint(FLOW.panelTint);
    this.headingText = addText(this, gameOver.heading, FLOW.endHeadings[this.result], { color: FLOW.accentColor });
    this.scoreText = addText(this, gameOver.score, `SCORE ${this.score}`);
    const best = bestLine(this.recorded, FLOW);
    this.bestText = best === null ? null : addText(this, gameOver.best, best, { color: FLOW.accentColor });
    const { days, summary } = gameOver;
    /** @param {{x: number, y: number, size: number, spacing: number}} at @param {number} i */
    const line = (at, i) => ({ ...at, y: at.y + i * at.spacing });
    const rows = this.breakdown ? [this.breakdown.header, ...this.breakdown.days] : [];
    this.dayTexts = rows.map((row, i) => addText(this, line(days, i), row, i === 0 ? { color: FLOW.mutedColor } : {}));
    this.summaryTexts = (this.breakdown?.summary ?? []).map((text, i) =>
      addText(this, line(summary, i), text).setOrigin(0, 0.5),
    );
    this.againButton = new Button(this, gameOver.again.x, gameOver.again.y, 'PLAY AGAIN', () => this.playAgain());
    this.titleButton = new Button(this, gameOver.title.x, gameOver.title.y, 'TITLE', () => this.leave('Title'));
    addSceneLabel(this);
    this.input.keyboard.on('keydown-ENTER', () => this.playAgain());
    if (DEBUG.enabled) this.input.keyboard.on(`keydown-${DEBUG.keys.record}`, () => this.downloadRecord());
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
