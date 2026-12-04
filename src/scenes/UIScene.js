import Phaser from 'phaser';
import { FLOW, RULES } from '../config/index.js';
import { crowdLevel } from '../core/crowd.js';
import { currentLayout } from '../layout/layout.js';
import { runScore } from '../core/tournament.js';
import { tournamentFrom } from '../util/runFlow.js';
import { drawReadout } from '../view/labels.js';
import { runSeed } from './runSeed.js';
import { addSceneLabel } from './sceneLabel.js';
import { addText, isPlaceholder } from './text.js';

// HUD overlay on top of a ride (Course, or BonusRange from SS-13): the side panels with the day, the
// run score, horseshoes (up to the cap), quiver and pace with their icons, the crowd (multiplier,
// meter bar, ROYAL VOLLEY while one is ready) and the draw meter (SS-15: side and strength, the same
// readout as the meter above the rider), read from the ride scene's engine and tournament every
// frame (SS-9, SS-10, SS-12). Over a Bonus Range (SS-13) it shows RANGE in place of the day and the
// time left, counting down in whole seconds. Final HUD art comes from SS-27.

/**
 * Whole seconds left on a Bonus Range's clock at `tick`, rounded up, never below 0.
 * @param {number} tick
 */
export function timeLeft(tick) {
  return Math.max(0, Math.ceil((RULES.range.timeTicks - tick) / RULES.ticksPerSecond));
}

/** How long the quiver shows EMPTY after a dry draw, ms. */
const EMPTY_FLASH_MS = 600;
export default class UIScene extends Phaser.Scene {
  constructor() {
    super('UI');
  }

  /** @param {Parameters<typeof tournamentFrom>[0] & {ride?: string}} [data] */
  init(data) {
    this.day = tournamentFrom(data, runSeed()).day;
    /** The ride scene this HUD is over. */
    this.ride = data?.ride ?? 'Course';
    this.range = this.ride === 'BonusRange';
  }

  create() {
    const { ui } = currentLayout();
    for (const panel of [ui.leftPanel, ui.rightPanel]) {
      const image = this.add.image(panel.x, panel.y, 'ui_side_panel');
      if (isPlaceholder(this, 'ui_side_panel')) image.setTint(FLOW.panelTint);
    }
    this.dayText = addText(this, ui.day, this.range ? 'RANGE' : `DAY ${this.day}`, { color: FLOW.accentColor });
    this.timerText = addText(this, ui.timer, '', { color: FLOW.accentColor }).setVisible(this.range);
    this.scoreText = addText(this, ui.score, 'SCORE 0');
    const { x, y, spacing } = ui.horseshoes;
    // One icon per horseshoe the run can hold, centered on the row; only the ones left are shown.
    const middle = (RULES.horseshoes.max - 1) / 2;
    this.horseshoes = Array.from({ length: RULES.horseshoes.max }, (_, i) =>
      this.add.image(x + (i - middle) * spacing, y, 'ui_icon_horseshoe'),
    );
    this.quiverIcon = this.add.image(ui.quiver.x + ui.quiver.icon, ui.quiver.y, 'ui_icon_arrow');
    this.quiverText = addText(this, ui.quiver, 'QUIVER 12');
    this.paceIcon = this.add.sprite(ui.pace.x + ui.pace.icon, ui.pace.y, 'ui_icon_pace', 0);
    this.paceText = addText(this, ui.pace, 'TROT');
    this.crowdText = addText(this, ui.crowd, 'CROWD ×1');
    const meter = this.add.image(ui.crowdMeter.x, ui.crowdMeter.y, 'ui_crowd_frame');
    // The fill is cropped from the left to the meter's share of its width.
    this.crowdFill = this.add.image(ui.crowdMeter.x - meter.width / 2 + 2, ui.crowdMeter.y, 'ui_crowd_fill');
    this.crowdFill.setOrigin(0, 0.5).setCrop(0, 0, 0, this.crowdFill.height);
    this.volleyText = addText(this, ui.volley, '', { color: FLOW.accentColor });
    this.drawText = addText(this, ui.drawLabel, FLOW.draw);
    const { x: dx, y: dy, scale } = ui.drawMeter;
    const drawFrame = this.add.image(dx, dy, 'ui_draw_frame').setScale(scale);
    // Like the crowd meter, the fill is cropped from the left to the draw strength.
    this.drawFill = this.add.image(dx - (drawFrame.width * scale) / 2 + 2 * scale, dy, 'ui_draw_fill');
    this.drawFill.setOrigin(0, 0.5).setScale(scale).setCrop(0, 0, 0, this.drawFill.height);
    addSceneLabel(this)?.setY(20);
  }

  update() {
    const course =
      /** @type {{engine?: import('../core/engine.js').State, tournament?: import('../core/tournament.js').Tournament, dryDrawAt?: number}} */ (
        this.scene.get(this.ride)
      );
    const { engine, tournament } = course;
    if (!engine || !tournament) return;
    this.horseshoes.forEach((icon, i) => icon.setVisible(i < engine.horseshoes));
    this.scoreText.setText(`SCORE ${runScore(tournament, engine)}`);
    const empty = this.time.now - (course.dryDrawAt ?? -Infinity) < EMPTY_FLASH_MS;
    this.quiverText.setText(empty ? 'EMPTY' : `QUIVER ${engine.quiver}`);
    this.paceText.setText(engine.rider.pace.toUpperCase());
    this.paceIcon.setFrame(Math.max(0, RULES.paces.indexOf(engine.rider.pace)));
    const { meter, volley } = engine.crowd;
    this.crowdText.setText(`CROWD ×${crowdLevel(meter)}`);
    const fill = this.crowdFill;
    fill.setCrop(0, 0, Math.round((fill.width * meter) / RULES.crowd.full), fill.height);
    this.volleyText.setText(volley ? 'ROYAL VOLLEY' : '');
    this.volleyText.setVisible(Math.floor(this.time.now / FLOW.volleyBlinkMs) % 2 === 0);
    const draw = drawReadout(engine);
    this.drawText.setText(draw.side ? `${FLOW.draw} ${draw.side}` : FLOW.draw);
    const drawFill = this.drawFill;
    drawFill.setCrop(0, 0, Math.round(drawFill.width * draw.share), drawFill.height);
    if (this.range) this.timerText.setText(`TIME ${timeLeft(engine.tick)}`);
  }
}
