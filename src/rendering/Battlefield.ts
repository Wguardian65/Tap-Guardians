import Phaser from 'phaser';
import type { AmbientKind, RealmDef } from '../content/types';
import { FX } from './art/fxTextures';
import { getScene } from './art/backgrounds';
import { hexToInt } from './art/paint';
import { SceneBackdrop, type PerchPlacement } from './SceneBackdrop';

const AMBIENT: Record<AmbientKind, { tex: string; drift: 'up' | 'down' | 'float'; scale: [number, number]; speed: [number, number]; count: number; add: boolean }> = {
  wisps: { tex: FX.soft, drift: 'float', scale: [0.12, 0.4], speed: [10, 30], count: 26, add: true },
  shards: { tex: FX.shard, drift: 'float', scale: [0.25, 0.6], speed: [8, 24], count: 22, add: true },
  snow: { tex: FX.snow, drift: 'down', scale: [0.3, 0.9], speed: [40, 90], count: 70, add: false },
  embers: { tex: FX.ember, drift: 'up', scale: [0.25, 0.7], speed: [40, 110], count: 55, add: true },
  bubbles: { tex: FX.bubble, drift: 'up', scale: [0.25, 0.7], speed: [30, 70], count: 34, add: false },
  motes: { tex: FX.star, drift: 'float', scale: [0.15, 0.45], speed: [10, 30], count: 30, add: true },
};

/**
 * The painted backdrop with static light shafts and a vignette baked in once per realm. Every
 * full-screen layer costs fill rate on phones, so the things that never move are flattened here.
 */
function litBackdrop(scene: Phaser.Scene, realm: RealmDef): string {
  const key = `${realm.background.key}:lit`;
  if (scene.textures.exists(key)) return key;
  const src = scene.textures.get(realm.background.key).getSourceImage() as HTMLImageElement;
  const w = src.width || 720;
  const h = src.height || 1280;
  const tex = scene.textures.createCanvas(key, w, h);
  if (!tex) return realm.background.key;
  const ctx = tex.getContext();
  ctx.drawImage(src, 0, 0, w, h);
  const accent = realm.palette.accent;
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.translate(w * (0.25 + i * 0.27), -20);
    ctx.rotate(((-12 + i * 6) * Math.PI) / 180);
    const g = ctx.createLinearGradient(0, 0, 0, h * 0.8);
    g.addColorStop(0, i === 1 ? 'rgba(255,255,255,0.1)' : hexAlpha(accent, 0.1));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    const bw = w * (0.1 + i * 0.03);
    ctx.fillRect(-bw / 2, 0, bw, h * 0.8);
    ctx.restore();
  }
  ctx.globalCompositeOperation = 'source-over';
  const v = ctx.createRadialGradient(w / 2, h / 2, h * 0.2, w / 2, h / 2, h * 0.68);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(0.6, 'rgba(0,0,0,0.22)');
  v.addColorStop(1, 'rgba(0,0,0,0.8)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, w, h);
  tex.refresh();
  return key;
}

