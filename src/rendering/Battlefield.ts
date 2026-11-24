import Phaser from 'phaser';
import type { AmbientKind, RealmDef } from '../content/types';
import { FX } from './art/fxTextures';
import { hexToInt } from './art/paint';

const AMBIENT: Record<AmbientKind, { tex: string; drift: 'up' | 'down' | 'float'; scale: [number, number]; speed: [number, number]; count: number; add: boolean }> = {
  wisps: { tex: FX.soft, drift: 'float', scale: [0.12, 0.4], speed: [10, 30], count: 26, add: true },
  shards: { tex: FX.shard, drift: 'float', scale: [0.25, 0.6], speed: [8, 24], count: 22, add: true },
  snow: { tex: FX.snow, drift: 'down', scale: [0.3, 0.9], speed: [40, 90], count: 70, add: false },
  embers: { tex: FX.ember, drift: 'up', scale: [0.25, 0.7], speed: [40, 110], count: 55, add: true },
  bubbles: { tex: FX.bubble, drift: 'up', scale: [0.25, 0.7], speed: [30, 70], count: 34, add: false },
  motes: { tex: FX.star, drift: 'float', scale: [0.15, 0.45], speed: [10, 30], count: 30, add: true },
};

/**
 * Layered realm environment: painted backdrop, drifting fog, pulsing light shafts, ambient
 * particles and a vignette. All layers are rebuilt on realm change.
 */
export class Battlefield {
  private readonly scene: Phaser.Scene;
  private bg: Phaser.GameObjects.Image | null = null;
  private fogBack: Phaser.GameObjects.TileSprite | null = null;
  private fogFront: Phaser.GameObjects.TileSprite | null = null;
  private beams: Phaser.GameObjects.Image[] = [];
  private ambient: Phaser.GameObjects.Particles.ParticleEmitter | null = null;
  private vignette: Phaser.GameObjects.Image | null = null;
  private groundGlow: Phaser.GameObjects.Image | null = null;
  private realm: RealmDef | null = null;
  private width = 720;
  private height = 1280;
  private groundY = 900;
  private time = 0;
  reducedEffects = false;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  setRealm(realm: RealmDef): void {
    this.realm = realm;
    this.destroyLayers();
    const s = this.scene;
    this.bg = s.add.image(0, 0, realm.background.key).setOrigin(0.5, 0).setDepth(0);
    const fog = hexToInt(realm.palette.fog);
    this.fogBack = s.add.tileSprite(0, 0, 1024, 256, FX.fog).setOrigin(0.5).setTint(fog).setAlpha(0.55).setDepth(1).setBlendMode(Phaser.BlendModes.SCREEN);
    this.groundGlow = s.add.image(0, 0, FX.soft).setTint(hexToInt(realm.palette.accent)).setAlpha(0.22).setBlendMode(Phaser.BlendModes.ADD).setDepth(2);
    const accent = hexToInt(realm.palette.accent);
    for (let i = 0; i < 3; i++) {
      const beam = s.add.image(0, 0, FX.beam).setOrigin(0.5, 0).setBlendMode(Phaser.BlendModes.ADD).setTint(i === 1 ? 0xffffff : accent).setAlpha(0.12).setDepth(2);
      this.beams.push(beam);
    }
    this.fogFront = s.add.tileSprite(0, 0, 1024, 256, FX.fog).setOrigin(0.5).setTint(fog).setAlpha(0.35).setDepth(60).setBlendMode(Phaser.BlendModes.SCREEN);
    this.vignette = s.add.image(0, 0, FX.vignette).setOrigin(0.5).setDepth(70);
    this.buildAmbient(realm);
    this.layout(this.width, this.height, this.groundY);
  }

