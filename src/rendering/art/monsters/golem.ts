import type { RigBlueprint, TextureDef } from '../../rig/types';
import { angryEye, blobPath, cel, crystal, flame, glow, horn, limbPath, OUTLINE, rgba, shade } from '../paint';
import {
  auraTexture,
  barnacles,
  coralBranch,
  crownShape,
  FIRE,
  furEdge,
  glowCracks,
  ICE,
  mossPatches,
  type BuildCtx,
} from './features';

function surfaceDetails(ctx: CanvasRenderingContext2D, b: BuildCtx, region: { x: number; y: number; w: number; h: number }) {
  if (b.has('moss')) mossPatches(ctx, b, region, 4);
  if (b.has('lavaCracks') || b.has('void')) glowCracks(ctx, b, region, 6);
  if (b.has('barnacles')) barnacles(ctx, b, region, 8);
}

export function golemBlueprint(b: BuildCtx): RigBlueprint {
  const { P } = b;
  const furry = b.has('fur');

  const torso: TextureDef = {
    key: b.key('torso'), w: 540, h: 460,
    draw: (ctx) => {
      if (b.has('crystals')) {
        crystal(ctx, 150, 120, 120, 44, -0.5, P.accent);
        crystal(ctx, 210, 80, 150, 54, -0.15, shade(P.accent, -0.1));
        crystal(ctx, 380, 96, 130, 48, 0.35, P.accent);
      }
      if (b.has('icicles')) {
        crystal(ctx, 170, 96, 110, 34, -0.4, ICE, false);
        crystal(ctx, 360, 92, 120, 36, 0.4, ICE, false);
      }
      if (b.has('coral')) {
        coralBranch(ctx, 150, 120, 140, -0.5, P.secondary);
        coralBranch(ctx, 390, 110, 120, 0.4, P.secondary);
      }
      if (b.has('flames')) {
        for (let i = 0; i < 5; i++) flame(ctx, 160 + i * 55, 104 - Math.sin(i * 1.3) * 16, 110, 56, i % 2 ? FIRE : P.accent);
      }
      if (furry) furEdge(ctx, 270, 240, 222, 184, shade(P.primary, -0.05), b.seed);
      const shape = () => blobPath(ctx, 270, 240, 230, 190, b.seed, 0.07, 10);
      cel(ctx, shape, P.primary, { off: 26 });
      ctx.save();
      ctx.beginPath();
      shape();
      ctx.clip();
      if (!furry) {
        ctx.strokeStyle = rgba(P.dark, 0.7);
        ctx.lineWidth = 5;
        for (const [x1, y1, x2, y2] of [
          [150, 160, 210, 230], [320, 140, 380, 200], [200, 320, 270, 360], [380, 290, 420, 350], [110, 280, 160, 300],
        ]) {
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo((x1 + x2) / 2 + 8, (y1 + y2) / 2 - 6);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }
      } else {
        ctx.fillStyle = rgba(P.secondary, 0.6);
        ctx.beginPath();
        ctx.ellipse(270, 300, 130, 110, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      surfaceDetails(ctx, b, { x: 110, y: 120, w: 320, h: 260 });
      // Chest core socket
      cel(ctx, () => blobPath(ctx, 262, 226, 62, 56, b.seed + 3, 0.1, 7), shade(P.dark, 0.1), { off: 8 });
      glow(ctx, 262, 226, 90, P.accent, 0.8);
      ctx.save();
      ctx.translate(262, 226);
      ctx.beginPath();
      ctx.moveTo(0, -38);
      ctx.lineTo(28, 0);
      ctx.lineTo(0, 38);
      ctx.lineTo(-28, 0);
      ctx.closePath();
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 38);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.5, shade(P.accent, 0.3));
      g.addColorStop(1, P.accent);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = OUTLINE;
      ctx.stroke();
      ctx.restore();
    },
  };

  const head: TextureDef = {
    key: b.key('head'), w: 200, h: 180,
    draw: (ctx) => {
      if (b.has('horns')) {
        horn(ctx, 40, 70, 80, 30, -0.7, -26, b.has('fur') ? '#e8e0cc' : shade(P.dark, 0.25));
        horn(ctx, 160, 70, 80, 30, 0.7, 26, b.has('fur') ? '#e8e0cc' : shade(P.dark, 0.25));
      }
      if (b.has('crown')) crownShape(ctx, 100, 54, 110, 60, '#e6b85c', P.accent);
      if (furry) furEdge(ctx, 100, 104, 70, 56, P.primary, b.seed + 5);
      cel(ctx, () => blobPath(ctx, 100, 108, 76, 62, b.seed + 9, 0.08, 8), furry ? P.primary : shade(P.primary, 0.06), { off: 12 });
      ctx.fillStyle = rgba(P.dark, 0.9);
      ctx.beginPath();
      ctx.moveTo(30, 88);
      ctx.lineTo(170, 88);
      ctx.lineTo(160, 104);
      ctx.lineTo(40, 104);
      ctx.closePath();
      ctx.fill();
      angryEye(ctx, 72, 104, 30, 14, P.eye, 0.3);
      angryEye(ctx, 128, 104, 30, 14, P.eye, -0.3);
      if (furry) {
        ctx.fillStyle = shade(P.dark, 0.1);
        ctx.beginPath();
        ctx.ellipse(100, 140, 24, 12, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    },
  };

  const arm = (name: string, dark: boolean): TextureDef => ({
    key: b.key(name), w: 220, h: 440,
    draw: (ctx) => {
      const base = dark ? shade(P.primary, -0.3) : P.primary;
      if (furry) furEdge(ctx, 110, 66, 74, 60, base, b.seed + (dark ? 1 : 2));
      cel(ctx, () => limbPath(ctx, 110, 90, 110, 260, 92, 78), base, { off: 12 });
      cel(ctx, () => blobPath(ctx, 110, 300, 88, 76, b.seed + 17, 0.1, 8), base, { off: 14 });
      cel(ctx, () => blobPath(ctx, 110, 380, 78, 58, b.seed + 19, 0.12, 8), shade(base, -0.08), { off: 12 });
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 4;
      for (const x of [80, 108, 136]) {
        ctx.beginPath();
        ctx.moveTo(x, 362);
        ctx.lineTo(x + 2, 410);
        ctx.stroke();
      }
      cel(ctx, () => blobPath(ctx, 110, 70, 92, 72, b.seed + 21, 0.1, 8), shade(base, 0.05), { off: 14 });
      if (!dark) surfaceDetails(ctx, b, { x: 50, y: 40, w: 120, h: 300 });
      if (b.has('crystals') && !dark) crystal(ctx, 86, 30, 80, 30, -0.4, P.accent);
      if (b.has('icicles') && !dark) crystal(ctx, 90, 30, 70, 24, -0.3, ICE, false);
      if (b.has('coral') && !dark) coralBranch(ctx, 120, 30, 90, 0.2, P.secondary);
    },
  });

  const leg = (name: string, dark: boolean): TextureDef => ({
    key: b.key(name), w: 140, h: 250,
    draw: (ctx) => {
      const base = dark ? shade(P.primary, -0.32) : shade(P.primary, -0.08);
      cel(ctx, () => limbPath(ctx, 70, 30, 70, 170, 96, 86), base, { off: 12 });
      cel(ctx, () => {
        ctx.moveTo(14, 240);
        ctx.lineTo(18, 190);
        ctx.quadraticCurveTo(70, 168, 124, 190);
        ctx.lineTo(132, 240);
        ctx.closePath();
      }, shade(base, -0.1), { off: 10 });
      if (furry) furEdge(ctx, 70, 200, 56, 26, base, b.seed + (dark ? 3 : 4));
    },
  });

  const textures: TextureDef[] = [torso, head, arm('armNear', false), arm('armFar', true), leg('legNear', false), leg('legFar', true)];
  textures.push({
    key: b.key('core'), w: 200, h: 200,
    draw: (ctx) => glow(ctx, 100, 100, 100, P.accent, 0.9),
  });
  const parts: RigBlueprint['parts'] = [];
  if (b.def.isBoss) {
    textures.push(auraTexture(b, 360, 360));
    parts.push({ name: 'aura', tex: b.key('aura'), x: 0, y: -220, blend: 'add', noFlash: true, scale: 2, alpha: 0.7, idle: { alpha: 0.25, alphaSpeed: 1.4 } });
  }
  parts.push(
    { name: 'armFar', tex: b.key('armFar'), x: 112, y: -300, ox: 0.5, oy: 0.12, rotation: -0.12, idle: { rot: 0.06, rotSpeed: 1.6, phase: 1.2 } },
    { name: 'legFar', tex: b.key('legFar'), x: 52, y: -112, ox: 0.5, oy: 0.08 },
    { name: 'legNear', tex: b.key('legNear'), x: -44, y: -110, ox: 0.5, oy: 0.08 },
    { name: 'torso', tex: b.key('torso'), x: 0, y: -216, ox: 0.5, oy: 0.55, idle: { sy: 0.025, sx: 0.012, scaleSpeed: 1.9 } },
    { name: 'core', tex: b.key('core'), parent: 'torso', x: -4, y: -14, blend: 'add', noFlash: true, alpha: 0.7, idle: { alpha: 0.3, alphaSpeed: 2.6 } },
    { name: 'head', tex: b.key('head'), x: -16, y: -322, ox: 0.5, oy: 0.78, idle: { y: 3, moveSpeed: 1.8, rot: 0.04, rotSpeed: 1.1 } },
    { name: 'armNear', tex: b.key('armNear'), x: -122, y: -290, ox: 0.5, oy: 0.12, rotation: 0.1, idle: { rot: 0.06, rotSpeed: 1.6 } },
  );
  return {
    textures,
    parts,
    height: 400,
    width: 420,
    hover: 0,
    center: { x: 0, y: -220 },
    radius: { x: 120, y: 130 },
  };
}

export function treantBlueprint(b: BuildCtx): RigBlueprint {
  const { P } = b;
  const bark = P.primary;
  const leaves = P.secondary;

  const canopy: TextureDef = {
    key: b.key('canopy'), w: 560, h: 360,
    draw: (ctx) => {
      const puffs: [number, number, number][] = [
        [140, 220, 110], [280, 170, 140], [420, 220, 110], [210, 120, 100], [350, 120, 100], [280, 260, 120],
      ];
      for (const [x, y, r] of puffs) cel(ctx, () => blobPath(ctx, x, y, r, r * 0.8, b.seed + x, 0.12, 9), leaves, { off: 18 });
      if (b.has('crystals')) {
        crystal(ctx, 170, 150, 70, 26, -0.4, P.accent);
        crystal(ctx, 390, 140, 80, 28, 0.4, P.accent);
        crystal(ctx, 290, 90, 90, 30, 0.05, P.accent);
      }
      for (let i = 0; i < 9; i++) glow(ctx, 120 + ((i * 53) % 330), 120 + ((i * 37) % 160), 14, P.accent, 0.6);
    },
  };

  const trunk: TextureDef = {
    key: b.key('trunk'), w: 320, h: 440,
    draw: (ctx) => {
      const shape = () => {
        ctx.moveTo(70, 440);
        ctx.bezierCurveTo(90, 330, 70, 160, 96, 40);
        ctx.quadraticCurveTo(160, 10, 226, 40);
        ctx.bezierCurveTo(250, 160, 232, 330, 252, 440);
        ctx.closePath();
      };
      cel(ctx, shape, bark, { off: 22 });
      ctx.save();
      ctx.beginPath();
      shape();
      ctx.clip();
      ctx.strokeStyle = rgba(P.dark, 0.75);
      ctx.lineWidth = 5;
      for (let i = 0; i < 7; i++) {
        const x = 90 + i * 24;
        ctx.beginPath();
        ctx.moveTo(x, 440);
        ctx.bezierCurveTo(x + 10, 340, x - 12, 240, x + 6, 40);
        ctx.stroke();
      }
      ctx.restore();
      // Hollow face
      for (const [x, y, s] of [[124, 150, 1], [204, 150, -1]] as const) {
        ctx.fillStyle = '#07040a';
        ctx.beginPath();
        ctx.ellipse(x, y, 28, 20, s * 0.35, 0, Math.PI * 2);
        ctx.fill();
        angryEye(ctx, x, y + 2, 26, 12, P.eye, s * 0.3);
      }
      ctx.fillStyle = '#07040a';
      ctx.beginPath();
      ctx.moveTo(110, 228);
      ctx.quadraticCurveTo(164, 200, 220, 228);
      ctx.lineTo(206, 262);
      ctx.lineTo(186, 244);
      ctx.lineTo(164, 270);
      ctx.lineTo(142, 244);
      ctx.lineTo(122, 262);
      ctx.closePath();
      ctx.fill();
      glow(ctx, 164, 240, 40, P.accent, 0.4);
      if (b.has('moss')) mossPatches(ctx, b, { x: 90, y: 280, w: 140, h: 140 }, 3);
      if (b.has('crystals')) crystal(ctx, 230, 330, 60, 24, 0.5, P.accent);
    },
  };

  const branchArm: TextureDef = {
    key: b.key('arm'), w: 260, h: 320,
    draw: (ctx) => {
      cel(ctx, () => limbPath(ctx, 40, 30, 120, 190, 54, 34), shade(bark, -0.05), { off: 10 });
      cel(ctx, () => limbPath(ctx, 120, 190, 130, 270, 34, 22), shade(bark, -0.05), { off: 8 });
      for (const [a, len] of [[-0.5, 50], [0.1, 60], [0.6, 48]] as const) {
        cel(ctx, () => limbPath(ctx, 130, 268, 130 + Math.sin(a) * len, 268 + Math.cos(a) * len, 16, 6), shade(bark, -0.1), { off: 4, lw: 4 });
      }
      cel(ctx, () => limbPath(ctx, 90, 120, 160, 80, 20, 8), shade(bark, -0.1), { off: 4, lw: 4 });
      cel(ctx, () => blobPath(ctx, 172, 74, 26, 20, b.seed + 77, 0.2, 7), leaves, { off: 6, lw: 4 });
    },
  };

  const root: TextureDef = {
    key: b.key('root'), w: 180, h: 240,
    draw: (ctx) => {
      cel(ctx, () => {
        ctx.moveTo(50, 10);
        ctx.lineTo(130, 10);
        ctx.bezierCurveTo(130, 120, 160, 180, 178, 236);
        ctx.lineTo(120, 230);
        ctx.lineTo(90, 200);
        ctx.lineTo(60, 234);
        ctx.lineTo(4, 236);
        ctx.bezierCurveTo(30, 180, 50, 120, 50, 10);
        ctx.closePath();
      }, shade(bark, -0.12), { off: 12 });
    },
  };

  const textures = [canopy, trunk, branchArm, root];
  const parts: RigBlueprint['parts'] = [
    { name: 'canopy', tex: b.key('canopy'), x: 0, y: -330, ox: 0.5, oy: 0.82, idle: { rot: 0.03, rotSpeed: 1.1, sx: 0.02, scaleSpeed: 1.4 } },
    { name: 'armFar', tex: b.key('arm'), x: 60, y: -300, ox: 0.15, oy: 0.1, rotation: -0.2, idle: { rot: 0.08, rotSpeed: 1.4, phase: 1 } },
    { name: 'rootFar', tex: b.key('root'), x: 36, y: -118, ox: 0.5, oy: 0.04, rotation: -0.12 },
    { name: 'rootNear', tex: b.key('root'), x: -34, y: -116, ox: 0.5, oy: 0.04, rotation: 0.14, flipX: true },
    { name: 'trunk', tex: b.key('trunk'), x: 0, y: -224, ox: 0.5, oy: 0.5, idle: { sy: 0.018, scaleSpeed: 1.6 } },
    { name: 'armNear', tex: b.key('arm'), x: -60, y: -300, ox: 0.15, oy: 0.1, rotation: 0.25, flipX: true, idle: { rot: 0.08, rotSpeed: 1.4 } },
  ];
  return {
    textures,
    parts,
    height: 470,
    width: 400,
    hover: 0,
    center: { x: 0, y: -240 },
    radius: { x: 90, y: 150 },
  };
}