function hexAlpha(hex: string, alpha: number): string {
  const n = parseInt(hex.replace('#', ''), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

/**
 * Layered realm environment: painted backdrop, drifting fog, ambient particles and a ground glow.
 * All layers are rebuilt on realm change.
 */
/** Violet multiply for corrupted realms (the same colour the old full-screen veil used). */
const CORRUPTION_TINT = 0xb48ad0;

export class Battlefield {
  private readonly scene: Phaser.Scene;
  private bg: Phaser.GameObjects.Image | null = null;
  private backdrop: SceneBackdrop | null = null;
  private fogBack: Phaser.GameObjects.TileSprite | null = null;
  private fogFront: Phaser.GameObjects.TileSprite | null = null;
  private ambient: Phaser.GameObjects.Particles.ParticleEmitter | null = null;
  /** Seasonal weather on top of the realm's own ambience (snow, rising lanterns). Survives realm changes. */
  private seasonFx: Phaser.GameObjects.Particles.ParticleEmitter | null = null;
  private seasonKind: 'snow' | 'lanterns' | null = null;
  private groundGlow: Phaser.GameObjects.Image | null = null;
  private realm: RealmDef | null = null;
  private width = 720;
  private height = 1280;
  private groundY = 900;
  private time = 0;
  reducedEffects = false;
  /** Slow-device mode: drift fog and ambient particles are skipped (set from the frame-rate watch in main.ts). */
  private lite = false;
  /** Corrupted realms (past the first loop) tint the backdrop violet; a tint costs nothing extra to draw. */
  private corrupted = false;
  animatedBackgrounds = true;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  setRealm(realm: RealmDef): void {
    this.realm = realm;
    this.destroyLayers();
    const s = this.scene;
    const def = getScene(realm.id);
    if (def && s.textures.exists(def.atlas)) {
      this.backdrop = new SceneBackdrop(s, def, this.animatedBackgrounds);
      if (this.animatedBackgrounds) this.buildAmbient(realm);
      this.layout(this.width, this.height, this.groundY);
      return;
    }
    this.bg = s.add.image(0, 0, litBackdrop(s, realm)).setOrigin(0.5, 0).setDepth(0);
    const fog = hexToInt(realm.palette.fog);
    this.fogBack = s.add.tileSprite(0, 0, 1024, 256, FX.fog).setOrigin(0.5).setTint(fog).setAlpha(0.55).setDepth(1).setBlendMode(Phaser.BlendModes.SCREEN);
    this.groundGlow = s.add.image(0, 0, FX.soft).setTint(hexToInt(realm.palette.accent)).setAlpha(0.22).setBlendMode(Phaser.BlendModes.ADD).setDepth(2);
    this.fogFront = s.add.tileSprite(0, 0, 1024, 256, FX.fog).setOrigin(0.5).setTint(fog).setAlpha(0.35).setDepth(60).setBlendMode(Phaser.BlendModes.SCREEN);
    this.buildAmbient(realm);
    this.applyLook();
    this.layout(this.width, this.height, this.groundY);
  }

  /** Lite mode and the Corruption tint, re-applied whenever the layers are rebuilt. */
  private applyLook(): void {
    this.fogBack?.setVisible(!this.lite);
    this.fogFront?.setVisible(!this.lite);
    this.ambient?.setVisible(!this.lite);
    if (this.lite) this.ambient?.pause();
    else this.ambient?.resume();
    if (this.corrupted) this.bg?.setTint(CORRUPTION_TINT);
    else this.bg?.clearTint();
  }

  setLite(on: boolean): void {
    if (this.lite === on) return;
    this.lite = on;
    this.applyLook();
    // Thinner snow on slow devices (rebuilt at the new count).
    if (this.seasonFx) {
      const kind = this.seasonKind;
      this.setSeasonWeather(null);
      this.setSeasonWeather(kind);
    }
  }

  setCorrupted(on: boolean): void {
    if (this.corrupted === on) return;
    this.corrupted = on;
    this.applyLook();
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
  /** Sets the seasonal weather (snow falling, lanterns rising) or turns it off. Cheap to call every frame. */
  setSeasonWeather(kind: 'snow' | 'lanterns' | null): void {
    if (kind === this.seasonKind && !!kind === !!this.seasonFx) return;
    this.seasonFx?.destroy();
    this.seasonFx = null;
    this.seasonKind = kind;
    if (!kind) return;
    const lite = this.reducedEffects || this.lite;
    if (kind === 'snow') {
      const count = lite ? 25 : 70;
      const life = 11000;
      this.seasonFx = this.scene.add.particles(0, 0, FX.snow, {
        lifespan: life,
        speedX: { min: -35, max: 35 },
        speedY: { min: 90, max: 150 },
        scale: { min: 0.9, max: 1.9 },
        alpha: {
          onEmit: () => 0,
          onUpdate: (_p: Phaser.GameObjects.Particles.Particle, _k: string, t: number) => Math.min(1, Math.sin(t * Math.PI) * 1.4) * 0.85,
        },
        tint: [0xffffff, 0xdff4ff],
        frequency: life / count,
        maxParticles: count + 4,
      });
    } else {
      // Paper lanterns: warm glows drifting slowly up with a little sway, fading in and out.
      const count = lite ? 8 : 18;
      const life = 11000;
      this.seasonFx = this.scene.add.particles(0, 0, FX.soft, {
        lifespan: life,
        speedX: { min: -12, max: 12 },
        speedY: { min: -55, max: -30 },
        scale: { min: 0.35, max: 0.8 },
        alpha: {
          onEmit: () => 0,
          onUpdate: (_p: Phaser.GameObjects.Particles.Particle, _k: string, t: number) => Math.min(1, Math.sin(t * Math.PI) * 1.6) * 0.75,
        },
        tint: [0xff5a3c, 0xffb347, 0xffd27a, 0xe8303a],
        blendMode: Phaser.BlendModes.ADD,
        frequency: life / count,
        maxParticles: count + 4,
      });
    }
    this.seasonFx.setDepth(57);
    // Place the emitter before filling the sky, so the first particles start where later ones will.
    this.updateSeasonFxZone();
    this.seasonFx.fastForward(kind === 'snow' ? 11000 * 0.6 : 11000 * 0.7);
  }

  private updateSeasonFxZone(): void {
    if (!this.seasonFx) return;
    // Snow starts above the top edge. Lanterns appear anywhere over the battlefield (below the ground line is hidden
    // behind the menu) and drift up, fading in and out.
    const rect =
      this.seasonKind === 'lanterns'
        ? new Phaser.Geom.Rectangle(0, this.height * 0.2, this.width, Math.max(60, this.groundY - this.height * 0.2))
        : new Phaser.Geom.Rectangle(-20, -40, this.width + 40, 40);
    this.seasonFx.clearEmitZones();
    this.seasonFx.addEmitZone({ type: 'random', source: rect as unknown as Phaser.Types.GameObjects.Particles.RandomZoneSource, quantity: 1 });
  }

  layout(width: number, height: number, groundY: number): void {
    this.width = width;
    this.height = height;
    this.groundY = groundY;
    this.updateSeasonFxZone();
    if (this.realm && this.backdrop) {
      this.backdrop.layout(width, height, groundY, this.realm.background.groundAt);
      this.updateAmbientZone();
      return;
    }
    if (!this.realm || !this.bg) return;
    const tex = this.bg.texture.getSourceImage() as HTMLImageElement;
    const iw = tex.width || 720;
    const ih = tex.height || 1280;
    const scale = Math.max(width / iw, height / ih);
    let top = groundY + 30 - this.realm.background.groundAt * ih * scale;
    // Cover the view, but never zoom past that to chase a lower ground line.
    if (top > 0) top = 0;
    if (top + ih * scale < height) top = height - ih * scale;
    this.bg.setScale(scale * 1.03);
    this.bg.setPosition(width / 2, top);
    this.fogBack?.setPosition(width / 2, groundY - 60).setSize(width + 200, 220).setTileScale(1.4, 1.4);
    this.fogFront?.setPosition(width / 2, groundY + 90).setSize(width + 200, 200).setTileScale(1.8, 1.4);
    this.groundGlow?.setPosition(width * 0.55, groundY).setScale(width / 64 * 0.9, 2.6);
    this.updateAmbientZone();
  }

  update(dt: number): void {
    this.time += dt;
    this.backdrop?.update(dt);
    if (this.fogBack && !this.lite) this.fogBack.tilePositionX += dt * 12;
    if (this.fogFront && !this.lite) this.fogFront.tilePositionX -= dt * 20;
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

  setAnimatedBackgrounds(on: boolean): void {
    if (this.animatedBackgrounds === on) return;
    this.animatedBackgrounds = on;
    if (this.realm) this.setRealm(this.realm);
  }

  /** Where the companion in slot `index` stands in the current scene, or null when the realm has no scene art. */
  perch(index: number): PerchPlacement | null {
    return this.backdrop?.perch(index) ?? null;
  }

  private destroyLayers(): void {
    this.backdrop?.destroy();
    this.backdrop = null;
    this.bg?.destroy();
    this.fogBack?.destroy();
    this.fogFront?.destroy();
    this.ambient?.destroy();
    this.groundGlow?.destroy();
    this.bg = null;
    this.fogBack = null;
    this.fogFront = null;
    this.groundGlow = null;
    this.ambient = null;
  }
}
