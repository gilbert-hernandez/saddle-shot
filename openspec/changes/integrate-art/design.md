# Design

## Context

See proposal.md (Why) for the gaps. The current state that shapes the approach:

- **Loading.** `available.js` globs `src/assets/img/*.png` at build time. `PreloadScene` loads each manifest entry whose file exists (spritesheets sliced by the manifest's frame size) and generates placeholders for the rest. It stores the placeholder keys in the registry under `placeholders`, and warns in dev. Phaser slices a spritesheet by frame size alone, so a strip of the wrong width loads without an error and gets the wrong frame count.
- **Manifest tests.** `tests/manifest.test.js` checks the manifest against the ASSETS.md tables (ticket, file, size, frames) and against `validate()`. Nothing reads the PNGs themselves.
- **Rider.** `RiderView` already builds and plays every rider strip and the volley flourish. Its scale grows with jump height (`VIEW.rider.jumpScale`).
- **Objects.** `ObjectsView` makes one `scene.add.image` per course object (`ART[kind]`). A carried target adds a second image (the small butt). Moving objects are placed each frame from `objectPosition` / `targetCenter`. Crossing objects carry `dir` (±1, set by the course builder). Swinging targets use `swingOffset(tick, phase)` over `RULES.targets.swing.periodTicks`.
- **Ground.** `GroundView` uses four screen-fixed `tileSprite`s (grass across the playfield, then trail and both verge edges over it), sized to `tallestPlayfield()`. They scroll by `tilePositionY = view.top` and always show frame 0. The playfield is 11 columns: trail 4–6, verge edges 3 and 7, grass elsewhere.
- **Events.** The engine already emits `targetHit` (with `deadCenter`, landing `x, y`, offset `dx, dy` and the target) and `enteredMud`. `ArrowsView` and `PopupsView` use `targetHit` for hit marks and popups, and already handle a hit on a moving target.
- **Ride context.** `RideScene.create` passes `{x0: 0, course}` to every view piece. `CourseScene` and `BonusRangeScene` both know `tournament.day`.
- **Release.** `scripts/release.js` has the pure `releaseProblems(facts)`. `releaseState.js` collects the facts from git and files.

## Goals / Non-Goals

**Goals:**
- Everything is built and tested with placeholders before any PNG arrives. Copying a ticket's files in is then a drop-in plus a check.
- The art check is pure and runs in Node with no new dependencies, so the unit tests, the CLI and the release check all share it.
- The view stays a pure reader of engine state and events: no animation or FX can change a fingerprint.

**Non-Goals:**
- No change to how files load (still the glob, still up front).
- No new placeholder shapes. Placeholder strips already have the right frame count, so animations show up as frames cycling.

## Decisions

### 1. The art check reads PNG headers itself

`src/assets/artCheck.js` exports `pngSize(bytes)`, which checks the 8-byte PNG signature and reads width and height from the IHDR chunk (bytes 16–23, big-endian). It also exports `checkArt(manifest, files)`, where `files` maps file name to bytes. It returns `{byTicket: {SS-22: {delivered, missing}}, problems: [...]}`. The problems are `unknown file`, `not a PNG`, and `wrong size: 96×48, expected 128×48`. Expected size is `frameWidth × frames` by `frameHeight`. `scripts/art.js` reads the folder, prints the table and exits non-zero on any problem. `tests/artCheck.test.js` runs `checkArt` on the real folder and asserts no problems, and also unit-tests the parser on hand-built byte arrays.

*Alternative: check in the browser after loading, from the texture size.* That only runs in e2e, and it can't see misspelled files, since the glob takes them but nothing asks for them. Rejected. *Alternative: an image library (sharp, pngjs).* That adds a dependency to read two integers. Rejected.

### 2. Placeholder gate in the release check

`releaseProblems` gets two more facts: `artProblems` (from `checkArt`) and `missingArt` (the file names). For version ≥ 0.2.0, each missing file and each problem is a release problem. Below 0.2.0 they're ignored, so the check stays truthful about older tags. `releaseState.js` reads the art folder through the same `checkArt`.

The gate is in `release:check`, not in `npm run check` or CI. Day-to-day work and branches keep working while art is still coming in. Only tagging 0.2.0 and later needs all of it.

### 3. Placeholder tests keep working after all art lands

`e2e/display.spec.js` currently relies on art being missing. Once every file is delivered, it uses the existing dev hooks instead: a dev-only query flag (`?placeholders=key1,key2`) makes `PreloadScene` skip loading those keys, so they get placeholders. The test asserts the placeholder sizes and the warning for those keys. The production build ignores the flag, and `e2e/production.spec.js` asserts the `placeholders` registry list is empty.

### 4. Objects become sprites with per-kind animation

`ObjectsView` makes a `scene.add.sprite` for every object (a sprite with one frame acts like an image, so single-frame kinds are unchanged). Animations are created once per game, named `obj_<texture key>`, with frame rates from `VIEW.objects.frameRate[kind]`. What drives each:

| Kind | Animation |
|---|---|
| squire, chicken, pig, rival, carried target's rival, spectator, herald | loop, started at creation with a start frame from the object's tile key, so a crowd doesn't move in step |
| target cart (rolls along its verge) | loop while its position changed since last frame, paused otherwise. A cart obstacle stands still, so it shows frame 0 |
| swinging target | no animation: `setFrame(round(((tick + phase) mod period) × frames / period) mod frames)`, the same phase the engine scores with. Each frame is centered on its point of the swing (changed in review, decision 10) |

Mirroring is `setFlipX(object.dir < 0)` for kinds whose legend `moves` is `'cross'` (chicken and pig; squires and cart obstacles stand still in the engine). Kinds in `VIEW.objects.facesLeft` (the herald, drawn facing left) are mirrored on the left-hand verge so they face the trail (decision 10). When `state.finished` is true, every playing animation is paused (as `RiderView` already does). The start frame comes from a pure hash of the tile key (decision 6), never from `Math.random`, so screenshots stay the same between runs.

### 5. FX from events in a new `FxView`

`FxView` keeps a small pool of sprites per FX key (`VIEW.fx.pool`). It works like `ArrowsView`'s hit marks:
- `targetHit`: `fx_bullseye` if `deadCenter`, else `fx_hit`, placed at the landing spot. On a moving target, the effect stores the target and its offset and follows it each frame, using the same function as the hit mark.
- `enteredMud`: `fx_splash` at the rider's ground position for that frame.

Each plays once and hides on `animationcomplete`. If the pool is empty, the oldest playing effect is reused. Depth sits between marks and the rider (`VIEW.depth.fx`). The effects are drawn only from events, so they need no record changes.

### 6. Ground as a recycled tile grid

`GroundView` swaps the screen-fixed tile sprites for a grid of `image`s, one per column, for every visible world row plus one. Its rows are recycled as the camera scrolls. When a row object moves to a new world row, every tile in it gets its texture and frame again.

- **Column roles** come from `trailColumnRange()` and `VIEW.ground.sceneryColumns` (default 2, the outermost two each side): scenery | grass | verge edge | trail | verge edge | grass | scenery. With 11 columns and a 3-column trail that's 2 + 1 + 1 + 3 + 1 + 1 + 2. This is the closest whole-tile match to SS-21's 128 | 96 | 128 px mock-up.
- **Variant** = `tileHash(col, row) mod frames`. `tileHash` is a small integer hash (`src/view/tileHash.js`, pure, unit-tested). World row is `floor(worldY / 32)`, so variants are tied to the course, not the screen, and a rotation or a scroll gives the same answer.
- **Height** stays `tallestPlayfield()` plus one row, so a rotation never shows a gap. That's about 26 rows × 11 = ~290 images, well within budget. The finish row stays as it is.

*Alternative: keep `tileSprite`s and bake a variant texture (e.g. 11×8 tiles) at preload.* That uses fewer objects, but it repeats visibly every 8 rows and adds a texture-baking step. Rejected for the demo. Fall back to it if the profiling task finds the grid too slow on a phone.

- **Scenery columns** (changed in review, decision 10): `VIEW.ground.scenery[scenery]` lists the scenery columns from the edge of the screen in, each `{tile, frames?, drawnFor?}`. The variant is picked from `frames` (all of the texture's when left out, and frame 0 when a placeholder lacks them). An edge piece is mirrored on the side it isn't drawn for, so ground images are centered on their column (origin 0.5, 0) and `setFlipX` keeps them in place.

### 7. Scenery is a day-table field passed to the view

`DAYS[i].scenery` is `'lists' | 'castle' | 'village'`. The builder never reads it, so courses and fingerprints can't change (a test builds Day 3 with two sceneries and compares fingerprints). Every built course already carries its `day`, and a Bonus Range's is the day it follows. So `GroundView` reads `DAYS[course.day - 1].scenery` itself and maps it to `tile_<scenery>`; the view context doesn't change.

### 8. Rider shadow

`RiderView` adds a sprite with `rider_archer_shadow` one depth below the rider. Each frame it's placed at the rider's ground position (no lift) with scale 1, plus `VIEW.rider.shadowOffset` (default 0, 2), and it shares the rider's blink visibility. ASSETS.md gets the row under SS-22. The SS-22 ticket gets the new file added to its deliverables.

### 9. Taking delivered art in

For each Art ticket:
1. Download the PNG attachments from Vikunja into a scratch folder (sources zips aren't committed). Read every file before copying.
2. Copy the files into `src/assets/img/`, run `npm run art`, and fix any name or size mismatch with david. Change the manifest, ASSETS.md and the ticket together only if the art is right and the spec should change.
3. Check at 1× in both orientations and update ART-LICENSE.md.
4. Commit per ticket: `SS-17: Art from SS-2x`.

SS-21's 48 px butt with ring separators isn't in the manifest. It's only added if SS-23 delivers a 48 px file and the game uses it, which would need a target-size decision. Until then the manifest keeps 32 and 24.

### 10. Changes from reviewing the delivered art (2026-12-05)

Reviewing SS-22 to SS-28 against the game showed four things the art and the code disagreed on. The art stays; the code changes:

- **Scenery strips mix ground and edge pieces.** SS-25's village and castle strips each hold two ground variants and two edge pieces (village: cobbles, cobbles with puddle, lane with wattle fence, lane with thatched eaves; castle: flagstones, gravel, curtain wall, box hedge). A random pick over all four scattered walls and fences. Each scenery column now has its own tile and frames (decision 6), laid out as david's `ss25_mock_*` images: lists = grass, barrier; village = eaves, fenced lane; castle = wall, flagstones/gravel. The castle hedge (frame 3) isn't used. The eaves are drawn on the right of their tile, the fence and wall for the left-hand verge, so each is mirrored on its other side.
- **The herald faces left.** Only crossing kinds were mirrored, so heralds on the left verge blew away from the trail.
- **Swing frames.** Frames used to start at their point of the swing; now each is centered on it, so 4 frames read middle (moving up), far end, middle (moving back), near end. david redraws SS-23's swing in that order along the course (his frames lean sideways). Until then the sideways frames show.
- **Text on parchment.** The HUD's light text was made for the dark placeholder panels and is hard to read on david's parchment. Text on delivered parchment (side panels, top bar, Tally and end panels, buttons) uses `FLOW.ink` from the SS-21 palette; text over the title art gets an ink outline (`FLOW.outline`). Placeholders keep the light colors, through the same `isPlaceholder` check the panels use for their tint.

Decided with Gilbert: the drawn-in hoof dust in SS-22's strips stays and `ss_fx_dust` stays unused (SS-18 may still use it); david adds thin dividers between the target ring bands for colour-blind players; the spectator keeps its 3/4 view.

## Risks / Trade-offs

- [Art arrives late or in pieces] → The code tasks don't depend on art, and the change stays open, with one commit per ticket. If the milestone has to move, SS-18 can be built on this branch's base. The 0.2.0 gate only blocks tagging.
- [Delivered art doesn't match ASSETS.md] → david couldn't read the repo for SS-21 and asked for `ASSETS.md` / `manifest.js`. Share ASSETS.md with him before SS-22 (attach it to SS-21 or the project), and use `npm run art` to catch the rest.
- [Tile hash looks patterned] → Variants are checked by eye in the manual task. The hash takes a constant from config, so the look can be changed without touching code.
- [Grid of ~290 images costs frame time on a phone] → The manual phone check watches the frame rate. The baked-texture alternative is ready if needed.
- [A real art strip lines up differently from the placeholder] → Pivots are frame centers per ASSETS.md. Placement already centers on the frame, and taller art is handled for the rival. Any offset is fixed in config, not by moving the art.
- [Scenery tiles under verge objects (spectators, carried targets) hurt readability] → This is checked in the manual task. `sceneryColumns` can drop to 1.

## Migration Plan

No data migration. Saved high scores and records are unaffected (`RULES_VERSION` stays 6). Rollback is a revert of the branch.

## Open Questions

- Whether SS-23's final targets keep 32 and 24 px or move to SS-21's 48 px butt. If they move, that's a target-size change for the engine and is handled in its own ticket, not here.
- Final per-kind frame rates. Starting values are in config and get tuned by eye once the art is in.
