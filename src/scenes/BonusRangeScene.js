import { FLOW, RULES } from '../config/index.js';
import { rangeFor } from '../core/course.js';
import { endRange, startRange } from '../core/tournament.js';
import { sound } from '../audio/player.js';
import Button from '../ui/Button.js';
import { afterRange } from '../util/runFlow.js';
import RideScene from './RideScene.js';
import { addSceneLabel } from './sceneLabel.js';
import { followLayout } from '../layout/followLayout.js';
import { addText, placeText } from './text.js';

// The Bonus Range (SS-13): the day's short, timed gauntlet, ridden through RideScene like a course.
// It opens on an intro card (BONUS RANGE, the day, the time limit) that holds the ride until START or
// Enter. A crash ends it without costing a horseshoe; so do its finish line and its clock. Once it
// settles and the last arrows have landed, the range is ended in the tournament and the run goes on to
// the Tally, or to the end screen after Day 7's range.

export default class BonusRangeScene extends RideScene {
  constructor() {
    super('BonusRange');
  }

  /** @param {Parameters<RideScene['init']>[0]} [data] */
  init(data) {
    super.init(data);
    this.running = false;
    this.left = false;
  }

  /** @param {import('./RideScene.js').Tournament} tournament */
  startRide(tournament) {
    return { engine: startRange(tournament), course: rangeFor(tournament.day, tournament.seed) };
  }

  create() {
    super.create();
    this.bindDevKeys();
    this.showCard();
    addSceneLabel(this);
  }

  /**
   * The intro card over the waiting range, drawn by a full-screen camera of its own (SS-16: the ride's
   * camera only covers the playfield) that sees nothing but the card. It follows screen changes.
   */
  showCard() {
    const seconds = Math.ceil(RULES.range.timeTicks / RULES.ticksPerSecond);
    const ride = this.children.list.slice();
    const at = { x: 0, y: 0 };
    this.dimmer = this.add.rectangle(0, 0, 1, 1, 0x000000, 0.6).setOrigin(0);
    this.headingText = addText(this, at, 'BONUS RANGE', { color: FLOW.accentColor });
    this.noteText = addText(this, at, `after Day ${this.day}`, { color: FLOW.mutedColor });
    this.timeText = addText(this, at, `${seconds} SECONDS`);
    this.startButton = new Button(this, 0, 0, 'START', () => this.begin());
    /** @type {(import('phaser').GameObjects.GameObject & {setDepth: (depth: number) => unknown})[]} */
    this.card = [this.dimmer, this.headingText, this.noteText, this.timeText, this.startButton];
    for (const item of this.card) item.setDepth(1000);
    this.cardCamera = this.cameras.add(0, 0, 1, 1);
    this.cardCamera.ignore(ride);
    this.cameras.main.ignore(this.card);
    followLayout(this, ({ bonusRange, screen }) => {
      if (this.card.length === 0) return;
      this.cardCamera?.setSize(screen.width, screen.height);
      this.dimmer.setSize(screen.width, screen.height);
      placeText(this.headingText, bonusRange.heading);
      placeText(this.noteText, bonusRange.note);
      placeText(this.timeText, bonusRange.time);
      this.startButton.setPosition(bonusRange.next.x, bonusRange.next.y);
    });
    this.input.keyboard.on('keydown-ENTER', () => {
      // Enter does nothing once the ride runs, so it doesn't sound then either.
      if (!this.running && !this.left) sound().play('uiSelect');
      this.begin();
    });
  }

  /** Take the card down, start the clock and put the HUD up. */
  begin() {
    if (this.running || this.left) return;
    this.running = true;
    for (const item of this.card) item.destroy();
    this.card = [];
    if (this.cardCamera) this.cameras.remove(this.cardCamera);
    this.cardCamera = null;
    this.fixedStep.reset();
    this.launchHud();
  }

  /** @param {import('./RideScene.js').State} state */
  settled(state) {
    this.endRange(state);
  }

  /**
   * Ends the range with a settled engine state and goes to the Tally, or the end screen after Day 7.
   * @param {Parameters<typeof endRange>[1]} state
   */
  endRange(state) {
    if (this.left) return;
    this.left = true;
    const { scene, data } = afterRange(endRange(this.tournament, state, this.handover()));
    this.leave(scene, data);
  }

  /** Dev key T: end the range now as finished, with its score so far and the finishing bonus. */
  devEnd() {
    if (!this.running) return;
    this.edited = true;
    this.endRange({ ...this.engine, finished: true, over: false, arrows: [] });
  }

  // Dev key G does nothing here: a range can't lose the run.
}
