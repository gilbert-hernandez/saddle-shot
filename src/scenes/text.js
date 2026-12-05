import { FLOW } from '../config/index.js';

/**
 * Add centered text at a layout position ({x, y, size}).
 * @param {Phaser.Scene} scene
 * @param {{x: number, y: number, size?: number}} at
 * @param {string} text
 * @param {Phaser.Types.GameObjects.Text.TextStyle} [style]
 */
export function addText(scene, at, text, style = {}) {
  return scene.add
    .text(at.x, at.y, text, {
      fontFamily: FLOW.fontFamily,
      fontSize: `${at.size ?? 18}px`,
      color: FLOW.textColor,
      ...style,
    })
    .setOrigin(0.5);
}

/** True when `key` is drawn by a placeholder (art not delivered yet). */
export function isPlaceholder(scene, key) {
  return (scene.registry.get('placeholders') ?? []).includes(key);
}

/**
 * @typedef {object} TextColors
 * @property {string} text
 * @property {string} muted
 * @property {string} accent
 * @property {Phaser.Types.GameObjects.Text.TextStyle} heading a panel heading's style: on the art's ribbon,
 *   cream with an ink outline
 */

/**
 * The text colors for text drawn on the art `key`: ink on david's parchment once it is delivered,
 * the light colors on a placeholder's dark panel.
 * @param {Phaser.Scene} scene
 * @param {string} key
 * @returns {TextColors}
 */
export function colorsOn(scene, key) {
  if (!isPlaceholder(scene, key)) {
    const heading = { color: FLOW.ribbonColor, stroke: FLOW.outline.color, strokeThickness: FLOW.outline.thickness };
    return { ...FLOW.ink, heading };
  }
  const light = { text: FLOW.textColor, muted: FLOW.mutedColor, accent: FLOW.accentColor };
  return { ...light, heading: { color: FLOW.accentColor } };
}

/**
 * Move text to a layout position ({x, y, size, wrap}): its center, font size and wrap width (none
 * when the position has no `wrap`). Wrapped lines are centered. Returns the text.
 * @param {Phaser.GameObjects.Text} text
 * @param {{x: number, y: number, size?: number, wrap?: number}} at
 */
export function placeText(text, at) {
  text.setPosition(at.x, at.y).setFontSize(at.size ?? 18);
  text.setWordWrapWidth(at.wrap ?? null).setAlign('center');
  return text;
}
