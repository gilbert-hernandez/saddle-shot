import Phaser from 'phaser';
import { COURSE, DEBUG, RULES, SUB, trailColumnRange } from '../config/index.js';
import { courseFor } from '../core/course.js';
import { arrowPosition, wobbleAmount } from '../core/bow.js';
import { INPUT, createState, step } from '../core/engine.js';
import { objectPosition, tileKey, touching } from '../core/obstacles.js';
import { targetCenter } from '../core/targets.js';
import { currentLayout } from '../layout/layout.js';
import { createFixedStep } from '../util/fixedStep.js';
import { dayFrom } from '../util/runFlow.js';
import { addSceneLabel } from './sceneLabel.js';

// Stub course on the engine: the ground and the day's built course (SS-4) scroll by the engine's
// distance, the placeholder rider steers, changes pace and jumps, and obstacles crash it (SS-5).
// Moving obstacles are drawn where the engine puts them. Q / E draw the bow (SS-6): a meter above the
// rider fills and shakes with wobble, arrows fly with a small arc and leave marks where they land.
// Arrows that land on a target leave a hit mark there and pop up their points; targets passed
// without a hit are dimmed (SS-7).
// The keyboard mapping and drawing here are temporary; SS-8 adds the real input layer, rendering and
// camera, SS-15 the real game over flow.

/** Most stuck-arrow marks kept on the ground; the oldest is reused. */
const MAX_MARKS = 48;
/** Most hit marks kept on targets; the oldest is reused. */
const MAX_HIT_MARKS = 64;
/** How long a hit's points float above the target, ms. */
const POPUP_MS = 600;
/** How far a popup rises while it fades, px. */
const POPUP_RISE = 16;
/** Missed targets are drawn at this alpha. */
const MISSED_ALPHA = 0.5;
/** Height of an arrow's drawn arc at mid-flight, px. */
const ARC_PX = 12;

/** Placeholder art for each course object kind. SS-8 replaces it. */
const ART = {
  hay: 'obstacle_hay',
  fence: 'obstacle_fence',
  barrel: 'obstacle_barrel',
  cart: 'obstacle_cart',
  mud: 'obstacle_mud',
  squire: 'char_squire_walk',
  chicken: 'char_chicken_run',
  pig: 'char_pig_run',
  rival: 'char_rival_gallop',
  arrowBundle: 'arrow_bundle',
  targetLarge: 'target_butt_large',
  targetSmall: 'target_butt_small',
  spectator: 'char_spectator_cheer',
  herald: 'char_herald_idle',
  banner: 'obstacle_banner',
};

/**
 * Temporary key mapping (Phaser key names) to input bits. SS-8 replaces it.
 * @type {[string, number][]}
 */
const KEYS = [
  ['A', INPUT.STEER_LEFT],
  ['LEFT', INPUT.STEER_LEFT],
  ['D', INPUT.STEER_RIGHT],
  ['RIGHT', INPUT.STEER_RIGHT],
  ['W', INPUT.SPUR],
  ['UP', INPUT.SPUR],
  ['S', INPUT.REIN],
  ['DOWN', INPUT.REIN],
  ['SPACE', INPUT.JUMP],
  ['Q', INPUT.DRAW_LEFT],
  ['E', INPUT.DRAW_RIGHT],
];

export default class CourseScene extends Phaser.Scene {
  constructor() {
    super('Course');
  }

  /** @param {{day?: number}} [data] */
  init(data) {
    this.day = dayFrom(data);
    this.pauseOpen = false;
    // A new seed per course until the tournament owns the run seed (SS-12).
    this.seed = Date.now() >>> 0;
    this.engine = createState(this.seed, this.day);
    this.course = courseFor(this.day, this.seed);
    this.ended = false;
    /** @type {{image: Phaser.GameObjects.Image, object: import('../core/courseCheck.js').Placed}[]} */
    this.objects = [];
    this.fixedStep = createFixedStep();
    /** Where landed arrows lie, course sub-px, oldest first. */
    this.marks = [];
    /** Where arrows hit targets, course sub-px, oldest first. */
    this.hitMarks = [];
    /** @type {{text: Phaser.GameObjects.Text, x: number, y: number, born: number}[]} floating points */
    this.popups = [];
    /** Scene time of the last dry draw, for the HUD's EMPTY flash. */
    this.dryDrawAt = -Infinity;
  }

