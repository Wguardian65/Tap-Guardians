import Phaser from 'phaser';
import { FX } from '../art/fxTextures';

interface PooledSprite {
  img: Phaser.GameObjects.Image;
  active: boolean;
  life: number;
  maxLife: number;
  startScale: number;
  endScale: number;
  startAlpha: number;
}

/** Slashes, sparks, crit bursts and death explosions. Sprites are pooled; particles reuse emitters. */
export class HitEffects {
  private readonly scene: Phaser.Scene;
  private readonly slashes: PooledSprite[] = [];
  private readonly rings: PooledSprite[] = [];
  private readonly sparks: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly glows: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly debris: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly souls: Phaser.GameObjects.Particles.ParticleEmitter;
  reducedEffects = false;

  constructor(scene: Phaser.Scene, depth: number) {
    this.scene = scene;
    for (let i = 0; i < 14; i++) this.slashes.push(this.makeSprite(FX.slash, depth + 2));
    for (let i = 0; i < 8; i++) this.rings.push(this.makeSprite(FX.ring, depth + 1));
    this.sparks = scene.add.particles(0, 0, FX.spark, {
      emitting: false,
      lifespan: { min: 180, max: 380 },
      speed: { min: 260, max: 720 },
      angle: { min: 0, max: 360 },
      rotate: { onEmit: (p?: Phaser.GameObjects.Particles.Particle) => (p ? Phaser.Math.RadToDeg(Math.atan2(p.velocityY, p.velocityX)) : 0) },
      scale: { start: 0.7, end: 0.1 },
      alpha: { start: 1, end: 0 },
      gravityY: 600,
      blendMode: Phaser.BlendModes.ADD,
    });
    this.sparks.setDepth(depth + 3);
    this.glows = scene.add.particles(0, 0, FX.soft, {
      emitting: false,
      lifespan: { min: 200, max: 420 },
      speed: { min: 30, max: 140 },
      scale: { start: 1.6, end: 0.2 },
      alpha: { start: 0.85, end: 0 },
      blendMode: Phaser.BlendModes.ADD,
    });
    this.glows.setDepth(depth + 2);
    this.debris = scene.add.particles(0, 0, FX.shard, {
      emitting: false,
      lifespan: { min: 500, max: 900 },
      speed: { min: 200, max: 620 },
      angle: { min: 200, max: 340 },
      rotate: { min: 0, max: 360 },
      scale: { start: 0.9, end: 0.2 },
      alpha: { start: 1, end: 0 },
      gravityY: 1100,
    });
    this.debris.setDepth(depth + 1);
    this.souls = scene.add.particles(0, 0, FX.soft, {
      emitting: false,
      lifespan: { min: 700, max: 1300 },
      speedX: { min: -60, max: 60 },
      speedY: { min: -260, max: -90 },
      scale: { start: 0.9, end: 0 },
      alpha: { start: 0.9, end: 0 },
      blendMode: Phaser.BlendModes.ADD,
    });
    this.souls.setDepth(depth + 2);
  }

  private makeSprite(tex: string, depth: number): PooledSprite {
    const img = this.scene.add.image(0, 0, tex).setVisible(false).setBlendMode(Phaser.BlendModes.ADD).setDepth(depth);
    return { img, active: false, life: 0, maxLife: 0, startScale: 1, endScale: 1, startAlpha: 1 };
  }

  private take(pool: PooledSprite[]): PooledSprite {
    return pool.find((p) => !p.active) ?? pool.reduce((a, b) => (a.life / a.maxLife > b.life / b.maxLife ? a : b));
  }

  /**
   * @param textureKey Optional painted slash (trail / weapon skin). When present and loaded, the
   * sprite uses that texture without a tint so the painted colour shows. Otherwise FX.slash is tinted.
   */
  slash(x: number, y: number, angleDeg: number, crit: boolean, tint: number, textureKey?: string): void {
    const painted = textureKey && this.scene.textures.exists(textureKey) ? textureKey : null;
    const key = painted ?? FX.slash;
    const color = painted ? 0xffffff : crit ? 0xffd27a : tint;
    const s = this.take(this.slashes);
    s.active = true;
    s.life = 0;
    s.maxLife = crit ? 0.26 : 0.18;
    s.startScale = crit ? 0.75 : 0.5;
    s.endScale = crit ? 1.15 : 0.8;
    s.startAlpha = 1;
    s.img
      .setTexture(key)
      .setPosition(x, y)
      .setAngle(angleDeg)
      .setTint(color)
      .setVisible(true)
      .setAlpha(1)
      .setScale(s.startScale, s.startScale * 0.8);
    if (crit && !this.reducedEffects) {
      const s2 = this.take(this.slashes);
      s2.active = true;
      s2.life = 0;
      s2.maxLife = 0.24;
      s2.startScale = 0.6;
      s2.endScale = 1;
      s2.startAlpha = 0.9;
      s2.img
        .setTexture(key)
        .setPosition(x, y)
        .setAngle(angleDeg + 70 + Math.random() * 30)
        .setTint(painted ? 0xffffff : 0xffffff)
        .setVisible(true)
        .setAlpha(0.9)
        .setScale(0.6);
    }
  }

