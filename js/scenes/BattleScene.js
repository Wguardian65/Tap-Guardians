import { BALANCE, COLORS, LAYOUT } from '../config.js';
import { formatNumber } from '../core/NumberFormatter.js';
import { regionForStage } from '../data/regions.js';
import { themeForStage } from '../data/themes.js';
import { ABILITIES } from '../data/skills.js';
import { HEROES } from '../data/heroes.js';
import { backgroundKeyForStage, monsterTextureKey, weaponTextureKey } from '../systems/AssetFactory.js';

export class BattleScene extends Phaser.Scene {
  constructor() {
    super('BattleScene');
  }

  init() {
    this.gameState = this.registry.get('gameState');
    this.saveManager = this.registry.get('saveManager');
    this.sysx = this.registry.get('systems');
    this.audio = this.registry.get('audio') || this.sysx.audio;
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

    this.fxKey = this.textures.exists('ui-coin') ? 'ui-coin' : 'gold-coin';
    this.theme = themeForStage(this.gameState.data.stage);
    const bgKey = this.textures.exists(this.theme.bg) ? this.theme.bg
      : (this.textures.exists('bg-arena') ? backgroundKeyForStage(this.gameState.data.stage) : 'bg-forest');
    this.bg = this.add.image(width / 2, height / 2, bgKey).setDisplaySize(width, height).setDepth(0);
    // Darken vignette so UI stays readable over photo BGs
    this.vignette = this.add.rectangle(width / 2, height / 2, width, height, this.theme.vignette, this.theme.vignetteAlpha).setDepth(1);

    this.mist = this.add.particles(0, 0, this.fxKey, {
      x: { min: 0, max: width },
      y: { min: this.combatTop + 40, max: this.combatBottom - 60 },
      scale: { start: 0.08, end: 0 },
      alpha: { start: 0.35, end: 0 },
      tint: this.theme.particle,
      lifespan: 2600,
      frequency: this.gameState.data.settings.reducedMotion ? 400 : 160,
      speedY: { min: -18, max: -40 },
      blendMode: 'ADD',
    }).setDepth(2);

    // Arena floor glow under fighters
    this.groundGlow = this.add.ellipse(width * 0.58, this.combatBottom - 22, 300, 42, this.theme.glow, 0.22).setDepth(3);

    this.themeBanner = this.add.text(width / 2, this.combatTop + this.combatHeight * 0.18, '', {
      fontFamily: 'Georgia, serif', fontSize: '18px', color: this.theme.accentCss,
      stroke: '#000', strokeThickness: 5, align: 'center',
    }).setOrigin(0.5).setDepth(30).setAlpha(0);

    // Ground line for Tap Titans arena staging
    this.arenaFloorY = this.combatBottom - 18;

    // Player + crystal weapon as one unit
    this.playerHomeX = width * 0.26;
    this.playerHomeY = this.arenaFloorY;
    this.playerBody = this.add.image(0, 0, 'player')
      .setOrigin(0.42, 0.95)
      .setDisplaySize(128, 170);
    this.weapon = this.add.image(36, -78, this.currentWeaponKey())
      .setOrigin(0.35, 0.9)
      .setDisplaySize(120, 120)
      .setAngle(-35);
    this.player = this.add.container(this.playerHomeX, this.playerHomeY, [this.playerBody, this.weapon])
      .setDepth(12);
    this.weaponRestAngle = -35;
    this._playerSwingTween = null;
    this._weaponSwingTween = null;
    this._playerIdleTween = this.tweens.add({
      targets: this.player, y: this.playerHomeY - 5, duration: 1500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
    });

    // Monster stands ON the arena floor (not floating in the sky)
    this.monsterHomeX = width * 0.64;
    this.monsterHomeY = this.arenaFloorY;
    this._monsterHitTween = null;

    this.familiarSpr = this.add.image(width * 0.08, this.arenaFloorY - 40, 'ui-coin')
      .setDisplaySize(26, 26).setDepth(9).setVisible(false).setTint(COLORS.cyan);

    // Little recruited characters standing in the arena (Tap Titans party line)
    this.heroSprites = HEROES.map((h, i) => {
      const key = `hero-${h.id}`;
      // Arc behind / beside the swordmaster along the ground
      const x = 18 + i * 28;
      const y = this.arenaFloorY - 2 - (i % 3) * 3;
      let spr;
      if (this.textures.exists(key)) {
        spr = this.add.image(x, y, key).setOrigin(0.5, 1).setDisplaySize(38, 50).setDepth(8).setVisible(false);
      } else {
        spr = this.add.circle(x, y - 20, 16, h.tint, 0.95).setDepth(8).setVisible(false);
      }
      const shadow = this.add.ellipse(x, y - 1, 28, 8, 0x000000, 0.35).setDepth(7).setVisible(false);
      const name = this.add.text(x, y + 1, '', {
        fontFamily: 'Trebuchet MS, sans-serif', fontSize: '8px', color: '#f4eefc', stroke: '#000', strokeThickness: 2,
      }).setOrigin(0.5, 0).setDepth(14).setVisible(false);
      this.tweens.add({
        targets: spr, y: y - 3, duration: 1100 + i * 70, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: i * 60,
      });
      return { id: h.id, spr, ring: shadow, name, homeX: x, homeY: y };
    });

    // Large grounded monster
    this.monster = this.add.image(this.monsterHomeX, this.monsterHomeY, 'monster-crawler')
      .setOrigin(0.5, 1)
      .setDisplaySize(220, 220)
      .setDepth(10);
    this.monsterShadow = this.add.ellipse(this.monsterHomeX, this.arenaFloorY - 2, 160, 28, 0x000000, 0.35).setDepth(9);

    this.monsterName = this.add.text(this.monsterHomeX, this.combatTop + 18, '', {
      fontFamily: 'Trebuchet MS, sans-serif', fontSize: '17px', color: COLORS.text, stroke: '#000', strokeThickness: 4,
    }).setOrigin(0.5).setDepth(20);

    this.bossBanner = this.add.text(width / 2, this.combatTop + 2, '', {
      fontFamily: 'Georgia, serif', fontSize: '16px', color: '#e040fb', stroke: '#000', strokeThickness: 4,
    }).setOrigin(0.5).setDepth(21).setAlpha(0);

    this.hpBg = this.add.rectangle(this.monsterHomeX, this.combatTop + 44, 230, 18, COLORS.hpBg, 0.95)
      .setStrokeStyle(2, COLORS.aether, 0.85).setDepth(20);
    this.hpFill = this.add.rectangle(this.hpBg.x - 115, this.hpBg.y, 230, 18, COLORS.hp, 1).setOrigin(0, 0.5).setDepth(21);
    this.hpText = this.add.text(this.monsterHomeX, this.combatTop + 44, '', {
      fontFamily: 'Trebuchet MS, sans-serif', fontSize: '12px', color: '#fff', stroke: '#000', strokeThickness: 2,
    }).setOrigin(0.5).setDepth(22);

    this.bossTimerText = this.add.text(this.monsterHomeX, this.combatTop + 66, '', {
      fontFamily: 'Trebuchet MS, sans-serif', fontSize: '13px', color: '#64ffda', stroke: '#000', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(22).setAlpha(0);

    this.hitZone = this.add.zone(width / 2, this.combatTop + this.combatHeight / 2, width, this.combatHeight).setInteractive();
    this.hitZone.on('pointerdown', (pointer) => {
      if (pointer.y < this.combatTop || pointer.y > this.combatBottom) return;
      this.handleTap(pointer.x, pointer.y);
    });

    // Ability buttons — Tap Titans-style skill row
    this.abilityBtns = ABILITIES.map((a, i) => {
      const x = 32 + (i % 6) * 60;
      const y = this.combatBottom + 28;
      const bg = this.add.rectangle(x, y, 54, 42, 0x1c1230, 1).setStrokeStyle(2, COLORS.panelBorder).setDepth(40)
        .setInteractive({ useHandCursor: true });
      const label = this.add.text(x, y - 6, a.name.split(' ')[0], {
        fontFamily: 'Trebuchet MS, sans-serif', fontSize: '10px', color: '#f4eefc', align: 'center', wordWrap: { width: 50 },
      }).setOrigin(0.5).setDepth(41);
      const cd = this.add.text(x, y + 12, '', {
        fontFamily: 'Trebuchet MS, sans-serif', fontSize: '10px', color: '#ffd76a',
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

  currentWeaponKey() {
    const eqId = this.gameState.data.equipped?.weapon;
    const item = (this.gameState.data.inventory || []).find((i) => i.id === eqId);
    const key = weaponTextureKey(item?.type || 'sword');
    return this.textures.exists(key) ? key : (this.textures.exists('weapon-voidblade') ? 'weapon-voidblade' : 'weapon-sword');
  }

  refreshWeapon() {
    if (!this.weapon) return;
    const key = this.currentWeaponKey();
    if (this.textures.exists(key)) this.weapon.setTexture(key);
    this.weapon.setPosition(36, -78).setAngle(this.weaponRestAngle).setDisplaySize(120, 120);
  }

  refreshHelpers() {
    const d = this.gameState.data;
    this.heroSprites.forEach((hs) => {
      const unlocked = !!d.heroes?.[hs.id]?.unlocked;
      hs.spr.setVisible(unlocked);
      hs.ring?.setVisible(unlocked);
      hs.name?.setVisible(unlocked);
    });
    const fam = d.activeFamiliar && d.familiars?.[d.activeFamiliar]?.unlocked;
    this.familiarSpr.setVisible(!!fam);
    this.refreshWeapon();
  }

  playHeroAttack(heroId) {
    const hs = this.heroSprites.find((h) => h.id === heroId);
    if (!hs || !hs.spr.visible) return;
    const homeX = hs.homeX;
    this.tweens.killTweensOf(hs.spr);
    hs.spr.x = homeX;
    this.tweens.add({
      targets: hs.spr, x: homeX + 18, duration: 90, yoyo: true, ease: 'Quad.easeOut',
      onComplete: () => {
        hs.spr.x = homeX;
        this.tweens.add({
          targets: hs.spr, y: hs.homeY - 4, duration: 1200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
        });
      },
    });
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
        this.playHeroAttack(h.id);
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

  applyTheme(stage, { announce = false } = {}) {
    const next = themeForStage(stage);
    const changed = !this.theme || this.theme.id !== next.id || this.theme.bandStart !== next.bandStart;
    this.theme = next;

    const bgKey = this.textures.exists(next.bg) ? next.bg
      : (this.textures.exists('bg-arena') ? backgroundKeyForStage(stage) : 'bg-forest');
    if (this.textures.exists(bgKey)) this.bg.setTexture(bgKey);

    this.vignette.setFillStyle(next.vignette, next.vignetteAlpha);
    this.groundGlow.setFillStyle(next.glow, 0.18);
    this.hpFill.setFillStyle(next.hp, 1);
    this.hpBg.setStrokeStyle(1, next.accent, 0.85);
    this.bossBanner.setColor(next.accentCss);
    this.themeBanner.setColor(next.accentCss);

    if (this.mist) {
      if (typeof this.mist.setParticleTint === 'function') this.mist.setParticleTint(next.particle);
      else if (this.mist.particleTint !== undefined) this.mist.particleTint = next.particle;
    }

    if (announce && changed) {
      this.themeBanner.setText(`${next.name}\nStages ${next.bandStart}–${next.bandEnd}`).setAlpha(1);
      this.tweens.killTweensOf(this.themeBanner);
      this.tweens.add({
        targets: this.themeBanner, alpha: 0, duration: 900, delay: 1600, ease: 'Quad.easeIn',
      });
      const r = (next.accent >> 16) & 0xff;
      const g = (next.accent >> 8) & 0xff;
      const b = next.accent & 0xff;
      this.cameras.main.flash(280, r, g, b);
      this.audio?.theme();
      this.applyShellTheme(next);
    } else if (!announce) {
      this.applyShellTheme(next);
    }
    return next;
  }

  applyShellTheme(theme) {
    try {
      const root = document.documentElement;
      root.style.setProperty('--theme-accent', theme.accentCss);
      root.style.setProperty('--theme-glow', theme.accentCss);
      const frame = document.getElementById('game-frame');
      if (frame) {
        frame.style.boxShadow = `
          0 0 0 1px ${theme.accentCss}73,
          0 0 0 5px rgba(40, 16, 64, 0.9),
          0 0 40px ${theme.accentCss}59,
          0 24px 60px rgba(0, 0, 0, 0.65)`;
      }
    } catch (_) { /* ignore */ }
  }

  spawnMonster(initial = false) {
    this.clearBossTimer();
    const m = this.sysx.monsters.spawnForCurrentStage();
    this.monsters = this.sysx.monsters;
    const { width } = this.scale;
    const theme = this.applyTheme(this.gameState.data.stage, { announce: !initial });

    const tex = monsterTextureKey(m);
    const key = this.textures.exists(tex) ? tex : (this.textures.exists(`monster-${m.body}`) ? `monster-${m.body}` : 'monster-crawler');
    this.monster.setTexture(key);
    this.monster.clearTint();
    this.monster.setBlendMode(Phaser.BlendModes.NORMAL);
    // Keep bodies solid — never apply wash tints that read as see-through
    this.monster.setAlpha(1).setAngle(0);
    const display = m.isBoss ? 270 : 210;
    this.monster.setDisplaySize(display * 0.2, display * 0.2);
    if (this._monsterHitTween) { this._monsterHitTween.stop(); this._monsterHitTween = null; }
    this.tweens.killTweensOf(this.monster);
    this.monsterHomeX = width * 0.64;
    this.monsterHomeY = this.arenaFloorY;
    this.monster.setOrigin(0.5, 1);
    this.monster.setPosition(this.monsterHomeX, this.monsterHomeY);
    this.monsterShadow?.setPosition(this.monsterHomeX, this.arenaFloorY - 2);
    this.monsterShadow?.setDisplaySize(m.isBoss ? 200 : 150, 28);
    this.monsterName.setText(m.name).setColor(m.isBoss ? theme.accentCss : COLORS.text);
    this.monsterName.setPosition(this.monsterHomeX, this.combatTop + 18);
    this.hpBg.setPosition(this.monsterHomeX, this.combatTop + 44);
    this.hpText.setPosition(this.monsterHomeX, this.combatTop + 44);
    this.bossTimerText.setPosition(this.monsterHomeX, this.combatTop + 66);
    this.refreshWeapon();

    if (m.isBoss) {
      this.bossBanner.setText('BOSS BATTLE').setAlpha(1);
      const r = (theme.accent >> 16) & 0xff;
      const g = (theme.accent >> 8) & 0xff;
      const b = theme.accent & 0xff;
      this.cameras.main.flash(200, r, g, b);
      this.audio?.boss();
      this.startBossTimer();
    } else this.bossBanner.setAlpha(0);

    this.tweens.add({
      targets: this.monster,
      displayWidth: display,
      displayHeight: display,
      duration: initial ? 380 : 300,
      ease: 'Back.easeOut',
    });
    this.updateHpBar();
    this.pushHud();
    this.refreshHelpers();
  }

  pushHud() {
    const m = this.sysx.monsters.current;
    const d = this.gameState.data;
    const theme = this.theme || themeForStage(d.stage);
    this.registry.set('battleHud', {
      monsterName: m?.name || '',
      hp: m?.health || 0,
      maxHp: m?.maxHealth || 0,
      stage: d.stage,
      highestStage: d.highestStage,
      region: regionForStage(d.stage).name,
      themeId: theme.id,
      themeName: theme.name,
      themeAccent: theme.accentCss,
      themeBandStart: theme.bandStart,
      themeBandEnd: theme.bandEnd,
      themeProgress: (d.stage - theme.bandStart) / (theme.bandEnd - theme.bandStart + 1),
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
    const barW = m.isBoss ? 240 : 210;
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
    this.audio?.tap(hit.crit);
    this.spawnDamageNumber(x, y, dmg, hit.crit);
    this.updateHpBar();
    this.pushHud();

    if (this.gameState.data.settings.screenShake && !this.gameState.data.settings.reducedMotion) {
      this.cameras.main.shake(hit.crit ? 80 : 40, hit.crit ? 0.008 : 0.004);
    }
    if (result.killed) this.onMonsterKilled(result);
  }

  playPlayerSwing() {
    const homeX = this.playerHomeX;
    const homeY = this.player.y; // keep current idle-bob Y
    this.refreshWeapon();

    // Stop prior swing; keep idle bob running on Y
    if (this._playerSwingTween) this._playerSwingTween.stop();
    if (this._weaponSwingTween) this._weaponSwingTween.stop();
    this.player.x = homeX;
    this.player.angle = 0;
    this.weapon.setAngle(this.weaponRestAngle);

    // Whole character lunges + rotates into the hit (Tap Titans feel)
    this._playerSwingTween = this.tweens.add({
      targets: this.player,
      x: homeX + 36,
      angle: 18,
      duration: 90,
      yoyo: true,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.player.x = homeX;
        this.player.angle = 0;
        this._playerSwingTween = null;
      },
    });

    // Crystal blade arcs with the character
    this._weaponSwingTween = this.tweens.add({
      targets: this.weapon,
      angle: 55,
      x: 52,
      y: -62,
      duration: 95,
      yoyo: true,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        this.weapon.setPosition(36, -78).setAngle(this.weaponRestAngle);
        this._weaponSwingTween = null;
      },
    });

    // Slash trail from the blade into the monster
    const mx = this.monsterHomeX ?? this.monster.x;
    const my = this.monsterHomeY ?? this.monster.y;
    if (this.textures.exists('slash')) {
      const slash = this.add.image(homeX + 70, homeY - 110, 'slash')
        .setDepth(15).setAlpha(0.95).setDisplaySize(120, 120).setAngle(-20);
      this.tweens.add({
        targets: slash,
        x: mx - 24,
        y: my,
        angle: 50,
        alpha: 0,
        displayWidth: 180,
        displayHeight: 180,
        duration: 170,
        ease: 'Cubic.easeOut',
        onComplete: () => slash.destroy(),
      });
    }
  }

  playMonsterHit(crit) {
    const homeX = this.monsterHomeX ?? this.monster.x;
    const homeY = this.monsterHomeY ?? this.monster.y;
    const knock = crit ? 16 : 10;
    // Reset to home each hit so stacked knockbacks can't shove the foe off-screen
    if (this._monsterHitTween) this._monsterHitTween.stop();
    this.monster.setPosition(homeX, homeY);
    this.monster.setTint(crit ? COLORS.cyan : 0xffffff);
    this._monsterHitTween = this.tweens.add({
      targets: this.monster,
      x: homeX + knock,
      duration: 55,
      yoyo: true,
      onComplete: () => {
        this.monster.setPosition(homeX, homeY);
        this.monster.clearTint();
        this._monsterHitTween = null;
      },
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

    this.audio?.kill(wasBoss);
    if (this.gameState.data.settings.particles && !this.gameState.data.settings.reducedMotion) {
      const tint = this.theme?.particle || 0xe040fb;
      const emitter = this.add.particles(this.monster.x, this.monster.y, this.fxKey, {
        speed: { min: 70, max: 180 }, angle: { min: 200, max: 340 },
        scale: { start: 0.18, end: 0.04 }, lifespan: 750, quantity: wasBoss ? 18 : 10, emitting: false,
        tint,
      });
      emitter.explode(wasBoss ? 18 : 10);
      this.time.delayedCall(800, () => emitter.destroy());
    }

    this.tweens.add({
      targets: this.monster, alpha: 0, scale: 0.4, angle: 15, duration: 220, ease: 'Quad.easeIn',
      onComplete: () => {
        this.monster.angle = 0;
        const prevBest = this.gameState.data.highestStage;
        let toast = `+${formatNumber(gold)} gold`;
        this.audio?.gold();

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
