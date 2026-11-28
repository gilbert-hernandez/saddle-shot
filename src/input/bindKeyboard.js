import Phaser from 'phaser';
import { CONTROLS } from '../config/controls.js';

/**
 * Feeds a scene's key events into a KeyboardInput and keeps game keys from scrolling the page. Focus
 * loss and a hidden page let go of every key. Listeners on the game are removed when the scene shuts
 * down; the scene's own keyboard listeners go with the scene.
 * @param {Phaser.Scene} scene
 * @param {import('./keyboard.js').default} input
 */
export function bindKeyboard(scene, input) {
  const { keyboard } = scene.input;
  keyboard.addCapture(CONTROLS.captured);
  // Phaser can hand one event over twice; a late copy must not press a released key.
  const seen = new WeakSet();
  /** @param {(event: KeyboardEvent) => void} handle */
  const once = (handle) => (/** @type {KeyboardEvent} */ event) => {
    if (seen.has(event)) return;
    seen.add(event);
    handle(event);
  };
  keyboard.on(
    'keydown',
    once((event) => input.press(event.code, event.repeat)),
  );
  keyboard.on(
    'keyup',
    once((event) => input.release(event.code)),
  );
  const away = () => input.releaseAll();
  const { BLUR, HIDDEN } = Phaser.Core.Events;
  scene.game.events.on(BLUR, away);
  scene.game.events.on(HIDDEN, away);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    scene.game.events.off(BLUR, away);
    scene.game.events.off(HIDDEN, away);
  });
}
