// Every graphic the game loads. Pure data (no Phaser), so it can be unit-tested. Game code refers
// to assets ONLY by `key`. ASSETS.md must list the same files (tests/manifest.test.js checks).
//
//   key          'rider_archer_gallop' (the file name without ss_ and .png)
//   type         'spritesheet' (single-row strip) or 'image'
//   frameWidth/frameHeight/frames   one frame's size, and the frame count
//   category     the second part of the file name; sets the placeholder color and shape
//   ticket       Art ticket that delivers it
//   color        optional placeholder color, overriding the category's
//
// Sizes and frame counts are first guesses; the style guide (SS-21) may change them.

/** @typedef {{key: string, file: string, type: string, frameWidth: number, frameHeight: number, frames: number, category: string, ticket: string, color?: string}} AssetEntry */

export const TYPES = ['spritesheet', 'image'];
export const CATEGORIES = ['rider', 'target', 'obstacle', 'char', 'tile', 'arrow', 'fx', 'ui'];
export const FILE_PATTERN = /^ss_[a-z0-9]+(_[a-z0-9]+)+\.png$/;

export const PACES = ['trot', 'canter', 'gallop'];
export const SIDES = ['left', 'right'];

/** 'ss_rider_archer_gallop.png' -> 'rider_archer_gallop' */
export function keyFor(file) {
  return file.replace(/^ss_/, '').replace(/\.png$/, '');
}

/** @returns {AssetEntry} */
const sheet = (file, w, h, frames, ticket, extra = {}) => ({
  key: keyFor(file),
  file,
  type: 'spritesheet',
  frameWidth: w,
  frameHeight: h,
  frames,
  category: file.split('_')[1],
  ticket,
  ...extra,
});

/** @returns {AssetEntry} */
const image = (file, w, h, ticket, extra = {}) => ({ ...sheet(file, w, h, 1, ticket, extra), type: 'image' });

