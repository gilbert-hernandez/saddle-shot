import Phaser from 'phaser';
import { nextHoof } from '../audio/hoofbeats.js';
import { sound } from '../audio/player.js';
import { soundsForTick } from '../audio/sfxFor.js';
import { DEBUG, FLOW, RIDE_KEYS, SUB, VIEW } from '../config/index.js';
import { step } from '../core/engine.js';
import { createInputLog, recordInput } from '../core/replay.js';
import { addRideEvents, createRideStats } from '../core/stats.js';
import { bindKeyboard } from '../input/bindKeyboard.js';
import { isAway } from '../input/presence.js';
import KeyboardInput from '../input/keyboard.js';
import { followLayout } from '../layout/followLayout.js';
import { createFixedStep } from '../util/fixedStep.js';
import { createHitStop } from '../util/hitStop.js';
import { courseOutcome, rideHandover, tournamentFrom } from '../util/runFlow.js';
import AimView from '../view/AimView.js';
import ArrowsView from '../view/ArrowsView.js';
import FxView from '../view/FxView.js';
import { anchorFor, cameraScrollY, easeToward } from '../view/camera.js';
import GroundView from '../view/GroundView.js';
import { reducedMotion } from '../view/motion.js';
import ObjectsView from '../view/ObjectsView.js';
import PopupsView from '../view/PopupsView.js';
import PaceLabelView from '../view/PaceLabelView.js';
import RiderView from '../view/RiderView.js';
import { runSeed } from './runSeed.js';

// What a course and a Bonus Range (SS-13) share: keys become one input mask per tick (src/input/),
// the engine runs at a fixed 60 Hz, and the view pieces in src/view/ draw its state and events in
// world space under a camera that keeps the rider in the lower third (SS-8). The view never writes to
// the engine state. The UI overlay and Pause are told which ride they belong to. Once the ride has
// settled (crossed its finish, or ended and the crash has played out) and the last arrows have
// landed, a short delay later the subclass's `settled` decides where the run goes.
// SS-14: every tick's input mask and events are recorded, so the ride can be replayed and verified.
// Anything that writes to the engine state from outside (dev keys, browser-test helpers) sets
// `edited`, and the ride is then handed over without its inputs, so the run is not recordable.
// SS-15: losing window focus or hiding the page opens Pause, as Esc does; a ride that starts while
// the player is away opens Pause on its first frame, before any tick runs.
// SS-16: the ride is drawn through a camera whose viewport is the layout's playfield, with world x
// measured from the playfield's left edge, so a screen change only moves the camera. Turning the
// screen between portrait and landscape opens Pause; touch reaches the input through the HUD.
// SS-18: a crash shakes the course camera (the HUD has its own) and a dead-center hit holds the ticks
// for a moment (hit-stop); the held ticks run afterwards, so nothing about the run changes. Both are
// skipped while the browser prefers reduced motion.
// SS-19: every tick's events play their sounds, and hoofbeats are counted on engine ticks, so a pause
// or a hit-stop silences them. Sound only reads the engine state, so a run sounds the same on replay
// and plays the same muted. The bow creak stops when the ride pauses, settles or leaves.

/** @typedef {import('../core/engine.js').State} State */
/** @typedef {import('../core/course.js').Course} Course */
/** @typedef {import('../core/tournament.js').Tournament} Tournament */

/** The scene event a ride emits for every engine event, with the scene time (SS-18). */
export const RIDE_EVENT = 'engineEvent';

