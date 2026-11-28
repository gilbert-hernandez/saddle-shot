import Phaser from 'phaser';
import { DISPLAY } from './config/index.js';
import BootScene from './scenes/BootScene.js';
import PreloadScene from './scenes/PreloadScene.js';
import TitleScene from './scenes/TitleScene.js';
import CourseIntroScene from './scenes/CourseIntroScene.js';
import CourseScene from './scenes/CourseScene.js';
import UIScene from './scenes/UIScene.js';
import BonusRangeScene from './scenes/BonusRangeScene.js';
import TallyScene from './scenes/TallyScene.js';
import PauseScene from './scenes/PauseScene.js';
import GameOverScene from './scenes/GameOverScene.js';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: DISPLAY.width,
  height: DISPLAY.height,
  backgroundColor: DISPLAY.backgroundColor,
  pixelArt: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  // No physics: movement, collisions and arrows are a pure engine (SS-3 to SS-7).
  scene: [
    BootScene,
    PreloadScene,
    TitleScene,
    CourseIntroScene,
    CourseScene,
    UIScene,
    BonusRangeScene,
    TallyScene,
    PauseScene,
    GameOverScene,
  ],
});

if (import.meta.env.DEV) {
  window.__GAME__ = game; // read by browser tests
}
