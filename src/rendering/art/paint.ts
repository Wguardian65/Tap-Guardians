/**
 * Canvas 2D painting helpers for the procedural art set. All coordinates are in texture pixels
 * (ART_SCALE texture pixels per world unit).
 */
export type Ctx = CanvasRenderingContext2D;

export const ART_SCALE = 2;
export const OUTLINE = '#0b0710';

export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex(r: number, g: number, b: number): string {
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}

/** amount > 0 lightens toward white, < 0 darkens toward black. */
export function shade(hex: string, amount: number): string {
  const [r, g, b] = hexToRgb(hex);
  if (amount >= 0) return rgbToHex(r + (255 - r) * amount, g + (255 - g) * amount, b + (255 - b) * amount);
  const k = 1 + amount;
  return rgbToHex(r * k, g * k, b * k);
}

export function mix(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

export function rgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${alpha})`;
}

export function hexToInt(hex: string): number {
  return parseInt(hex.replace('#', ''), 16);
}

export interface CelOptions {
  shadow?: number;
  light?: number;
  /** Offset (px) of the shadow/highlight crescents. */
  off?: number;
  lw?: number;
  outline?: string | null;
  lightAlpha?: number;
}

/**
 * Fills a path with a flat base colour, adds a darker crescent bottom-right and a lighter crescent
 * top-left (cel shading), then outlines it.
 */
export function cel(ctx: Ctx, path: () => void, base: string, o: CelOptions = {}): void {
  const off = o.off ?? 10;
  ctx.save();
  ctx.beginPath();
  path();
  ctx.fillStyle = base;
  ctx.fill();
  ctx.clip();
  ctx.beginPath();
  ctx.rect(-4000, -4000, 8000, 8000);
  ctx.save();
  ctx.translate(-off * 0.55, -off);
  path();
  ctx.restore();
  ctx.fillStyle = shade(base, -(o.shadow ?? 0.34));
  ctx.fill('evenodd');
  ctx.beginPath();
  ctx.rect(-4000, -4000, 8000, 8000);
  ctx.save();
  ctx.translate(off * 0.45, off * 0.7);
  path();
  ctx.restore();
  ctx.fillStyle = rgba(shade(base, o.light ?? 0.32), o.lightAlpha ?? 0.6);
  ctx.fill('evenodd');
  ctx.restore();
  if (o.outline !== null) {
    ctx.beginPath();
    path();
    ctx.lineWidth = o.lw ?? 5;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = o.outline ?? OUTLINE;
    ctx.stroke();
  }
}

export function glow(ctx: Ctx, x: number, y: number, r: number, color: string, alpha = 0.8): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(color, alpha));
  g.addColorStop(0.35, rgba(color, alpha * 0.45));
  g.addColorStop(1, rgba(color, 0));
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Slanted, menacing glowing eye. `slant` > 0 tilts the inner corner down. */
export function angryEye(ctx: Ctx, x: number, y: number, w: number, h: number, color: string, slant = 0.35): void {
  glow(ctx, x, y, w * 1.8, color, 0.55);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(slant);
  ctx.beginPath();
  ctx.moveTo(-w / 2, 0);
  ctx.quadraticCurveTo(0, -h, w / 2, -h * 0.15);
  ctx.quadraticCurveTo(0, h * 0.7, -w / 2, 0);
  ctx.closePath();
  const g = ctx.createRadialGradient(0, -h * 0.1, 0, 0, 0, w * 0.6);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.45, shade(color, 0.4));
  g.addColorStop(1, color);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();
  ctx.restore();
}

export function roundEye(ctx: Ctx, x: number, y: number, r: number, color: string): void {
  glow(ctx, x, y, r * 2.6, color, 0.5);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  const g = ctx.createRadialGradient(x - r * 0.2, y - r * 0.2, 0, x, y, r);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.5, shade(color, 0.3));
  g.addColorStop(1, color);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.22, r * 0.7, 0, 0, Math.PI * 2);
  ctx.fillStyle = OUTLINE;
  ctx.fill();
}

/** Faceted crystal pointing along `angle` (radians, 0 = up). */
export function crystal(ctx: Ctx, x: number, y: number, h: number, w: number, angle: number, color: string, glowIt = true): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (glowIt) glow(ctx, 0, -h * 0.5, h * 0.9, color, 0.35);
  const path = () => {
    ctx.moveTo(-w / 2, 0);
    ctx.lineTo(-w / 2, -h * 0.62);
    ctx.lineTo(0, -h);
    ctx.lineTo(w / 2, -h * 0.62);
    ctx.lineTo(w / 2, 0);
    ctx.closePath();
  };
  ctx.beginPath();
  path();
  ctx.fillStyle = shade(color, -0.15);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-w / 2, 0);
  ctx.lineTo(-w / 2, -h * 0.62);
  ctx.lineTo(0, -h);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fillStyle = shade(color, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-w * 0.18, -h * 0.1);
  ctx.lineTo(-w * 0.18, -h * 0.6);
  ctx.lineTo(0, -h * 0.85);
  ctx.strokeStyle = rgba('#ffffff', 0.7);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  path();
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();
  ctx.restore();
}

/** Curved horn/thorn from base point, sweeping toward angle (0 = up), curling by `curl`. */
export function horn(ctx: Ctx, x: number, y: number, len: number, base: number, angle: number, curl: number, color: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const path = () => {
    ctx.moveTo(-base / 2, 0);
    ctx.quadraticCurveTo(-base * 0.4 + curl * 0.3, -len * 0.6, curl, -len);
    ctx.quadraticCurveTo(base * 0.5 + curl * 0.4, -len * 0.5, base / 2, 0);
    ctx.closePath();
  };
  cel(ctx, path, color, { off: Math.max(3, base * 0.18), lw: 4 });
  ctx.restore();
}

export function flame(ctx: Ctx, x: number, y: number, h: number, w: number, color: string, angle = 0): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  glow(ctx, 0, -h * 0.4, h * 0.9, color, 0.45);
  const layers: [number, string][] = [
    [1, color],
    [0.7, shade(color, 0.35)],
    [0.42, '#fff6d0'],
  ];
  for (const [k, c] of layers) {
    ctx.beginPath();
    ctx.moveTo(-w * k * 0.5, 0);
    ctx.bezierCurveTo(-w * k * 0.6, -h * k * 0.4, -w * k * 0.1, -h * k * 0.6, 0, -h * k);
    ctx.bezierCurveTo(w * k * 0.15, -h * k * 0.55, w * k * 0.65, -h * k * 0.4, w * k * 0.5, 0);
    ctx.quadraticCurveTo(0, h * 0.12 * k, -w * k * 0.5, 0);
    ctx.fillStyle = c;
    ctx.fill();
  }
  ctx.restore();
}

/** Tapered limb from (x0,y0) width w0 to (x1,y1) width w1 with rounded ends. */
export function limbPath(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, w0: number, w1: number): void {
  const a = Math.atan2(y1 - y0, x1 - x0);
  const nx = Math.cos(a + Math.PI / 2);
  const ny = Math.sin(a + Math.PI / 2);
  ctx.moveTo(x0 + nx * w0 / 2, y0 + ny * w0 / 2);
  ctx.lineTo(x1 + nx * w1 / 2, y1 + ny * w1 / 2);
  ctx.arc(x1, y1, w1 / 2, a + Math.PI / 2, a - Math.PI / 2, true);
  ctx.lineTo(x0 - nx * w0 / 2, y0 - ny * w0 / 2);
  ctx.arc(x0, y0, w0 / 2, a - Math.PI / 2, a + Math.PI / 2, true);
  ctx.closePath();
}

export function ellipsePath(ctx: Ctx, x: number, y: number, rx: number, ry: number, rot = 0): void {
  ctx.moveTo(x + rx * Math.cos(rot), y + rx * Math.sin(rot));
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
}

/** Organic, wobbly closed blob using a seeded sequence. */
export function blobPath(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, seed: number, wobble = 0.12, points = 9): void {
  let s = seed >>> 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const pts: [number, number][] = [];
  for (let i = 0; i < points; i++) {
    const a = (i / points) * Math.PI * 2;
    const k = 1 + (rand() * 2 - 1) * wobble;
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  const mid = (p: [number, number], q: [number, number]): [number, number] => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const start = mid(pts[points - 1], pts[0]);
  ctx.moveTo(start[0], start[1]);
  for (let i = 0; i < points; i++) {
    const p = pts[i];
    const m = mid(p, pts[(i + 1) % points]);
    ctx.quadraticCurveTo(p[0], p[1], m[0], m[1]);
  }
  ctx.closePath();
}

export function seeded(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Glowing accent stroke (runes, cracks, ribs). */
export function glowStroke(ctx: Ctx, path: () => void, color: string, width: number): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = rgba(color, 0.25);
  ctx.lineWidth = width * 3.2;
  ctx.beginPath();
  path();
  ctx.stroke();
  ctx.strokeStyle = rgba(color, 0.9);
  ctx.lineWidth = width;
  ctx.beginPath();
  path();
  ctx.stroke();
  ctx.strokeStyle = rgba('#ffffff', 0.7);
  ctx.lineWidth = width * 0.35;
  ctx.beginPath();
  path();
  ctx.stroke();
  ctx.restore();
}

/** Jagged crack line from a seed, used for lava and void fractures. */
export function crackPath(ctx: Ctx, x: number, y: number, len: number, angle: number, seed: number): void {
  const r = seeded(seed);
  ctx.moveTo(x, y);
  let cx = x;
  let cy = y;
  const steps = 5;
  for (let i = 1; i <= steps; i++) {
    const a = angle + (r() - 0.5) * 1.1;
    cx += Math.cos(a) * (len / steps);
    cy += Math.sin(a) * (len / steps);
    ctx.lineTo(cx, cy);
  }
}

export function teeth(ctx: Ctx, x0: number, x1: number, y: number, size: number, down = true, count?: number): void {
  const n = count ?? Math.max(2, Math.floor((x1 - x0) / (size * 1.1)));
  const step = (x1 - x0) / n;
  ctx.fillStyle = '#f4ecd8';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2;
  for (let i = 0; i < n; i++) {
    const tx = x0 + step * i;
    const len = size * (i % 2 === 0 ? 1.15 : 0.8);
    ctx.beginPath();
    ctx.moveTo(tx, y);
    ctx.lineTo(tx + step * 0.5, y + (down ? len : -len));
    ctx.lineTo(tx + step, y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}
