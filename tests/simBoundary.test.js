import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// The bot and the simulation (src/sim/, SS-12) are for tests, `npm run sim` and `npm run record`.
// The game never imports them, so they never end up in the build.

/** @param {string} dir */
function files(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : path.endsWith('.js') ? [path] : [];
  });
}

describe('src/sim boundary', () => {
  it('is imported by nothing in the game', () => {
    const game = files('src').filter((path) => !path.startsWith(join('src', 'sim')));
    expect(game.length).toBeGreaterThan(20);
    for (const path of game) expect(readFileSync(path, 'utf8'), path).not.toMatch(/sim\/|\.\/sim\.js|autopilot/);
  });
});
