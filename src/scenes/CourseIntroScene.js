import Phaser from 'phaser';
import { COURSE, FLOW } from '../config/index.js';
import { followLayout } from '../layout/followLayout.js';
import { tournamentFrom } from '../util/runFlow.js';
import { runSeed } from './runSeed.js';
import { addSceneLabel } from './sceneLabel.js';
import { addText, placeText } from './text.js';

// "Day n" card before each course, with that day's rules hint (SS-15). Moves on by itself, or on
// Enter, Space or a click. It passes the tournament (SS-12) on to the course.
export default class CourseIntroScene extends Phaser.Scene {
  constructor() {
    super('CourseIntro');
  }

  /** @param {Parameters<typeof tournamentFrom>[0]} [data] */
  init(data) {
    this.tournament = tournamentFrom(data, runSeed());
    this.day = this.tournament.day;
    this.left = false;
  }

  create() {
    const at = { x: 0, y: 0 };
    this.dayText = addText(this, at, `DAY ${this.day}`, { color: FLOW.accentColor });
    this.subtitleText = addText(this, at, `of ${COURSE.days}`, { color: FLOW.mutedColor });
    this.hintText = addText(this, at, FLOW.introHints[this.day - 1] ?? '');
    // SS-16: placed for the screen in use, and again on a screen change (the timer keeps running).
    followLayout(this, ({ courseIntro }) => {
      placeText(this.dayText, courseIntro.day);
      placeText(this.subtitleText, courseIntro.subtitle);
      placeText(this.hintText, courseIntro.hint);
    });
    addSceneLabel(this);
    this.time.delayedCall(FLOW.introMs, () => this.next());
    this.input.keyboard.on('keydown-ENTER', () => this.next());
    this.input.keyboard.on('keydown-SPACE', () => this.next());
    this.input.on('pointerup', () => this.next());
  }

  next() {
    if (this.left) return;
    this.left = true;
    this.scene.start('Course', { tournament: this.tournament });
  }
}
