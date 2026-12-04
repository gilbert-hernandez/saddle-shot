import Phaser from 'phaser';
import { COURSE, FLOW } from '../config/index.js';
import { currentLayout } from '../layout/layout.js';
import { tournamentFrom } from '../util/runFlow.js';
import { runSeed } from './runSeed.js';
import { addSceneLabel } from './sceneLabel.js';
import { addText } from './text.js';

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
    const { courseIntro } = currentLayout();
    addText(this, courseIntro.day, `DAY ${this.day}`, { color: FLOW.accentColor });
    addText(this, courseIntro.subtitle, `of ${COURSE.days}`, { color: FLOW.mutedColor });
    this.hintText = addText(this, courseIntro.hint, FLOW.introHints[this.day - 1] ?? '');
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
