import Phaser from 'phaser';
import { FX } from '../art/fxTextures';

export interface AbilityStage {
  viewW: number;
  viewH: number;
  groundY: number;
  guardian: { x: number; y: number; height: number };
  monster: { x: number; y: number };
  companions: { x: number; y: number }[];
}

interface Look {
  title: string;
  color: number;
  hot: number;
  aura: { tex: string; scale: [number, number]; speed: [number, number]; gravity: number; blend: boolean };
}

const LOOKS: Record<string, Look> = {
  'rally-cry': { title: 'RALLY CRY!', color: 0xff8a3d, hot: 0xffe2a0, aura: { tex: FX.ember, scale: [0.7, 1.3], speed: [50, 120], gravity: -40, blend: true } },
  'keen-eye': { title: 'KEEN EYE!', color: 0x59e6ff, hot: 0xeafcff, aura: { tex: FX.star, scale: [0.16, 0.34], speed: [20, 60], gravity: -20, blend: true } },
  frenzy: { title: 'FRENZY!', color: 0xff3f2a, hot: 0xffc36b, aura: { tex: FX.ember, scale: [0.8, 1.5], speed: [80, 170], gravity: -90, blend: true } },
  'treasure-sense': { title: 'TREASURE SENSE!', color: 0xffd23f, hot: 0xfff3b0, aura: { tex: FX.star, scale: [0.18, 0.38], speed: [20, 70], gravity: 30, blend: true } },
};

const TITLE_STYLE: Phaser.Types.GameObjects.Text.TextStyle = {
  fontFamily: '"Lilita One", "Trebuchet MS", sans-serif',
  fontSize: '76px',
  color: '#ffffff',
  stroke: '#1a0f24',
  strokeThickness: 12,
};

/**
 * Signature cast animations for the four abilities, plus a light aura on the Guardian for as long as
 * an ability is active. Casts are rare, so their sprites are created on demand and destroyed by tweens.
 */
export class AbilityFx {
  private readonly scene: Phaser.Scene;
  private readonly depth: number;
  private readonly auras = new Map<string, Phaser.GameObjects.Particles.ParticleEmitter>();
  private readonly rings = new Map<string, Phaser.GameObjects.Image>();
  private readonly bursts: Record<'ember' | 'spark' | 'star' | 'soft', Phaser.GameObjects.Particles.ParticleEmitter>;
  private readonly veil: Phaser.GameObjects.Rectangle;
  private active = new Set<string>();
  private zoneHeight = 0;
  private time = 0;
  reducedEffects = false;
  textResolution = 1;

  constructor(scene: Phaser.Scene, depth: number) {
    this.scene = scene;
    this.depth = depth;
    this.veil = scene.add.rectangle(0, 0, 10, 10, 0x000000, 1).setOrigin(0).setDepth(depth - 6).setAlpha(0);
    const burst = (tex: string, config: Phaser.Types.GameObjects.Particles.ParticleEmitterConfig) =>
      scene.add.particles(0, 0, tex, { emitting: false, blendMode: Phaser.BlendModes.ADD, ...config }).setDepth(depth + 3);
    this.bursts = {
      ember: burst(FX.ember, { lifespan: { min: 600, max: 1300 }, speed: { min: 140, max: 520 }, angle: { min: 215, max: 325 }, scale: { start: 1.7, end: 0.1 }, alpha: { start: 1, end: 0 }, gravityY: 160 }),
      spark: burst(FX.spark, {
        lifespan: { min: 260, max: 560 },
        speed: { min: 380, max: 900 },
        angle: { min: 0, max: 360 },
        rotate: { onEmit: (p?: Phaser.GameObjects.Particles.Particle) => (p ? Phaser.Math.RadToDeg(Math.atan2(p.velocityY, p.velocityX)) : 0) },
        scale: { start: 1, end: 0.1 },
        alpha: { start: 1, end: 0 },
      }),
      star: burst(FX.star, { lifespan: { min: 600, max: 1200 }, speed: { min: 80, max: 380 }, angle: { min: 0, max: 360 }, scale: { start: 0.5, end: 0 }, alpha: { start: 1, end: 0 }, rotate: { min: 0, max: 180 }, gravityY: 120 }),
      soft: burst(FX.soft, { lifespan: { min: 300, max: 700 }, speed: { min: 40, max: 240 }, angle: { min: 0, max: 360 }, scale: { start: 2.2, end: 0.2 }, alpha: { start: 0.8, end: 0 } }),
    };
    for (const [id, look] of Object.entries(LOOKS)) {
      const a = look.aura;
      const emitter = scene.add
        .particles(0, 0, a.tex, {
          emitting: false,
          frequency: 90,
          lifespan: { min: 700, max: 1300 },
          speedY: { min: -a.speed[1], max: -a.speed[0] },
          speedX: { min: -30, max: 30 },
          gravityY: a.gravity,
          scale: { start: a.scale[1], end: 0 },
          alpha: { start: 0.9, end: 0 },
          tint: look.color,
          blendMode: Phaser.BlendModes.ADD,
        })
        .setDepth(depth - 4);
      this.auras.set(id, emitter);
      this.rings.set(id, scene.add.image(0, 0, FX.ring).setTint(look.color).setBlendMode(Phaser.BlendModes.ADD).setDepth(depth - 5).setVisible(false));
    }
  }

