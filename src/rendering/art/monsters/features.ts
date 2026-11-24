import type { MonsterDef, MonsterFeature, MonsterPalette } from '../../../content/types';
import { blobPath, cel, crackPath, crystal, flame, glow, glowStroke, horn, OUTLINE, rgba, seeded, shade, type Ctx } from '../paint';

export interface BuildCtx {
  def: MonsterDef;
  P: MonsterPalette;
  has: (f: MonsterFeature) => boolean;
  key: (part: string) => string;
  seed: number;
}

export function makeBuildCtx(def: MonsterDef): BuildCtx {
  let seed = 7;
  for (let i = 0; i < def.id.length; i++) seed = (seed * 31 + def.id.charCodeAt(i)) >>> 0;
  return {
    def,
    P: def.palette,
    has: (f) => def.features.includes(f),
    key: (part) => `m:${def.id}:${part}`,
    seed,
  };
}

export const ICE = '#bfefff';
export const THORN = '#3a2a1e';
export const FIRE = '#ff8a2a';

/** Spikes along a line of anchors [x, y, angle]: thorns, crystals, icicles or flames depending on features. */
export function spineSpikes(ctx: Ctx, b: BuildCtx, anchors: [number, number, number][], size: number): void {
  const r = seeded(b.seed + 11);
  anchors.forEach(([x, y, a], i) => {
    const s = size * (0.75 + r() * 0.5);
    if (b.has('crystals')) crystal(ctx, x, y + 6, s * 1.2, s * 0.5, a, i % 2 ? b.P.accent : shade(b.P.accent, -0.15));
    else if (b.has('icicles')) crystal(ctx, x, y + 4, s * 1.05, s * 0.36, a, ICE, false);
    else if (b.has('thorns')) horn(ctx, x, y + 4, s, s * 0.42, a, s * 0.25, THORN);
    else if (b.has('flames')) flame(ctx, x, y + 6, s * 1.2, s * 0.6, i % 2 ? FIRE : b.P.accent, a * 0.6);
    else if (b.has('void')) {
      glow(ctx, x, y - s * 0.3, s * 0.8, b.P.accent, 0.35);
      horn(ctx, x, y + 4, s * 0.8, s * 0.3, a, -s * 0.2, shade(b.P.dark, 0.1));
    } else if (b.has('coral')) coralBranch(ctx, x, y + 4, s, a, b.P.secondary);
  });
}

export function hasSpineFeature(b: BuildCtx): boolean {
  return ['crystals', 'icicles', 'thorns', 'flames', 'void', 'coral'].some((f) => b.has(f as MonsterFeature));
}

export function coralBranch(ctx: Ctx, x: number, y: number, s: number, angle: number, color: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const branch = (bx: number, by: number, len: number, a: number, depth: number) => {
    const ex = bx + Math.sin(a) * len;
    const ey = by - Math.cos(a) * len;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(ex, ey);
    ctx.lineCap = 'round';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 6 + depth * 4;
    ctx.stroke();
    ctx.strokeStyle = shade(color, 0.15 * (2 - depth));
    ctx.lineWidth = 3 + depth * 4;
    ctx.stroke();
    if (depth > 0) {
      branch(ex, ey, len * 0.62, a - 0.5, depth - 1);
      branch(ex, ey, len * 0.62, a + 0.45, depth - 1);
    }
  };
  branch(0, 0, s * 0.6, 0, 2);
  ctx.restore();
}

export function mossPatches(ctx: Ctx, b: BuildCtx, region: { x: number; y: number; w: number; h: number }, count = 4): void {
  const r = seeded(b.seed + 23);
  const moss = '#4f7a34';
  for (let i = 0; i < count; i++) {
    const x = region.x + r() * region.w;
    const y = region.y + r() * region.h * 0.4;
    cel(ctx, () => blobPath(ctx, x, y, 22 + r() * 18, 12 + r() * 8, b.seed + i, 0.3, 8), moss, { off: 5, lw: 3 });
    ctx.strokeStyle = shade(moss, -0.2);
    ctx.lineWidth = 3;
    for (let v = 0; v < 2; v++) {
      const vx = x - 10 + v * 16;
      ctx.beginPath();
      ctx.moveTo(vx, y + 8);
      ctx.quadraticCurveTo(vx + 6, y + 30, vx - 2, y + 44 + r() * 20);
      ctx.stroke();
    }
  }
}