  create() {
    const { course } = currentLayout();
    const { tile, width } = COURSE;
    const { first, last } = trailColumnRange();
    const height = this.scale.height;
    const x0 = course.playfield.x;

    this.grass = this.add.tileSprite(x0, 0, width, height, 'tile_grass', 0).setOrigin(0);
    this.trail = this.add
      .tileSprite(x0 + first * tile, 0, (last - first + 1) * tile, height, 'tile_trail', 0)
      .setOrigin(0);
    this.vergeLeft = this.add.tileSprite(x0 + (first - 1) * tile, 0, tile, height, 'tile_verge_left').setOrigin(0);
    this.vergeRight = this.add.tileSprite(x0 + (last + 1) * tile, 0, tile, height, 'tile_verge_right').setOrigin(0);
    this.grounds = [this.grass, this.trail, this.vergeLeft, this.vergeRight];

    const colX = (col) => x0 + col * tile + tile / 2;
    this.objects = this.course.objects.map((object) => ({
      image: this.add.image(colX(object.col), 0, ART[object.kind]).setVisible(false),
      object,
    }));

    if (!this.anims.exists('rider_gallop')) {
      this.anims.create({
        key: 'rider_gallop',
        frames: this.anims.generateFrameNumbers('rider_archer_gallop'),
        frameRate: 10,
        repeat: -1,
      });
    }
    if (!this.anims.exists('rider_crash')) {
      this.anims.create({
        key: 'rider_crash',
        frames: this.anims.generateFrameNumbers('rider_archer_crash'),
        frameRate: 12,
        repeat: 0,
      });
    }
    this.riderY = course.rider.y;
    // Marks lie on the ground under the rider, so they are made before it.
    this.markImages = Array.from({ length: MAX_MARKS }, () => this.add.image(0, 0, 'arrow_stuck').setVisible(false));
    this.hitMarkImages = Array.from({ length: MAX_HIT_MARKS }, () =>
      this.add.image(0, 0, 'target_hitmark').setVisible(false),
    );
    this.rider = this.add.sprite(colX(first + 1), this.riderY, 'rider_archer_gallop').play('rider_gallop');
    /** @type {Phaser.GameObjects.Sprite[]} */
    this.arrowSprites = [];
    this.drawFrame = this.add.image(0, 0, 'ui_draw_frame').setVisible(false);
    this.drawFill = this.add.image(0, 0, 'ui_draw_fill').setOrigin(0, 0.5).setVisible(false);

    const keyboard = this.input.keyboard;
    this.keys = KEYS.map(([name, bit]) => ({ key: keyboard.addKey(name), bit }));
    // Presses since the last tick, so a tap shorter than a tick still reaches the engine.
    this.tapped = 0;
    for (const { key, bit } of this.keys) key.on('down', () => (this.tapped |= bit));

    // Dev builds show the pace at the playfield's top-left, clear of the HUD panels (no HUD for it yet).
    const label = addSceneLabel(this);
    this.paceLabel = label
      ? this.add
          .text(x0 + 4, 4, '', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#ffffff',
            backgroundColor: '#000000',
          })
          .setDepth(label.depth)
      : null;
    this.draw();

