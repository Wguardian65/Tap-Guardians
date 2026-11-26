import Phaser from 'phaser';
import { SCENE_H, SCENE_W, type SceneDef, type SceneLayer, type SceneMotion, type ScenePerch } from './art/backgrounds';

/** Room around the design rectangle that layers may fill, so a taller or wider view never shows a gap. */
const PAD_X = 200;
const PAD_Y = 320;

const BLEND: Record<string, number> = {
  normal: Phaser.BlendModes.NORMAL,
  add: Phaser.BlendModes.ADD,
  screen: Phaser.BlendModes.SCREEN,
};

const CANVAS_BLEND: Record<string, GlobalCompositeOperation> = {
  normal: 'source-over',
  add: 'lighter',
  screen: 'screen',
};

interface Live {
  layer: SceneLayer;
  obj: Phaser.GameObjects.Image | Phaser.GameObjects.TileSprite;
  bx: number;
  by: number;
  /** Current displacement of the layer in design pixels; perches standing on it follow. */
  dx: number;
  dy: number;
}

export interface PerchPlacement {
  /** Rest position in world pixels. */
  x: number;
  y: number;
  /** Current displacement of the part under it in world pixels. */
  ox: number;
  oy: number;
  size: number;
  face: 1 | -1;
}

const wave = (t: number, m: { period: number; phase?: number }) => Math.sin(Math.PI * 2 * (t / m.period + (m.phase ?? 0)));

/**
 * One realm's layered environment. Animated, every layer is its own object and moves; still, the
 * layers are flattened into a single picture once so phones that struggle pay almost nothing for it.
 * Both modes use the same layout, so companions stand on the same parts either way.
 */
export class SceneBackdrop {
  private readonly back: Phaser.GameObjects.Container;
  private readonly front: Phaser.GameObjects.Container;
  private readonly live: Live[] = [];
  private readonly byId = new Map<string, Live>();
  private readonly textureKeys: string[] = [];
  private readonly scene: Phaser.Scene;
  private readonly def: SceneDef;
  readonly animated: boolean;
  private time = 0;
  private scale = 1;
  private left = 0;
  private top = 0;

  constructor(scene: Phaser.Scene, def: SceneDef, animated: boolean) {
    this.scene = scene;
    this.def = def;
    this.animated = animated;
    this.back = scene.add.container(0, 0).setDepth(0);
    this.front = scene.add.container(0, 0).setDepth(56);
    if (animated) this.buildLive();
    else this.buildStill();
    this.addVignette();
  }

  get perches(): readonly ScenePerch[] {
    return this.def.perches;
  }

  /** Fits the design rectangle to the view: covering it, with the ground line pinned to `groundY + 30`. */
  layout(width: number, height: number, groundY: number, groundAt: number): void {
    let scale = Math.max(width / SCENE_W, height / SCENE_H);
    let top = groundY + 30 - groundAt * SCENE_H * scale;
    if (top > 0) {
      scale = Math.max(scale, (groundY + 30) / (groundAt * SCENE_H));
      top = Math.min(0, groundY + 30 - groundAt * SCENE_H * scale);
    }
    if (top + SCENE_H * scale < height) top = height - SCENE_H * scale;
    this.scale = scale;
    this.left = width / 2 - (SCENE_W * scale) / 2;
    this.top = top;
    for (const c of [this.back, this.front]) c.setPosition(this.left, this.top).setScale(scale);
  }

  update(dt: number): void {
    if (!this.animated) return;
    this.time += dt;
    for (const l of this.live) this.step(l, dt);
  }

  perch(index: number): PerchPlacement | null {
    const p = this.def.perches[index];
    if (!p) return null;
    const live = p.layer ? this.byId.get(p.layer) : undefined;
    return {
      x: this.left + p.x * this.scale,
      y: this.top + p.y * this.scale,
      ox: (live?.dx ?? 0) * this.scale,
      oy: (live?.dy ?? 0) * this.scale,
      size: p.size,
      face: p.face,
    };
  }

  destroy(): void {
    this.back.destroy();
    this.front.destroy();
    for (const key of this.textureKeys) if (this.scene.textures.exists(key)) this.scene.textures.remove(key);
  }