export function glowCracks(ctx: Ctx, b: BuildCtx, region: { x: number; y: number; w: number; h: number }, count = 5): void {
  const r = seeded(b.seed + 37);
  const color = b.has('lavaCracks') ? FIRE : b.P.accent;
  for (let i = 0; i < count; i++) {
    const x = region.x + r() * region.w;
    const y = region.y + r() * region.h;
    const s = b.seed + i * 13;
    glowStroke(ctx, () => crackPath(ctx, x, y, 40 + r() * 50, r() * Math.PI * 2, s), color, 4);
  }
}

export function barnacles(ctx: Ctx, b: BuildCtx, region: { x: number; y: number; w: number; h: number }, count = 7): void {
  const r = seeded(b.seed + 41);
  for (let i = 0; i < count; i++) {
    const x = region.x + r() * region.w;
    const y = region.y + r() * region.h;
    const rad = 6 + r() * 8;
    cel(ctx, () => ctx.arc(x, y, rad, 0, Math.PI * 2), '#c8c0a8', { off: 3, lw: 3 });
    ctx.fillStyle = OUTLINE;
    ctx.beginPath();
    ctx.arc(x, y, rad * 0.35, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function crownShape(ctx: Ctx, cx: number, by: number, w: number, h: number, gold: string, gem: string): void {
  cel(ctx, () => {
    ctx.moveTo(cx - w / 2, by);
    ctx.lineTo(cx - w / 2, by - h * 0.5);
    ctx.lineTo(cx - w * 0.3, by - h * 0.3);
    ctx.lineTo(cx - w * 0.15, by - h);
    ctx.lineTo(cx, by - h * 0.4);
    ctx.lineTo(cx + w * 0.15, by - h);
    ctx.lineTo(cx + w * 0.3, by - h * 0.3);
    ctx.lineTo(cx + w / 2, by - h * 0.5);
    ctx.lineTo(cx + w / 2, by);
    ctx.closePath();
  }, gold, { off: 6, lw: 4 });
  glow(ctx, cx, by - h * 0.22, h * 0.6, gem, 0.6);
  ctx.fillStyle = gem;
  ctx.beginPath();
  ctx.arc(cx, by - h * 0.22, h * 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2;
  ctx.stroke();
}

export function antlers(ctx: Ctx, cx: number, by: number, size: number, color: string, accent: string): void {
  const side = (dir: number) => {
    const tine = (x0: number, y0: number, len: number, a: number, w: number) => {
      const x1 = x0 + Math.sin(a) * len;
      const y1 = y0 - Math.cos(a) * len;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo((x0 + x1) / 2 + dir * len * 0.15, (y0 + y1) / 2, x1, y1);
      ctx.lineCap = 'round';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = w + 6;
      ctx.stroke();
      ctx.strokeStyle = color;
      ctx.lineWidth = w;
      ctx.stroke();
      return [x1, y1] as const;
    };
    const [mx, my] = tine(cx + dir * size * 0.12, by, size * 0.55, dir * 0.55, 16);
    const [ex, ey] = tine(mx, my, size * 0.45, dir * 0.25, 12);
    tine(mx, my, size * 0.35, dir * 1.2, 10);
    tine(ex, ey, size * 0.25, dir * 0.9, 8);
    tine(ex, ey, size * 0.22, -dir * 0.2, 8);
    glow(ctx, ex, ey, 18, accent, 0.5);
  };
  side(-1);
  side(1);
}

export function bodyMarkings(ctx: Ctx, b: BuildCtx, lines: (() => void)[]): void {
  for (const l of lines) glowStroke(ctx, l, b.P.accent, 3.5);
}

export function furEdge(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, color: string, seed: number): void {
  const r = seeded(seed);
  ctx.fillStyle = color;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    const x = cx + Math.cos(a) * rx;
    const y = cy + Math.sin(a) * ry;
    const len = 18 + r() * 14;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a + 1.4) * 12, y + Math.sin(a + 1.4) * 12);
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.lineTo(x + Math.cos(a - 1.4) * 12, y + Math.sin(a - 1.4) * 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

export function auraTexture(b: BuildCtx, w: number, h: number) {
  return {
    key: b.key('aura'),
    w,
    h,
    draw: (ctx: Ctx) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.min(w, h) / 2);
      g.addColorStop(0, rgba(b.P.accent, 0.5));
      g.addColorStop(0.5, rgba(b.P.accent, 0.18));
      g.addColorStop(1, rgba(b.P.accent, 0));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    },
  };
}
