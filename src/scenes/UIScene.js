import Phaser from 'phaser';
import { FLOW, RULES, VIEW } from '../config/index.js';
import { crowdLevel } from '../core/crowd.js';
import { followLayout } from '../layout/followLayout.js';
import { runScore } from '../core/tournament.js';
import { tournamentFrom } from '../util/runFlow.js';
import { crowdLevelUp } from '../view/cheer.js';
import { drawReadout } from '../view/labels.js';
import { RIDE_EVENT } from './RideScene.js';
import { runSeed } from './runSeed.js';
import { addSceneLabel } from './sceneLabel.js';
import TouchControls from '../ui/TouchControls.js';
import { addText, colorsOn, isPlaceholder, placeText } from './text.js';

// HUD overlay on top of a ride (Course, or BonusRange from SS-13): the side panels with the day, the
// run score, horseshoes (up to the cap), quiver and pace with their icons, the crowd (multiplier,
// meter bar, ROYAL VOLLEY while one is ready) and the draw meter (SS-15: side and strength, the same
// readout as the meter above the rider), read from the ride scene's engine and tournament every
// frame (SS-9, SS-10, SS-12). Over a Bonus Range (SS-13) it shows RANGE in place of the day and the
// time left, counting down in whole seconds. Final HUD art comes from SS-27.
// SS-16: in portrait the HUD is a top bar above the playfield, with the touch controls in a strip
// below it; in landscape the touch controls sit under the HUD rows on touch devices. Everything is
// placed by `place`, again on every screen change, and the values carry on unchanged.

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
    const at = { x: 0, y: 0 };
    // SS-16: both arrangements' backgrounds exist; `place` shows the side panels (landscape) or the
    // top bar and the touch strip (portrait).
    this.panels = {
      left: this.add.image(0, 0, 'ui_side_panel'),
      right: this.add.image(0, 0, 'ui_side_panel'),
      top: this.add.image(0, 0, 'ui_top_bar'),
      strip: this.add.image(0, 0, 'ui_touch_bar'),
    };
    for (const image of Object.values(this.panels)) {
      if (isPlaceholder(this, image.texture.key)) image.setTint(FLOW.panelTint);
    }
    // Both arrangements' panels are parchment once delivered (SS-17), so one set of colors fits both.
    const colors = colorsOn(this, 'ui_side_panel');
    const plain = { color: colors.text };
    const accent = { color: colors.accent };
    this.dayText = addText(this, at, this.range ? 'RANGE' : `DAY ${this.day}`, accent);
    this.timerText = addText(this, at, '', accent).setVisible(this.range);
    this.scoreText = addText(this, at, 'SCORE 0', plain);
    // One icon per horseshoe the run can hold, centered on the row; only the ones left are shown.
    this.horseshoes = Array.from({ length: RULES.horseshoes.max }, () => this.add.image(0, 0, 'ui_icon_horseshoe'));
    this.quiverIcon = this.add.image(0, 0, 'ui_icon_arrow');
    this.quiverText = addText(this, at, 'QUIVER 12', plain);
    this.paceIcon = this.add.sprite(0, 0, 'ui_icon_pace', 0);
    this.paceText = addText(this, at, 'TROT', plain);
    this.crowdText = addText(this, at, 'CROWD ×1', plain);
    this.crowdFrame = this.add.image(0, 0, 'ui_crowd_frame');
    // The fill is cropped from the left to the meter's share of its width.
    this.crowdFill = this.add.image(0, 0, 'ui_crowd_fill').setOrigin(0, 0.5);
    this.crowdFill.setCrop(0, 0, 0, this.crowdFill.height);
    this.volleyText = addText(this, at, '', accent);
    this.drawText = addText(this, at, FLOW.draw, plain);
    this.drawFrame = this.add.image(0, 0, 'ui_draw_frame');
    // Like the crowd meter, the fill is cropped from the left to the draw strength.
    this.drawFill = this.add.image(0, 0, 'ui_draw_fill').setOrigin(0, 0.5);
    this.drawFill.setCrop(0, 0, 0, this.drawFill.height);
    this.touch = new TouchControls(this, () => /** @type {any} */ (this.scene.get(this.ride)) ?? null);
    followLayout(this, (layout) => this.place(layout));
    addSceneLabel(this)?.setY(20);
    this.flashOnLevelUp();
  }

  /** Flash the crowd multiplier and meter when the crowd goes up a level (SS-18). */
  flashOnLevelUp() {
    /** @type {Phaser.Tweens.Tween | null} */
    this.crowdFlash = null;
    const ride = this.scene.get(this.ride);
    const onEvent = (/** @type {import('../core/engine.js').Event} */ event) => {
      if (!crowdLevelUp(event)) return;
      const targets = [this.crowdText, this.crowdFrame, this.crowdFill];
      this.crowdFlash?.stop();
      for (const target of targets) target.setAlpha(1);
      // Two dips to faint and back over flashMs.
      this.crowdFlash = this.tweens.add({
        targets,
        alpha: 0.25,
        duration: VIEW.juice.cheer.flashMs / 4,
        yoyo: true,
        repeat: 1,
      });
    };
    ride.events.on(RIDE_EVENT, onEvent);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => ride.events.off(RIDE_EVENT, onEvent));
  }

  /** @param {import('../layout/layout.js').Layout} layout */
  place(layout) {
    const { ui, screen } = layout;
    const portrait = screen.orientation === 'portrait';
    const panel = (/** @type {Phaser.GameObjects.Image} */ image, spot) =>
      spot ? image.setPosition(spot.x, spot.y).setVisible(true) : image.setVisible(false);
    panel(this.panels.left, portrait ? null : ui.leftPanel);
    panel(this.panels.right, portrait ? null : ui.rightPanel);
    panel(this.panels.top, portrait ? ui.topBar : null);
    panel(this.panels.strip, portrait ? ui.touchBar : null);
    placeText(this.dayText, ui.day);
    placeText(this.timerText, ui.timer);
    placeText(this.scoreText, ui.score);
    const { x, y, spacing } = ui.horseshoes;
    const middle = (RULES.horseshoes.max - 1) / 2;
    this.horseshoes.forEach((icon, i) => icon.setPosition(x + (i - middle) * spacing, y));
    this.quiverIcon.setPosition(ui.quiver.x + ui.quiver.icon, ui.quiver.y);
    placeText(this.quiverText, ui.quiver);
    this.paceIcon.setPosition(ui.pace.x + ui.pace.icon, ui.pace.y);
    placeText(this.paceText, ui.pace);
    placeText(this.crowdText, ui.crowd);
    this.crowdFrame.setPosition(ui.crowdMeter.x, ui.crowdMeter.y);
    this.crowdFill.setPosition(ui.crowdMeter.x - this.crowdFrame.width / 2 + 2, ui.crowdMeter.y);
    placeText(this.volleyText, ui.volley);
    placeText(this.drawText, ui.drawLabel);
    const { x: dx, y: dy, scale } = ui.drawMeter;
    this.drawFrame.setPosition(dx, dy).setScale(scale);
    this.drawFill.setPosition(dx - (this.drawFrame.width * scale) / 2 + 2 * scale, dy).setScale(scale);
    this.touch.place(layout);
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
    this.touch.update();
  }
}
