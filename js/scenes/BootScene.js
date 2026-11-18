import { COLORS, GAME } from '../config.js';
import { preloadAssets, generateFallbackTextures } from '../systems/AssetFactory.js';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  preload() {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor(COLORS.obsidian);

    const barBg = this.add.rectangle(width / 2, height * 0.72, 220, 14, 0x2a1540, 1);
    const bar = this.add.rectangle(width / 2 - 108, height * 0.72, 4, 10, COLORS.aether, 1).setOrigin(0, 0.5);

    this.add.text(width / 2, height * 0.36, GAME.name, {
      fontFamily: 'Georgia, "Times New Roman", serif',
      fontSize: '40px',
      color: '#f4eefc',
      stroke: '#8247d9',
      strokeThickness: 3,
    }).setOrigin(0.5);

    this.add.text(width / 2, height * 0.44, GAME.tagline, {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '13px',
      color: '#cbb6ef',
      align: 'center',
      wordWrap: { width: width * 0.82 },
    }).setOrigin(0.5);

    this.add.text(width / 2, height * 0.58, 'Awakening the Void…', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '12px',
      color: '#e040fb',
    }).setOrigin(0.5);

    this.add.text(width / 2, height * 0.84, `v${GAME.version} · New realm every 100 stages`, {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '11px',
      color: '#8a7aa3',
    }).setOrigin(0.5);

    this.load.on('progress', (v) => {
      bar.width = Math.max(4, 216 * v);
    });

    preloadAssets(this);
  }

  create() {
    generateFallbackTextures(this);
    if (this.textures.exists('ui-coin') && !this.textures.exists('gold-coin')) {
      // Tiny procedural alias so older particle keys still resolve
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      g.fillStyle(0xd4af37, 1);
      g.fillCircle(16, 16, 14);
      g.fillStyle(0xe040fb, 1);
      g.fillCircle(16, 16, 6);
      g.generateTexture('gold-coin', 32, 32);
      g.destroy();
    }

    this.time.delayedCall(200, () => {
      this.scene.start('BattleScene');
      this.scene.launch('UIScene');
    });
  }
}