  private step(l: Live, dt: number): void {
    const { layer, obj } = l;
    let dx = 0;
    let dy = 0;
    let rot = 0;
    let alpha = layer.alpha ?? 1;
    let k = 1;
    for (const m of layer.motion ?? []) {
      switch (m.type) {
        case 'bob': {
          const w = wave(this.time, m);
          dx += (m.ax ?? 0) * w;
          dy += (m.ay ?? 0) * w;
          break;
        }
        case 'sway':
          rot += Phaser.Math.DegToRad(m.deg) * wave(this.time, m);
          break;
        case 'pulse':
          alpha = m.min + (m.max - m.min) * (0.5 + 0.5 * wave(this.time, m));
          break;
        case 'breathe':
          k += m.amp * wave(this.time, m);
          break;
        case 'drift':
          if (obj instanceof Phaser.GameObjects.TileSprite) obj.tilePositionX += m.speed * dt;
          break;
        case 'flow':
          if (obj instanceof Phaser.GameObjects.TileSprite) obj.tilePositionY += m.speed * dt;
          break;
      }
    }
    l.dx = dx;
    l.dy = dy;
    obj.setPosition(l.bx + dx, l.by + dy);
    obj.setRotation(rot);
    obj.setAlpha(alpha);
    if (layer.kind !== 'tile' && layer.sx !== undefined && layer.sy !== undefined) {
      obj.setScale(layer.sx * k * (layer.flip ? -1 : 1), layer.sy * k);
    }
  }

  private buildLive(): void {
    for (const layer of this.def.layers) {
      const obj = this.makeObject(layer);
      if (!obj) continue;
      (layer.front ? this.front : this.back).add(obj);
      const live: Live = { layer, obj, bx: obj.x, by: obj.y, dx: 0, dy: 0 };
      this.live.push(live);
      this.byId.set(layer.id, live);
    }
  }

  private makeObject(layer: SceneLayer): Phaser.GameObjects.Image | Phaser.GameObjects.TileSprite | null {
    const s = this.scene;
    const blend = BLEND[layer.blend ?? 'normal'];
    if (layer.kind === 'gradient') {
      const key = this.gradientTexture(layer);
      const y0 = layer.y0 ?? 0;
      return s
        .add.image(-PAD_X, y0, key)
        .setOrigin(0, 0)
        .setDisplaySize(SCENE_W + PAD_X * 2, (layer.y1 ?? y0) - y0);
    }
    if (!layer.frame) return null;
    if (layer.kind === 'tile') {
      const t = s.add
        .tileSprite(layer.x ?? 0, layer.y ?? 0, layer.w ?? 100, layer.h ?? 100, this.def.atlas, layer.frame)
        .setOrigin(layer.ax ?? 0, layer.ay ?? 0)
        .setTileScale(layer.scale ?? 0.5)
        .setAlpha(layer.alpha ?? 1)
        .setBlendMode(blend);
      return t;
    }
    return s.add
      .image(layer.x ?? 0, layer.y ?? 0, this.def.atlas, layer.frame)
      .setOrigin(layer.ax ?? 0.5, layer.ay ?? 1)
      .setScale((layer.sx ?? 1) * (layer.flip ? -1 : 1), layer.sy ?? 1)
      .setAlpha(layer.alpha ?? 1)
      .setBlendMode(blend);
  }

