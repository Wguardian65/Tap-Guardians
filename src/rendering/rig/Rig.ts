import Phaser from 'phaser';
import { ART_SCALE } from '../art/paint';
import type { IdleSpec, PartSpec, RigBlueprint, TextureDef } from './types';

export function ensureTexture(scene: Phaser.Scene, def: TextureDef): void {
  if (scene.textures.exists(def.key)) return;
  const tex = scene.textures.createCanvas(def.key, def.w, def.h);
  if (!tex) return;
  const ctx = tex.getContext();
  ctx.clearRect(0, 0, def.w, def.h);
  def.draw(ctx);
  if (def.polish) polish(ctx, def);
  featherEdges(ctx, def.w, def.h);
  tex.refresh();
}

/** Soft top-down lighting plus a coloured outer glow, applied to the finished sprite. */
function polish(ctx: CanvasRenderingContext2D, def: TextureDef): void {
  const { w, h } = def;
  const p = def.polish;
  if (!p) return;
  const copy = document.createElement('canvas');
  copy.width = w;
  copy.height = h;
  const cctx = copy.getContext('2d');
  if (!cctx) return;
  cctx.drawImage(ctx.canvas, 0, 0);
  cctx.globalCompositeOperation = 'source-atop';
  const g = cctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, 'rgba(255,255,255,0.20)');
  g.addColorStop(0.45, 'rgba(255,255,255,0)');
  g.addColorStop(1, 'rgba(0,0,12,0.24)');
  cctx.fillStyle = g;
  cctx.fillRect(0, 0, w, h);
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.shadowColor = p.color;
  ctx.shadowBlur = p.blur ?? 14;
  ctx.globalAlpha = p.alpha ?? 0.9;
  ctx.drawImage(copy, 0, 0);
  ctx.restore();
  ctx.drawImage(copy, 0, 0);
}