  layout(w: number, h: number): void {
    this.veil.setSize(w, h);
  }

  /** Marks which abilities are running so their auras follow the Guardian. */
  setActive(ids: string[]): void {
    this.active = new Set(ids);
    for (const [id, emitter] of this.auras) {
      const on = this.active.has(id) && !this.reducedEffects;
      emitter.emitting = on;
      this.rings.get(id)?.setVisible(on);
    }
  }

  update(dt: number, guardian: { x: number; y: number; height: number }): void {
    this.time += dt;
    let slot = 0;
    for (const id of this.active) {
      const emitter = this.auras.get(id);
      const ring = this.rings.get(id);
      if (!emitter || !ring || this.reducedEffects) continue;
      const w = guardian.height * 0.34;
      emitter.setPosition(guardian.x, guardian.y - guardian.height * 0.05);
      if (this.zoneHeight !== guardian.height) {
        for (const e of this.auras.values()) {
          e.clearEmitZones();
          e.addEmitZone({ type: 'random', source: new Phaser.Geom.Ellipse(0, 0, w * 2, guardian.height * 0.5) as unknown as Phaser.Types.GameObjects.Particles.RandomZoneSource, quantity: 1 });
        }
        this.zoneHeight = guardian.height;
      }
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 4 + slot * 1.7);
      const s = (guardian.height / 256) * (1.0 + slot * 0.3 + pulse * 0.18);
      ring.setPosition(guardian.x, guardian.y + 4).setScale(s, s * 0.34).setAlpha(0.35 + pulse * 0.3);
      slot++;
    }
  }

  cast(id: string, stage: AbilityStage): void {
    const look = LOOKS[id];
    if (!look) return;
    const rich = !this.reducedEffects;
    this.title(look, stage);
    switch (id) {
      case 'rally-cry':
        this.rallyCry(look, stage, rich);
        break;
      case 'keen-eye':
        this.keenEye(look, stage, rich);
        break;
      case 'frenzy':
        this.frenzy(look, stage, rich);
        break;
      case 'treasure-sense':
        this.treasureSense(look, stage, rich);
        break;
    }
  }

  // ------------------------------------------------------------------ casts

  private rallyCry(look: Look, st: AbilityStage, rich: boolean): void {
    const { x, y, height } = st.guardian;
    const chest = y - height * 0.5;
    this.flash(look.hot, 0.32, 260);
    this.groundWave(x, y + 6, look.color, st.viewW / 256 * 1.5, 0.55, 0);
    if (!rich) return;
    this.groundWave(x, y + 6, look.hot, st.viewW / 256 * 1.2, 0.5, 140);
    this.rays(x, chest, look.color, 14, height * 0.016, 0.55, -90, 220);
    this.pillar(x, y, look.hot, height * 2.6, 0.9);
    this.bursts.ember.particleTint = look.color;
    this.bursts.ember.explode(34, x, chest);
    this.bursts.soft.particleTint = look.hot;
    this.bursts.soft.explode(6, x, chest);
    this.scene.cameras.main.shake(260, 0.006);
  }

  private keenEye(look: Look, st: AbilityStage, rich: boolean): void {
    const { x, y, height } = st.guardian;
    const eye = { x, y: y - height * 0.84 };
    const target = st.monster;
    this.dim(0.38, 900);
    this.glint(eye.x, eye.y, look, height / 120);
    this.line(eye.x, eye.y, target.x, target.y, look.color, 340);
    // The reticle closes in on the monster, then locks with a flash.
    const ring = this.add(FX.ring, target.x, target.y, look.color).setScale(2.6).setAlpha(0);
    const inner = this.add(FX.ring, target.x, target.y, look.hot).setScale(1.5).setAlpha(0);
    this.scene.tweens.add({ targets: ring, scale: 0.7, alpha: { from: 0, to: 1 }, duration: 380, ease: 'Cubic.easeIn' });
    this.scene.tweens.add({ targets: inner, scale: 0.45, alpha: { from: 0, to: 1 }, duration: 380, delay: 60, ease: 'Cubic.easeIn' });
    for (let i = 0; i < 4; i++) {
      const tick = this.add(FX.spark, target.x, target.y, look.hot).setAngle(i * 90).setAlpha(0);
      const off = 170;
      const dx = Math.cos((i * Math.PI) / 2);
      const dy = Math.sin((i * Math.PI) / 2);
      tick.setPosition(target.x + dx * off, target.y + dy * off).setScale(1.2, 0.9);
      this.scene.tweens.add({ targets: tick, x: target.x + dx * 46, y: target.y + dy * 46, alpha: { from: 0, to: 1 }, duration: 380, ease: 'Cubic.easeIn', onComplete: () => tick.destroy() });
    }
    this.scene.time.delayedCall(380, () => {
      this.flash(look.hot, 0.4, 200);
      const star = this.add(FX.star, target.x, target.y, 0xffffff).setScale(0.4).setAlpha(1);
      this.scene.tweens.add({ targets: star, scale: 3.2, angle: 90, alpha: 0, duration: 520, ease: 'Cubic.easeOut', onComplete: () => star.destroy() });
      this.scene.tweens.add({ targets: [ring, inner], scale: 3.4, alpha: 0, duration: 420, ease: 'Cubic.easeOut', onComplete: () => { ring.destroy(); inner.destroy(); } });
      if (rich) {
        this.bursts.spark.particleTint = look.hot;
        this.bursts.spark.explode(18, target.x, target.y);
        this.scene.cameras.main.shake(180, 0.005);
      }
    });
  }

  private frenzy(look: Look, st: AbilityStage, rich: boolean): void {
    const { x, y, height } = st.guardian;
    this.flash(look.color, 0.3, 280);
    this.sweep(st, look.color, 0.7);
    const spots = st.companions.length > 0 ? st.companions : [{ x: x - 120, y }, { x: x + 120, y }];
    spots.forEach((c, i) => {
      this.scene.time.delayedCall(60 + i * 70, () => {
        this.groundWave(c.x, c.y + 4, look.color, 0.9, 0.5, 0);
        this.pillar(c.x, c.y, look.hot, height * 1.9, 0.85);
        if (!rich) return;
        this.bursts.ember.particleTint = look.hot;
        this.bursts.ember.explode(14, c.x, c.y - 30);
      });
    });
    this.groundWave(x, y + 6, look.hot, 1.4, 0.5, 0);
    if (rich) {
      this.rays(x, y - height * 0.5, look.color, 10, height * 0.012, 0.45, 0, 260);
      this.scene.cameras.main.shake(340, 0.007);
    }
  }

  private treasureSense(look: Look, st: AbilityStage, rich: boolean): void {
    const { x, y, height } = st.guardian;
    this.flash(look.hot, 0.28, 300);
    this.groundWave(x, y + 6, look.color, 1.6, 0.55, 0);
    this.bursts.star.particleTint = look.hot;
    this.bursts.star.explode(rich ? 26 : 8, x, y - height * 0.5);
    this.shimmer(st, look);
    if (!rich) return;
    const coins = 30;
    for (let i = 0; i < coins; i++) {
      const cx = Phaser.Math.Between(30, st.viewW - 30);
      const land = Phaser.Math.Between(st.groundY - 40, st.groundY + 90);
      const coin = this.scene.add.image(cx, -40 - Math.random() * 260, FX.coin).setDepth(this.depth + 2).setScale(0.55 + Math.random() * 0.3).setAlpha(0);
      this.scene.tweens.add({ targets: coin, y: land, duration: 620 + Math.random() * 520, delay: i * 28, ease: 'Quad.easeIn', onStart: () => coin.setAlpha(1) });
      this.scene.tweens.add({ targets: coin, scaleX: coin.scaleX * 0.12, duration: 110 + Math.random() * 80, yoyo: true, repeat: 8, delay: i * 28 });
      this.scene.time.delayedCall(i * 28 + 1200, () => {
        this.bursts.star.particleTint = look.hot;
        this.bursts.star.explode(2, cx, land);
        this.scene.tweens.killTweensOf(coin);
        this.scene.tweens.add({ targets: coin, alpha: 0, y: land - 18, duration: 260, onComplete: () => coin.destroy() });
      });
    }
  }

  // ------------------------------------------------------------- building blocks

  private add(tex: string, x: number, y: number, tint: number): Phaser.GameObjects.Image {
    return this.scene.add.image(x, y, tex).setTint(tint).setBlendMode(Phaser.BlendModes.ADD).setDepth(this.depth + 2);
  }

  private title(look: Look, st: AbilityStage): void {
    const y = Math.max(190, st.groundY * 0.36);
    const glow = this.add(FX.soft, st.viewW / 2, y, look.color).setScale(st.viewW / 64 * 0.85, 2.4).setAlpha(0);
    const text = this.scene.add
      .text(st.viewW / 2, y, look.title, TITLE_STYLE)
      .setOrigin(0.5)
      .setDepth(this.depth + 5)
      .setResolution(this.textResolution)
      .setColor(`#${look.hot.toString(16).padStart(6, '0')}`)
      .setStroke('#1a0f24', 12)
      .setScale(2.1)
      .setAlpha(0);
    const fit = Math.min(1, (st.viewW * 0.9) / Math.max(1, text.width));
    this.scene.tweens.add({ targets: text, scale: fit, alpha: 1, duration: 170, ease: 'Back.easeOut' });
    this.scene.tweens.add({ targets: glow, alpha: 0.7, duration: 170 });
    this.scene.tweens.add({
      targets: [text, glow],
      alpha: 0,
      y: `-=${40}`,
      delay: 780,
      duration: 420,
      ease: 'Quad.easeIn',
      onComplete: () => {
        text.destroy();
        glow.destroy();
      },
    });
  }

  private flash(color: number, alpha: number, ms: number): void {
    this.veil.setFillStyle(color, 1).setAlpha(alpha).setBlendMode(Phaser.BlendModes.ADD);
    this.scene.tweens.killTweensOf(this.veil);
    this.scene.tweens.add({ targets: this.veil, alpha: 0, duration: ms, ease: 'Quad.easeOut' });
  }

  private dim(alpha: number, ms: number): void {
    const v = this.scene.add.rectangle(0, 0, this.veil.width, this.veil.height, 0x02050c, 1).setOrigin(0).setDepth(this.depth - 6).setAlpha(0);
    this.scene.tweens.add({ targets: v, alpha, duration: 160, yoyo: true, hold: Math.max(0, ms - 320), ease: 'Quad.easeOut', onComplete: () => v.destroy() });
  }

  /** A flattened ring racing outwards along the ground. */
  private groundWave(x: number, y: number, color: number, to: number, seconds: number, delayMs: number): void {
    const ring = this.add(FX.ring, x, y, color).setScale(0.1, 0.034).setAlpha(0);
    this.scene.tweens.add({
      targets: ring,
      scaleX: to,
      scaleY: to * 0.34,
      duration: seconds * 1000,
      delay: delayMs,
      ease: 'Cubic.easeOut',
      onStart: () => ring.setAlpha(0.95),
      onUpdate: (tw) => ring.setAlpha(0.95 * (1 - tw.progress)),
      onComplete: () => ring.destroy(),
    });
  }

  /** Streaks fanning out from a point. `centerDeg` is the direction of the fan's middle; 0 fans a full circle. */
  private rays(x: number, y: number, color: number, count: number, width: number, alpha: number, centerDeg: number, ms: number): void {
    for (let i = 0; i < count; i++) {
      const deg = centerDeg === 0 ? (i / count) * 360 : centerDeg + (i / (count - 1) - 0.5) * 150;
      const beam = this.add(FX.beam, x, y, color).setOrigin(0.5, 0).setAngle(deg - 90).setScale(width, 0.05).setAlpha(alpha);
      this.scene.tweens.add({ targets: beam, scaleY: 1.2 + Math.random() * 0.6, alpha: 0, duration: ms, ease: 'Cubic.easeOut', onComplete: () => beam.destroy() });
    }
  }

  private pillar(x: number, y: number, color: number, height: number, alpha: number): void {
    const p = this.add(FX.beam, x, y, color).setOrigin(0.5, 1).setScale(0.35, 0.05).setAlpha(alpha);
    this.scene.tweens.add({ targets: p, scaleY: height / 512, scaleX: 0.7, alpha: 0, duration: 520, ease: 'Cubic.easeOut', onComplete: () => p.destroy() });
  }

  private line(x0: number, y0: number, x1: number, y1: number, color: number, ms: number): void {
    const len = Math.hypot(x1 - x0, y1 - y0);
    const l = this.add(FX.spark, x0, y0, color).setOrigin(0, 0.5).setRotation(Math.atan2(y1 - y0, x1 - x0)).setScale(len / 96, 0.7).setAlpha(0);
    this.scene.tweens.add({ targets: l, alpha: { from: 1, to: 0 }, scaleY: 0.1, duration: ms, ease: 'Quad.easeOut', onComplete: () => l.destroy() });
  }

  private glint(x: number, y: number, look: Look, k: number): void {
    const star = this.add(FX.star, x, y, look.hot).setScale(0.1).setAlpha(1);
    this.scene.tweens.add({ targets: star, scale: 1.7 * k, angle: 60, duration: 220, ease: 'Back.easeOut', yoyo: true, onComplete: () => star.destroy() });
  }

  /** A band of fire washing across the party's feet. */
  private sweep(st: AbilityStage, color: number, alpha: number): void {
    const band = this.add(FX.soft, -80, st.groundY + 30, color).setScale(3.2, 3).setAlpha(alpha);
    this.scene.tweens.add({ targets: band, x: st.viewW + 80, duration: 560, ease: 'Sine.easeInOut', onComplete: () => band.destroy() });
    this.scene.tweens.add({ targets: band, alpha: { from: 0, to: alpha }, duration: 120, yoyo: true, hold: 300 });
  }

  /** A soft diagonal sheen of light crossing the whole scene. */
  private shimmer(st: AbilityStage, look: Look): void {
    const sheen = this.add(FX.beam, -120, st.viewH * 0.1, look.hot).setOrigin(0.5, 0.5).setAngle(-22).setScale(2.6, st.viewH / 330).setAlpha(0.32);
    this.scene.tweens.add({ targets: sheen, x: st.viewW + 160, duration: 760, ease: 'Sine.easeInOut', onComplete: () => sheen.destroy() });
  }
}