  private buildAmbient(realm: RealmDef): void {
    const cfg = AMBIENT[realm.ambient.kind];
    const count = Math.round(cfg.count * realm.ambient.density * (this.reducedEffects ? 0.35 : 1));
    const colors = [hexToInt(realm.ambient.color), hexToInt(realm.ambient.secondary)];
    const life = 9000;
    const speedY =
      cfg.drift === 'up' ? { min: -cfg.speed[1], max: -cfg.speed[0] } : cfg.drift === 'down' ? { min: cfg.speed[0], max: cfg.speed[1] } : { min: -cfg.speed[1], max: cfg.speed[1] };
    this.ambient = this.scene.add.particles(0, 0, cfg.tex, {
      lifespan: life,
      speedX: { min: -cfg.speed[1] * 0.6, max: cfg.speed[1] * 0.6 },
      speedY,
      scale: { min: cfg.scale[0], max: cfg.scale[1] },
      // Fade in and out over each particle's life.
      alpha: {
        onEmit: () => 0,
        onUpdate: (_p: Phaser.GameObjects.Particles.Particle, _k: string, t: number) => Math.sin(t * Math.PI) * 0.9,
      },
      rotate: realm.ambient.kind === 'shards' ? { min: 0, max: 360 } : 0,
      tint: colors,
      frequency: life / Math.max(1, count),
      maxParticles: count + 4,
      blendMode: cfg.add ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL,
    });
    this.ambient.setDepth(55);
    this.updateAmbientZone();
    // Pre-warm so the realm doesn't start empty.
    this.ambient.fastForward(life * 0.6);
  }

  private updateAmbientZone(): void {
    if (!this.ambient) return;
    const top = this.realm?.ambient.kind === 'snow' ? -40 : this.height * 0.08;
    const rect = new Phaser.Geom.Rectangle(-20, top, this.width + 40, this.height * 0.8);
    this.ambient.clearEmitZones();
    this.ambient.addEmitZone({ type: 'random', source: rect as unknown as Phaser.Types.GameObjects.Particles.RandomZoneSource, quantity: 1 });
  }

  /** Positions every layer for the current view size and ground line. */
  layout(width: number, height: number, groundY: number): void {
    this.width = width;
    this.height = height;
    this.groundY = groundY;
    if (!this.realm || !this.bg) return;
    const tex = this.bg.texture.getSourceImage() as HTMLImageElement;
    const iw = tex.width || 720;
    const ih = tex.height || 1280;
    let scale = Math.max(width / iw, height / ih);
    let top = groundY + 30 - this.realm.background.groundAt * ih * scale;
    // Keep the image covering the whole view.
    if (top > 0) {
      scale = Math.max(scale, (groundY + 30) / (this.realm.background.groundAt * ih));
      top = Math.min(0, groundY + 30 - this.realm.background.groundAt * ih * scale);
    }
    if (top + ih * scale < height) top = height - ih * scale;
    this.bg.setScale(scale * 1.03);
    this.bg.setPosition(width / 2, top);
    this.fogBack?.setPosition(width / 2, groundY - 60).setSize(width + 200, 220).setTileScale(1.4, 1.4);
    this.fogFront?.setPosition(width / 2, groundY + 90).setSize(width + 200, 200).setTileScale(1.8, 1.4);
    this.groundGlow?.setPosition(width * 0.55, groundY).setScale(width / 64 * 0.9, 2.6);
    this.beams.forEach((b, i) => {
      b.setPosition(width * (0.25 + i * 0.27), -20).setScale(1.2 + i * 0.4, (groundY + 40) / 512).setAngle(-12 + i * 6);
    });
    this.vignette?.setPosition(width / 2, height / 2).setDisplaySize(width * 1.1, height * 1.06);
    this.updateAmbientZone();
  }

  update(dt: number): void {
    this.time += dt;
    if (this.fogBack) this.fogBack.tilePositionX += dt * 12;
    if (this.fogFront) this.fogFront.tilePositionX -= dt * 20;
    this.beams.forEach((b, i) => b.setAlpha(0.08 + 0.06 * Math.sin(this.time * (0.5 + i * 0.2) + i * 2)));
    if (this.bg && !this.reducedEffects) {
      // Slow breathing zoom gives the painted backdrop some depth.
      const k = 1.03 + Math.sin(this.time * 0.25) * 0.008;
      const base = this.bg.scaleX / (this.bg.getData('k') ?? 1.03);
      this.bg.setData('k', k);
      this.bg.setScale(base * k);
    }
  }

  setReducedEffects(reduced: boolean): void {
    if (this.reducedEffects === reduced) return;
    this.reducedEffects = reduced;
    if (this.realm) this.setRealm(this.realm);
  }

  private destroyLayers(): void {
    this.bg?.destroy();
    this.fogBack?.destroy();
    this.fogFront?.destroy();
    this.beams.forEach((b) => b.destroy());
    this.beams = [];
    this.ambient?.destroy();
    this.vignette?.destroy();
    this.groundGlow?.destroy();
    this.bg = null;
    this.ambient = null;
  }
}
