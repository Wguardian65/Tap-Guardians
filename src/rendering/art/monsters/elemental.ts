import type { RigBlueprint, TextureDef } from '../../rig/types';
import { angryEye, blobPath, cel, crystal, flame, glow, rgba, roundEye, seeded, shade } from '../paint';
import { auraTexture, crownShape, FIRE, glowCracks, type BuildCtx } from './features';

export function elementalBlueprint(b: BuildCtx): RigBlueprint {
  const { P } = b;
  const fiery = b.has('flames');
  const crystalline = b.has('crystals');

  const body: TextureDef = {
    key: b.key('body'), w: 340, h: 380,
    draw: (ctx) => {
      if (fiery) {
        for (let i = 0; i < 7; i++) {
          const a = -Math.PI / 2 + (i - 3) * 0.38;
          flame(ctx, 170 + Math.cos(a) * 120, 190 + Math.sin(a) * 140, 120, 60, i % 2 ? FIRE : P.accent, a + Math.PI / 2);
        }
      }
      if (crystalline) {
        const r = seeded(b.seed);
        for (let i = 0; i < 6; i++) {
          const a = -Math.PI / 2 + (i - 2.5) * 0.5;
          crystal(ctx, 170 + Math.cos(a) * 90, 200 + Math.sin(a) * 110, 90 + r() * 50, 34, a + Math.PI / 2, i % 2 ? P.accent : P.secondary);
        }
      }
      const shape = () => {
        if (crystalline) {
          ctx.moveTo(170, 30);
          ctx.lineTo(270, 130);
          ctx.lineTo(250, 290);
          ctx.lineTo(170, 360);
          ctx.lineTo(90, 290);
          ctx.lineTo(70, 130);
          ctx.closePath();
        } else {
          blobPath(ctx, 170, 200, 120, 150, b.seed, 0.1, 9);
        }
      };
      cel(ctx, shape, P.primary, { off: 22 });
      ctx.save();
      ctx.beginPath();
      shape();
      ctx.clip();
      if (crystalline) {
        ctx.fillStyle = rgba(P.secondary, 0.6);
        ctx.beginPath();
        ctx.moveTo(170, 30);
        ctx.lineTo(170, 360);
        ctx.lineTo(90, 290);
        ctx.lineTo(70, 130);
        ctx.closePath();
        ctx.fill();
      }
      const g = ctx.createRadialGradient(170, 200, 0, 170, 200, 120);
      g.addColorStop(0, rgba(P.accent, 0.55));
      g.addColorStop(1, rgba(P.accent, 0));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 340, 380);
      ctx.restore();
      if (b.has('lavaCracks') || b.has('void')) glowCracks(ctx, b, { x: 100, y: 120, w: 140, h: 200 }, 5);
      if (b.has('manyEyes')) {
        roundEye(ctx, 170, 200, 34, P.eye);
        roundEye(ctx, 120, 140, 12, P.accent);
        roundEye(ctx, 222, 150, 14, P.accent);
        roundEye(ctx, 130, 270, 10, P.accent);
        roundEye(ctx, 214, 262, 12, P.accent);
      } else {
        angryEye(ctx, 138, 170, 36, 16, P.eye, 0.32);
        angryEye(ctx, 202, 170, 36, 16, P.eye, -0.32);
        ctx.fillStyle = '#07040a';
        ctx.beginPath();
        ctx.moveTo(130, 230);
        ctx.quadraticCurveTo(170, 214, 210, 230);
        ctx.quadraticCurveTo(170, 270, 130, 230);
        ctx.fill();
        glow(ctx, 170, 236, 30, P.accent, 0.5);
      }
      if (b.has('crown')) crownShape(ctx, 170, 70, 130, 70, '#e6b85c', P.accent);
    },
  };

  const fist: TextureDef = {
    key: b.key('fist'), w: 150, h: 160,
    draw: (ctx) => {
      if (crystalline) {
        crystal(ctx, 75, 150, 140, 70, 0, P.secondary, true);
        return;
      }
      if (fiery) flame(ctx, 75, 60, 70, 60, FIRE);
      cel(ctx, () => blobPath(ctx, 75, 90, 60, 56, b.seed + 31, 0.18, 8), shade(P.primary, -0.05), { off: 12 });
      if (b.has('lavaCracks') || b.has('void')) glowCracks(ctx, b, { x: 40, y: 60, w: 70, h: 60 }, 2);
      glow(ctx, 75, 90, 50, P.accent, 0.35);
    },
  };

  const shard: TextureDef = {
    key: b.key('shard'), w: 70, h: 120,
    draw: (ctx) => {
      if (fiery) {
        cel(ctx, () => blobPath(ctx, 35, 70, 24, 30, b.seed + 41, 0.2, 7), shade(P.primary, 0.05), { off: 6, lw: 4 });
        glowCracks(ctx, b, { x: 20, y: 50, w: 30, h: 40 }, 1);
      } else {
        crystal(ctx, 35, 116, 108, 40, 0, P.accent, true);
      }
    },
  };

  const tentacle: TextureDef = {
    key: b.key('tentacle'), w: 90, h: 260,
    draw: (ctx) => {
      cel(ctx, () => {
        ctx.moveTo(20, 10);
        ctx.bezierCurveTo(10, 100, 70, 160, 40, 250);
        ctx.bezierCurveTo(80, 170, 60, 90, 70, 10);
        ctx.closePath();
      }, shade(P.primary, -0.1), { off: 8 });
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = rgba(P.accent, 0.8);
        ctx.beginPath();
        ctx.arc(46 + Math.sin(i) * 8, 40 + i * 40, 5 - i * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
    },
  };

  const ring: TextureDef = {
    key: b.key('ring'), w: 520, h: 180,
    draw: (ctx) => {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const [lw, a] of [[22, 0.15], [10, 0.4], [4, 0.9]] as const) {
        ctx.strokeStyle = rgba(P.accent, a);
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.ellipse(260, 90, 240, 70, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    },
  };

  const textures: TextureDef[] = [body, fist, shard, auraTexture(b, 340, 380)];
  const parts: RigBlueprint['parts'] = [
    { name: 'aura', tex: b.key('aura'), x: 0, y: -200, blend: 'add', noFlash: true, scale: b.def.isBoss ? 2.2 : 1.5, alpha: 0.7, idle: { alpha: 0.25, alphaSpeed: 2 } },
  ];
  if (b.has('tentacles')) {
    textures.push(tentacle);
    for (let i = 0; i < 4; i++) {
      parts.push({
        name: `tentacle${i}`, tex: b.key('tentacle'), x: -60 + i * 40, y: -110, ox: 0.5, oy: 0.04,
        rotation: (i - 1.5) * 0.25, idle: { rot: 0.18, rotSpeed: 1.8, phase: i * 0.9 },
      });
    }
  }
  if (b.has('rings')) {
    textures.push(ring);
    parts.push({ name: 'ringBack', tex: b.key('ring'), x: 0, y: -200, blend: 'add', noFlash: true, rotation: -0.2, idle: { rot: 0.08, rotSpeed: 0.8 } });
  }
  parts.push(
    { name: 'fistFar', tex: b.key('fist'), x: 120, y: -190, idle: { y: 10, moveSpeed: 2, phase: 1.5, rot: 0.1, rotSpeed: 1.4 } },
    { name: 'body', tex: b.key('body'), x: 0, y: -200, idle: { sy: 0.035, sx: 0.02, scaleSpeed: 2.2 } },
    { name: 'fistNear', tex: b.key('fist'), x: -124, y: -180, idle: { y: 10, moveSpeed: 2, rot: 0.1, rotSpeed: 1.4 } },
  );
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    parts.push({
      name: `shard${i}`, tex: b.key('shard'), x: 0, y: -210, scale: 0.8,
      idle: { orbitRx: 165, orbitRy: 70, orbitSpeed: 0.9, phase: a, rot: 0.3, rotSpeed: 1.2 },
    });
  }
  return {
    textures,
    parts,
    height: 400,
    width: 380,
    hover: 46,
    center: { x: 0, y: -200 },
    radius: { x: 90, y: 110 },
  };
}
