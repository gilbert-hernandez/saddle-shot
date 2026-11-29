import Phaser from 'phaser';
import { DEBUG, FLOW, SUB, VIEW } from '../config/index.js';
import { courseFor } from '../core/course.js';
import { step } from '../core/engine.js';
import { endDay, startDay } from '../core/tournament.js';
import { bindKeyboard } from '../input/bindKeyboard.js';
import KeyboardInput from '../input/keyboard.js';
import { currentLayout } from '../layout/layout.js';
import { createFixedStep } from '../util/fixedStep.js';
import { afterCourse, courseOutcome, tournamentFrom } from '../util/runFlow.js';
import AimView from '../view/AimView.js';
import ArrowsView from '../view/ArrowsView.js';
import { anchorFor, cameraScrollY, easeToward } from '../view/camera.js';
import GroundView from '../view/GroundView.js';
import ObjectsView from '../view/ObjectsView.js';
import PopupsView from '../view/PopupsView.js';
import PaceLabelView from '../view/PaceLabelView.js';
import RiderView from '../view/RiderView.js';
import { runSeed } from './runSeed.js';

// A course: keys become one input mask per tick (src/input/), the engine runs at a fixed 60 Hz, and
// the view pieces in src/view/ draw its state and events in world space under a camera that keeps
// the rider in the lower third (SS-8). The view never writes to the engine state.
// The course is the tournament's current day (SS-12), started with the horseshoes the run carries.
// When it ends (finish line, or out of horseshoes) and the last arrows have landed, the day is ended
// in the tournament and the run goes on to the Bonus Range, or to the end screen once won or lost.

export default class CourseScene extends Phaser.Scene {
  constructor() {
    super('Course');
  }

  /** @param {Parameters<typeof tournamentFrom>[0]} [data] */
  init(data) {
    this.tournament = tournamentFrom(data, runSeed());
    this.day = this.tournament.day;
    this.seed = this.tournament.seed;
    this.pauseOpen = false;
    this.engine = startDay(this.tournament);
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

    this.scene.launch('UI', { tournament: this.tournament });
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

  /** Ends the day in the tournament and moves the run on. */
  end() {
    this.endDay(this.engine);
  }

  /**
   * Ends the day with a settled engine state and goes to the Bonus Range, or the end screen once the
   * run is won or lost.
   * @param {Parameters<typeof endDay>[1]} state
   */
  endDay(state) {
    const { scene, data } = afterCourse(endDay(this.tournament, state));
    this.leave(scene, data);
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

  /** Dev key T: end the day now as finished, with its score and horseshoes so far. */
  endCourse() {
    this.endDay({ ...this.engine, finished: true, over: false, arrows: [] });
  }

  /** Dev key G: end the run now, as lost. */
  gameOver() {
    this.endDay({ ...this.engine, finished: false, over: true, horseshoes: 0, arrows: [] });
  }
}
