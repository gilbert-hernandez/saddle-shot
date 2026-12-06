import Phaser from 'phaser';
import { sound } from '../audio/player.js';
import { DEBUG, FLOW, RULES_VERSION } from '../config/index.js';
import { followLayout } from '../layout/followLayout.js';
import { createTournament } from '../core/tournament.js';
import { showBest } from '../score/scores.js';
import Button from '../ui/Button.js';
import { addSoundButton } from '../ui/SoundButton.js';
import { versionLabel } from '../util/version.js';
import { addSceneLabel } from './sceneLabel.js';
import { runSeed } from './runSeed.js';
import { addText, isPlaceholder, placeText } from './text.js';

// SS-16: everything is placed by `place`, for landscape or portrait, again on every screen change.
export default class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create() {
    const at = { x: 0, y: 0 };
    // Over david's title art (SS-17) the text gets an ink outline, and the hints turn white, so they
    // read over grass and dirt.
    const art = !isPlaceholder(this, 'ui_title_bg');
    const outline = art ? { stroke: FLOW.outline.color, strokeThickness: FLOW.outline.thickness } : {};
    const muted = { color: art ? FLOW.textColor : FLOW.mutedColor, ...outline };

    this.background = this.add.image(0, 0, 'ui_title_bg').setOrigin(0);
    this.logoText = addText(this, at, 'SADDLE SHOT', { color: FLOW.accentColor });
    this.logoImage = this.add.image(0, 0, 'ui_logo');
    this.startButton = new Button(this, 0, 0, 'START', () => this.start());
    this.soundButton = addSoundButton(this);
    // The best in this rules version's score mode (SS-14), when one can be read.
    const best = showBest(RULES_VERSION);
    this.bestText =
      best === null ? null : addText(this, at, `${FLOW.best} ${best}`, { color: FLOW.accentColor, ...outline });
    this.hintText = addText(this, at, FLOW.hint, muted);
    this.debugText = DEBUG.enabled ? addText(this, at, `dev: ${DEBUG.hint}`, muted) : null;
    this.versionText = this.add
      .text(0, 0, versionLabel(__APP_VERSION__, __APP_COMMIT__, import.meta.env.DEV), {
        fontFamily: FLOW.fontFamily,
        ...muted,
      })
      .setOrigin(0, 1);
    followLayout(this, (layout) => this.place(layout));
    addSceneLabel(this);
    const confirm = () => {
      sound().play('uiSelect');
      this.start();
    };
    this.input.keyboard.on('keydown-ENTER', confirm);
    this.input.keyboard.on('keydown-SPACE', confirm);
  }

  /** @param {import('../layout/layout.js').Layout} layout */
  place({ title, screen }) {
    const portrait = screen.orientation === 'portrait';
    const background = portrait ? 'ui_title_bg_portrait' : 'ui_title_bg';
    this.background.setTexture(background).setVisible(!isPlaceholder(this, background));
    const logo = title.logo.small ? 'ui_logo_small' : 'ui_logo';
    const art = !isPlaceholder(this, logo);
    this.logoImage.setTexture(logo).setPosition(title.logo.x, title.logo.y).setVisible(art);
    placeText(this.logoText, title.logo).setVisible(!art);
    this.startButton.setPosition(title.start.x, title.start.y);
    this.soundButton.setPosition(title.sound.x, title.sound.y);
    if (this.bestText) placeText(this.bestText, title.best);
    placeText(this.hintText, title.hint);
    if (this.debugText) placeText(this.debugText, title.debugHint);
    this.versionText.setPosition(title.version.x, title.version.y).setFontSize(title.version.size);
  }

  start() {
    // A new tournament (SS-12): Day 1 on a new run seed.
    this.scene.start('CourseIntro', { tournament: createTournament(runSeed()) });
  }
}
