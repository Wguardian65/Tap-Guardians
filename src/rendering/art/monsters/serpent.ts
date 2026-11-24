import type { RigBlueprint, TextureDef } from '../../rig/types';
import { angryEye, cel, crystal, flame, horn, OUTLINE, rgba, shade, teeth } from '../paint';
import { auraTexture, crownShape, FIRE, type BuildCtx } from './features';

export function serpentBlueprint(b: BuildCtx): RigBlueprint {
  const { P } = b;
  const belly = shade(P.secondary, 0.25);

  const scales = (ctx: CanvasRenderingContext2D, x0: number, x1: number, y0: number, y1: number) => {
    ctx.strokeStyle = rgba(P.dark, 0.5);
    ctx.lineWidth = 3;
    for (let y = y0; y < y1; y += 22) {
      for (let x = x0 + ((y / 22) % 2) * 11; x < x1; x += 22) {
        ctx.beginPath();
        ctx.arc(x, y, 10, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }
    }
  };

  const coil: TextureDef = {
    key: b.key('coil'), w: 400, h: 240,
    draw: (ctx) => {
      // Tail tip
      cel(ctx, () => {
        ctx.moveTo(300, 200);
        ctx.bezierCurveTo(360, 190, 390, 140, 380, 90);
        ctx.bezierCurveTo(372, 130, 350, 160, 300, 168);
        ctx.closePath();
      }, P.primary, { off: 8 });
      if (b.has('flames')) flame(ctx, 380, 96, 60, 30, FIRE, 0.3);
      for (const [y, rx, ry] of [[190, 180, 46], [146, 150, 40], [108, 112, 34]] as const) {
        cel(ctx, () => ctx.ellipse(200, y, rx, ry, 0, 0, Math.PI * 2), P.primary, { off: 12 });
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(200, y, rx, ry, 0, 0, Math.PI * 2);
        ctx.clip();
        ctx.fillStyle = rgba(belly, 0.5);
        ctx.beginPath();
        ctx.ellipse(200, y + ry * 0.6, rx * 0.9, ry * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();
        scales(ctx, 200 - rx, 200 + rx, y - ry, y);
        ctx.restore();
      }
    },
  };

  const neck = (name: string, w: number, h: number, topW: number, botW: number): TextureDef => ({
    key: b.key(name), w, h,
    draw: (ctx) => {
      const cx = w / 2;
      if (b.has('fins')) {
        cel(ctx, () => {
          ctx.moveTo(cx + botW / 2 - 6, h - 20);
          ctx.quadraticCurveTo(cx + botW / 2 + 40, h * 0.5, cx + topW / 2 + 24, 14);
          ctx.lineTo(cx + topW / 2 - 4, 30);
          ctx.closePath();
        }, P.accent, { off: 6, lw: 4 });
      }
      const shape = () => {
        ctx.moveTo(cx - botW / 2, h - 6);
        ctx.bezierCurveTo(cx - botW / 2 - 6, h * 0.6, cx - topW / 2 - 10, h * 0.3, cx - topW / 2, 10);
        ctx.lineTo(cx + topW / 2, 10);
        ctx.bezierCurveTo(cx + topW / 2 + 10, h * 0.3, cx + botW / 2 + 6, h * 0.6, cx + botW / 2, h - 6);
        ctx.closePath();
      };
      cel(ctx, shape, P.primary, { off: 12 });
      ctx.save();
      ctx.beginPath();
      shape();
      ctx.clip();
      ctx.fillStyle = belly;
      ctx.beginPath();
      ctx.ellipse(cx - botW * 0.32, h / 2, botW * 0.28, h * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = rgba(P.dark, 0.5);
      ctx.lineWidth = 3;
      for (let y = 20; y < h; y += 18) {
        ctx.beginPath();
        ctx.moveTo(cx - botW * 0.6, y);
        ctx.lineTo(cx - botW * 0.05, y + 4);
        ctx.stroke();
      }
      ctx.restore();
      if (b.has('crystals')) crystal(ctx, cx + topW / 2, h * 0.4, 50, 18, 0.7, P.accent);
    },
  });

  const head: TextureDef = {
    key: b.key('head'), w: 260, h: 200,
    draw: (ctx) => {
      if (b.has('horns')) {
        horn(ctx, 196, 60, 90, 28, 0.9, 30, shade(P.dark, 0.35));
        horn(ctx, 176, 56, 100, 30, 0.7, 36, '#d8ccb0');
      }
      if (b.has('fins')) {
        cel(ctx, () => {
          ctx.moveTo(150, 54);
          ctx.lineTo(196, 6);
          ctx.lineTo(214, 40);
          ctx.lineTo(250, 30);
          ctx.lineTo(226, 90);
          ctx.closePath();
        }, P.accent, { off: 6, lw: 4 });
      }
      const skull = () => {
        ctx.moveTo(220, 70);
        ctx.bezierCurveTo(180, 40, 110, 50, 60, 80);
        ctx.bezierCurveTo(30, 96, 10, 110, 12, 124);
        ctx.bezierCurveTo(20, 140, 60, 140, 110, 140);
        ctx.bezierCurveTo(170, 150, 226, 140, 240, 110);
        ctx.bezierCurveTo(248, 92, 238, 78, 220, 70);
        ctx.closePath();
      };
      cel(ctx, skull, P.primary, { off: 14 });
      ctx.beginPath();
      ctx.moveTo(84, 84);
      ctx.quadraticCurveTo(120, 70, 150, 88);
      ctx.strokeStyle = shade(P.dark, 0.05);
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.stroke();
      angryEye(ctx, 122, 98, 34, 15, P.eye, 0.3);
      ctx.fillStyle = OUTLINE;
      for (const x of [24, 38]) {
        ctx.beginPath();
        ctx.ellipse(x, 112, 4, 3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      teeth(ctx, 26, 120, 136, 10, true);
      if (b.has('crown')) crownShape(ctx, 170, 62, 90, 58, '#e6b85c', P.accent);
    },
  };

  const jaw: TextureDef = {
    key: b.key('jaw'), w: 220, h: 80,
    draw: (ctx) => {
      cel(ctx, () => {
        ctx.moveTo(200, 10);
        ctx.lineTo(30, 18);
        ctx.bezierCurveTo(10, 22, 10, 44, 34, 50);
        ctx.lineTo(180, 56);
        ctx.bezierCurveTo(212, 50, 216, 20, 200, 10);
        ctx.closePath();
      }, belly, { off: 8 });
      teeth(ctx, 36, 130, 20, 9, false);
    },
  };

  const wing: TextureDef = {
    key: b.key('wing'), w: 340, h: 300,
    draw: (ctx) => {
      const membrane = b.has('flames') ? shade(FIRE, -0.35) : P.secondary;
      cel(ctx, () => {
        ctx.moveTo(30, 260);
        ctx.lineTo(120, 60);
        ctx.lineTo(320, 20);
        ctx.lineTo(290, 110);
        ctx.lineTo(250, 120);
        ctx.lineTo(240, 190);
        ctx.lineTo(190, 180);
        ctx.lineTo(160, 250);
        ctx.lineTo(110, 220);
        ctx.closePath();
      }, membrane, { off: 14 });
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      for (const [x, y] of [[320, 20], [250, 120], [190, 180], [110, 220]] as const) {
        ctx.beginPath();
        ctx.moveTo(40, 250);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
      ctx.strokeStyle = P.primary;
      ctx.lineWidth = 4;
      for (const [x, y] of [[320, 20], [250, 120], [190, 180], [110, 220]] as const) {
        ctx.beginPath();
        ctx.moveTo(40, 250);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
    },
  };

  const textures: TextureDef[] = [coil, neck('neck1', 150, 270, 76, 112), neck('neck2', 130, 250, 64, 80), head, jaw];
  const parts: RigBlueprint['parts'] = [];
  if (b.def.isBoss) {
    textures.push(auraTexture(b, 360, 400));
    parts.push({ name: 'aura', tex: b.key('aura'), x: 0, y: -200, blend: 'add', noFlash: true, scale: 2, alpha: 0.7, idle: { alpha: 0.25, alphaSpeed: 1.5 } });
  }
  const hasWings = b.has('wings');
  if (hasWings) {
    textures.push(wing);
    parts.push({ name: 'wingFar', tex: b.key('wing'), x: 10, y: -170, ox: 0.1, oy: 0.85, rotation: -0.2, idle: { rot: 0.22, rotSpeed: 3, phase: 0.4 } });
  }
  parts.push(
    { name: 'coil', tex: b.key('coil'), x: 30, y: 0, ox: 0.5, oy: 0.98, idle: { sy: 0.02, scaleSpeed: 2 } },
    { name: 'neck1', tex: b.key('neck1'), x: -20, y: -84, ox: 0.5, oy: 0.95, rotation: -0.1, idle: { rot: 0.07, rotSpeed: 1.6 } },
    { name: 'neck2', tex: b.key('neck2'), parent: 'neck1', x: 0, y: -122, ox: 0.5, oy: 0.95, rotation: -0.15, idle: { rot: 0.09, rotSpeed: 1.6, phase: 0.9 } },
    { name: 'head', tex: b.key('head'), parent: 'neck2', x: -4, y: -112, ox: 0.76, oy: 0.6, rotation: 0.2, idle: { rot: 0.07, rotSpeed: 1.6, phase: 1.8 } },
    { name: 'jaw', tex: b.key('jaw'), parent: 'head', behind: true, x: -10, y: 14, ox: 0.88, oy: 0.2, rotation: -0.06, idle: { rot: 0.06, rotSpeed: 2.4 } },
  );
  if (hasWings) {
    parts.push({ name: 'wingNear', tex: b.key('wing'), parent: 'neck1', x: 10, y: -60, ox: 0.1, oy: 0.85, rotation: -0.5, scale: 0.9, idle: { rot: 0.25, rotSpeed: 3 } });
  }
  return {
    textures,
    parts,
    height: 420,
    width: 400,
    hover: 0,
    center: { x: 0, y: -170 },
    radius: { x: 110, y: 120 },
  };
}