export default class RideScene extends Phaser.Scene {
  /** @param {Parameters<typeof tournamentFrom>[0]} [data] */
  init(data) {
    this.tournament = tournamentFrom(data, runSeed());
    this.day = this.tournament.day;
    this.seed = this.tournament.seed;
    this.pauseOpen = false;
    const { engine, course } = this.startRide(this.tournament);
    /** @type {State} */
    this.engine = engine;
    /** @type {Course} */
    this.course = course;
    /** @type {'finished' | 'out' | null} */
    this.outcome = null;
    this.fixedStep = createFixedStep();
    this.hitStop = createHitStop();
    /** Scene time of the last dry draw, for the HUD's EMPTY flash. */
    this.dryDrawAt = -Infinity;
    /** False while something (a range's intro card) holds the ride before it starts. */
    this.running = true;
    /** Every tick's input mask, run-length encoded, and the stats counted from its events (SS-14). */
    this.inputs = createInputLog();
    this.stats = createRideStats();
    /** Set by anything that changes the engine state from outside the ride (SS-14). */
    this.edited = false;
    /** Engine ticks into the current hoofbeat stride (SS-19). */
    this.hoofCounter = 0;
  }

  /**
   * The engine state and course this ride starts with.
   * @param {Tournament} tournament
   * @returns {{engine: State, course: Course}}
   */
  startRide(tournament) {
    throw new Error(`${this.scene.key} must implement startRide (day ${tournament.day})`);
  }

  /**
   * Called once the ride has settled and the end delay has passed: end it in the tournament and move on.
   * @param {State} state
   */
  // eslint-disable-next-line no-unused-vars
  settled(state) {
    throw new Error(`${this.scene.key} must implement settled`);
  }

