import { describe, expect, it } from 'vitest';
import { SUB } from '../../src/config/rules.js';
import { footprintTiles, trailColumns } from '../../src/core/courseCheck.js';
import { DAYS } from '../../src/courses/index.js';
import { INPUT, createState, step } from '../../src/core/engine.js';
import { columnCenter } from '../../src/core/obstacles.js';

// The course checker trusts each moving kind's footprint (legend.js) to say which lanes it can crash
// the rider in. Here the real engine rides straight down every lane, on the ground, at every pace,
// past a lone moving obstacle written in every trail column and moving each way. A crash must
// happen in the written column, and never in a lane the footprint leaves open. If tuning a speed
// or a hitbox breaks this, the footprint has to change with it. Rivals are ridden at every speed in
// the day table (SS-12), and a rival crash must also be in a row the checker blocks for that speed.

const { first, last } = trailColumns();
const COLUMNS = [first, first + 1, last];
const PACES = { trot: [], canter: [INPUT.SPUR], gallop: [INPUT.SPUR, 0, INPUT.SPUR] };
const ROW = 20; // far enough for the pace to settle before meeting it
const TILE = 32 * SUB;
/** Every distinct rival speed in the day table. */
const RIDES = [...new Map(DAYS.map((d) => [`${d.rival.num}/${d.rival.den}`, d.rival])).values()];

/** The rider's row when riding straight down `lane` at `pace` crashes into `object`, or null. */
function crashRow(object, lane, pace) {
  const course = { objects: [object] };
  const start = createState(1);
  let state = { ...start, rider: { ...start.rider, x: columnCenter(lane) } };
  const opening = PACES[pace];
  for (let tick = 0; tick < 1500; tick += 1) {
    const out = step(state, opening[tick] ?? 0, course);
    if (out.events.some((e) => e.type === 'crashed')) return Math.floor(out.state.world.distance / TILE);
    state = out.state;
    expect(state.rider.x).toBe(columnCenter(lane));
    if (state.world.distance > (ROW + 8) * TILE) return null;
  }
  throw new Error('rode too long');
}

/** Does riding straight down `lane` at `pace` crash into `object`? */
const crashes = (object, lane, pace) => crashRow(object, lane, pace) !== null;

/** Every legal placement: a rival on an edge column has its direction forced; rivals at every speed. */
function placements(kind) {
  const out = [];
  for (const col of COLUMNS) {
    for (const dir of [-1, 1]) {
      if (kind === 'rival' && ((col === first && dir === 1) || (col === last && dir === -1))) continue;
      const object = { kind, category: 'obstacle', col, row: ROW, rows: 1, dir };
      if (kind === 'rival') out.push(...RIDES.map((ride) => ({ ...object, ride })));
      else out.push(object);
    }
  }
  return out;
}

describe.each(['chicken', 'pig', 'rival'])('%s footprint matches the engine', (kind) => {
  it.each(Object.keys(PACES))('at %s', (pace) => {
    for (const object of placements(kind)) {
      const open = COLUMNS.filter((col) => !footprintTiles(object).some((t) => t.col === col));
      const speed = object.ride ? ` at ${object.ride.num}/${object.ride.den}` : '';
      const where = `${kind} in column ${object.col + 1} moving ${object.dir > 0 ? 'right' : 'left'}${speed}`;
      const row = crashRow(object, object.col, pace);
      expect(row, `${where}: its own lane`).not.toBeNull();
      if (kind === 'rival') {
        const blocked = footprintTiles(object).some((t) => t.col === object.col && t.row === row);
        expect(blocked, `${where}: crashed in row ${row}, which the checker leaves open`).toBe(true);
      }
      for (const lane of open) expect(crashes(object, lane, pace), `${where}: lane ${lane + 1}`).toBe(false);
    }
  });
});
