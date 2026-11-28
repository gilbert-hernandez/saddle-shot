import Phaser from 'phaser';
import { DEBUG, SUB, VIEW } from '../config/index.js';
import { courseFor } from '../core/course.js';
import { createState, step } from '../core/engine.js';
import { bindKeyboard } from '../input/bindKeyboard.js';
import KeyboardInput from '../input/keyboard.js';
import { currentLayout } from '../layout/layout.js';
import { createFixedStep } from '../util/fixedStep.js';
import { dayFrom } from '../util/runFlow.js';
import AimView from '../view/AimView.js';
import ArrowsView from '../view/ArrowsView.js';
import { anchorFor, cameraScrollY, easeToward } from '../view/camera.js';
import GroundView from '../view/GroundView.js';
import ObjectsView from '../view/ObjectsView.js';
import PopupsView from '../view/PopupsView.js';
import PaceLabelView from '../view/PaceLabelView.js';
import RiderView from '../view/RiderView.js';

// A course: keys become one input mask per tick (src/input/), the engine runs at a fixed 60 Hz, and
// the view pieces in src/view/ draw its state and events in world space under a camera that keeps
// the rider in the lower third (SS-8). The view never writes to the engine state.
// The game-over hookup here is temporary; SS-15 adds the real flow.

export default class CourseScene extends Phaser.Scene {
  constructor() {
    super('Course');
  }

  /** @param {{day?: number}} [data] */
  init(data) {
    this.day = dayFrom(data);
    this.pauseOpen = false;
    // A new seed per course until the tournament owns the run seed (SS-12).
    this.seed = Date.now() >>> 0;
    this.engine = createState(this.seed, this.day);
    this.course = courseFor(this.day, this.seed);
    this.ended = false;
    this.fixedStep = createFixedStep();
    /** Scene time of the last dry draw, for the HUD's EMPTY flash. */
    this.dryDrawAt = -Infinity;
  }

  create() {
    this.layout = currentLayout();
    const ctx = { x0: this.layout.course.playfield.x, course: this.course };
    // Back to front; each piece sets its own depth too.
    this.view = {
      ground: new GroundView(this, ctx),
      objects: new ObjectsView(this, ctx),
      arrows: new ArrowsView(this, ctx),
      rider: new RiderView(this, ctx),
      aim: new AimView(this, ctx),
      popups: new PopupsView(this, ctx),
      label: new PaceLabelView(this, ctx),
    };
    /** @type {{update: (state: any, frame: any) => void, onEvent?: (event: any, now: number) => void}[]} */
    this.pieces = Object.values(this.view);

    this.cameras.main.setRoundPixels(true);
    this.anchorY = anchorFor(this.engine.rider.pace, this.layout);

    this.keyboard = new KeyboardInput();
    bindKeyboard(this, this.keyboard);
    this.input.keyboard.on('keydown-ESC', () => this.openPause());
    this.draw(0);

    this.scene.launch('UI', { day: this.day });
    if (DEBUG.enabled) {
      this.input.keyboard.on(`keydown-${DEBUG.keys.endCourse}`, () => this.endCourse());
      this.input.keyboard.on(`keydown-${DEBUG.keys.gameOver}`, () => this.gameOver());
    }
  }

  update(_time, delta) {
    const now = this.time.now;
    for (let ticks = this.fixedStep.advance(delta); ticks > 0; ticks -= 1) {
      const out = step(this.engine, this.keyboard.mask());
      this.engine = out.state;
      for (const event of out.events) {
        if (event.type === 'dryDraw') this.dryDrawAt = now;
        for (const piece of this.pieces) piece.onEvent?.(event, now);
      }
    }
    this.draw(delta);
    // Out of horseshoes: once the crash has played, go to Game Over (temporary; SS-15).
    if (this.engine.over && this.engine.rider.crash === 0 && !this.ended) {
      this.ended = true;
      this.gameOver();
    }
  }

  /**
   * Move the camera, then let every view piece draw the engine state.
   * @param {number} delta ms since the last frame
   */
  draw(delta) {
    const { rider, world } = this.engine;
    const scrolled = world.distance / SUB;
    this.anchorY = easeToward(this.anchorY, anchorFor(rider.pace, this.layout), delta, VIEW.camera.easeMs);
    const top = cameraScrollY(scrolled, this.anchorY);
    this.cameras.main.scrollY = top;
    const frame = { now: this.time.now, scrolled, view: { top, bottom: top + this.scale.height } };
    for (const piece of this.pieces) piece.update(this.engine, frame);
  }

  openPause() {
    if (this.pauseOpen) return;
    this.pauseOpen = true;
    this.keyboard.releaseAll();
    this.scene.pause();
    this.scene.pause('UI');
    this.scene.launch('Pause');
  }

  /** Called by Pause once it is closing. */
  closePause() {
    this.pauseOpen = false;
    this.fixedStep.reset();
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
