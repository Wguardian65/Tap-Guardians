import { BALANCE, COLORS, LAYOUT } from '../config.js';
import { formatNumber } from '../core/NumberFormatter.js';
import { regionForStage } from '../data/regions.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { MonsterSystem } from '../systems/MonsterSystem.js';
import { StageSystem } from '../systems/StageSystem.js';

export class BattleScene extends Phaser.Scene {
  constructor() {
    super('BattleScene');
  }

  init() {
    this.gameState = this.registry.get('gameState');
    this.saveManager = this.registry.get('saveManager');
    this.combat = new CombatSystem(this.gameState);
    this.monsters = new MonsterSystem(this.gameState);
    this.stages = new StageSystem(this.gameState);
    this.damagePool = [];
    this.busy = false;
    this.bossTimerEvent = null;
    this.bossTimeLeft = 0;
  }

  create() {
    const { width, height } = this.scale;
    this.combatTop = LAYOUT.combatTop;
    this.combatBottom = height - LAYOUT.bottomNavH - LAYOUT.upgradePanelH - 4;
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

    this.monsterName = this.add.text(width * 0.68, this.combatTop + 28, '', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '15px',
      color: COLORS.text,
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5).setDepth(20);

    this.bossBanner = this.add.text(width / 2, this.combatTop + 8, '', {
      fontFamily: 'Georgia, serif',
      fontSize: '14px',
      color: '#ffd76a',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5).setDepth(21).setAlpha(0);

    this.hpBg = this.add.rectangle(width * 0.68, this.combatTop + 52, 168, 14, COLORS.hpBg, 0.95).setDepth(20);
    this.hpFill = this.add.rectangle(this.hpBg.x - 84, this.hpBg.y, 168, 14, COLORS.hp, 1)
      .setOrigin(0, 0.5)
      .setDepth(21);
    this.hpText = this.add.text(width * 0.68, this.combatTop + 52, '', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '11px',
      color: '#ffffff',
    }).setOrigin(0.5).setDepth(22);

    this.bossTimerText = this.add.text(width * 0.68, this.combatTop + 70, '', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '13px',
      color: '#ff8aa8',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5).setDepth(22).setAlpha(0);

    this.hitZone = this.add.zone(
      width / 2,
      this.combatTop + this.combatHeight / 2,
      width,
      this.combatHeight,
    ).setInteractive();

    this.hitZone.on('pointerdown', (pointer) => {
      if (pointer.y < this.combatTop || pointer.y > this.combatBottom) return;
      this.handleTap(pointer.x, pointer.y);
    });

    this.registry.events.on('changedata-challenge-boss', (_p, _k, value) => {
      if (value) this.retryBoss();
    });
    this.registry.events.on('setdata', (_p, key, value) => {
      if (key === 'challenge-boss' && value) this.retryBoss();
    });

    this.spawnMonster(true);
  }

  clearBossTimer() {
    if (this.bossTimerEvent) {
      this.bossTimerEvent.remove(false);
      this.bossTimerEvent = null;
    }
    this.bossTimeLeft = 0;
    this.bossTimerText.setAlpha(0).setText('');
  }

  startBossTimer() {
    this.clearBossTimer();
    this.bossTimeLeft = BALANCE.bossTimerSec;
    this.bossTimerText.setAlpha(1).setText(`Time ${this.bossTimeLeft}s`);
    this.bossTimerEvent = this.time.addEvent({
      delay: 1000,
      repeat: BALANCE.bossTimerSec - 1,
      callback: () => {
        this.bossTimeLeft -= 1;
        this.bossTimerText.setText(`Time ${Math.max(0, this.bossTimeLeft)}s`);
        this.pushHud();
        if (this.bossTimeLeft <= 0) this.failBoss();
      },
    });
  }

  spawnMonster(initial = false) {
    this.clearBossTimer();
    const m = this.monsters.spawnForCurrentStage();
    const scale = m.isBoss ? 1.7 : 1.35;

    this.monster.setTexture(`monster-${m.body}`);
    this.monster.setTint(m.tint);
    this.monster.setAlpha(1);
    this.monster.setAngle(0);
    this.monster.setScale(0.2);
    this.monster.setPosition(this.scale.width * 0.68, this.combatBottom - (m.isBoss ? 100 : 90));
    this.monsterName.setText(m.name);
    this.monsterName.setColor(m.isBoss ? '#ffd76a' : COLORS.text);

    if (m.isBoss) {
      this.bossBanner.setText('BOSS BATTLE').setAlpha(1);
      this.tweens.add({
        targets: this.bossBanner,
        alpha: { from: 1, to: 0.35 },
        duration: 500,
        yoyo: true,
        repeat: 3,
      });
      this.cameras.main.flash(180, 130, 71, 217);
      this.startBossTimer();
    } else {
      this.bossBanner.setAlpha(0);
    }

    this.tweens.add({
      targets: this.monster,
      scale,
      duration: initial ? 350 : 280,
      ease: 'Back.easeOut',
    });

    this.updateHpBar();
    this.pushHud();
  }