  create() {
    const ctx = { x0: 0, course: this.course };
    // Back to front; each piece sets its own depth too.
    this.view = {
      ground: new GroundView(this, ctx),
      objects: new ObjectsView(this, ctx),
      arrows: new ArrowsView(this, ctx),
      fx: new FxView(this, ctx),
      rider: new RiderView(this, ctx),
      aim: new AimView(this, ctx),
      popups: new PopupsView(this, ctx),
      label: new PaceLabelView(this, ctx),
    };
    /** @type {{update: (state: any, frame: any) => void, onEvent?: (event: any, now: number) => void}[]} */
    this.pieces = Object.values(this.view);

    this.cameras.main.setRoundPixels(true);
    /** @type {import('../layout/layout.js').Layout | null} */
    this.layout = null;
    followLayout(this, (layout) => this.place(layout));

    this.keyboard = new KeyboardInput(RIDE_KEYS);
    bindKeyboard(this, this.keyboard);
    this.input.keyboard.on('keydown-ESC', () => this.openPause());
    this.pauseOnFocusLoss();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => sound().stopDraw());
    this.draw(0);
    if (this.running) this.launchHud();
    /** Open Pause on the first frame, before any tick: the ride started while the player was away. */
    this.pauseFirst = this.running && isAway();
  }

  /**
   * Fit the camera to the layout's playfield. A new orientation snaps the rider to its new height,
   * redraws (the ride may be paused) and opens Pause; a new portrait height alone just re-places.
   * @param {import('../layout/layout.js').Layout} layout
   */
  place(layout) {
    const turned = this.layout !== null && this.layout.screen.orientation !== layout.screen.orientation;
    const first = this.layout === null;
    this.layout = layout;
    const { x, y, width, height } = layout.course.playfield;
    this.cameras.main.setViewport(x, y, width, height);
    if (first || turned) this.anchorY = anchorFor(this.engine.rider.pace, layout);
    if (!first) this.draw(0);
    if (turned) this.openPause();
  }

  /** Focus loss and a hidden page open Pause while the ride runs (openPause ignores them otherwise). */
  pauseOnFocusLoss() {
    const away = () => this.openPause();
    const { BLUR, HIDDEN } = Phaser.Core.Events;
    this.game.events.on(BLUR, away);
    this.game.events.on(HIDDEN, away);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off(BLUR, away);
      this.game.events.off(HIDDEN, away);
    });
  }

  /** Put the HUD up over this ride. */
  launchHud() {
    this.scene.launch('UI', { tournament: this.tournament, ride: this.scene.key });
  }

  /** Dev keys: `endCourse` and `gameOver` from DEBUG.keys, when debug mode is on. */
  bindDevKeys() {
    if (!DEBUG.enabled) return;
    this.input.keyboard.on(`keydown-${DEBUG.keys.endCourse}`, () => this.devEnd());
    this.input.keyboard.on(`keydown-${DEBUG.keys.gameOver}`, () => this.devGameOver());
  }

  /** Dev key T: end the ride now as finished. */
  devEnd() {}

  /** Dev key G: end the run now as lost. */
  devGameOver() {}

  update(_time, delta) {
    if (!this.running) return;
    if (this.pauseFirst) {
      this.pauseFirst = false;
      this.openPause();
      return;
    }
    const now = this.time.now;
    for (let ticks = this.fixedStep.advance(this.hitStop.consume(delta)); ticks > 0; ticks -= 1) {
      // A hold started this frame: the rest of the frame's ticks wait for it.
      if (this.hitStop.holding()) break;
      const mask = this.keyboard.mask();
      recordInput(this.inputs, mask);
      const out = step(this.engine, mask, this.course);
      this.engine = out.state;
      this.stats = addRideEvents(this.stats, out.events);
      this.playSounds(out.events);
      for (const event of out.events) {
        if (event.type === 'dryDraw') this.dryDrawAt = now;
        this.juice(event);
        // For the HUD (SS-18), which has no view pieces of its own.
        this.events.emit(RIDE_EVENT, event, now);
        for (const piece of this.pieces) piece.onEvent?.(event, now);
      }
    }
    this.draw(delta);
    if (this.outcome === null) {
      this.outcome = courseOutcome(this.engine);
      // A scene timer, so pausing during the wait pauses it too.
      if (this.outcome !== null) {
        sound().stopDraw();
        this.time.delayedCall(FLOW.endDelayMs, () => this.settled(this.engine));
      }
    }
  }

  /**
   * One engine tick's sounds and hoofbeat (SS-19), logged with the tick their events carry. Played
   * before the view pieces, so a hit-stop that starts on this tick doesn't hold back the bell.
   * @param {import('../core/engine.js').Event[]} events
   */
  playSounds(events) {
    const player = sound();
    // The tick the events happened on (the engine has already moved on to the next).
    const tick = this.engine.tick - 1;
    player.playTick(soundsForTick(events), tick);
    const hoof = nextHoof(this.hoofCounter, this.engine);
    this.hoofCounter = hoof.counter;
    if (hoof.sound) player.play(hoof.sound, tick);
  }

  /**
   * Screen shake on a crash, hit-stop on a dead-center hit (SS-18), unless motion is reduced.
   * @param {import('../core/engine.js').Event} event
   */
  juice(event) {
    if (reducedMotion()) return;
    const { shake, hitStopMs } = VIEW.juice;
    if (event.type === 'crashed') this.cameras.main.shake(shake.ms, shake.intensity);
    else if (event.type === 'targetHit' && event.deadCenter) this.hitStop.start(hitStopMs);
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
    const frame = { now: this.time.now, scrolled, view: { top, bottom: top + this.cameras.main.height } };
    for (const piece of this.pieces) piece.update(this.engine, frame);
  }

  /** The inputs and stats to end the ride with, or nothing once its state was edited (SS-14). */
  handover() {
    return rideHandover(this.inputs, this.stats, this.edited);
  }

  openPause() {
    if (this.pauseOpen || !this.running) return;
    this.pauseOpen = true;
    sound().stopDraw();
    sound().play('uiBack');
    this.keyboard.releaseAll();
    this.scene.pause();
    this.scene.pause('UI');
    this.scene.launch('Pause', { ride: this.scene.key });
  }

  /** Called by Pause once it is closing. */
  closePause() {
    this.pauseOpen = false;
    this.fixedStep.reset();
    this.scene.resume('UI');
    this.scene.resume();
  }

  /** Stops this ride and its HUD, then starts `next`. */
  leave(next, data) {
    this.scene.stop('UI');
    this.scene.start(next, data);
  }
}
