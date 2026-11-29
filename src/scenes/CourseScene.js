import Phaser from 'phaser';
import { DEBUG, FLOW, SUB, VIEW } from '../config/index.js';
import { courseFor } from '../core/course.js';
import { createState, step } from '../core/engine.js';
import { bindKeyboard } from '../input/bindKeyboard.js';
import KeyboardInput from '../input/keyboard.js';
import { currentLayout } from '../layout/layout.js';
import { createFixedStep } from '../util/fixedStep.js';
import { courseOutcome, dayFrom, seedFrom } from '../util/runFlow.js';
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
// When the course ends (finish line, or out of horseshoes) and the last arrows have landed, the end
// screen opens with the score (SS-9). SS-12 sends a finished course on to the next day instead.

export default class CourseScene extends Phaser.Scene {
  constructor() {
    super('Course');
  }

  /** @param {{day?: number}} [data] */
  init(data) {
    this.day = dayFrom(data);
    this.pauseOpen = false;
    // A new seed per course until the tournament owns the run seed (SS-12); `?seed=` in dev builds.
    this.seed = seedFrom(window.location.search, DEBUG.enabled, Date.now() >>> 0);
    this.engine = createState(this.seed, this.day);
    this.course = courseFor(this.day, this.seed);
    /** @type {'finished' | 'out' | null} */
    this.outcome = null;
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
    if (this.outcome === null) {
      this.outcome = courseOutcome(this.engine);
      // A scene timer, so pausing during the wait pauses it too.
      if (this.outcome !== null) this.time.delayedCall(FLOW.endDelayMs, () => this.end());
    }
  }

  /** Opens the end screen with how the course ended and its final score. */
  end() {
    this.leave('GameOver', { result: this.outcome, score: this.engine.score, day: this.day });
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

  /** Dev key G: end the run now. */
  gameOver() {
    this.leave('GameOver', { result: 'out', score: this.engine.score, day: this.day });
  }
}
