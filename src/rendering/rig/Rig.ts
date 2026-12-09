import Phaser from 'phaser';
import { ART_SCALE } from '../art/paint';
import type { AnchorPoint, BendState, IdleBend, IdleSpec, PartSpec, RigBlueprint, TextureDef } from './types';

/** Rows in a bendable figure: enough for a smooth curve, few enough to cost nothing. */
const BEND_ROWS = 14;

export const STILL_BEND: IdleBend = { sway: 0, swaySpeed: 1, ripple: 0, rippleSpeed: 1, rippleLag: 3, breathe: 0, breatheSpeed: 1 };

interface Strip {
  rope: Phaser.GameObjects.Rope;
  /** Rest outline in texture pixels, relative to the strip's own centre. */
  rest: { x: number; y: number }[];
  /** Height of the frame in texture pixels, and where the pivot sits in strip space. */
  height: number;
  pivotY: number;
  /** World units per texture pixel. */
  scale: number;
}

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
  strip: Strip | null;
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
  private readonly scene: Phaser.Scene;
  private time = Math.random() * 10;
  speed = 1;
  /** Idle motion of the bendable parts, and what the actor adds to it. */
  idleBend: IdleBend = STILL_BEND;
  readonly bend: BendState = { lean: 0, whip: 0, stretch: 0 };
  private bendPhase = Math.random() * 6.28;

  constructor(scene: Phaser.Scene, blueprint: RigBlueprint) {
    this.scene = scene;
    this.blueprint = blueprint;
    for (const t of blueprint.textures) ensureTexture(scene, t);
    this.root = scene.add.container(0, 0);
    for (const spec of blueprint.parts) {
      const parent = spec.parent ? this.parts.get(spec.parent)?.container : this.root;
      if (!parent) throw new Error(`Rig part ${spec.name} has unknown parent ${spec.parent}`);
      const container = scene.add.container(spec.x, spec.y);
      let image: Phaser.GameObjects.Image | null = null;
      let strip: Strip | null = null;
      if (spec.tex && spec.bend && spec.frame !== undefined) {
        strip = this.makeStrip(scene, spec);
        container.add(strip.rope);
      } else if (spec.tex) {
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
        strip,
        baseX: spec.x,
        baseY: spec.y,
        baseRot: spec.rotation ?? 0,
        baseScale: spec.scale ?? 1,
        offset: { x: 0, y: 0, rot: 0, sx: 1, sy: 1 },
        spinAngle: 0,
      });
    }
  }

  private makeStrip(scene: Phaser.Scene, spec: PartSpec): Strip {
    const frame = scene.textures.getFrame(spec.tex as string, spec.frame);
    const scale = spec.imgScale ?? 1 / ART_SCALE;
    const rope = scene.add.rope(0, 0, spec.tex as string, spec.frame, BEND_ROWS as unknown as Phaser.Types.Math.Vector2Like[], false);
    rope.setScale(scale);
    const ox = spec.ox ?? 0.5;
    const oy = spec.oy ?? 0.5;
    rope.setPosition((0.5 - ox) * frame.width * scale, (0.5 - oy) * frame.height * scale);
    if (spec.blend === 'add') rope.setBlendMode(Phaser.BlendModes.ADD);
    if (spec.alpha !== undefined) rope.setAlpha(spec.alpha);
    const rest = rope.points.map((p) => ({ x: p.x, y: p.y }));
    return { rope, rest, height: frame.height, pivotY: (oy - 0.5) * frame.height, scale };
  }

  part(name: string): RigPart | undefined {
    return this.parts.get(name);
  }

  /** True when the part's atlas includes this frame name. */
  hasFrame(name: string, frame: string): boolean {
    const part = this.parts.get(name);
    if (!part?.spec.tex) return false;
    return this.scene.textures.exists(part.spec.tex) && this.scene.textures.get(part.spec.tex).has(frame);
  }

  /**
   * Swaps a part onto another atlas frame (painted attack poses). Rebuilds bend strips so the
   * new silhouette keeps correct feet pivots.
   */
  setPartFrame(name: string, frame: string): boolean {
    const part = this.parts.get(name);
    if (!part?.spec.tex || part.spec.frame === frame) return false;
    if (!this.hasFrame(name, frame)) return false;
    part.spec.frame = frame;
    if (part.strip) {
      part.strip.rope.destroy();
      part.strip = this.makeStrip(this.scene, part.spec);
      part.container.add(part.strip.rope);
      this.followFrame(name, frame);
      return true;
    }
    if (part.image) {
      part.image.setFrame(frame);
      this.followFrame(name, frame);
      return true;
    }
    return false;
  }

  /** Moves children that carry a pose for this frame of their parent (see PartSpec.frameAnchors). */
  private followFrame(parent: string, frame: string): void {
    for (const child of this.parts.values()) {
      if (child.spec.parent !== parent) continue;
      const anchor = child.spec.frameAnchors?.[frame];
      if (!anchor) continue;
      child.baseX = anchor.x;
      child.baseY = anchor.y;
      child.baseRot = anchor.rot;
    }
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
        const visual = p.image ?? p.strip?.rope;
        if (idle.alpha && visual) {
          const base = p.spec.alpha ?? 1;
          visual.setAlpha(Math.max(0, Math.min(1, base + Math.sin(t * (idle.alphaSpeed ?? 2) + ph) * idle.alpha)));
        }
      }
      p.container.setPosition(x + p.offset.x, y + p.offset.y);
      p.container.rotation = rot + p.offset.rot;
      p.container.setScale(sx * p.offset.sx, sy * p.offset.sy);
      if (p.strip) this.shape(p.strip, t);
    }
  }

  /** Lateral lean (fraction of height) and chest rise at a height fraction `u` above the feet. */
  private profile(u: number, t: number): { lateral: number; rise: number } {
    const idle = this.idleBend;
    const b = this.bend;
    const ph = this.bendPhase;
    const sway = (b.lean + idle.sway * Math.sin(t * idle.swaySpeed + ph)) * u ** 1.6;
    const ripple = (b.whip + idle.ripple * Math.sin(t * idle.rippleSpeed - u * idle.rippleLag + ph * 0.7)) * u ** 2.2;
    const breath = idle.breathe * Math.sin(t * idle.breatheSpeed + ph * 1.3);
    return { lateral: sway + ripple, rise: b.stretch + breath };
  }

  private shape(strip: Strip, t: number): void {
    const { rope, rest, height, pivotY } = strip;
    for (let i = 0; i < rest.length; i++) {
      const u = Math.max(0, Math.min(1, (pivotY - rest[i].y) / height));
      const { lateral, rise } = this.profile(u, t);
      const pt = rope.points[i];
      pt.x = rest[i].x + lateral * height;
      pt.y = pivotY + (rest[i].y - pivotY) * (1 + rise * Math.min(1, u * 1.6));
    }
    rope.dirty = true;
  }

  /**
   * Where a point painted at `anchor` (feet-relative world units) currently is inside the rig, after the figure has
   * leaned and risen. Lets trails, bolts and glows follow a weapon that bends with the body.
   */
  bendAnchor(anchor: AnchorPoint, height: number): AnchorPoint {
    const u = Math.max(0, Math.min(1, -anchor.y / height));
    const { lateral, rise } = this.profile(u, this.time);
    return { x: anchor.x + lateral * height, y: anchor.y * (1 + rise * Math.min(1, u * 1.6)) };
  }

  /** Time the idle motion is at; anchors read it so they stay in step with the strips. */
  get clock(): number {
    return this.time;
  }

  flash(on: boolean, color = 0xffffff): void {
    for (const p of this.parts.values()) {
      if (p.spec.noFlash) continue;
      if (p.strip) {
        p.strip.rope.setTintFill(on);
        p.strip.rope.setColors(on ? color : 0xffffff);
        continue;
      }
      if (!p.image) continue;
      if (on) p.image.setTintFill(color);
      else if (this.baseTint !== null) p.image.setTint(this.baseTint);
      else p.image.clearTint();
    }
  }

  /** A lasting colour (Rift enemies); hit flashes return to it instead of clearing. */
  private baseTint: number | null = null;

  setBaseTint(color: number | null): void {
    this.baseTint = color;
    this.tint(color);
  }

  tint(color: number | null): void {
    for (const p of this.parts.values()) {
      if (p.spec.noFlash) continue;
      if (p.strip) {
        p.strip.rope.setTintFill(false);
        p.strip.rope.setColors(color ?? 0xffffff);
        continue;
      }
      if (!p.image) continue;
      if (color === null) p.image.clearTint();
      else p.image.setTint(color);
    }
  }

  destroy(): void {
    this.root.destroy(true);
    this.parts.clear();
  }
}
