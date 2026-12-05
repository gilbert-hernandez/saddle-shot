# Proposal

## Why

Vikunja: **SS-17** (Integrate david's art, replace placeholders). Target version: **0.2.0** (minor bump, as the ticket sets). The game runs entirely on generated placeholders. The art pipeline was built so that dropping correctly named PNGs into `src/assets/img/` swaps them in with no code changes. That covers still images, but a few things stand between the delivered art and a finished-looking demo:

- **Strips that never animate.** `ObjectsView` draws every course object as a still `image`, so the squire's walk, chicken and pig runs, rival gallop, spectator cheer, herald idle, cart wheels and swinging target show only frame 0. Characters crossing right-to-left aren't flipped, though ASSETS.md tells david they will be.
- **Art the game never draws.** `fx_hit`, `fx_bullseye`, `fx_splash`, `tile_lists`, `tile_village` and `tile_castle` are in the manifest and ASSETS.md, but no code uses them. Tile variants are ignored: the ground uses frame 0 of `tile_trail` and `tile_grass` everywhere, so the "4 seamless variants" david draws would never show.
- **No check on delivered files.** A file with the right name but the wrong size or frame count loads silently and slices into wrong frames. Nothing reports which tickets are still missing files, and nothing stops a release that still uses placeholders.
- **SS-21 is in.** The style guide sets a 128 | 96 | 128 px verge | trail | verge layout with three verge settings (lists, castle, village), and a separate rider shadow. The ground view and the manifest don't support either yet.

Status on 2026-12-04: SS-21 (style guide) is delivered. **SS-22 to SS-28 have no files yet.** This change builds everything the art needs now, tested with placeholders. The PNGs are copied in as each Art ticket arrives. The change is archived and 0.2.0 released only when all of them are in and the manifest has no placeholders left.

## What Changes

- **Animated course objects.** Every multi-frame object strip plays as a loop at a configured frame rate: squire, chicken, pig, rival (also under a carried target), spectator and herald. A cart's wheels turn only while it moves. A swinging target's frame follows its swing position from the engine, so the art matches where it's scored. Objects that cross the trail right-to-left are mirrored. Strips pause when the run finishes, as the rider's does.
- **Impact FX.** A straw puff (`fx_hit`) on every target hit, a dead-center flash (`fx_bullseye`) instead of a puff on a dead-center hit, and a mud splash (`fx_splash`) when the rider enters mud. They play once at the impact spot and scroll with the course. They come from engine events, so a replay shows the same FX.
- **Ground from the style guide.**
  - Each day has a **scenery** (lists, castle or village). The outer verge columns use that scenery's tile strip, with grass between it and the verge edge tiles. The default: Days 1–2 lists, Days 3–4 village, Days 5–7 castle.
  - Tile variants are picked per tile by a hash of its column and world row, so the same spot always shows the same variant and the pattern doesn't repeat every tile.
  - Scenery is view-only: it changes no course, fingerprint, score or `RULES_VERSION`.
- **Rider shadow.** A new `ss_rider_archer_shadow.png` (32×48, 1 frame, SS-22) is drawn under the rider. It stays on the ground during a jump while the rider lifts and grows, so the height of a jump reads at 1×.
- **Art check.** `npm run art` reads `src/assets/img/` and reports, by Art ticket, which files are delivered, which are missing, and every problem: an unknown or misspelled file name, a size that isn't frame size × frame count, or a file that isn't a PNG. A unit test fails on any delivered file whose size doesn't match the manifest. `npm run release:check` fails while a manifest key still uses a placeholder.
- **Art delivered.** Each Art ticket's PNGs (SS-22 to SS-28) are copied into `src/assets/img/` under the ASSETS.md names. They're checked with `npm run art`, at 1× in both orientations, and on a real phone in both orientations. Where the art and the spec differ (a frame count, a size, the 48 px butt from SS-21), the manifest and ASSETS.md change together, and the Art ticket is updated to match.
- **License.** ART-LICENSE.md lists the delivered files and their Art tickets under the existing all-rights-reserved notice.

## Non-goals

- Drawing any art. david delivers it in SS-22 to SS-28; this change wires and checks it.
- Juice from SS-18: screen shake, hit-stop, hoof dust at a gallop (`fx_dust`), crowd cheer FX, arrow trails, and the `target_break` effect. Balancing.
- Choosing the HUD font (SS-27). Restyling HUD layouts beyond swapping in panel art.
- Sound and music (SS-19). Deploying (SS-20).
- Changing rules, scoring, the engine, course building, run records or `RULES_VERSION` (stays 6).
- Changing course segments or the 3-tile trail. The scenery fills the existing verges.
- Texture atlases, compression or lazy loading. Every PNG still loads up front.

## Capabilities

### New Capabilities
(none)

### Modified Capabilities
- `assets`: delivered files are checked against the manifest (`npm run art`, a size test); the rider shadow is added; a release with placeholders is refused; ART-LICENSE.md lists the delivered art.
- `course-view`: object strips animate and mirror; impact FX play from events; the ground uses per-day scenery and tile variants; the rider has a ground shadow.
- `course-builder`: each day table entry names a view-only scenery.
- `versioning`: the release check fails while any placeholder is in use.

## Impact

- Assets: `src/assets/manifest.js` (rider shadow; sizes or frame counts changed to match delivered art), a new pure `src/assets/artCheck.js` (PNG header reading and the size and name checks, no Phaser), `scripts/art.js`, ASSETS.md, ART-LICENSE.md, PNGs under `src/assets/img/`.
- Views: `src/view/ObjectsView.js` (sprites instead of images, animations, flips, swing frame), a new `src/view/FxView.js`, `src/view/GroundView.js` (scenery columns, per-tile variants), `src/view/RiderView.js` (shadow). `src/config/view.js` gets the frame rates, the FX and the shadow offset.
- Courses: `src/courses/days.js` (a `scenery` field), day table tests.
- Release: `scripts/release-check.js` / `releaseState.js` (placeholder gate).
- Tests: `tests/artCheck.test.js` (new), `tests/manifest.test.js`, `tests/release.test.js`, day table tests; e2e: object animations, flips, FX and scenery in `e2e/course-view.spec.js` and `e2e/special-targets.spec.js`; the production spec checks for no placeholders once all art is in.
- Docs: README (`npm run art`), `package.json` 0.2.0, CHANGELOG. No new dependencies.