  pushHud() {
    const m = this.monsters.current;
    const d = this.gameState.data;
    this.registry.set('battleHud', {
      monsterName: m?.name || '',
      hp: m?.health || 0,
      maxHp: m?.maxHealth || 0,
      stage: d.stage,
      highestStage: d.highestStage,
      region: regionForStage(d.stage).name,
      gold: d.gold,
      playerName: d.playerName,
      playerLevel: d.playerLevel,
      tapDamage: d.tapDamage,
      progress: d.monstersDefeatedOnStage,
      needed: this.stages.monstersNeeded(),
      isBoss: !!m?.isBoss,
      bossTimeLeft: this.bossTimeLeft,
      pendingBossStage: d.pendingBossStage,
    });
  }

  updateHpBar() {
    const m = this.monsters.current;
    if (!m) return;
    const ratio = this.monsters.hpRatio();
    const barW = m.isBoss ? 200 : 168;
    this.hpBg.width = barW;
    this.hpFill.width = Math.max(0, barW * ratio);
    this.hpFill.x = this.hpBg.x - barW / 2;
    this.hpText.setText(`${formatNumber(Math.ceil(m.health))} / ${formatNumber(m.maxHealth)}`);
  }

  handleTap(x, y) {
    if (this.busy || !this.monsters.current || this.monsters.current.dying) return;
    const now = this.time.now;
    if (this._lastTapAt && now - this._lastTapAt < 45) return;
    this._lastTapAt = now;

    this.gameState.recordTap();
    const hit = this.combat.rollHit();
    // Bosses take full tap damage (bossDamage stat comes in later phases)
    const result = this.monsters.applyDamage(hit.damage);

    this.playPlayerSwing();
    this.playMonsterHit(hit.crit);
    this.spawnDamageNumber(x, y, hit.damage, hit.crit);
    this.updateHpBar();
    this.pushHud();

    if (this.gameState.data.settings.screenShake) {
      this.cameras.main.shake(hit.crit ? 80 : 40, hit.crit ? 0.008 : 0.004);
    }

    if (result.killed) this.onMonsterKilled(result);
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
    this.clearBossTimer();
    const gold = result.gold || 0;
    const wasBoss = !!result.wasBoss;

    if (this.gameState.data.settings.particles) {
      const emitter = this.add.particles(this.monster.x, this.monster.y, 'gold-coin', {
        speed: { min: 60, max: 160 },
        angle: { min: 220, max: 320 },
        scale: { start: 0.45, end: 0.1 },
        lifespan: 700,
        quantity: wasBoss ? 16 : 8,
        emitting: false,
      });
      emitter.explode(wasBoss ? 16 : 8);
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
        let toast = `+${formatNumber(gold)} gold`;

        if (wasBoss) {
          const prog = this.stages.onBossKill();
          toast = `Boss defeated! +${formatNumber(gold)} gold`;
          this.registry.set('toast', toast);
          if (prog.enteredBoss) {
            // Next stage is also a boss (shouldn't happen with every-5), still spawn
          }
        } else {
          const prog = this.stages.onNormalKill();
          if (prog.advanced) {
            toast = prog.enteredBoss
              ? `Stage clear — boss approaches!`
              : `Stage ${this.gameState.data.stage}! +${formatNumber(gold)} gold`;
          }
          this.registry.set('toast', toast);
        }

        this.spawnMonster();
        this.busy = false;
        this.saveManager.save();
        this.pushHud();
      },
    });
  }

  failBoss() {
    if (this.busy) return;
    const m = this.monsters.current;
    if (!m || !m.isBoss || m.dying) return;

    this.busy = true;
    this.clearBossTimer();
    m.dying = true;

    const fail = this.stages.onBossFail();
    this.registry.set('toast', `Boss fled — retreated to stage ${fail.retreatedTo}`);

    this.tweens.add({
      targets: this.monster,
      alpha: 0,
      scale: 1.9,
      duration: 400,
      onComplete: () => {
        this.spawnMonster();
        this.busy = false;
        this.saveManager.save();
        this.pushHud();
      },
    });
  }

  retryBoss() {
    if (this.busy) return;
    if (!this.stages.challengePendingBoss()) return;
    this.registry.set('challenge-boss', false);
    this.registry.set('toast', `Challenging stage ${this.gameState.data.stage} boss`);
    this.spawnMonster();
    this.saveManager.save();
    this.pushHud();
  }
}
