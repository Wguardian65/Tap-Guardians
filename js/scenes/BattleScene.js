import { COLORS, LAYOUT } from '../config.js';
import { formatNumber } from '../core/NumberFormatter.js';
import { regionForStage } from '../data/regions.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { MonsterSystem } from '../systems/MonsterSystem.js';

export class BattleScene extends Phaser.Scene {
  constructor() {
    super('BattleScene');
  }

  init() {
    this.gameState = this.registry.get('gameState');
    this.saveManager = this.registry.get('saveManager');
    this.combat = new CombatSystem(this.gameState);
    this.monsters = new MonsterSystem(this.gameState);
    this.damagePool = [];
    this.busy = false;
  }

  create() {
    const { width, height } = this.scale;
    this.combatTop = LAYOUT.combatTop;
    this.combatBottom = height - LAYOUT.bottomNavH - 8;
    this.combatHeight = this.combatBottom - this.combatTop;

    this.bg = this.add.image(width / 2, height / 2, 'bg-forest').setDisplaySize(width, height);

    this.mist = this.add.particles(0, 0, 'gold-coin', {
      x: { min: 0, max: width },
      y: { min: this.combatTop + 20, max: this.combatBottom - 40 },
      scale: { start: 0.15, end: 0 },
      alpha: { start: 0.25, end: 0 },
      tint: 0x7ec8a3,
      lifespan: 2800,
      frequency: 180,
      speedY: { min: -12, max: -28 },
      blendMode: 'ADD',
    });

    this.groundGlow = this.add.ellipse(width / 2, this.combatBottom - 36, 220, 36, COLORS.aether, 0.12);

    this.player = this.add.sprite(width * 0.28, this.combatBottom - 70, 'player')
      .setScale(1.05)
      .setDepth(5);

    this.tweens.add({
      targets: this.player,
      y: this.player.y - 6,
      duration: 1200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.monster = this.add.sprite(width * 0.68, this.combatBottom - 90, 'monster-crawler')
      .setScale(1.35)
      .setDepth(6);
    // Combat taps come only from hitZone so monster clicks do not double-register.

    this.monsterName = this.add.text(width * 0.68, this.combatTop + 28, '', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '15px',
      color: COLORS.text,
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5).setDepth(20);

    this.hpBg = this.add.rectangle(width * 0.68, this.combatTop + 52, 168, 14, COLORS.hpBg, 0.95).setDepth(20);
    this.hpFill = this.add.rectangle(this.hpBg.x - 84, this.hpBg.y, 168, 14, COLORS.hp, 1)
      .setOrigin(0, 0.5)
      .setDepth(21);
    this.hpText = this.add.text(width * 0.68, this.combatTop + 52, '', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '11px',
      color: '#ffffff',
    }).setOrigin(0.5).setDepth(22);

    // Combat hit zone — only this area registers taps as attacks
    this.hitZone = this.add.zone(
      width / 2,
      this.combatTop + this.combatHeight / 2,
      width,
      this.combatHeight,
    ).setInteractive();

    this.hitZone.on('pointerdown', (pointer) => {
      // Ignore if pointer began over a UI interactive object (bottom/top chrome)
      if (pointer.y < this.combatTop || pointer.y > this.combatBottom) return;
      this.handleTap(pointer.x, pointer.y);
    });

    this.spawnMonster(true);

    this.events.on('resume', () => {
      if (this.game) this.game.loop.wake();
    });

    this.game.events.on('blur', () => {
      // reduce work while hidden; Phaser handles pause via visibility
    });

    this.registry.events.on('changedata-ui-request-save', () => this.saveManager.save());
  }

  spawnMonster(initial = false) {
    const m = this.monsters.spawnForCurrentStage();
    this.monster.setTexture(`monster-${m.body}`);
    this.monster.setTint(m.tint);
    this.monster.setAlpha(1);
    this.monster.setScale(0.2);
    this.monster.setPosition(this.scale.width * 0.68, this.combatBottom - 90);
    this.monsterName.setText(m.name);
    this.updateHpBar();

    this.tweens.add({
      targets: this.monster,
      scale: 1.35,
      duration: initial ? 350 : 280,
      ease: 'Back.easeOut',
    });

    this.registry.set('battleHud', {
      monsterName: m.name,
      hp: m.health,
      maxHp: m.maxHealth,
      stage: this.gameState.data.stage,
      region: regionForStage(this.gameState.data.stage).name,
      gold: this.gameState.data.gold,
      playerName: this.gameState.data.playerName,
      progress: this.gameState.data.monstersDefeatedOnStage,
    });
  }

  updateHpBar() {
    const m = this.monsters.current;
    if (!m) return;
    const ratio = this.monsters.hpRatio();
    this.hpFill.width = Math.max(0, 168 * ratio);
    this.hpText.setText(`${formatNumber(Math.ceil(m.health))} / ${formatNumber(m.maxHealth)}`);
    this.registry.set('battleHud', {
      ...(this.registry.get('battleHud') || {}),
      hp: m.health,
      maxHp: m.maxHealth,
      gold: this.gameState.data.gold,
      progress: this.gameState.data.monstersDefeatedOnStage,
      stage: this.gameState.data.stage,
    });
  }

  handleTap(x, y) {
    if (this.busy || !this.monsters.current || this.monsters.current.dying) return;
    const now = this.time.now;
    // Prevent OS/browser double-dispatch from applying two hits for one tap.
    if (this._lastTapAt && now - this._lastTapAt < 45) return;
    this._lastTapAt = now;

    this.gameState.recordTap();
    const hit = this.combat.rollHit();
    const result = this.monsters.applyDamage(hit.damage);

    this.playPlayerSwing();
    this.playMonsterHit(hit.crit);
    this.spawnDamageNumber(x, y, hit.damage, hit.crit);
    this.updateHpBar();

    if (this.gameState.data.settings.screenShake) {
      this.cameras.main.shake(hit.crit ? 80 : 40, hit.crit ? 0.008 : 0.004);
    }

    if (result.killed) {
      this.onMonsterKilled(result);
    }
  }

  playPlayerSwing() {
    const slash = this.add.image(this.player.x + 40, this.player.y - 10, 'slash')
      .setDepth(8)
      .setAlpha(0.95)
      .setTint(COLORS.aether)
      .setScale(0.7)
      .setAngle(-20);

    this.tweens.add({
      targets: this.player,
      x: this.player.x + 18,
      duration: 70,
      yoyo: true,
      ease: 'Quad.easeOut',
    });

    this.tweens.add({
      targets: slash,
      x: this.monster.x - 10,
      y: this.monster.y - 20,
      angle: 25,
      alpha: 0,
      scale: 1.2,
      duration: 180,
      onComplete: () => slash.destroy(),
    });
  }

  playMonsterHit(crit) {
    this.monster.setTint(0xffffff);
    this.tweens.add({
      targets: this.monster,
      x: this.monster.x + (crit ? 14 : 8),
      duration: 50,
      yoyo: true,
      onComplete: () => {
        if (this.monsters.current) this.monster.setTint(this.monsters.current.tint);
      },
    });
  }

  spawnDamageNumber(x, y, amount, crit) {
    if (!this.gameState.data.settings.damageNumbers) return;

    let label = this.damagePool.pop();
    if (!label) {
      label = this.add.text(0, 0, '', {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '22px',
        color: '#ffffff',
        stroke: '#000000',
        strokeThickness: 4,
      }).setDepth(30).setOrigin(0.5);
    }

    label.setActive(true).setVisible(true);
    label.setText(crit ? `${formatNumber(amount)}!` : formatNumber(amount));
    label.setColor(crit ? COLORS.crit : '#ffffff');
    label.setFontSize(crit ? '28px' : '20px');
    label.setPosition(x + Phaser.Math.Between(-18, 18), y - 20);
    label.setAlpha(1).setScale(crit ? 1.15 : 1);

    this.tweens.add({
      targets: label,
      y: label.y - 54,
      alpha: 0,
      duration: 650,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        label.setVisible(false).setActive(false);
        this.damagePool.push(label);
      },
    });
  }

  onMonsterKilled(result) {
    this.busy = true;
    const gold = result.gold || 0;

    // gold particles
    if (this.gameState.data.settings.particles) {
      const emitter = this.add.particles(this.monster.x, this.monster.y, 'gold-coin', {
        speed: { min: 60, max: 160 },
        angle: { min: 220, max: 320 },
        scale: { start: 0.45, end: 0.1 },
        lifespan: 700,
        quantity: 8,
        emitting: false,
      });
      emitter.explode(8);
      this.time.delayedCall(800, () => emitter.destroy());
    }

    this.tweens.add({
      targets: this.monster,
      alpha: 0,
      scale: 0.4,
      angle: 15,
      duration: 220,
      ease: 'Quad.easeIn',
      onComplete: () => {
        this.monster.angle = 0;
        // Phase 1: stay on stage 1 loop of monsters; stage advance is Phase 2.
        // Still track kills for HUD feedback.
        this.spawnMonster();
        this.busy = false;
        this.saveManager.save();
        this.registry.set('toast', `+${formatNumber(gold)} gold`);
      },
    });
  }
}
