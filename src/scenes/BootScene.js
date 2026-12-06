import Phaser from 'phaser';
import { installPlayer } from '../audio/player.js';
import { trackPresence } from '../input/presence.js';
import { trackTouchDevice } from '../input/touchDevice.js';
import { trackReducedMotion } from '../view/motion.js';
import { watchScreen } from '../layout/screenWatcher.js';

// First scene: nothing to load yet, just hand off to Preload.
// (Scaling is configured in main.js from src/config.) It starts following whether the player is at
// the game (SS-15), so a ride that starts while they are away opens paused. SS-16: it starts following
// the window's shape (landscape or portrait) and whether the device has touch. SS-19: it sets up the
// sound player, which waits for the first input and listens for M on every screen.
export default class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create() {
    trackPresence(this.game.events, Phaser.Core.Events);
    trackTouchDevice();
    trackReducedMotion();
    installPlayer(this.game);
    const parent = this.game.scale.parent;
    if (parent instanceof HTMLElement) watchScreen(this.game, parent);
    this.scene.start('Preload');
  }
}