  private gradientTexture(layer: SceneLayer): string {
    const key = `${this.def.atlas}:grad:${layer.id}`;
    if (this.scene.textures.exists(key)) return key;
    const tex = this.scene.textures.createCanvas(key, 4, 128);
    if (tex) {
      const ctx = tex.getContext();
      const g = ctx.createLinearGradient(0, 0, 0, 128);
      g.addColorStop(0, layer.top ?? '#000');
      g.addColorStop(1, layer.bottom ?? '#000');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 4, 128);
      tex.refresh();
      this.textureKeys.push(key);
    }
    return key;
  }

  /** Draws every layer that stays on screen when animation is off into one or two canvases. */
  private buildStill(): void {
    const back = this.def.layers.filter((l) => !l.animOnly && !l.front);
    const front = this.def.layers.filter((l) => !l.animOnly && l.front);
    this.bake(back, this.back, 'back');
    if (front.length) this.bake(front, this.front, 'front');
  }

  private bake(layers: SceneLayer[], into: Phaser.GameObjects.Container, tag: string): void {
    const w = SCENE_W + PAD_X * 2;
    const h = SCENE_H + PAD_Y * 2;
    const key = `${this.def.atlas}:still:${tag}`;
    if (this.scene.textures.exists(key)) this.scene.textures.remove(key);
    const tex = this.scene.textures.createCanvas(key, w, h);
    if (!tex) return;
    this.textureKeys.push(key);
    const ctx = tex.getContext();
    const atlas = this.scene.textures.get(this.def.atlas);
    const source = atlas.getSourceImage() as CanvasImageSource;
    for (const layer of layers) this.drawLayer(ctx, atlas, source, layer);
    tex.refresh();
    into.add(this.scene.add.image(-PAD_X, -PAD_Y, key).setOrigin(0, 0));
  }

  private drawLayer(ctx: CanvasRenderingContext2D, atlas: Phaser.Textures.Texture, source: CanvasImageSource, layer: SceneLayer): void {
    ctx.save();
    ctx.translate(PAD_X, PAD_Y);
    ctx.globalCompositeOperation = CANVAS_BLEND[layer.blend ?? 'normal'];
    ctx.globalAlpha = layer.alpha ?? 1;
    if (layer.kind === 'gradient') {
      const y0 = layer.y0 ?? 0;
      const y1 = layer.y1 ?? y0;
      const g = ctx.createLinearGradient(0, y0, 0, y1);
      g.addColorStop(0, layer.top ?? '#000');
      g.addColorStop(1, layer.bottom ?? '#000');
      ctx.fillStyle = g;
      ctx.fillRect(-PAD_X, y0, SCENE_W + PAD_X * 2, y1 - y0);
      ctx.restore();
      return;
    }
    const frame = layer.frame ? atlas.get(layer.frame) : null;
    if (!frame) {
      ctx.restore();
      return;
    }
    const fw = frame.cutWidth;
    const fh = frame.cutHeight;
    if (layer.kind === 'tile') {
      const s = layer.scale ?? 0.5;
      const tw = fw * s;
      const th = fh * s;
      const x0 = (layer.x ?? 0) - (layer.ax ?? 0) * (layer.w ?? 0);
      const y0 = (layer.y ?? 0) - (layer.ay ?? 0) * (layer.h ?? 0);
      ctx.beginPath();
      ctx.rect(x0, y0, layer.w ?? 0, layer.h ?? 0);
      ctx.clip();
      for (let ty = 0; ty < (layer.h ?? 0); ty += th) {
        for (let tx = 0; tx < (layer.w ?? 0); tx += tw) ctx.drawImage(source, frame.cutX, frame.cutY, fw, fh, x0 + tx, y0 + ty, tw, th);
      }
      ctx.restore();
      return;
    }
    const sx = layer.sx ?? 1;
    const sy = layer.sy ?? 1;
    ctx.translate(layer.x ?? 0, layer.y ?? 0);
    ctx.scale(sx * (layer.flip ? -1 : 1), sy);
    ctx.drawImage(source, frame.cutX, frame.cutY, fw, fh, -(layer.ax ?? 0.5) * fw, -(layer.ay ?? 1) * fh, fw, fh);
    ctx.restore();
  }

  private addVignette(): void {
    const key = `${this.def.atlas}:vignette`;
    if (!this.scene.textures.exists(key)) {
      const tex = this.scene.textures.createCanvas(key, 128, 192);
      if (tex) {
        const ctx = tex.getContext();
        const g = ctx.createRadialGradient(64, 96, 24, 64, 96, 120);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(0.6, 'rgba(0,0,0,0.16)');
        g.addColorStop(1, 'rgba(0,0,0,0.62)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 128, 192);
        tex.refresh();
        this.textureKeys.push(key);
      }
    }
    this.back.add(this.scene.add.image(-PAD_X, -PAD_Y, key).setOrigin(0, 0).setDisplaySize(SCENE_W + PAD_X * 2, SCENE_H + PAD_Y * 2));
  }
}

export type { SceneMotion };
