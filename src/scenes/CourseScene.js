import { courseFor } from '../core/course.js';
import { endDay, startDay } from '../core/tournament.js';
import { afterCourse } from '../util/runFlow.js';
import RideScene from './RideScene.js';

// A course: the tournament's current day (SS-12), started with the horseshoes the run carries and
// ridden through RideScene. When it settles (finish line, or out of horseshoes) and the last arrows
// have landed, the day is ended in the tournament and the run goes on to the Bonus Range, or to the
// end screen once lost.

export default class CourseScene extends RideScene {
  constructor() {
    super('Course');
  }

  /** @param {import('./RideScene.js').Tournament} tournament */
  startRide(tournament) {
    return { engine: startDay(tournament), course: courseFor(tournament.day, tournament.seed) };
  }

  create() {
    super.create();
    this.bindDevKeys();
  }

  /** @param {import('./RideScene.js').State} state */
  settled(state) {
    this.endDay(state);
  }

  /**
   * Ends the day with a settled engine state and goes to the Bonus Range, or the end screen once the
   * run is lost.
   * @param {Parameters<typeof endDay>[1]} state
   */
  endDay(state) {
    const { scene, data } = afterCourse(endDay(this.tournament, state, this.handover()));
    this.leave(scene, data);
  }

  /** Dev key T: end the day now as finished, with its score and horseshoes so far. */
  devEnd() {
    this.edited = true;
    this.endDay({ ...this.engine, finished: true, over: false, arrows: [] });
  }

  /** Dev key G: end the run now, as lost. */
  devGameOver() {
    this.edited = true;
    this.endDay({ ...this.engine, finished: false, over: true, horseshoes: 0, arrows: [] });
  }
}
