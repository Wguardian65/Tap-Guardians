import type { RigBlueprint, TextureDef } from '../../rig/types';
import { angryEye, cel, crystal, flame, horn, limbPath, OUTLINE, rgba, roundEye, shade, teeth } from '../paint';
import { auraTexture, bodyMarkings, crownShape, FIRE, hasSpineFeature, ICE, spineSpikes, THORN, type BuildCtx } from './features';

export function beastBlueprint(b: BuildCtx): RigBlueprint {
  const { P } = b;
  const hornColor = b.has('crystals') ? b.P.accent : b.has('icicles') ? ICE : b.has('void') ? shade(P.dark, 0.15) : '#d8ccb0';

  const body: TextureDef = {
    key: b.key('body'), w: 540, h: 330,
    draw: (ctx) => {
      if (hasSpineFeature(b)) {
        spineSpikes(ctx, b, [
          [170, 74, -0.55], [225, 62, -0.32], [285, 58, -0.08], [345, 62, 0.12], [405, 74, 0.32], [458, 94, 0.55],
        ], 56);
      }
      const path = () => {
        ctx.moveTo(62, 192);
        ctx.bezierCurveTo(52, 104, 162, 56, 282, 62);
        ctx.bezierCurveTo(402, 66, 494, 100, 496, 184);
        ctx.bezierCurveTo(498, 254, 434, 286, 352, 282);
        ctx.bezierCurveTo(272, 296, 162, 296, 114, 276);
        ctx.bezierCurveTo(74, 262, 64, 230, 62, 192);
        ctx.closePath();
      };
      cel(ctx, path, P.primary, { off: 18 });
      ctx.save();
      ctx.beginPath();
      path();
      ctx.clip();
      ctx.fillStyle = rgba(P.secondary, 0.55);
      ctx.beginPath();
      ctx.ellipse(270, 268, 170, 36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      bodyMarkings(ctx, b, [
        () => { ctx.moveTo(240, 120); ctx.quadraticCurveTo(222, 180, 236, 238); },
        () => { ctx.moveTo(296, 112); ctx.quadraticCurveTo(278, 178, 292, 244); },
        () => { ctx.moveTo(352, 118); ctx.quadraticCurveTo(336, 180, 348, 240); },
      ]);
      if (b.has('mane') || b.has('fur')) {
        const cx = 128;
        const cy = 178;
        cel(ctx, () => {
          const n = 14;
          for (let i = 0; i <= n; i++) {
            const a = -2.2 + (i / n) * 3.9;
            const rad = i % 2 === 0 ? 132 : 92;
            const x = cx + Math.cos(a) * rad * 0.8;
            const y = cy + Math.sin(a) * rad;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.quadraticCurveTo(cx + 40, cy, cx + 60, cy - 90);
          ctx.closePath();
        }, b.has('flames') ? shade(FIRE, -0.25) : P.secondary, { off: 12 });
        if (b.has('flames')) {
          for (let i = 0; i < 5; i++) flame(ctx, 70 + i * 26, 92 - Math.sin(i) * 12, 70, 32, i % 2 ? FIRE : P.accent, -0.5 + i * 0.12);
        }
      }
    },
  };

  const leg = (name: string, dark: boolean): TextureDef => ({
    key: b.key(name), w: 84, h: 168,
    draw: (ctx) => {
      const base = dark ? shade(P.primary, -0.32) : P.primary;
      cel(ctx, () => limbPath(ctx, 42, 16, 40, 100, 56, 32), base, { off: 8 });
      cel(ctx, () => limbPath(ctx, 40, 100, 36, 132, 32, 28), base, { off: 6 });
      cel(ctx, () => ctx.ellipse(32, 142, 30, 17, 0, 0, Math.PI * 2), shade(base, -0.1), { off: 6 });
      ctx.fillStyle = '#efe6d2';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const x = 6 + i * 12;
        ctx.beginPath();
        ctx.moveTo(x, 148);
        ctx.lineTo(x - 8, 160);
        ctx.lineTo(x + 6, 154);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    },
  });

  const head: TextureDef = {
    key: b.key('head'), w: 270, h: 230,
    draw: (ctx) => {
      if (b.has('horns')) {
        horn(ctx, 214, 72, 96, 30, 0.75, 34, shade(hornColor, -0.25));
        horn(ctx, 188, 62, 112, 34, 0.55, 40, hornColor);
      }
      cel(ctx, () => {
        ctx.moveTo(176, 66);
        ctx.lineTo(200, 8);
        ctx.lineTo(228, 72);
        ctx.closePath();
      }, shade(P.primary, -0.1), { off: 8 });
      const skull = () => {
        ctx.moveTo(210, 56);
        ctx.bezierCurveTo(164, 30, 96, 44, 62, 92);
        ctx.lineTo(16, 116);
        ctx.bezierCurveTo(6, 128, 14, 146, 36, 150);
        ctx.lineTo(122, 156);
        ctx.bezierCurveTo(172, 166, 218, 156, 240, 128);
        ctx.bezierCurveTo(258, 104, 246, 68, 210, 56);
        ctx.closePath();
      };
      cel(ctx, skull, P.primary, { off: 14 });
      ctx.beginPath();
      ctx.moveTo(88, 80);
      ctx.quadraticCurveTo(122, 66, 152, 82);
      ctx.strokeStyle = shade(P.dark, 0.05);
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.stroke();
      angryEye(ctx, 124, 96, 34, 16, P.eye, 0.32);
      if (b.has('manyEyes')) {
        roundEye(ctx, 160, 116, 8, P.eye);
        roundEye(ctx, 96, 118, 7, P.eye);
        roundEye(ctx, 176, 88, 6, P.accent);
      }
      ctx.fillStyle = OUTLINE;
      ctx.beginPath();
      ctx.ellipse(22, 122, 11, 8, -0.3, 0, Math.PI * 2);
      ctx.fill();
      teeth(ctx, 32, 124, 148, 10, true);
      if (b.has('crown')) crownShape(ctx, 190, 50, 80, 50, '#e6b85c', P.accent);
      if (b.has('crystals') && !b.has('horns')) crystal(ctx, 170, 52, 50, 20, 0.3, P.accent);
    },
  };

  const jaw: TextureDef = {
    key: b.key('jaw'), w: 180, h: 84,
    draw: (ctx) => {
      cel(ctx, () => {
        ctx.moveTo(160, 12);
        ctx.lineTo(20, 24);
        ctx.bezierCurveTo(6, 28, 8, 48, 26, 54);
        ctx.lineTo(150, 60);
        ctx.bezierCurveTo(174, 56, 178, 24, 160, 12);
        ctx.closePath();
      }, shade(P.primary, -0.15), { off: 8 });
      teeth(ctx, 30, 122, 26, 9, false);
    },
  };

  const tail: TextureDef = {
    key: b.key('tail'), w: 210, h: 150,
    draw: (ctx) => {
      cel(ctx, () => {
        ctx.moveTo(10, 110);
        ctx.bezierCurveTo(60, 106, 112, 78, 152, 36);
        ctx.bezierCurveTo(162, 24, 178, 14, 196, 18);
        ctx.bezierCurveTo(186, 34, 174, 50, 160, 66);
        ctx.bezierCurveTo(124, 108, 72, 136, 14, 136);
        ctx.closePath();
      }, P.primary, { off: 10 });
      if (b.has('flames')) flame(ctx, 186, 30, 80, 40, FIRE, 0.6);
      else if (b.has('crystals')) crystal(ctx, 184, 30, 60, 24, 0.7, P.accent);
      else if (b.has('thorns')) horn(ctx, 178, 34, 44, 18, 0.9, 10, THORN);
      else if (b.has('icicles')) crystal(ctx, 184, 28, 50, 16, 0.8, ICE, false);
    },
  };

  const textures = [body, leg('legNear', false), leg('legFar', true), head, jaw, tail];
  const parts: RigBlueprint['parts'] = [];
  if (b.def.isBoss) {
    textures.push(auraTexture(b, 360, 260));
    parts.push({ name: 'aura', tex: b.key('aura'), x: 0, y: -130, blend: 'add', noFlash: true, scale: 1.8, idle: { alpha: 0.25, alphaSpeed: 1.6 }, alpha: 0.7 });
  }
  parts.push(
    { name: 'tail', tex: b.key('tail'), x: 126, y: -150, ox: 0.06, oy: 0.8, idle: { rot: 0.16, rotSpeed: 2.2 } },
    { name: 'legBackFar', tex: b.key('legFar'), x: 118, y: -74, ox: 0.5, oy: 0.08, idle: { rot: 0.03, rotSpeed: 2.4, phase: 1 } },
    { name: 'legFrontFar', tex: b.key('legFar'), x: -32, y: -72, ox: 0.5, oy: 0.08, idle: { rot: 0.03, rotSpeed: 2.4, phase: 2 } },
    { name: 'body', tex: b.key('body'), x: 12, y: -118, idle: { sy: 0.03, sx: 0.012, scaleSpeed: 2.6 } },
    { name: 'legBackNear', tex: b.key('legNear'), x: 96, y: -70, ox: 0.5, oy: 0.08, idle: { rot: 0.03, rotSpeed: 2.4 } },
    { name: 'legFrontNear', tex: b.key('legNear'), x: -60, y: -68, ox: 0.5, oy: 0.08, idle: { rot: 0.03, rotSpeed: 2.4, phase: 0.5 } },
    { name: 'head', tex: b.key('head'), x: -88, y: -150, ox: 0.78, oy: 0.52, idle: { y: 3, moveSpeed: 2.6, rot: 0.045, rotSpeed: 1.3 } },
    { name: 'jaw', tex: b.key('jaw'), parent: 'head', behind: true, x: -14, y: 14, ox: 0.85, oy: 0.2, rotation: -0.06, idle: { rot: 0.06, rotSpeed: 2.6 } },
  );
  return {
    textures,
    parts,
    height: 230,
    width: 540,
    hover: 0,
    center: { x: 0, y: -120 },
    radius: { x: 140, y: 70 },
  };
}
