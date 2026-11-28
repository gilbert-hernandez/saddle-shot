import { describe, expect, it } from 'vitest';
import { SUB } from '../../src/config/rules.js';
import { footprintTiles, trailColumns } from '../../src/core/courseCheck.js';
import { INPUT, createState, step } from '../../src/core/engine.js';
import { columnCenter } from '../../src/core/obstacles.js';

// The course checker trusts each moving kind's footprint (legend.js) to say which lanes it can crash
// the rider in. Here the real engine rides straight down every lane, on the ground, at every pace,
// past a lone moving obstacle written in every trail column and moving each way. A crash must
// happen in the written column, and never in a lane the footprint leaves open. If tuning a speed
// or a hitbox breaks this, the footprint has to change with it.

const { first, last } = trailColumns();
const COLUMNS = [first, first + 1, last];
const PACES = { trot: [], canter: [INPUT.SPUR], gallop: [INPUT.SPUR, 0, INPUT.SPUR] };
const ROW = 20; // far enough for the pace to settle before meeting it

/** Does riding straight down `lane` at `pace` crash into `object`? */
function crashes(object, lane, pace) {
  const course = { objects: [object] };
  const start = createState(1);
  let state = { ...start, rider: { ...start.rider, x: columnCenter(lane) } };
  const opening = PACES[pace];
  for (let tick = 0; tick < 1500; tick += 1) {
    const out = step(state, opening[tick] ?? 0, course);
    if (out.events.some((e) => e.type === 'crashed')) return true;
    state = out.state;
    expect(state.rider.x).toBe(columnCenter(lane));
    if (state.world.distance > (ROW + 6) * 32 * SUB) return false;
  }
  throw new Error('rode too long');
}

/** Every legal placement: a rival on an edge column has its direction forced. */
function placements(kind) {
  const out = [];
  for (const col of COLUMNS) {
    for (const dir of [-1, 1]) {
      if (kind === 'rival' && ((col === first && dir === 1) || (col === last && dir === -1))) continue;
      out.push({ kind, category: 'obstacle', col, row: ROW, rows: 1, dir });
    }
  }
  return out;
}

describe.each(['chicken', 'pig', 'rival'])('%s footprint matches the engine', (kind) => {
  it.each(Object.keys(PACES))('at %s', (pace) => {
    for (const object of placements(kind)) {
      const open = COLUMNS.filter((col) => !footprintTiles(object).some((t) => t.col === col));
      const where = `${kind} in column ${object.col + 1} moving ${object.dir > 0 ? 'right' : 'left'}`;
      expect(crashes(object, object.col, pace), `${where}: its own lane`).toBe(true);
      for (const lane of open) expect(crashes(object, lane, pace), `${where}: lane ${lane + 1}`).toBe(false);
    }
  });
});
