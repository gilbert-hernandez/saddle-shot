import { RULES, SUB, VIEW } from '../config/index.js';

/** Animation key per strip, made once per game. */
const STRIPS = [
  ...RULES.paces.map((pace) => ({
    key: `rider_${pace}`,
    texture: `rider_archer_${pace}`,
    frameRate: VIEW.rider.frameRate[pace],
    repeat: -1,
  })),
  { key: 'rider_jump', texture: 'rider_archer_jump', frameRate: VIEW.rider.jumpFrameRate, repeat: 0 },
  { key: 'rider_crash', texture: 'rider_archer_crash', frameRate: VIEW.rider.crashFrameRate, repeat: 0 },
  ...['left', 'right'].map((side) => ({
    key: `rider_shoot_${side}`,
    texture: `rider_archer_shoot_${side}`,
    frameRate: Math.round((2 * 1000) / VIEW.rider.shootMs),
    repeat: 0,
  })),
  { key: 'fx_volley', texture: 'fx_volley', frameRate: VIEW.volley.frameRate, repeat: 0 },
];

// The archer on horseback, drawn from the engine's rider and bow. What shows, first match wins:
// crash, draw (frame from draw strength), shoot (just after a release), jump, the pace's strip.
// Once the run is finished the strip stops on its current frame. A called Royal Volley plays its
// flourish once over the rider (SS-10). A shadow stays on the ground under the rider, at its normal
// size during a jump, and blinks with it (SS-17).
export default class RiderView {
  /**
   * @param {Phaser.Scene} scene
   * @param {import('./types.js').ViewContext} ctx
   */
  constructor(scene, { x0 }) {
    this.x0 = x0;
    for (const { key, texture, frameRate, repeat } of STRIPS) {
      if (!scene.anims.exists(key))
        scene.anims.create({ key, frames: scene.anims.generateFrameNumbers(texture), frameRate, repeat });
    }
    this.shadow = scene.add.image(0, 0, 'rider_archer_shadow').setDepth(VIEW.depth.shadow);
    this.sprite = scene.add.sprite(0, 0, 'rider_archer_trot').setDepth(VIEW.depth.rider);
    this.flourish = scene.add.sprite(0, 0, 'fx_volley').setDepth(VIEW.depth.flourish).setVisible(false);
    this.flourish.on('animationcomplete', () => this.flourish.setVisible(false));
    /** What is showing: an animation key, or 'draw'. */
    this.mode = '';
    this.shootUntil = -Infinity;
    this.shootSide = 'right';
  }

  /**
   * @param {import('../core/engine.js').Event} event
   * @param {number} now
   */
  onEvent(event, now) {
    if (event.type === 'fired') {
      this.shootUntil = now + VIEW.rider.shootMs;
      this.shootSide = event.side;
    } else if (event.type === 'crashed') {
      this.shootUntil = -Infinity;
    } else if (event.type === 'volleyReady') {
      this.flourish.setVisible(true).play('fx_volley');
    }
  }

  /**
   * @param {import('../core/engine.js').State} state
   * @param {import('./types.js').Frame} frame
   */
  update({ rider, bow, finished }, { now, scrolled }) {
    const lift = rider.height / SUB;
    this.sprite.setPosition(this.x0 + rider.x / SUB, -scrolled - lift);
    this.sprite.setScale(1 + lift * VIEW.rider.jumpScale);
    const { x: dx, y: dy } = VIEW.rider.shadowOffset;
    this.shadow.setPosition(this.x0 + rider.x / SUB + dx, -scrolled + dy);
    this.flourish.setPosition(this.sprite.x, this.sprite.y);

    if (rider.crash > 0) this.show('rider_crash');
    else if (bow.side !== 0) {
      this.mode = 'draw';
      this.sprite.anims.stop();
      // The draw strip's frame follows the draw strength (last frame = full draw).
      const frame = Math.min(2, Math.floor((bow.draw * 3) / (RULES.bow.fullDrawTicks + 1)));
      this.sprite.setTexture(bow.side < 0 ? 'rider_archer_draw_left' : 'rider_archer_draw_right', frame);
    } else if (now < this.shootUntil) this.show(`rider_shoot_${this.shootSide}`);
    else if (rider.air > 0) this.show('rider_jump');
    else this.show(`rider_${rider.pace}`);
    // Past the finish line nothing moves, so neither does the horse.
    if (finished && this.sprite.anims.isPlaying) this.sprite.anims.pause();

    // Blink while invulnerable: shown on even 4-tick blocks.
    this.sprite.setVisible(rider.safe === 0 || ((rider.safe >> 2) & 1) === 0);
    this.shadow.setVisible(this.sprite.visible);
  }

  /** Starts an animation when what shows changes. */
  show(key) {
    if (this.mode === key) return;
    this.mode = key;
    this.sprite.play(key);
  }
}
