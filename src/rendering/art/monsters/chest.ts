import type { RigBlueprint, TextureDef } from '../../rig/types';
import { angryEye, cel, glow, mix, OUTLINE, rgba, shade, teeth } from '../paint';
import { auraTexture, type BuildCtx } from './features';

/** A treasure chest with teeth, a lolling tongue and stubby legs. Wood takes a hint of the realm's colour. */
export function chestBlueprint(b: BuildCtx): RigBlueprint {
  const { P } = b;
  const wood = mix('#8a5528', P.primary, 0.3);
  const gold = P.secondary;
  const goldDark = shade(gold, -0.45);

  const bands = (ctx: CanvasRenderingContext2D, xs: number[], y0: number, y1: number) => {
    for (const x of xs) {
      cel(ctx, () => ctx.rect(x - 16, y0, 32, y1 - y0), gold, { off: 5, lw: 4 });
      for (const ry of [y0 + 14, y1 - 14]) {
        ctx.fillStyle = goldDark;
        ctx.beginPath();
        ctx.arc(x, ry, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };

  const plankLines = (ctx: CanvasRenderingContext2D, x0: number, x1: number, y0: number, y1: number, n: number) => {
    ctx.strokeStyle = rgba(shade(wood, -0.55), 0.7);
    ctx.lineWidth = 3;
    for (let i = 1; i < n; i++) {
      const y = y0 + ((y1 - y0) / n) * i;
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.lineTo(x1, y);
      ctx.stroke();
    }
  };

  const base: TextureDef = {
    key: b.key('base'), w: 360, h: 230,
    draw: (ctx) => {
      cel(ctx, () => {
        ctx.moveTo(30, 40);
        ctx.lineTo(330, 40);
        ctx.lineTo(322, 214);
        ctx.lineTo(38, 214);
        ctx.closePath();
      }, '#1a0608', { off: 4, shadow: 0, light: 0.1, lightAlpha: 0.2 });
      glow(ctx, 180, 56, 120, P.accent, 0.5);
      for (const [x, y, r] of [[110, 52, 12], [160, 46, 14], [214, 52, 12], [256, 48, 10]] as const) {
        ctx.fillStyle = gold;
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(x, y, r, r * 0.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      teeth(ctx, 52, 308, 66, 26, false, 10);
      cel(ctx, () => {
        ctx.moveTo(30, 68);
        ctx.lineTo(330, 68);
        ctx.lineTo(322, 214);
        ctx.lineTo(38, 214);
        ctx.closePath();
      }, wood, { off: 12 });
      plankLines(ctx, 34, 326, 68, 214, 3);
      bands(ctx, [74, 286], 68, 214);
      cel(ctx, () => {
        ctx.moveTo(146, 88);
        ctx.lineTo(214, 88);
        ctx.lineTo(214, 140);
        ctx.quadraticCurveTo(180, 164, 146, 140);
        ctx.closePath();
      }, gold, { off: 6 });
      ctx.fillStyle = goldDark;
      ctx.beginPath();
      ctx.arc(180, 112, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(177, 112, 6, 22);
    },
  };

  const lid: TextureDef = {
    key: b.key('lid'), w: 380, h: 230,
    draw: (ctx) => {
      cel(ctx, () => {
        ctx.moveTo(24, 170);
        ctx.lineTo(24, 100);
        ctx.bezierCurveTo(24, 20, 100, 8, 190, 8);
        ctx.bezierCurveTo(280, 8, 356, 20, 356, 100);
        ctx.lineTo(356, 170);
        ctx.closePath();
      }, wood, { off: 14 });
      plankLines(ctx, 28, 352, 60, 170, 3);
      bands(ctx, [80, 300], 22, 170);
      teeth(ctx, 44, 336, 170, 34, true, 9);
      angryEye(ctx, 140, 108, 54, 24, P.eye, 0.3);
      angryEye(ctx, 240, 108, 54, 24, P.eye, -0.3);
      glow(ctx, 190, 80, 90, P.accent, 0.25);
    },
  };

  const tongue: TextureDef = {
    key: b.key('tongue'), w: 110, h: 150,
    draw: (ctx) => {
      cel(ctx, () => {
        ctx.moveTo(22, 6);
        ctx.lineTo(88, 6);
        ctx.bezierCurveTo(100, 70, 96, 126, 55, 144);
        ctx.bezierCurveTo(16, 126, 10, 70, 22, 6);
        ctx.closePath();
      }, '#d4505e', { off: 8 });
      ctx.strokeStyle = rgba('#7a1e2a', 0.8);
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(55, 16);
      ctx.lineTo(55, 110);
      ctx.stroke();
    },
  };

  const foot = (name: string): TextureDef => ({
    key: b.key(name), w: 100, h: 80,
    draw: (ctx) => {
      cel(ctx, () => {
        ctx.moveTo(14, 8);
        ctx.lineTo(86, 8);
        ctx.lineTo(94, 66);
        ctx.lineTo(6, 66);
        ctx.closePath();
      }, shade(wood, -0.2), { off: 6 });
      for (const x of [28, 50, 72]) {
        ctx.fillStyle = '#f4ecd8';
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x - 8, 62);
        ctx.lineTo(x, 78);
        ctx.lineTo(x + 8, 62);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    },
  });

  const sparkle: TextureDef = {
    key: b.key('sparkle'), w: 300, h: 160,
    draw: (ctx) => {
      glow(ctx, 150, 90, 130, P.accent, 0.8);
      glow(ctx, 150, 90, 70, '#ffffff', 0.5);
    },
  };

  const textures: TextureDef[] = [base, lid, tongue, foot('footNear'), foot('footFar'), sparkle, auraTexture(b, 420, 360)];
  const parts: RigBlueprint['parts'] = [
    { name: 'aura', tex: b.key('aura'), x: 0, y: -220, blend: 'add', noFlash: true, scale: 1.3, alpha: 0.45, idle: { alpha: 0.2, alphaSpeed: 2.2 } },
    { name: 'footFar', tex: b.key('footFar'), x: 110, y: -66, ox: 0.5, oy: 0.2, idle: { y: 5, moveSpeed: 6, phase: 1.5 } },
    { name: 'footNear', tex: b.key('footNear'), x: -110, y: -66, ox: 0.5, oy: 0.2, idle: { y: 5, moveSpeed: 6 } },
    { name: 'sparkle', tex: b.key('sparkle'), x: 0, y: -270, blend: 'add', noFlash: true, alpha: 0.4, idle: { alpha: 0.3, alphaSpeed: 4.5 } },
    { name: 'base', tex: b.key('base'), x: 0, y: -70, ox: 0.5, oy: 1, idle: { sy: 0.025, scaleSpeed: 4.2 } },
    { name: 'tongue', tex: b.key('tongue'), x: 52, y: -248, ox: 0.5, oy: 0.02, idle: { rot: 0.12, rotSpeed: 4, sy: 0.05, scaleSpeed: 4 } },
    { name: 'lid', tex: b.key('lid'), x: 0, y: -262, ox: 0.5, oy: 0.74, idle: { y: -18, moveSpeed: 4.2, rot: 0.03, rotSpeed: 2.1 } },
  ];
  return {
    textures,
    parts,
    height: 430,
    width: 380,
    hover: 0,
    center: { x: 0, y: -200 },
    radius: { x: 130, y: 120 },
  };
}
