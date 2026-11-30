import { DISPLAY, FLOW, RULES } from '../config/index.js';
import { rangeFor } from '../core/course.js';
import { endRange, startRange } from '../core/tournament.js';
import Button from '../ui/Button.js';
import { afterRange } from '../util/runFlow.js';
import RideScene from './RideScene.js';
import { addSceneLabel } from './sceneLabel.js';
import { addText } from './text.js';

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
   * The intro card over the waiting range. The camera doesn't move until the ride starts, so the card
   * sits at its screen position offset by the camera's scroll.
   */
  showCard() {
    const { bonusRange } = this.layout;
    const top = this.cameras.main.scrollY;
    /** @param {{x: number, y: number, size?: number}} at */
    const onScreen = (at) => ({ ...at, y: at.y + top });
    const seconds = Math.ceil(RULES.range.timeTicks / RULES.ticksPerSecond);
    /** @type {(import('phaser').GameObjects.GameObject & {setDepth: (depth: number) => unknown})[]} */
    this.card = [
      this.add.rectangle(0, top, DISPLAY.width, DISPLAY.height, 0x000000, 0.6).setOrigin(0),
      addText(this, onScreen(bonusRange.heading), 'BONUS RANGE', { color: FLOW.accentColor }),
      addText(this, onScreen(bonusRange.note), `after Day ${this.day}`, { color: FLOW.mutedColor }),
      addText(this, onScreen(bonusRange.time), `${seconds} SECONDS`),
    ];
    this.startButton = new Button(this, bonusRange.next.x, bonusRange.next.y + top, 'START', () => this.begin());
    this.card.push(this.startButton);
    for (const item of this.card) item.setDepth(1000);
    this.input.keyboard.on('keydown-ENTER', () => this.begin());
  }

  /** Take the card down, start the clock and put the HUD up. */
  begin() {
    if (this.running || this.left) return;
    this.running = true;
    for (const item of this.card) item.destroy();
    this.card = [];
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
