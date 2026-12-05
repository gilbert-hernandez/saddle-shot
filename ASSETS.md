# Saddle Shot: Art Spec

The technical spec for every graphic in the game (SS-22 to SS-28). If a ticket and this file disagree, **this file wins**; tell Gilbert. The style guide (SS-21) sets the look, and may change sizes, frame counts or colors here; when it does, this file and the game's manifest change together.

> The game runs without any art: a missing file becomes a placeholder of the right size. Deliver files in any order.

## Export conventions

- **Originality:** original designs only. Saddle Shot is a medieval archery tournament with its own cast. Please don't use Paperboy (or any other existing game) as reference art: no paperboys, houses, newspapers, diagonal streets or look-alike characters.
- **View:** top-down, the course scrolls up the screen. The rider faces up.
- **Format:** 32 px-grid pixel art, transparent PNG (backgrounds and panels marked opaque are opaque), exported at 1× with no smoothing and no color profile.
- **Sprite sheets:** one horizontal row of equal frames, with no padding, spacing or margin.
- **Pivot:** frame center. Keep the subject in the same place on every frame.
- **Targets:** the ring center is the frame center; rings are evenly spaced so the game can score by distance.
- **Characters that walk across the trail** are drawn moving left-to-right; the game flips them.
- **Tiles:** 32×32, seamless in every direction and with every variant of the same tile.
- **File names:** `ss_<category>_<name>_<anim>.png`, exactly as listed, lowercase. A misspelled file is ignored.

## Delivery

1. Export each file with the exact name and size below.
2. Attach the PNGs (and a zip of the sources) to the ticket in Vikunja.
3. Move the ticket to **Review**. Gilbert copies the files into `src/assets/img/` and checks them in the game.

SS-21 (style guide, palette, concept and the 960×540 / 360×780 mock-ups) is not loaded by the game, so it has no files here.

## Asset list

Sizes are per frame (W×H). The playfield is 352 px wide (11 tiles: a 3-tile trail with verges either side); in landscape the HUD side panels are 304 px wide. Portrait (SS-16) is 360 wide and 640–780 tall: a 104 px HUD top bar, the playfield, and a 160 px touch controls strip at the bottom. Its panels are 344 px wide.

### SS-22: Archer on horse