    this.scene.launch('UI', { day: this.day });
    this.input.keyboard.on('keydown-ESC', () => this.openPause());
    if (DEBUG.enabled) {
      this.input.keyboard.on(`keydown-${DEBUG.keys.endCourse}`, () => this.endCourse());
      this.input.keyboard.on(`keydown-${DEBUG.keys.gameOver}`, () => this.gameOver());
    }
  }

  update(_time, delta) {
    const held = this.keys.reduce((bits, { key, bit }) => (key.isDown ? bits | bit : bits), 0);
    for (let ticks = this.fixedStep.advance(delta); ticks > 0; ticks -= 1) {
      const out = step(this.engine, held | this.tapped);
      this.engine = out.state;
      this.tapped = 0;
      for (const event of out.events) {
        if (event.type === 'arrowLanded') {
          this.marks.push({ x: event.x, y: event.y });
          if (this.marks.length > MAX_MARKS) this.marks.shift();
        } else if (event.type === 'targetHit') {
          // The hit replaces the stuck-arrow mark its landing just left.
          this.marks.pop();
          this.hitMarks.push({ x: event.x, y: event.y });
          if (this.hitMarks.length > MAX_HIT_MARKS) this.hitMarks.shift();
          this.addPopup(event);
        } else if (event.type === 'dryDraw') {
          this.dryDrawAt = this.time.now;
        }
      }
    }
    this.draw();
    // Out of horseshoes: once the crash has played, go to Game Over (temporary; SS-15).
    if (this.engine.over && this.engine.rider.crash === 0 && !this.ended) {
      this.ended = true;
      this.gameOver();
    }
  }

  /** Place everything from the engine state. */
  draw() {
    const { rider, world } = this.engine;
    const scrolled = world.distance / SUB;
    for (const ground of this.grounds) ground.tilePositionY = -scrolled;
    // Row r of the course reaches the rider once the distance is r tiles.
    const height = this.scale.height;
    const { tile } = COURSE;
    const x0 = currentLayout().course.playfield.x;
    const { picked, targetsMissed } = this.engine;
    for (const { image, object } of this.objects) {
      if (object.category === 'pickup' && picked.includes(tileKey(object))) {
        image.setVisible(false);
        continue;
      }
      if (object.category === 'target') {
        image.setAlpha(targetsMissed.includes(tileKey(object)) ? MISSED_ALPHA : 1);
      }
      const at = objectPosition(object, world.distance);
      // Centered on its rows, or on the art if that is taller (the rival).
      const middle = Math.max(object.rows * tile, image.height) / 2;
      image.x = x0 + at.x / SUB;
      image.y = this.riderY - (at.y / SUB + middle - scrolled);
      image.setVisible(image.y > -image.height && image.y < height + image.height);
    }
    const lift = rider.height / SUB;
    this.rider.x = x0 + rider.x / SUB;
    this.rider.y = this.riderY - lift;
    this.rider.setScale(1 + lift / (4 * RULES.jump.peakHeight));
    const crashing = rider.crash > 0;
    const { bow } = this.engine;
    const { fullDrawTicks } = RULES.bow;
    if (!crashing && bow.side !== 0) {
      // Drawing: the draw strip's frame follows the draw strength (last frame = full draw).
      this.rider.anims.stop();
      const frame = Math.min(2, Math.floor((bow.draw * 3) / (fullDrawTicks + 1)));
      this.rider.setTexture(bow.side < 0 ? 'rider_archer_draw_left' : 'rider_archer_draw_right', frame);
    } else {
      const anim = crashing ? 'rider_crash' : 'rider_gallop';
      if (this.rider.anims.currentAnim?.key !== anim || !this.rider.anims.isPlaying) this.rider.play(anim);
    }
    this.drawMeter(bow, x0 + rider.x / SUB, this.rider.y - 36);
    this.drawArrows(x0, scrolled);
    this.drawPopups(x0, scrolled);
    // Blink while invulnerable: shown on even 4-tick blocks.
    this.rider.setVisible(rider.safe === 0 || ((rider.safe >> 2) & 1) === 0);
    if (this.paceLabel) {
      const muddy =
        rider.air === 0 && touching(this.course.objects, rider.x, world.distance).some((o) => o.kind === 'mud');
      this.paceLabel.setText(`${rider.pace.toUpperCase()}${muddy ? ' MUD' : ''}`);
    }
  }

  /**
   * The draw meter above the rider: filled by draw strength, shaking by the wobble.
   * @param {import('../core/bow.js').Bow} bow
   * @param {number} x
   * @param {number} y
   */
  drawMeter(bow, x, y) {
    const drawing = bow.side !== 0 && this.engine.rider.crash === 0;
    this.drawFrame.setVisible(drawing);
    this.drawFill.setVisible(drawing);
    if (!drawing) return;
    const amp = wobbleAmount(bow.draw);
    const shake = amp > 0 ? Phaser.Math.Between(-amp, amp) / 4 : 0;
    const width = this.drawFill.width;
    const fill = Math.min(bow.draw, RULES.bow.fullDrawTicks) / RULES.bow.fullDrawTicks;
    this.drawFrame.setPosition(x + shake, y);
    this.drawFill.setPosition(x + shake - width / 2, y).setCrop(0, 0, Math.round(width * fill), this.drawFill.height);
  }

  /**
   * Arrows in flight (with a drawn arc) and the marks of those that landed.
   * @param {number} x0 playfield left edge
   * @param {number} scrolled distance in px
   */
  drawArrows(x0, scrolled) {
    const height = this.scale.height;
    const toScreenY = (y) => this.riderY - (y / SUB - scrolled);
    const { arrows } = this.engine;
    while (this.arrowSprites.length < arrows.length) this.arrowSprites.push(this.add.sprite(0, 0, 'arrow_flight'));
    this.arrowSprites.forEach((sprite, i) => {
      const arrow = arrows[i];
      sprite.setVisible(Boolean(arrow));
      if (!arrow) return;
      const at = arrowPosition(arrow);
      const t = arrow.age / arrow.flight;
      sprite.setPosition(x0 + at.x / SUB, toScreenY(at.y) - 4 * ARC_PX * t * (1 - t));
      sprite.setAngle(arrow.side * 90);
    });
    /** @param {Phaser.GameObjects.Image[]} images @param {{x: number, y: number}[]} marks */
    const place = (images, marks) =>
      images.forEach((image, i) => {
        const mark = marks[i];
        const y = mark ? toScreenY(mark.y) : -100;
        image.setVisible(Boolean(mark) && y > -8 && y < height + 8);
        if (mark) image.setPosition(x0 + mark.x / SUB, y);
      });
    place(this.markImages, this.marks);
    place(this.hitMarkImages, this.hitMarks);
  }

  /**
   * Float a hit's points (and DEAD CENTER) above its target.
   * @param {Extract<import('../core/engine.js').Event, {type: 'targetHit'}>} hit
   */
  addPopup(hit) {
    const target = this.course.objects.find((o) => o.category === 'target' && tileKey(o) === hit.key);
    if (!target) return;
    const center = targetCenter(target);
    const label = hit.deadCenter ? `+${hit.points}\nDEAD CENTER` : `+${hit.points}`;
    const text = this.add
      .text(0, 0, label, {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: hit.deadCenter ? '#fde047' : '#ffffff',
        stroke: '#000000',
        strokeThickness: 3,
        align: 'center',
      })
      .setOrigin(0.5, 1);
    this.popups.push({ text, x: center.x, y: center.y + (COURSE.tile / 2) * SUB, born: this.time.now });
  }

  /**
   * Move popups with the ground, rising and fading; remove them when done.
   * @param {number} x0 playfield left edge
   * @param {number} scrolled distance in px
   */
  drawPopups(x0, scrolled) {
    const now = this.time.now;
    this.popups = this.popups.filter((popup) => {
      const t = (now - popup.born) / POPUP_MS;
      if (t >= 1) {
        popup.text.destroy();
        return false;
      }
      popup.text.setPosition(x0 + popup.x / SUB, this.riderY - (popup.y / SUB - scrolled) - POPUP_RISE * t);
      popup.text.setAlpha(1 - t * t);
      return true;
    });
  }

  openPause() {
    if (this.pauseOpen) return;
    this.pauseOpen = true;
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

  endCourse() {
    this.leave('BonusRange', { day: this.day });
  }

  gameOver() {
    this.leave('GameOver', { won: false });
  }
}