/** Fades the outer margin to transparent so glows that overflow the canvas never show a hard box. */
function featherEdges(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const mx = Math.min(14, w * 0.08);
  const my = Math.min(14, h * 0.08);
  ctx.save();
  ctx.globalCompositeOperation = 'destination-in';
  const gx = ctx.createLinearGradient(0, 0, w, 0);
  gx.addColorStop(0, 'rgba(0,0,0,0)');
  gx.addColorStop(mx / w, 'rgba(0,0,0,1)');
  gx.addColorStop(1 - mx / w, 'rgba(0,0,0,1)');
  gx.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gx;
  ctx.fillRect(0, 0, w, h);
  const gy = ctx.createLinearGradient(0, 0, 0, h);
  gy.addColorStop(0, 'rgba(0,0,0,0)');
  gy.addColorStop(my / h, 'rgba(0,0,0,1)');
  gy.addColorStop(1 - my / h, 'rgba(0,0,0,1)');
  gy.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gy;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

export interface RigPart {
  spec: PartSpec;
  container: Phaser.GameObjects.Container;
  image: Phaser.GameObjects.Image | null;
  baseX: number;
  baseY: number;
  baseRot: number;
  baseScale: number;
  /** Animation offsets layered on top of idle motion by actors (attacks, reactions). */
  offset: { x: number; y: number; rot: number; sx: number; sy: number };
  spinAngle: number;
}

/**
 * A hierarchy of containers built from a blueprint. Each part pivots independently, and idle
 * motion (breathing, swaying, bobbing, spinning) is evaluated procedurally every frame.
 */
export class Rig {
  readonly root: Phaser.GameObjects.Container;
  readonly parts = new Map<string, RigPart>();
  readonly blueprint: RigBlueprint;
  private time = Math.random() * 10;
  speed = 1;

  constructor(scene: Phaser.Scene, blueprint: RigBlueprint) {
    this.blueprint = blueprint;
    for (const t of blueprint.textures) ensureTexture(scene, t);
    this.root = scene.add.container(0, 0);
    for (const spec of blueprint.parts) {
      const parent = spec.parent ? this.parts.get(spec.parent)?.container : this.root;
      if (!parent) throw new Error(`Rig part ${spec.name} has unknown parent ${spec.parent}`);
      const container = scene.add.container(spec.x, spec.y);
      let image: Phaser.GameObjects.Image | null = null;
      if (spec.tex) {
        image = scene.add.image(0, 0, spec.tex, spec.frame);
        image.setOrigin(spec.ox ?? 0.5, spec.oy ?? 0.5);
        image.setScale(spec.imgScale ?? 1 / ART_SCALE);
        if (spec.blend === 'add') image.setBlendMode(Phaser.BlendModes.ADD);
        if (spec.alpha !== undefined) image.setAlpha(spec.alpha);
        if (spec.flipX) image.setFlipX(true);
        container.add(image);
      }
      if (spec.behind && spec.parent) {
        parent.addAt(container, 0);
      } else {
        parent.add(container);
      }
      container.rotation = spec.rotation ?? 0;
      container.setScale(spec.scale ?? 1);
      this.parts.set(spec.name, {
        spec,
        container,
        image,
        baseX: spec.x,
        baseY: spec.y,
        baseRot: spec.rotation ?? 0,
        baseScale: spec.scale ?? 1,
        offset: { x: 0, y: 0, rot: 0, sx: 1, sy: 1 },
        spinAngle: 0,
      });
    }
  }

  part(name: string): RigPart | undefined {
    return this.parts.get(name);
  }

  update(dtSeconds: number): void {
    this.time += dtSeconds * this.speed;
    const t = this.time;
    for (const p of this.parts.values()) {
      const idle: IdleSpec | undefined = p.spec.idle;
      let x = p.baseX;
      let y = p.baseY;
      let rot = p.baseRot;
      let sx = p.baseScale;
      let sy = p.baseScale;
      if (idle) {
        const ph = idle.phase ?? 0;
        if (idle.rot) rot += Math.sin(t * (idle.rotSpeed ?? 1.5) + ph) * idle.rot;
        if (idle.x || idle.y) {
          const m = Math.sin(t * (idle.moveSpeed ?? 1.5) + ph);
          x += m * (idle.x ?? 0);
          y += m * (idle.y ?? 0);
        }
        if (idle.sx || idle.sy) {
          const b = Math.sin(t * (idle.scaleSpeed ?? 2) + ph);
          sx *= 1 + b * (idle.sx ?? 0);
          sy *= 1 + b * (idle.sy ?? 0);
        }
        if (idle.orbitRx || idle.orbitRy) {
          const a = t * (idle.orbitSpeed ?? 1) + ph;
          x += Math.cos(a) * (idle.orbitRx ?? 0);
          y += Math.sin(a) * (idle.orbitRy ?? 0);
          // Shrink slightly on the far side of the orbit for depth.
          const depth = 0.85 + 0.15 * Math.sin(a);
          sx *= depth;
          sy *= depth;
        }
        if (idle.spin) {
          p.spinAngle += idle.spin * dtSeconds * this.speed;
          rot += p.spinAngle;
        }
        if (idle.alpha && p.image) {
          const base = p.spec.alpha ?? 1;
          p.image.setAlpha(Math.max(0, Math.min(1, base + Math.sin(t * (idle.alphaSpeed ?? 2) + ph) * idle.alpha)));
        }
      }
      p.container.setPosition(x + p.offset.x, y + p.offset.y);
      p.container.rotation = rot + p.offset.rot;
      p.container.setScale(sx * p.offset.sx, sy * p.offset.sy);
    }
  }

  flash(on: boolean, color = 0xffffff): void {
    for (const p of this.parts.values()) {
      if (!p.image || p.spec.noFlash) continue;
      if (on) p.image.setTintFill(color);
      else p.image.clearTint();
    }
  }

  tint(color: number | null): void {
    for (const p of this.parts.values()) {
      if (!p.image || p.spec.noFlash) continue;
      if (color === null) p.image.clearTint();
      else p.image.setTint(color);
    }
  }

  destroy(): void {
    this.root.destroy(true);
    this.parts.clear();
  }
}
