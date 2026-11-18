import { BALANCE, COLORS, LAYOUT } from '../config.js';
import { formatNumber } from '../core/NumberFormatter.js';
import { regionForStage } from '../data/regions.js';
import { ABILITIES } from '../data/skills.js';
import { HEROES } from '../data/heroes.js';

export class BattleScene extends Phaser.Scene {
  constructor() {
    super('BattleScene');
  }

  init() {
    this.gameState = this.registry.get('gameState');
    this.saveManager = this.registry.get('saveManager');
    this.sysx = this.registry.get('systems');
    this.damagePool = [];
    this.busy = false;
    this.bossTimerEvent = null;
    this.bossTimeLeft = 0;
    this.heroAcc = {};
  }

  create() {
    const { width, height } = this.scale;
    this.combatTop = LAYOUT.combatTop;
    this.combatBottom = height - LAYOUT.bottomNavH - LAYOUT.upgradePanelH - LAYOUT.abilityBarH - 4;
    this.combatHeight = this.combatBottom - this.combatTop;

    this.bg = this.add.image(width / 2, height / 2, 'bg-forest').setDisplaySize(width, height);
    this.mist = this.add.particles(0, 0, 'gold-coin', {
      x: { min: 0, max: width },
      y: { min: this.combatTop + 20, max: this.combatBottom - 40 },
      scale: { start: 0.15, end: 0 },
      alpha: { start: 0.2, end: 0 },
      tint: regionForStage(this.gameState.data.stage).particle || 0x7ec8a3,
      lifespan: 2800,
      frequency: this.gameState.data.settings.reducedMotion ? 400 : 180,
      speedY: { min: -12, max: -28 },
      blendMode: 'ADD',
    });

    this.groundGlow = this.add.ellipse(width / 2, this.combatBottom - 36, 220, 36, COLORS.aether, 0.12);

    this.player = this.add.sprite(width * 0.26, this.combatBottom - 70, 'player').setScale(1.05).setDepth(5);
    this.tweens.add({
      targets: this.player, y: this.player.y - 6, duration: 1200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
    });

    this.familiarSpr = this.add.circle(width * 0.14, this.combatBottom - 50, 10, 0xd4af37, 0.9).setDepth(6).setVisible(false);

    this.heroSprites = HEROES.slice(0, 4).map((h, i) => {
      const s = this.add.circle(width * 0.12 + i * 18, this.combatBottom - 28, 7, h.tint, 0.85).setDepth(4).setVisible(false);
      return { id: h.id, spr: s };
    });

    this.monster = this.add.sprite(width * 0.68, this.combatBottom - 90, 'monster-crawler').setScale(1.35).setDepth(6);

    this.monsterName = this.add.text(width * 0.68, this.combatTop + 28, '', {
      fontFamily: 'Trebuchet MS, sans-serif', fontSize: '15px', color: COLORS.text, stroke: '#000', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(20);

    this.bossBanner = this.add.text(width / 2, this.combatTop + 8, '', {
      fontFamily: 'Georgia, serif', fontSize: '14px', color: '#ffd76a', stroke: '#000', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(21).setAlpha(0);

    this.hpBg = this.add.rectangle(width * 0.68, this.combatTop + 52, 168, 14, COLORS.hpBg, 0.95).setDepth(20);
    this.hpFill = this.add.rectangle(this.hpBg.x - 84, this.hpBg.y, 168, 14, COLORS.hp, 1).setOrigin(0, 0.5).setDepth(21);
    this.hpText = this.add.text(width * 0.68, this.combatTop + 52, '', {
      fontFamily: 'Trebuchet MS, sans-serif', fontSize: '11px', color: '#fff',
    }).setOrigin(0.5).setDepth(22);

    this.bossTimerText = this.add.text(width * 0.68, this.combatTop + 70, '', {
      fontFamily: 'Trebuchet MS, sans-serif', fontSize: '13px', color: '#ff8aa8', stroke: '#000', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(22).setAlpha(0);

    this.hitZone = this.add.zone(width / 2, this.combatTop + this.combatHeight / 2, width, this.combatHeight).setInteractive();
    this.hitZone.on('pointerdown', (pointer) => {
      if (pointer.y < this.combatTop || pointer.y > this.combatBottom) return;
      this.handleTap(pointer.x, pointer.y);
    });

    // Ability buttons
    this.abilityBtns = ABILITIES.map((a, i) => {
      const x = 28 + (i % 6) * 58;
      const y = this.combatBottom + 26;
      const bg = this.add.rectangle(x, y, 52, 36, COLORS.voidPurple, 1).setStrokeStyle(1, COLORS.panelBorder).setDepth(40)
        .setInteractive({ useHandCursor: true });
      const label = this.add.text(x, y - 4, a.name.split(' ')[0], {
        fontFamily: 'Trebuchet MS, sans-serif', fontSize: '9px', color: '#f4eefc', align: 'center', wordWrap: { width: 50 },
      }).setOrigin(0.5).setDepth(41);
      const cd = this.add.text(x, y + 10, '', {
        fontFamily: 'Trebuchet MS, sans-serif', fontSize: '9px', color: '#ffd76a',
      }).setOrigin(0.5).setDepth(41);
      bg.on('pointerdown', () => this.castAbility(a.id));
      return { a, bg, label, cd };
    });

    this.registry.events.on('setdata', (_p, key, value) => {
      if (key === 'challenge-boss' && value) this.retryBoss();
    });
    this.registry.events.on('changedata-challenge-boss', (_p, _k, value) => {
      if (value) this.retryBoss();
    });

    this.spawnMonster(true);
    this.refreshHelpers();

    // Offline popup via registry for UI
    const offline = this.registry.get('offlineReward');
    if (offline) this.registry.set('toast', `Offline +${formatNumber(offline.gold)} gold (${offline.hours}h)`);

    this.events.on('update', this.combatUpdate, this);
  }

  refreshHelpers() {
    const d = this.gameState.data;
    const unlockedHeroes = HEROES.filter((h) => d.heroes?.[h.id]?.unlocked);
    this.heroSprites.forEach((hs, i) => {
      const h = unlockedHeroes[i];
      hs.spr.setVisible(!!h);
      if (h) hs.spr.setFillStyle(h.tint, 0.9);
    });
    const fam = d.activeFamiliar && d.familiars?.[d.activeFamiliar]?.unlocked;
    this.familiarSpr.setVisible(!!fam);
  }

  combatUpdate(_t, dt) {
    if (this.busy) return;
    const dtSec = dt / 1000;
    const skillTick = this.sysx.skills.tick(dtSec);
    const b = this.sysx.combat.bonuses();

    // Hero DPS
    for (const h of HEROES) {
      if (!this.gameState.data.heroes?.[h.id]?.unlocked) continue;
      this.heroAcc[h.id] = (this.heroAcc[h.id] || 0) + dt;
      const def = h;
      if (this.heroAcc[h.id] >= def.interval) {
        this.heroAcc[h.id] = 0;
        let dmg = this.sysx.heroes.dps(h.id, b.heroMult) * (def.interval / 1000);
        if (this.monsters.current?.isBoss && h.specialty === 'boss') dmg *= 1.5;
        this.applyAutoDamage(dmg, false);
      }
    }

    if (skillTick.dotDmg > 0) this.applyAutoDamage(skillTick.dotDmg * b.skillMult, true);

    // Ability CD labels
    this.abilityBtns.forEach(({ a, bg, cd, label }) => {
      const unlocked = this.sysx.skills.abilityUnlocked(a.id);
      const rem = this.sysx.skills.cooldowns[a.id] || 0;
      bg.setFillStyle(unlocked ? (rem > 0 ? 0x2a2038 : COLORS.aether) : 0x1a1420);
      label.setAlpha(unlocked ? 1 : 0.35);
      cd.setText(rem > 0 ? `${Math.ceil(rem)}s` : unlocked ? 'Ready' : '🔒');
    });
  }

  applyAutoDamage(amount, isSkill) {
    if (!this.sysx.monsters.current || this.sysx.monsters.current.dying || this.busy) return;
    let dmg = amount;
    if (this.sysx.monsters.current.isBoss) dmg *= this.sysx.combat.bonuses().bossMult;
    const result = this.sysx.monsters.applyDamage(dmg, {
      goldScaler: (g) => this.sysx.combat.scaleGold(g),
    });
    if (result.killed) {
      this.spawnDamageNumber(this.monster.x, this.monster.y - 20, Math.floor(dmg), false);
      this.onMonsterKilled(result);
    } else if (isSkill || Math.random() < 0.25) {
      this.spawnDamageNumber(this.monster.x + Phaser.Math.Between(-20, 20), this.monster.y - 10, Math.max(1, Math.floor(dmg)), false);
      this.updateHpBar();
    } else {
      this.updateHpBar();
    }
  }

  castAbility(id) {
    const res = this.sysx.skills.activate(id);
    if (!res.ok) {
      this.registry.set('toast', res.reason === 'cd' ? 'Ability cooling down' : 'Ability locked');
      return;
    }
    if (res.burst) {
      const b = this.sysx.combat.bonuses();
      const dmg = this.gameState.data.tapDamage * res.burst * b.skillMult;
      this.applyAutoDamage(dmg, true);
      this.cameras.main.shake(100, 0.01);
      this.registry.set('toast', 'Shattering Strike!');
    } else {
      this.registry.set('toast', 'Ability activated');
    }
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
    const m = this.sysx.monsters.spawnForCurrentStage();
    this.monsters = this.sysx.monsters;
    const scale = m.isBoss ? 1.7 : 1.35;
    const region = regionForStage(this.gameState.data.stage);
    this.mist.particleTint = region.particle;

    this.monster.setTexture(`monster-${m.body}`);
    this.monster.setTint(m.tint);
    this.monster.setAlpha(1).setAngle(0).setScale(0.2);
    this.monster.setPosition(this.scale.width * 0.68, this.combatBottom - (m.isBoss ? 100 : 90));
    this.monsterName.setText(m.name).setColor(m.isBoss ? '#ffd76a' : COLORS.text);

    if (m.isBoss) {
      this.bossBanner.setText('BOSS BATTLE').setAlpha(1);
      this.cameras.main.flash(180, 130, 71, 217);
      this.startBossTimer();
    } else this.bossBanner.setAlpha(0);

    this.tweens.add({ targets: this.monster, scale, duration: initial ? 350 : 280, ease: 'Back.easeOut' });
    this.updateHpBar();
    this.pushHud();
    this.refreshHelpers();
  }

  pushHud() {
    const m = this.sysx.monsters.current;
    const d = this.gameState.data;
    this.registry.set('battleHud', {
      monsterName: m?.name || '',
      hp: m?.health || 0,
      maxHp: m?.maxHealth || 0,
      stage: d.stage,
      highestStage: d.highestStage,
      region: regionForStage(d.stage).name,
      gold: d.gold,
      aether: d.aetherGems,
      souls: d.soulShards,
      playerName: d.playerName,
      playerLevel: d.playerLevel,
      tapDamage: d.tapDamage,
      progress: d.monstersDefeatedOnStage,
      needed: this.sysx.stages.monstersNeeded(),
      isBoss: !!m?.isBoss,
      bossTimeLeft: this.bossTimeLeft,
      pendingBossStage: d.pendingBossStage,
      heroDps: this.sysx.heroes.totalDps(this.sysx.combat.bonuses().heroMult),
    });
  }

  updateHpBar() {
    const m = this.sysx.monsters.current;
    if (!m) return;
    const barW = m.isBoss ? 200 : 168;
    this.hpBg.width = barW;
    this.hpFill.width = Math.max(0, barW * this.sysx.monsters.hpRatio());
    this.hpFill.x = this.hpBg.x - barW / 2;
    this.hpText.setText(`${formatNumber(Math.ceil(m.health))} / ${formatNumber(m.maxHealth)}`);
  }

  handleTap(x, y) {
    if (this.busy || !this.sysx.monsters.current || this.sysx.monsters.current.dying) return;
    const now = this.time.now;
    if (this._lastTapAt && now - this._lastTapAt < 45) return;
    this._lastTapAt = now;

    this.gameState.recordTap();
    const hit = this.sysx.combat.rollHit();
    let dmg = hit.damage;
    if (this.sysx.monsters.current.isBoss) dmg = Math.floor(dmg * hit.bonuses.bossMult);

    // weapon mastery xp
    const eqWeaponId = this.gameState.data.equipped?.weapon;
    const weapon = (this.gameState.data.inventory || []).find((i) => i.id === eqWeaponId);
    if (weapon?.type) this.sysx.equipment.gainMastery(weapon.type, 1);

    const result = this.sysx.monsters.applyDamage(dmg, {
      goldScaler: (g) => this.sysx.combat.scaleGold(g),
    });

    this.playPlayerSwing();
    this.playMonsterHit(hit.crit);
    this.spawnDamageNumber(x, y, dmg, hit.crit);
    this.updateHpBar();
    this.pushHud();

    if (this.gameState.data.settings.screenShake && !this.gameState.data.settings.reducedMotion) {
      this.cameras.main.shake(hit.crit ? 80 : 40, hit.crit ? 0.008 : 0.004);
    }
    if (result.killed) this.onMonsterKilled(result);
  }

  playPlayerSwing() {
    const slash = this.add.image(this.player.x + 40, this.player.y - 10, 'slash')
      .setDepth(8).setAlpha(0.95).setTint(COLORS.aether).setScale(0.7).setAngle(-20);
    this.tweens.add({ targets: this.player, x: this.player.x + 18, duration: 70, yoyo: true });
    this.tweens.add({
      targets: slash, x: this.monster.x - 10, y: this.monster.y - 20, angle: 25, alpha: 0, scale: 1.2, duration: 180,
      onComplete: () => slash.destroy(),
    });
  }

  playMonsterHit(crit) {
    this.monster.setTint(0xffffff);
    this.tweens.add({
      targets: this.monster, x: this.monster.x + (crit ? 14 : 8), duration: 50, yoyo: true,
      onComplete: () => { if (this.sysx.monsters.current) this.monster.setTint(this.sysx.monsters.current.tint); },
    });
  }

  spawnDamageNumber(x, y, amount, crit) {
    if (!this.gameState.data.settings.damageNumbers) return;
    let label = this.damagePool.pop();
    if (!label) {
      label = this.add.text(0, 0, '', {
        fontFamily: 'Trebuchet MS, sans-serif', fontSize: '22px', color: '#fff', stroke: '#000', strokeThickness: 4,
      }).setDepth(30).setOrigin(0.5);
    }
    label.setActive(true).setVisible(true);
    label.setText(crit ? `${formatNumber(amount)}!` : formatNumber(amount));
    label.setColor(crit ? COLORS.crit : '#ffffff');
    label.setFontSize(crit ? '28px' : '18px');
    label.setPosition(x + Phaser.Math.Between(-18, 18), y - 20).setAlpha(1);
    this.tweens.add({
      targets: label, y: label.y - 54, alpha: 0, duration: 650, ease: 'Cubic.easeOut',
      onComplete: () => { label.setVisible(false).setActive(false); this.damagePool.push(label); },
    });
  }

  grantStageSkillPoints(prevBest, newBest) {
    const before = Math.floor(prevBest / 10);
    const after = Math.floor(newBest / 10);
    if (after > before) {
      this.gameState.data.bonusSkillPoints = (this.gameState.data.bonusSkillPoints || 0) + (after - before);
    }
  }

  onMonsterKilled(result) {
    this.busy = true;
    this.clearBossTimer();
    const gold = result.gold || 0;
    const wasBoss = !!result.wasBoss;
    const slain = result.monster;
    this.sysx.bestiary.record(slain);

    const drop = this.sysx.equipment.tryDrop({ isBoss: wasBoss, stage: this.gameState.data.stage });
    this.sysx.familiars.tryUnlockByStage();

    if (this.gameState.data.settings.particles && !this.gameState.data.settings.reducedMotion) {
      const emitter = this.add.particles(this.monster.x, this.monster.y, 'gold-coin', {
        speed: { min: 60, max: 160 }, angle: { min: 220, max: 320 },
        scale: { start: 0.45, end: 0.1 }, lifespan: 700, quantity: wasBoss ? 16 : 8, emitting: false,
      });
      emitter.explode(wasBoss ? 16 : 8);
      this.time.delayedCall(800, () => emitter.destroy());
    }

    this.tweens.add({
      targets: this.monster, alpha: 0, scale: 0.4, angle: 15, duration: 220, ease: 'Quad.easeIn',
      onComplete: () => {
        this.monster.angle = 0;
        const prevBest = this.gameState.data.highestStage;
        let toast = `+${formatNumber(gold)} gold`;

        if (wasBoss) {
          this.sysx.stages.onBossKill();
          toast = drop ? `Boss down! Relic: ${drop.name}` : `Boss defeated! +${formatNumber(gold)} gold`;
        } else {
          const prog = this.sysx.stages.onNormalKill();
          if (prog.advanced) {
            toast = prog.enteredBoss ? 'Stage clear — boss approaches!' : `Stage ${this.gameState.data.stage}!`;
          } else if (drop) toast = `Relic found: ${drop.name}`;
        }

        this.grantStageSkillPoints(prevBest, this.gameState.data.highestStage);
        const ach = this.sysx.achievements.checkAll();
        if (ach[0]) toast = `Achievement: ${ach[0].name}`;

        this.registry.set('toast', toast);
        this.spawnMonster();
        this.busy = false;
        this.saveManager.save();
        this.pushHud();
        this.registry.set('ui-refresh', Date.now());
      },
    });
  }

  failBoss() {
    if (this.busy) return;
    const m = this.sysx.monsters.current;
    if (!m || !m.isBoss || m.dying) return;
    this.busy = true;
    this.clearBossTimer();
    m.dying = true;
    const fail = this.sysx.stages.onBossFail();
    this.registry.set('toast', `Boss fled — stage ${fail.retreatedTo}`);
    this.tweens.add({
      targets: this.monster, alpha: 0, scale: 1.9, duration: 400,
      onComplete: () => {
        this.spawnMonster();
        this.busy = false;
        this.saveManager.save();
        this.pushHud();
        this.registry.set('ui-refresh', Date.now());
      },
    });
  }

  retryBoss() {
    if (this.busy) return;
    if (!this.sysx.stages.challengePendingBoss()) return;
    this.registry.set('challenge-boss', false);
    this.registry.set('toast', `Challenging stage ${this.gameState.data.stage} boss`);
    this.spawnMonster();
    this.saveManager.save();
    this.pushHud();
  }
}