  impact(x: number, y: number, crit: boolean, tint: number): void {
    const n = this.reducedEffects ? 3 : crit ? 14 : 7;
    this.sparks.particleTint = crit ? 0xffd27a : tint;
    this.sparks.explode(n, x, y);
    this.glows.particleTint = crit ? 0xffb347 : tint;
    this.glows.explode(this.reducedEffects ? 1 : crit ? 4 : 2, x, y);
    if (crit) this.ring(x, y, 0xffd27a, 0.15, 1.1, 0.3);
  }

  /** A critical hit: a white-gold flash with a red-gold double ring and a spray of extra sparks. */
  critBurst(x: number, y: number): void {
    this.ring(x, y, 0xfff2c4, 0.1, 0.8, 0.18);
    this.ring(x, y, 0xff6a2a, 0.2, 1.6, 0.36);
    this.sparks.particleTint = 0xfff0b0;
    this.sparks.explode(10, x, y);
  }

  ring(x: number, y: number, tint: number, from: number, to: number, seconds: number): void {
    const r = this.take(this.rings);
    r.active = true;
    r.life = 0;
    r.maxLife = seconds;
    r.startScale = from;
    r.endScale = to;
    r.startAlpha = 1;
    r.img.setPosition(x, y).setTint(tint).setVisible(true).setAlpha(1).setScale(from);
  }

  death(x: number, y: number, primary: number, accent: number, big: boolean): void {
    const k = this.reducedEffects ? 0.35 : 1;
    this.debris.particleTint = primary;
    this.debris.explode(Math.round((big ? 30 : 16) * k), x, y);
    this.glows.particleTint = accent;
    this.glows.explode(Math.round((big ? 14 : 7) * k), x, y);
    this.souls.particleTint = accent;
    this.souls.explode(Math.round((big ? 24 : 10) * k), x, y);
    this.ring(x, y, accent, 0.2, big ? 3 : 1.8, big ? 0.6 : 0.4);
  }

  /** Boss slam onto the field: ground rings + rising souls. */
  bossEntrance(x: number, groundY: number, accent: number): void {
    const k = this.reducedEffects ? 0.4 : 1;
    this.ring(x, groundY, accent, 0.35, 4.2, 0.85);
    this.ring(x, groundY, 0xffffff, 0.2, 2.4, 0.45);
    this.debris.particleTint = accent;
    this.debris.explode(Math.round(22 * k), x, groundY - 20);
    this.souls.particleTint = accent;
    this.souls.explode(Math.round(18 * k), x, groundY - 40);
    this.glows.particleTint = accent;
    this.glows.explode(Math.round(10 * k), x, groundY - 30);
  }

  /** Short cast telegraph around a boss before an ability lands. */
  telegraph(x: number, y: number, tint: number, heavy = false): void {
    const k = this.reducedEffects ? 0.45 : 1;
    this.ring(x, y, tint, 0.25, heavy ? 3.6 : 2.2, heavy ? 0.7 : 0.4);
    this.glows.particleTint = tint;
    this.glows.explode(Math.round((heavy ? 8 : 4) * k), x, y);
    if (!this.reducedEffects) {
      this.sparks.particleTint = tint;
      this.sparks.explode(Math.round((heavy ? 16 : 8) * k), x, y);
    }
  }

  /** Extra sparks when a high-tier weapon lands a blow. */
  weaponBurst(x: number, y: number, tint: number, tier: number): void {
    if (this.reducedEffects || tier < 1) return;
    const n = 4 + tier * 3;
    this.sparks.particleTint = tint;
    this.sparks.explode(n, x, y);
    this.glows.particleTint = tint;
    this.glows.explode(1 + tier, x, y);
    if (tier >= 2) this.ring(x, y, tint, 0.12, 0.85 + tier * 0.15, 0.22);
  }

  update(dt: number): void {
    for (const pool of [this.slashes, this.rings]) {
      for (const s of pool) {
        if (!s.active) continue;
        s.life += dt;
        const t = s.life / s.maxLife;
        if (t >= 1) {
          s.active = false;
          s.img.setVisible(false);
          continue;
        }
        const e = 1 - (1 - t) ** 2;
        const sc = s.startScale + (s.endScale - s.startScale) * e;
        if (pool === this.slashes) s.img.setScale(sc, sc * (0.8 - 0.4 * t));
        else s.img.setScale(sc);
        s.img.setAlpha(s.startAlpha * (1 - t * t));
      }
    }
  }
}
