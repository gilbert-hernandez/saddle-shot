import Phaser from 'phaser';
import { trackPresence } from '../input/presence.js';

// First scene: nothing to load yet, just hand off to Preload.
// (Scaling is configured in main.js from src/config.) It starts following whether the player is at
// the game (SS-15), so a ride that starts while they are away opens paused.
export default class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create() {
    trackPresence(this.game.events, Phaser.Core.Events);
    this.scene.start('Preload');
  }
}
