import Phaser from 'phaser';
import { MANIFEST } from '../assets/manifest.js';
import { AVAILABLE_FILES } from '../assets/available.js';
import { createPlaceholder } from '../assets/placeholders.js';
import { forcedPlaceholders } from '../assets/forcedPlaceholders.js';
import { AVAILABLE_SOUNDS } from '../audio/available.js';
import { DEBUG, SOUND } from '../config/index.js';
import { currentLayout } from '../layout/layout.js';
import { addSceneLabel } from './sceneLabel.js';
import { addText } from './text.js';

// Loads every manifest entry whose PNG exists and generates placeholders for the rest. In dev builds
// `?placeholders=key1,key2` keeps those keys as placeholders even when their PNG exists (SS-17).
// It also loads every sound in the sound list (SS-19); a missing WAV is skipped, and the player
// ignores its key.
export default class PreloadScene extends Phaser.Scene {
  constructor() {
    super('Preload');
  }

  preload() {
    addSceneLabel(this);
    this.createProgressBar();
    const forced = forcedPlaceholders(window.location.search, DEBUG.enabled, new Set(MANIFEST.map((e) => e.key)));
    for (const entry of MANIFEST) {
      const url = AVAILABLE_FILES[entry.file];
      if (!url || forced.has(entry.key)) continue;
      const { frameWidth, frameHeight } = entry;
      if (entry.type === 'spritesheet') this.load.spritesheet(entry.key, url, { frameWidth, frameHeight });
      else this.load.image(entry.key, url);
    }
    for (const [key, sound] of Object.entries(SOUND.sounds)) {
      const url = AVAILABLE_SOUNDS[sound.file];
      if (url) this.load.audio(key, url);
    }
  }

  createProgressBar() {
    // Loading is too short to follow a rotation; it is placed once for the screen in use.
    const { bar, text } = currentLayout().preload;
    const [x, y] = [bar.x - bar.width / 2, bar.y];
    addText(this, text, 'Loading...');
    this.add
      .graphics()
      .lineStyle(2, 0xffffff, 1)
      .strokeRect(x - 2, y - 2, bar.width + 4, bar.height + 4);
    const fill = this.add.graphics();
    this.load.on('progress', (p) => {
      fill
        .clear()
        .fillStyle(0xf59e0b, 1)
        .fillRect(x, y, bar.width * p, bar.height);
    });
  }

  create() {
    const missing = MANIFEST.filter((entry) => !this.textures.exists(entry.key));
    for (const entry of missing) createPlaceholder(this, entry);
    const keys = missing.map((entry) => entry.key);
    // Scenes check this to style placeholders.
    this.registry.set('placeholders', keys);
    // How many are in use, on the page itself (SS-17): the production build has no game hook, so its
    // browser test reads this to prove every piece of art loaded.
    document.documentElement.dataset.placeholders = String(keys.length);
    if (import.meta.env.DEV && keys.length > 0) {
      console.warn(`[assets] ${keys.length} placeholder(s) in use (art not delivered yet): ${keys.join(', ')}`);
    }
    this.scene.start('Title');
  }
}
