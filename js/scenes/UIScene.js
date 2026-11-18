import { COLORS, GAME, LAYOUT } from '../config.js';
import { formatNumber } from '../core/NumberFormatter.js';
import { regionForStage } from '../data/regions.js';
import { UpgradeSystem } from '../systems/UpgradeSystem.js';

export class UIScene extends Phaser.Scene {
  constructor() {
    super('UIScene');
  }

  create() {
    const { width, height } = this.scale;
    this.gameState = this.registry.get('gameState');
    this.saveManager = this.registry.get('saveManager');
    this.upgrades = new UpgradeSystem(this.gameState);

    // Top bar
    this.add.rectangle(width / 2, LAYOUT.topBarH / 2, width, LAYOUT.topBarH, COLORS.panel, 0.94).setDepth(100);
    this.add.rectangle(width / 2, LAYOUT.topBarH, width, 2, COLORS.gold, 0.45).setDepth(101);

    this.titleText = this.add.text(16, 10, GAME.name, {
      fontFamily: 'Georgia, serif',
      fontSize: '15px',
      color: '#f4eefc',
    }).setDepth(102);

    this.nameText = this.add.text(16, 30, '', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '11px',
      color: '#b9a8d4',
    }).setDepth(102);

    this.dmgText = this.add.text(16, 44, '', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '11px',
      color: '#cbb6ef',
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

    // Upgrade panel (above bottom nav) — interactive; outside combat zone
    const panelY = height - LAYOUT.bottomNavH - LAYOUT.upgradePanelH / 2;
    this.upgradeBg = this.add.rectangle(width / 2, panelY, width, LAYOUT.upgradePanelH, 0x1a1428, 0.96)
      .setDepth(100)
      .setInteractive(); // blocks clicks from falling through conceptually

    this.add.rectangle(width / 2, height - LAYOUT.bottomNavH - LAYOUT.upgradePanelH, width, 2, COLORS.panelBorder, 0.55)
      .setDepth(101);

    this.upgradeInfo = this.add.text(14, panelY - 30, '', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '12px',
      color: '#b9a8d4',
    }).setDepth(102);

    this.qtyModes = [1, 10, 100, 'MAX'];
    this.qtyButtons = this.qtyModes.map((mode, i) => {
      const x = 28 + i * 48;
      const y = panelY + 8;
      const bg = this.add.rectangle(x, y, 42, 24, COLORS.voidPurple, 1)
        .setStrokeStyle(1, COLORS.panelBorder)
        .setDepth(102)
        .setInteractive({ useHandCursor: true });
      const label = this.add.text(x, y, mode === 'MAX' ? 'MAX' : `x${mode}`, {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '11px',
        color: '#f4eefc',
      }).setOrigin(0.5).setDepth(103);
      bg.on('pointerdown', () => {
        this.gameState.data.upgradeQtyMode = mode;
        this.gameState.notify('qty');
        this.refreshUpgrades();
      });
      return { mode, bg, label };
    });

    this.buyBtn = this.add.rectangle(width - 88, panelY + 4, 150, 44, COLORS.aether, 1)
      .setStrokeStyle(2, COLORS.gold)
      .setDepth(102)
      .setInteractive({ useHandCursor: true });

    this.buyLabel = this.add.text(width - 88, panelY - 4, 'Upgrade', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '13px',
      color: '#ffffff',
      fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(103);

    this.buyCost = this.add.text(width - 88, panelY + 14, '', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '11px',
      color: '#ffe9a0',
    }).setOrigin(0.5).setDepth(103);

    this.buyBtn.on('pointerdown', () => this.tryBuy());
    this.buyBtn.on('pointerover', () => this.buyBtn.setFillStyle(0x9a5ef0));
    this.buyBtn.on('pointerout', () => this.refreshUpgrades());

