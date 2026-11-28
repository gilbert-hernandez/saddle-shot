import Phaser from 'phaser';
import { COURSE, DEBUG, trailColumnRange } from '../config/index.js';
import { currentLayout } from '../layout/layout.js';
import { dayFrom } from '../util/runFlow.js';
import { addSceneLabel } from './sceneLabel.js';

// Stub course: placeholder ground scrolling inside the 352 px playfield, a few targets and an
// obstacle passing by, and the rider galloping. Visual only, driven by Phaser's update; the
// fixed-tick engine replaces it in SS-3 and its view in SS-8.
export default class CourseScene extends Phaser.Scene {
  constructor() {
    super('Course');
  }

  /** @param {{day?: number}} [data] */
  init(data) {
    this.day = dayFrom(data);
    this.pauseOpen = false;
    /** @type {Phaser.GameObjects.Image[]} */
    this.passing = [];
  }

  create() {
    const { course } = currentLayout();
    const { tile, width } = COURSE;
    const { first, last } = trailColumnRange();
    const height = this.scale.height;
    const x0 = course.playfield.x;

    this.grass = this.add.tileSprite(x0, 0, width, height, 'tile_grass', 0).setOrigin(0);
    this.trail = this.add
      .tileSprite(x0 + first * tile, 0, (last - first + 1) * tile, height, 'tile_trail', 0)
      .setOrigin(0);
    this.vergeLeft = this.add.tileSprite(x0 + (first - 1) * tile, 0, tile, height, 'tile_verge_left').setOrigin(0);
    this.vergeRight = this.add.tileSprite(x0 + (last + 1) * tile, 0, tile, height, 'tile_verge_right').setOrigin(0);
    this.grounds = [this.grass, this.trail, this.vergeLeft, this.vergeRight];

    const colX = (col) => x0 + col * tile + tile / 2;
    this.passing = [
      this.add.image(colX(1), 60, 'target_butt_large'),
      this.add.image(colX(9), 240, 'target_butt_small'),
      this.add.image(colX(2), 400, 'target_pennant'),
      this.add.image(colX(first + 1), 160, 'obstacle_hay'),
      this.add.image(colX(last), 480, 'arrow_bundle'),
    ];

    if (!this.anims.exists('rider_gallop')) {
      this.anims.create({
        key: 'rider_gallop',
        frames: this.anims.generateFrameNumbers('rider_archer_gallop'),
        frameRate: 10,
        repeat: -1,
      });
    }
    this.rider = this.add.sprite(colX(first + 1), course.rider.y, 'rider_archer_gallop').play('rider_gallop');

    addSceneLabel(this);
    this.scene.launch('UI', { day: this.day });
    this.input.keyboard.on('keydown-ESC', () => this.openPause());
    if (DEBUG.enabled) {
      this.input.keyboard.on(`keydown-${DEBUG.keys.endCourse}`, () => this.endCourse());
      this.input.keyboard.on(`keydown-${DEBUG.keys.gameOver}`, () => this.gameOver());
    }
  }

  update(_time, delta) {
    const dy = (COURSE.stubScrollSpeed * delta) / 1000;
    for (const ground of this.grounds) ground.tilePositionY -= dy;
    const height = this.scale.height;
    for (const thing of this.passing) {
      thing.y += dy;
      if (thing.y > height + thing.height) thing.y = -thing.height;
    }
  }

  openPause() {
    if (this.pauseOpen) return;
    this.pauseOpen = true;
    this.scene.pause();
    this.scene.pause('UI');
    this.scene.launch('Pause');
  }

  /** Called by Pause once it is closing. */
  closePause() {
    this.pauseOpen = false;
    this.scene.resume('UI');
    this.scene.resume();
  }

  /** Stops this course and its HUD, then starts `next`. */
  leave(next, data) {
    this.scene.stop('UI');
    this.scene.start(next, data);
  }

  endCourse() {
    this.leave('BonusRange', { day: this.day });
  }

  gameOver() {
    this.leave('GameOver', { won: false });
  }
}
