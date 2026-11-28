import Phaser from 'phaser';
import { COURSE, FLOW } from '../config/index.js';
import { currentLayout } from '../layout/layout.js';
import { dayFrom } from '../util/runFlow.js';
import { addSceneLabel } from './sceneLabel.js';
import { addText } from './text.js';

// "Day n" card before each course. Moves on by itself, or on Enter, Space or a click.
export default class CourseIntroScene extends Phaser.Scene {
  constructor() {
    super('CourseIntro');
  }

  /** @param {{day?: number}} [data] */
  init(data) {
    this.day = dayFrom(data);
    this.left = false;
  }

  create() {
    const { courseIntro } = currentLayout();
    addText(this, courseIntro.day, `DAY ${this.day}`, { color: FLOW.accentColor });
    addText(this, courseIntro.subtitle, `of ${COURSE.days}`, { color: FLOW.mutedColor });
    addSceneLabel(this);
    this.time.delayedCall(FLOW.introMs, () => this.next());
    this.input.keyboard.on('keydown-ENTER', () => this.next());
    this.input.keyboard.on('keydown-SPACE', () => this.next());
    this.input.on('pointerup', () => this.next());
  }

  next() {
    if (this.left) return;
    this.left = true;
    this.scene.start('Course', { day: this.day });
  }
}
