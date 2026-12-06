import Phaser from 'phaser';
import { SOUND_CHANGED, sound } from '../audio/player.js';
import { FLOW } from '../config/index.js';
import Button from './Button.js';

// The SOUND toggle (SS-19) on the title screen and the pause menu: SOUND: ON / SOUND: OFF. Pressing it
// mutes or unmutes (saved in the browser), and it relabels whenever sound changes, M included. It plays
// the confirm sound after unmuting; muting is silent.

/** The label for the current mute state. */
export function soundLabel() {
  return sound().muted() ? FLOW.sound.off : FLOW.sound.on;
}

/**
 * Add a SOUND button to `scene` (placed by the caller).
 * @param {Phaser.Scene} scene
 */
export function addSoundButton(scene) {
  const button = new Button(
    scene,
    0,
    0,
    soundLabel(),
    () => {
      const player = sound();
      player.setMuted();
      if (!player.muted()) player.play('uiSelect');
    },
    { click: null },
  );
  const relabel = () => button.label.setText(soundLabel());
  scene.game.events.on(SOUND_CHANGED, relabel);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.game.events.off(SOUND_CHANGED, relabel));
  return button;
}