/** @type {AssetEntry[]} */
export const MANIFEST = [
  // SS-22 Archer on horse
  ...PACES.map((pace) => sheet(`ss_rider_archer_${pace}.png`, 32, 48, 4, 'SS-22')),
  sheet('ss_rider_archer_jump.png', 32, 48, 5, 'SS-22'),
  ...SIDES.flatMap((side) => [
    sheet(`ss_rider_archer_draw_${side}.png`, 32, 48, 3, 'SS-22'),
    sheet(`ss_rider_archer_shoot_${side}.png`, 32, 48, 2, 'SS-22'),
  ]),
  sheet('ss_rider_archer_crash.png', 32, 48, 6, 'SS-22'),
  image('ss_rider_archer_shadow.png', 32, 48, 'SS-22', { color: '#1c1917' }),

  // SS-23 Targets
  image('ss_target_butt_large.png', 32, 32, 'SS-23'),
  image('ss_target_butt_small.png', 24, 24, 'SS-23'),
  image('ss_target_pennant.png', 16, 16, 'SS-23', { color: '#fca5a5' }),
  sheet('ss_target_swing.png', 32, 48, 4, 'SS-23'),
  sheet('ss_target_cart.png', 32, 64, 2, 'SS-23'),
  sheet('ss_target_break.png', 32, 32, 4, 'SS-23'),
  image('ss_target_hitmark.png', 4, 4, 'SS-23', { color: '#1c1917' }),

  // SS-24 Obstacles and characters
  image('ss_obstacle_hay.png', 32, 32, 'SS-24', { color: '#eab308' }),
  image('ss_obstacle_fence.png', 32, 16, 'SS-24'),
  image('ss_obstacle_mud.png', 32, 32, 'SS-24', { color: '#57381c' }),
  sheet('ss_obstacle_cart.png', 32, 64, 2, 'SS-24'),
  image('ss_obstacle_barrel.png', 32, 32, 'SS-24'),
  image('ss_obstacle_banner.png', 32, 48, 'SS-24', { color: '#7c3aed' }),
  sheet('ss_char_squire_walk.png', 32, 32, 4, 'SS-24'),
  sheet('ss_char_chicken_run.png', 16, 16, 4, 'SS-24', { color: '#f5f5f4' }),
  sheet('ss_char_pig_run.png', 32, 32, 4, 'SS-24', { color: '#f9a8d4' }),
  sheet('ss_char_rival_gallop.png', 32, 48, 4, 'SS-24', { color: '#ef4444' }),
  sheet('ss_char_spectator_cheer.png', 32, 32, 4, 'SS-24'),
  sheet('ss_char_herald_idle.png', 32, 32, 2, 'SS-24', { color: '#a78bfa' }),

  // SS-25 Tournament grounds tiles (frames are variants, not animation)
  sheet('ss_tile_trail.png', 32, 32, 4, 'SS-25', { color: '#c2a878' }),
  image('ss_tile_verge_left.png', 32, 32, 'SS-25', { color: '#8a7a4e' }),
  image('ss_tile_verge_right.png', 32, 32, 'SS-25', { color: '#8a7a4e' }),
  sheet('ss_tile_grass.png', 32, 32, 4, 'SS-25'),
  sheet('ss_tile_lists.png', 32, 32, 2, 'SS-25', { color: '#92400e' }),
  sheet('ss_tile_village.png', 32, 32, 4, 'SS-25', { color: '#78716c' }),
  sheet('ss_tile_castle.png', 32, 32, 4, 'SS-25', { color: '#9ca3af' }),
  image('ss_tile_finish.png', 32, 32, 'SS-25', { color: '#f5f5f4' }),

  // SS-26 Arrows, quiver pickups and FX
  sheet('ss_arrow_flight.png', 8, 16, 2, 'SS-26'),
  image('ss_arrow_stuck.png', 8, 8, 'SS-26'),
  image('ss_arrow_bundle.png', 16, 16, 'SS-26'),
  sheet('ss_fx_hit.png', 32, 32, 5, 'SS-26'),
  sheet('ss_fx_bullseye.png', 48, 48, 6, 'SS-26'),
  sheet('ss_fx_dust.png', 16, 16, 4, 'SS-26'),
  sheet('ss_fx_splash.png', 32, 32, 4, 'SS-26', { color: '#a16207' }),
  sheet('ss_fx_volley.png', 64, 64, 6, 'SS-26'),

  // SS-27 UI kit
  image('ss_ui_side_panel.png', 304, 540, 'SS-27'),
  image('ss_ui_draw_frame.png', 64, 12, 'SS-27'),
  image('ss_ui_draw_fill.png', 60, 8, 'SS-27', { color: '#22c55e' }),
  image('ss_ui_aim_marker.png', 16, 16, 'SS-27', { color: '#fde047' }),
  image('ss_ui_crowd_frame.png', 160, 16, 'SS-27'),
  image('ss_ui_crowd_fill.png', 156, 12, 'SS-27', { color: '#f59e0b' }),
  image('ss_ui_icon_arrow.png', 16, 16, 'SS-27'),
  image('ss_ui_icon_horseshoe.png', 16, 16, 'SS-27', { color: '#d6d3d1' }),
  sheet('ss_ui_icon_pace.png', 16, 16, 3, 'SS-27'),
  sheet('ss_ui_button.png', 160, 48, 3, 'SS-27'),
  ...SIDES.map((side) => sheet(`ss_ui_touch_draw_${side}.png`, 64, 64, 2, 'SS-27')),
  sheet('ss_ui_touch_jump.png', 64, 64, 2, 'SS-27'),
  image('ss_ui_touch_pause.png', 32, 32, 'SS-27'),
  image('ss_ui_touch_pad.png', 96, 96, 'SS-27'),
  image('ss_ui_touch_knob.png', 32, 32, 'SS-27'),
  image('ss_ui_top_bar.png', 360, 104, 'SS-27'),
  image('ss_ui_touch_bar.png', 360, 160, 'SS-27'),

  // SS-28 Title, tally and game over
  image('ss_ui_logo.png', 480, 160, 'SS-28'),
  image('ss_ui_logo_small.png', 240, 80, 'SS-28'),
  image('ss_ui_title_bg.png', 960, 540, 'SS-28'),
  image('ss_ui_title_bg_portrait.png', 360, 780, 'SS-28'),
  image('ss_ui_tally_panel.png', 400, 300, 'SS-28'),
  image('ss_ui_gameover_panel.png', 600, 420, 'SS-28'),
  image('ss_ui_tally_panel_portrait.png', 344, 300, 'SS-28'),
  image('ss_ui_gameover_panel_portrait.png', 344, 560, 'SS-28'),
];

/** Look up an entry by key (throws on typos so they surface immediately). */
export function asset(key) {
  const entry = MANIFEST.find((e) => e.key === key);
  if (!entry) throw new Error(`Unknown asset key: ${key}`);
  return entry;
}

const isPosInt = (n) => Number.isInteger(n) && n > 0;

/**
 * Check a manifest for mistakes; returns readable errors (empty when valid).
 * @param {Array<Record<string, any>>} [entries]
 * @returns {string[]}
 */
export function validate(entries = MANIFEST) {
  const errors = [];
  const keys = new Set();
  const files = new Set();
  entries.forEach((e, i) => {
    const where = `entry ${i} (${e.key ?? e.file ?? '?'})`;
    if (!e.key) errors.push(`${where}: missing key`);
    else if (keys.has(e.key)) errors.push(`${where}: duplicate key "${e.key}"`);
    keys.add(e.key);
    if (!FILE_PATTERN.test(e.file ?? '')) errors.push(`${where}: bad file name "${e.file}"`);
    else if (files.has(e.file)) errors.push(`${where}: duplicate file "${e.file}"`);
    files.add(e.file);
    if (!TYPES.includes(e.type)) errors.push(`${where}: unknown type "${e.type}"`);
    if (!CATEGORIES.includes(e.category)) errors.push(`${where}: unknown category "${e.category}"`);
    else if (e.file && e.file.split('_')[1] !== e.category) {
      errors.push(`${where}: category "${e.category}" doesn't match the file name`);
    }
    if (!isPosInt(e.frameWidth) || !isPosInt(e.frameHeight)) errors.push(`${where}: frame size must be positive`);
    if (!isPosInt(e.frames)) errors.push(`${where}: frames must be an integer >= 1`);
    if (e.type === 'image' && e.frames !== 1) errors.push(`${where}: images have exactly 1 frame`);
  });
  return errors;
}
