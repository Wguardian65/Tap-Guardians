import { COLORS, GAME } from '../config.js';
import { generateTextures } from '../systems/AssetFactory.js';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create() {
    this.cameras.main.setBackgroundColor(COLORS.obsidian);
    const { width, height } = this.scale;

    const title = this.add.text(width / 2, height * 0.38, GAME.name, {
      fontFamily: 'Georgia, "Times New Roman", serif',
      fontSize: '42px',
      color: '#f4eefc',
      stroke: '#8247d9',
      strokeThickness: 2,
    }).setOrigin(0.5);

    this.add.text(width / 2, height * 0.46, GAME.tagline, {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '14px',
      color: '#b9a8d4',
      align: 'center',
      wordWrap: { width: width * 0.8 },
    }).setOrigin(0.5);

    this.add.text(width / 2, height * 0.62, 'Forging the Shattered Realm…', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '13px',
      color: '#d4af37',
    }).setOrigin(0.5);

    this.tweens.add({
      targets: title,
      alpha: { from: 0.7, to: 1 },
      duration: 900,
      yoyo: true,
      repeat: -1,
    });

    generateTextures(this);

    this.time.delayedCall(700, () => {
      this.scene.start('BattleScene');
      this.scene.launch('UIScene');
    });
  }
}
