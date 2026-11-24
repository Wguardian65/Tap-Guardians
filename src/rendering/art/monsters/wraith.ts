import type { RigBlueprint, TextureDef } from '../../rig/types';
import { angryEye, cel, crystal, glow, OUTLINE, rgba, shade } from '../paint';
import { auraTexture, ICE, type BuildCtx } from './features';

export function wraithBlueprint(b: BuildCtx): RigBlueprint {
  const { P } = b;

  const tail: TextureDef = {
    key: b.key('tail'), w: 280, h: 320,
    draw: (ctx) => {
      if (b.has('tentacles')) {
        for (let i = 0; i < 5; i++) {
          const x = 60 + i * 40;
          cel(ctx, () => {
            ctx.moveTo(x - 20, 10);
            ctx.bezierCurveTo(x - 30, 120, x + 30, 200, x + (i % 2 ? 30 : -30), 300);
            ctx.bezierCurveTo(x + 10, 220, x + 20, 120, x + 20, 10);
            ctx.closePath();
          }, i % 2 ? P.primary : shade(P.primary, -0.15), { off: 8 });
          for (let s = 0; s < 4; s++) {
            ctx.fillStyle = rgba(P.accent, 0.7);
            ctx.beginPath();
            ctx.arc(x + Math.sin(s) * 6, 80 + s * 50, 4, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        return;
      }
      const shape = () => {
        ctx.moveTo(30, 10);
        ctx.lineTo(250, 10);
        ctx.bezierCurveTo(240, 120, 220, 200, 200, 300);
        ctx.lineTo(176, 240);
        ctx.lineTo(150, 316);
        ctx.lineTo(124, 236);
        ctx.lineTo(96, 304);
        ctx.lineTo(80, 220);
        ctx.bezierCurveTo(50, 160, 34, 90, 30, 10);
        ctx.closePath();
      };
      cel(ctx, shape, shade(P.primary, -0.1), { off: 16 });
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createLinearGradient(0, 0, 0, 320);
      g.addColorStop(0, rgba(P.accent, 0));
      g.addColorStop(1, rgba(P.accent, 0.35));
      ctx.fillStyle = g;
      ctx.beginPath();
      shape();
      ctx.fill();
      ctx.restore();
    },
  };

  const body: TextureDef = {
    key: b.key('body'), w: 320, h: 350,
    draw: (ctx) => {
      const robe = () => {
        ctx.moveTo(160, 6);
        ctx.bezierCurveTo(110, 40, 70, 110, 66, 170);
        ctx.bezierCurveTo(40, 220, 30, 300, 40, 344);
        ctx.lineTo(280, 344);
        ctx.bezierCurveTo(290, 300, 280, 220, 254, 170);
        ctx.bezierCurveTo(250, 110, 210, 40, 160, 6);
        ctx.closePath();
      };
      cel(ctx, robe, P.primary, { off: 20 });
      // Shoulder mantle
      cel(ctx, () => {
        ctx.moveTo(56, 200);
        ctx.quadraticCurveTo(160, 150, 264, 200);
        ctx.lineTo(250, 240);
        ctx.lineTo(220, 222);
        ctx.lineTo(190, 250);
        ctx.lineTo(160, 226);
        ctx.lineTo(130, 252);
        ctx.lineTo(100, 222);
        ctx.lineTo(70, 240);
        ctx.closePath();
      }, P.secondary, { off: 10 });
      // Hood opening
      cel(ctx, () => {
        ctx.moveTo(150, 60);
        ctx.bezierCurveTo(96, 80, 92, 170, 120, 190);
        ctx.quadraticCurveTo(160, 206, 196, 186);
        ctx.bezierCurveTo(220, 160, 210, 80, 150, 60);
        ctx.closePath();
      }, '#06040a', { off: 6, shadow: 0, light: 0.1, lightAlpha: 0.3 });
      glow(ctx, 150, 140, 70, P.accent, 0.35);
      angryEye(ctx, 128, 136, 28, 13, P.eye, 0.35);
      angryEye(ctx, 176, 136, 28, 13, P.eye, -0.35);
      if (b.has('icicles')) {
        crystal(ctx, 120, 40, 60, 18, -0.6, ICE, false);
        crystal(ctx, 196, 36, 70, 20, 0.5, ICE, false);
        crystal(ctx, 160, 18, 60, 18, 0, ICE, false);
      }
      if (b.has('chains')) {
        ctx.strokeStyle = '#8a8070';
        ctx.lineWidth = 6;
        for (let i = 0; i < 6; i++) {
          ctx.beginPath();
          ctx.ellipse(80 + i * 34, 280 + Math.sin(i) * 10, 14, 9, 0.3, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    },
  };

  const arm = (name: string, dark: boolean): TextureDef => ({
    key: b.key(name), w: 130, h: 280,
    draw: (ctx) => {
      const base = dark ? shade(P.primary, -0.3) : P.primary;
      cel(ctx, () => {
        ctx.moveTo(30, 10);
        ctx.lineTo(100, 10);
        ctx.bezierCurveTo(110, 100, 112, 160, 116, 200);
        ctx.lineTo(90, 186);
        ctx.lineTo(70, 210);
        ctx.lineTo(50, 186);
        ctx.lineTo(18, 200);
        ctx.bezierCurveTo(22, 140, 24, 80, 30, 10);
        ctx.closePath();
      }, base, { off: 10 });
      // Skeletal claws
      ctx.strokeStyle = OUTLINE;
      ctx.lineCap = 'round';
      for (const [x, a] of [[50, -0.25], [66, 0], [82, 0.25]] as const) {
        ctx.lineWidth = 12;
        ctx.strokeStyle = OUTLINE;
        ctx.beginPath();
        ctx.moveTo(x, 196);
        ctx.quadraticCurveTo(x + Math.sin(a) * 30, 236, x + Math.sin(a) * 18 - 10, 270);
        ctx.stroke();
        ctx.lineWidth = 6;
        ctx.strokeStyle = dark ? '#8a8a9a' : '#d8d4e0';
        ctx.stroke();
      }
      if (b.has('chains') && !dark) {
        ctx.strokeStyle = '#8a8070';
        ctx.lineWidth = 5;
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.ellipse(64, 60 + i * 30, 10, 14, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    },
  });

  const textures: TextureDef[] = [tail, body, arm('armNear', false), arm('armFar', true), auraTexture(b, 320, 360)];
  const parts: RigBlueprint['parts'] = [
    { name: 'aura', tex: b.key('aura'), x: 0, y: -230, blend: 'add', noFlash: true, scale: b.def.isBoss ? 2 : 1.4, alpha: 0.6, idle: { alpha: 0.25, alphaSpeed: 1.8 } },
    { name: 'tail', tex: b.key('tail'), x: 6, y: -160, ox: 0.5, oy: 0.03, idle: { rot: 0.07, rotSpeed: 2, sx: 0.06, scaleSpeed: 2.6 } },
    { name: 'armFar', tex: b.key('armFar'), x: 52, y: -270, ox: 0.5, oy: 0.06, rotation: -0.35, idle: { rot: 0.14, rotSpeed: 1.7, phase: 1.4 } },
    { name: 'body', tex: b.key('body'), x: 0, y: -250, ox: 0.5, oy: 0.55, idle: { sy: 0.03, scaleSpeed: 2.2, rot: 0.02, rotSpeed: 1.1 } },
    { name: 'armNear', tex: b.key('armNear'), x: -58, y: -262, ox: 0.5, oy: 0.06, rotation: 0.25, idle: { rot: 0.14, rotSpeed: 1.7 } },
  ];
  return {
    textures,
    parts,
    height: 420,
    width: 320,
    hover: 34,
    center: { x: 0, y: -240 },
    radius: { x: 80, y: 120 },
  };
}
