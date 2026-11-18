import { COLORS, GAME, LAYOUT } from '../config.js';
import { formatNumber } from '../core/NumberFormatter.js';
import { regionForStage } from '../data/regions.js';

export class UIScene extends Phaser.Scene {
  constructor() {
    super('UIScene');
  }

  create() {
    const { width, height } = this.scale;
    this.gameState = this.registry.get('gameState');

    // Top bar
    this.add.rectangle(width / 2, LAYOUT.topBarH / 2, width, LAYOUT.topBarH, COLORS.panel, 0.94).setDepth(100);
    this.add.rectangle(width / 2, LAYOUT.topBarH, width, 2, COLORS.gold, 0.45).setDepth(101);

    this.titleText = this.add.text(16, 12, GAME.name, {
      fontFamily: 'Georgia, serif',
      fontSize: '16px',
      color: '#f4eefc',
    }).setDepth(102);

    this.nameText = this.add.text(16, 34, this.gameState.data.playerName, {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '12px',
      color: '#b9a8d4',
    }).setDepth(102);

    this.goldIcon = this.add.image(width - 92, 32, 'gold-coin').setScale(0.7).setDepth(102);
    this.goldText = this.add.text(width - 78, 32, '0', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '18px',
      color: '#d4af37',
      fontStyle: 'bold',
    }).setOrigin(0, 0.5).setDepth(102);

    // Stage strip
    const stageY = LAYOUT.topBarH + LAYOUT.stageBarH / 2;
    this.add.rectangle(width / 2, stageY, width, LAYOUT.stageBarH, 0x241833, 0.9).setDepth(100);
    this.regionText = this.add.text(width / 2, stageY - 8, '', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '12px',
      color: '#cbb6ef',
    }).setOrigin(0.5).setDepth(102);
    this.stageText = this.add.text(width / 2, stageY + 10, '', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '13px',
      color: '#f4eefc',
    }).setOrigin(0.5).setDepth(102);

    // Bottom nav
    const navY = height - LAYOUT.bottomNavH / 2;
    this.add.rectangle(width / 2, navY, width, LAYOUT.bottomNavH, COLORS.panel, 0.96).setDepth(100);
    this.add.rectangle(width / 2, height - LAYOUT.bottomNavH, width, 2, COLORS.panelBorder, 0.7).setDepth(101);

    const tabs = [
      { id: 'battle', label: 'Battle', unlocked: true },
      { id: 'heroes', label: 'Heroes', unlocked: false },
      { id: 'relics', label: 'Relics', unlocked: false },
      { id: 'skills', label: 'Skills', unlocked: false },
      { id: 'shop', label: 'Shop', unlocked: false },
    ];

    this.tabButtons = tabs.map((tab, i) => {
      const x = (width / tabs.length) * (i + 0.5);
      const label = this.add.text(x, navY, tab.label, {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '12px',
        color: tab.unlocked ? '#f4eefc' : '#6d5f82',
      }).setOrigin(0.5).setDepth(102);

      if (tab.unlocked) {
        this.add.rectangle(x, navY + 18, 36, 3, COLORS.aether, 1).setDepth(102);
      } else {
        label.setInteractive({ useHandCursor: true });
        label.on('pointerdown', () => this.showLocked(tab.label));
      }
      return label;
    });

    // Toast
    this.toast = this.add.text(width / 2, height * 0.58, '', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '18px',
      color: '#d4af37',
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(0.5).setDepth(200).setAlpha(0);

    this.hint = this.add.text(width / 2, this.combatHintY(), 'Tap the battlefield to strike', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '13px',
      color: '#b9a8d4',
    }).setOrigin(0.5).setDepth(90);

    this.time.delayedCall(3500, () => {
      this.tweens.add({ targets: this.hint, alpha: 0, duration: 600 });
    });

    this.refresh();
    this.gameState.onChange(() => this.refresh());

    this.registry.events.on('setdata', (parent, key, value) => {
      if (key === 'toast' && value) this.flashToast(value);
      if (key === 'battleHud') this.refresh();
    });
    this.registry.events.on('changedata', (parent, key, value) => {
      if (key === 'toast' && value) this.flashToast(value);
      if (key === 'battleHud') this.refresh();
    });
  }

  combatHintY() {
    return LAYOUT.combatTop + 86;
  }

  refresh() {
    const d = this.gameState.data;
    const region = regionForStage(d.stage);
    this.goldText.setText(formatNumber(d.gold));
    this.nameText.setText(d.playerName);
    this.regionText.setText(region.name);
    this.stageText.setText(`Stage ${d.stage}  ·  ${d.monstersDefeatedOnStage} fallen`);
  }

  flashToast(msg) {
    this.toast.setText(msg);
    this.toast.setAlpha(1);
    this.tweens.killTweensOf(this.toast);
    this.tweens.add({
      targets: this.toast,
      alpha: 0,
      y: this.toast.y - 10,
      duration: 900,
      delay: 200,
      onComplete: () => {
        this.toast.y += 10;
        this.registry.set('toast', null);
      },
    });
  }

  showLocked(label) {
    this.flashToast(`${label} unlocks in a later phase`);
  }
}