| Ticket | File                              | Size  | Frames | Notes                                                                                          |
| ------ | --------------------------------- | ----- | ------ | ---------------------------------------------------------------------------------------------- |
| SS-22  | `ss_rider_archer_trot.png`        | 32×48 | 4      | Loop; slowest pace, seen from above, facing up the screen                                      |
| SS-22  | `ss_rider_archer_canter.png`      | 32×48 | 4      | Loop; middle pace                                                                              |
| SS-22  | `ss_rider_archer_gallop.png`      | 32×48 | 4      | Loop; fastest pace, longest stride                                                             |
| SS-22  | `ss_rider_archer_jump.png`        | 32×48 | 5      | Take-off, airborne (frames 2–4, drawn larger/higher), landing                                  |
| SS-22  | `ss_rider_archer_draw_left.png`   | 32×48 | 3      | Bow pulled to the left; last frame is full draw and may shake                                  |
| SS-22  | `ss_rider_archer_shoot_left.png`  | 32×48 | 2      | Release to the left, back to riding                                                            |
| SS-22  | `ss_rider_archer_draw_right.png`  | 32×48 | 3      | Bow pulled to the right; last frame is full draw and may shake                                 |
| SS-22  | `ss_rider_archer_shoot_right.png` | 32×48 | 2      | Release to the right, back to riding                                                           |
| SS-22  | `ss_rider_archer_crash.png`       | 32×48 | 6      | Horse stumbles, rider falls; ends on the ground                                                |
| SS-22  | `ss_rider_archer_shadow.png`      | 32×48 | 1      | Soft shadow of horse and rider (see SS-21's shadow); stays on the ground while the rider jumps |

### SS-23: Targets

| Ticket | File                       | Size  | Frames | Notes                                                                              |
| ------ | -------------------------- | ----- | ------ | ---------------------------------------------------------------------------------- |
| SS-23  | `ss_target_butt_large.png` | 32×32 | 1      | Straw butt, seen from above; 10 evenly spaced rings centered in the frame          |
| SS-23  | `ss_target_butt_small.png` | 24×24 | 1      | Smaller butt, same 10 rings, centered                                              |
| SS-23  | `ss_target_pennant.png`    | 16×16 | 1      | Small pennant target, worth more; clear center                                     |
| SS-23  | `ss_target_swing.png`      | 32×48 | 4      | Target swinging on a post; frames are the swing loop, target face centered on each |
| SS-23  | `ss_target_cart.png`       | 32×64 | 2      | Butt on a moving cart; frames are the wheel loop                                   |
| SS-23  | `ss_target_break.png`      | 32×32 | 4      | A target knocked over or burst (used by penalty or bonus effects)                  |
| SS-23  | `ss_target_hitmark.png`    | 4×4   | 1      | Mark left where an arrow landed; dark so it reads on every ring                    |

### SS-24: Obstacles and characters

| Ticket | File                          | Size  | Frames | Notes                                                                           |
| ------ | ----------------------------- | ----- | ------ | ------------------------------------------------------------------------------- |
| SS-24  | `ss_obstacle_hay.png`         | 32×32 | 1      | Hay bale; low, jumpable                                                         |
| SS-24  | `ss_obstacle_fence.png`       | 32×16 | 1      | Low fence spanning one tile; jumpable                                           |
| SS-24  | `ss_obstacle_mud.png`         | 32×32 | 1      | Mud patch; slows the rider, not a crash                                         |
| SS-24  | `ss_obstacle_cart.png`        | 32×64 | 2      | Cart crossing the trail; frames are the wheel loop                              |
| SS-24  | `ss_obstacle_barrel.png`      | 32×32 | 1      | Barrel; not jumpable                                                            |
| SS-24  | `ss_obstacle_banner.png`      | 32×48 | 1      | Royal banner on a pole (penalty object: hitting it costs crowd)                 |
| SS-24  | `ss_char_squire_walk.png`     | 32×32 | 4      | Squire carrying a lance across the trail; walks left-to-right (flipped in game) |
| SS-24  | `ss_char_chicken_run.png`     | 16×16 | 4      | Loose chicken; runs left-to-right (flipped in game)                             |
| SS-24  | `ss_char_pig_run.png`         | 32×32 | 4      | Loose pig; runs left-to-right (flipped in game)                                 |
| SS-24  | `ss_char_rival_gallop.png`    | 32×48 | 4      | Rival rider, clearly different from the player; facing up                       |
| SS-24  | `ss_char_spectator_cheer.png` | 32×32 | 4      | Spectator by the course (penalty object); cheering loop                         |
| SS-24  | `ss_char_herald_idle.png`     | 32×32 | 2      | Herald with a trumpet (penalty object); idle loop                               |

### SS-25: Tournament grounds tileset

| Ticket | File                      | Size  | Frames | Notes                                                                     |
| ------ | ------------------------- | ----- | ------ | ------------------------------------------------------------------------- |
| SS-25  | `ss_tile_trail.png`       | 32×32 | 4      | Packed-dirt trail; 4 variants that tile seamlessly in every combination   |
| SS-25  | `ss_tile_verge_left.png`  | 32×32 | 1      | Edge between trail (right side of tile) and grass (left side)             |
| SS-25  | `ss_tile_verge_right.png` | 32×32 | 1      | Edge between trail (left side of tile) and grass (right side)             |
| SS-25  | `ss_tile_grass.png`       | 32×32 | 4      | Grass; 4 seamless variants                                                |
| SS-25  | `ss_tile_lists.png`       | 32×32 | 2      | Tournament barrier (the lists); 2 variants, tiles vertically              |
| SS-25  | `ss_tile_village.png`     | 32×32 | 4      | Village lane ground and edges; 4 variants                                 |
| SS-25  | `ss_tile_castle.png`      | 32×32 | 4      | Castle grounds stone and edges; 4 variants                                |
| SS-25  | `ss_tile_finish.png`      | 32×32 | 1      | Finish line across the trail (a banner or checkered line); tiles sideways |

### SS-26: Arrows, quiver pickups and FX

| Ticket | File                  | Size  | Frames | Notes                                           |
| ------ | --------------------- | ----- | ------ | ----------------------------------------------- |
| SS-26  | `ss_arrow_flight.png` | 8×16  | 2      | Arrow in flight, point up; 2-frame flutter      |
| SS-26  | `ss_arrow_stuck.png`  | 8×8   | 1      | Arrow stuck in a target, seen end-on from above |
| SS-26  | `ss_arrow_bundle.png` | 16×16 | 1      | Arrow bundle pickup lying on the trail          |
| SS-26  | `ss_fx_hit.png`       | 32×32 | 5      | Straw puff when an arrow hits                   |
| SS-26  | `ss_fx_bullseye.png`  | 48×48 | 6      | Dead-center flash                               |
| SS-26  | `ss_fx_dust.png`      | 16×16 | 4      | Hoof dust behind the horse                      |
| SS-26  | `ss_fx_splash.png`    | 32×32 | 4      | Mud splash                                      |
| SS-26  | `ss_fx_volley.png`    | 64×64 | 6      | Royal Volley trigger flourish                   |

### SS-27: UI kit

| Ticket | File                         | Size    | Frames | Notes                                                                  |
| ------ | ---------------------------- | ------- | ------ | ---------------------------------------------------------------------- |
| SS-27  | `ss_ui_side_panel.png`       | 304×540 | 1      | Landscape HUD panel background, left and right of the course (opaque)  |
| SS-27  | `ss_ui_draw_frame.png`       | 64×12   | 1      | Draw-strength meter frame                                              |
| SS-27  | `ss_ui_draw_fill.png`        | 60×8    | 1      | Draw-strength meter fill; cropped from the left in game                |
| SS-27  | `ss_ui_aim_marker.png`       | 16×16   | 1      | Aim marker on the ground where a release would land; centered, small   |
| SS-27  | `ss_ui_crowd_frame.png`      | 160×16  | 1      | Crowd meter frame                                                      |
| SS-27  | `ss_ui_crowd_fill.png`       | 156×12  | 1      | Crowd meter fill; cropped from the left in game                        |
| SS-27  | `ss_ui_icon_arrow.png`       | 16×16   | 1      | One arrow in the quiver count                                          |
| SS-27  | `ss_ui_icon_horseshoe.png`   | 16×16   | 1      | One horseshoe (life)                                                   |
| SS-27  | `ss_ui_icon_pace.png`        | 16×16   | 3      | Pace indicator: trot, canter, gallop                                   |
| SS-27  | `ss_ui_button.png`           | 160×48  | 3      | Menu button: normal, hover, pressed. Text is added by the game         |
| SS-27  | `ss_ui_touch_draw_left.png`  | 64×64   | 2      | Touch hold-to-draw L button: up, held                                  |
| SS-27  | `ss_ui_touch_draw_right.png` | 64×64   | 2      | Touch hold-to-draw R button: up, held                                  |
| SS-27  | `ss_ui_touch_jump.png`       | 64×64   | 2      | Touch jump button: up, held                                            |
| SS-27  | `ss_ui_touch_pause.png`      | 32×32   | 1      | Touch pause button                                                     |
| SS-27  | `ss_ui_touch_pad.png`        | 96×96   | 1      | Touch steer pad: the ring the thumb stick moves in                     |
| SS-27  | `ss_ui_touch_knob.png`       | 32×32   | 1      | Touch steer knob, drawn under the thumb inside the pad                 |
| SS-27  | `ss_ui_top_bar.png`          | 360×104 | 1      | Portrait HUD top bar background, above the playfield (opaque)          |
| SS-27  | `ss_ui_touch_bar.png`        | 360×160 | 1      | Portrait touch controls strip background, under the playfield (opaque) |

### SS-28: Title, tally and game over

| Ticket | File                                | Size    | Frames | Notes                                                                                                                      |
| ------ | ----------------------------------- | ------- | ------ | -------------------------------------------------------------------------------------------------------------------------- |
| SS-28  | `ss_ui_logo.png`                    | 480×160 | 1      | Saddle Shot logo (transparent)                                                                                             |
| SS-28  | `ss_ui_logo_small.png`              | 240×80  | 1      | Small Saddle Shot logo for the portrait title screen (transparent)                                                         |
| SS-28  | `ss_ui_title_bg.png`                | 960×540 | 1      | Title screen background (opaque)                                                                                           |
| SS-28  | `ss_ui_title_bg_portrait.png`       | 360×780 | 1      | Portrait title screen background (opaque); the bottom is cut off on screens shorter than 780                               |
| SS-28  | `ss_ui_tally_panel.png`             | 400×300 | 1      | Course tally panel. Text is added by the game                                                                              |
| SS-28  | `ss_ui_gameover_panel.png`          | 600×420 | 1      | Game over / tournament won panel, with room for the per-day breakdown and run summary (SS-15). Text is added by the game   |
| SS-28  | `ss_ui_tally_panel_portrait.png`    | 344×300 | 1      | Portrait course tally panel (SS-16). Text is added by the game                                                             |
| SS-28  | `ss_ui_gameover_panel_portrait.png` | 344×560 | 1      | Portrait game over / tournament won panel (SS-16): breakdown above the summary, buttons stacked. Text is added by the game |