    // Challenge boss — sits just above the upgrade panel (outside the combat hit zone)
    const challengeY = height - LAYOUT.bottomNavH - LAYOUT.upgradePanelH - 22;
    this.challengeBtn = this.add.rectangle(width / 2, challengeY, 220, 32, COLORS.corruption, 1)
      .setStrokeStyle(2, COLORS.gold)
      .setDepth(110)
      .setInteractive({ useHandCursor: true })
      .setVisible(false);
    this.challengeLabel = this.add.text(width / 2, challengeY, 'Challenge Boss', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '13px',
      color: '#ffffff',
      fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(111).setVisible(false);

    this.challengeBtn.on('pointerdown', () => {
      this.registry.set('challenge-boss', true);
    });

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

    tabs.forEach((tab, i) => {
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
    });

    this.toast = this.add.text(width / 2, height * 0.52, '', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '17px',
      color: '#d4af37',
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(0.5).setDepth(200).setAlpha(0);

    this.hint = this.add.text(width / 2, LAYOUT.combatTop + 86, 'Tap to fight · upgrade below', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '12px',
      color: '#b9a8d4',
    }).setOrigin(0.5).setDepth(90);

    this.time.delayedCall(4000, () => {
      this.tweens.add({ targets: this.hint, alpha: 0, duration: 600 });
    });

    this.refresh();
    this.refreshUpgrades();
    this.gameState.onChange(() => {
      this.refresh();
      this.refreshUpgrades();
    });

    this.registry.events.on('setdata', (_p, key, value) => {
      if (key === 'toast' && value) this.flashToast(value);
      if (key === 'battleHud') this.refresh();
    });
    this.registry.events.on('changedata', (_p, key, value) => {
      if (key === 'toast' && value) this.flashToast(value);
      if (key === 'battleHud') this.refresh();
    });
  }

  tryBuy() {
    const mode = this.gameState.data.upgradeQtyMode || 1;
    const result = this.upgrades.buy(mode);
    if (!result.ok) {
      this.flashToast('Not enough gold');
      return;
    }
    this.flashToast(`+${formatNumber(result.damageGain)} tap damage`);
    this.saveManager.save();
    this.refresh();
    this.refreshUpgrades();
  }

  refreshUpgrades() {
    const mode = this.gameState.data.upgradeQtyMode || 1;
    const preview = this.upgrades.preview(mode);
    const d = this.gameState.data;

    this.upgradeInfo.setText(
      `Lv ${d.playerLevel}  ·  Tap ${formatNumber(d.tapDamage)}  ·  Next +${formatNumber(preview.damageGain)} dmg`,
    );

    this.buyCost.setText(`${formatNumber(preview.cost)} gold`);
    this.buyLabel.setText(mode === 'MAX' ? `Upgrade MAX` : `Upgrade x${preview.qty}`);

    if (preview.canAfford) {
      this.buyBtn.setFillStyle(COLORS.aether);
      this.buyLabel.setColor('#ffffff');
    } else {
      this.buyBtn.setFillStyle(0x3a2a50);
      this.buyLabel.setColor('#8a7a9a');
    }

    this.qtyButtons.forEach(({ mode: m, bg }) => {
      const active = m === mode || String(m) === String(mode);
      bg.setFillStyle(active ? COLORS.aether : COLORS.voidPurple);
      bg.setStrokeStyle(1, active ? COLORS.gold : COLORS.panelBorder);
    });
  }

  refresh() {
    const d = this.gameState.data;
    const region = regionForStage(d.stage);
    const hud = this.registry.get('battleHud') || {};
    const needed = hud.needed || 5;
    const progress = d.pendingBossStage ? 'farming' : `${d.monstersDefeatedOnStage}/${needed}`;

    this.goldText.setText(formatNumber(d.gold));
    this.nameText.setText(`${d.playerName}  ·  Lv ${d.playerLevel}`);
    this.dmgText.setText(`Tap damage ${formatNumber(d.tapDamage)}`);
    this.regionText.setText(region.name);

    if (hud.isBoss) {
      this.stageText.setText(`BOSS  ·  Stage ${d.stage}  ·  ${hud.bossTimeLeft || 0}s`);
      this.stageText.setColor('#ffd76a');
    } else {
      this.stageText.setText(`Stage ${d.stage}  ·  ${progress}  ·  Best ${d.highestStage}`);
      this.stageText.setColor('#f4eefc');
    }

    const showChallenge = !!d.pendingBossStage;
    this.challengeBtn.setVisible(showChallenge);
    this.challengeLabel.setVisible(showChallenge);
    if (showChallenge) {
      this.challengeLabel.setText(`Challenge Boss (St. ${d.pendingBossStage})`);
    }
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
      delay: 250,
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
