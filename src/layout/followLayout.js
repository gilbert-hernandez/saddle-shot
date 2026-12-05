import Phaser from 'phaser';
import { LAYOUT_EVENT, currentLayout } from './layout.js';

// SS-16: scenes build their objects once and position them in a `place(layout)` function, called
// now and again on every screen change while the scene runs. Nothing is rebuilt and no scene restarts,
// so timers, buttons and one-time work (the end screen's recording) are untouched by a rotation.

/**
 * @param {Phaser.Scene} scene
 * @param {(layout: import('./layout.js').Layout) => void} place
 */
export function followLayout(scene, place) {
  place(currentLayout());
  const onLayout = (/** @type {import('./layout.js').Layout} */ layout) => place(layout);
  scene.game.events.on(LAYOUT_EVENT, onLayout);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.game.events.off(LAYOUT_EVENT, onLayout));
}
