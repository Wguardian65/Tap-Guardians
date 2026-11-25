import type { RigBlueprint, TextureDef } from '../rig/types';
import { cel, glow, glowStroke, limbPath, rgba, shade, type Ctx } from './paint';

/** Temporary procedural art: the Guardian. Replace via the texture keys below when final sprites exist. */
const C = {
  steel: '#59617d',
  steelDark: '#343a52',
  gold: '#e6b85c',
  cloth: '#4a2a6e',
  clothDark: '#2a1640',
  cape: '#5b2d86',
  capeInner: '#24123a',
  leather: '#5a3b2a',
  rune: '#6ff3ff',
  plume: '#c04ad8',
};

function capeTex(): TextureDef {
  return {
    key: 'guardian-cape', w: 240, h: 320,
    draw: (ctx) => {
      const path = () => {
        ctx.moveTo(150, 14);
        ctx.bezierCurveTo(110, 40, 60, 120, 30, 230);
        ctx.lineTo(20, 300);
        ctx.lineTo(60, 280);
        ctx.lineTo(85, 310);
        ctx.lineTo(115, 284);
        ctx.lineTo(150, 312);
        ctx.lineTo(175, 280);
        ctx.bezierCurveTo(190, 200, 200, 100, 190, 20);
        ctx.closePath();
      };
      cel(ctx, path, C.cape, { off: 16 });
      ctx.save();
      ctx.beginPath();
      path();
      ctx.clip();
      ctx.strokeStyle = rgba(C.capeInner, 0.6);
      ctx.lineWidth = 6;
      for (const x of [90, 130]) {
        ctx.beginPath();
        ctx.moveTo(x + 40, 40);
        ctx.quadraticCurveTo(x, 160, x - 20, 300);
        ctx.stroke();
      }
      ctx.restore();
      ctx.beginPath();
      ctx.moveTo(20, 300);
      ctx.lineTo(60, 280);
      ctx.lineTo(85, 310);
      ctx.lineTo(115, 284);
      ctx.lineTo(150, 312);
      ctx.lineTo(175, 280);
      ctx.strokeStyle = C.gold;
      ctx.lineWidth = 5;
      ctx.stroke();
    },
  };
}

function legTex(key: string, dark: boolean): TextureDef {
  const k = dark ? -0.3 : 0;
  return {
    key, w: 76, h: 190,
    draw: (ctx) => {
      cel(ctx, () => limbPath(ctx, 38, 22, 38, 92, 46, 34), shade(C.clothDark, k), { off: 6 });
      cel(ctx, () => limbPath(ctx, 38, 96, 36, 150, 34, 30), shade(C.steel, k), { off: 6 });
      cel(ctx, () => {
        ctx.moveTo(14, 150);
        ctx.quadraticCurveTo(16, 132, 36, 132);
        ctx.quadraticCurveTo(58, 134, 60, 150);
        ctx.lineTo(70, 172);
        ctx.quadraticCurveTo(72, 184, 58, 184);
        ctx.lineTo(16, 184);
        ctx.quadraticCurveTo(8, 182, 10, 170);
        ctx.closePath();
      }, shade(C.steelDark, k), { off: 6 });
      cel(ctx, () => {
        ctx.ellipse(38, 98, 20, 15, 0, 0, Math.PI * 2);
      }, shade(C.gold, k * 0.8), { off: 5, lw: 4 });
    },
  };
}

function torsoTex(): TextureDef {
  return {
    key: 'guardian-torso', w: 200, h: 210,
    draw: (ctx) => {
      // Tasset skirt
      cel(ctx, () => {
        ctx.moveTo(48, 140);
        ctx.lineTo(152, 140);
        ctx.lineTo(170, 200);
        ctx.quadraticCurveTo(100, 212, 30, 200);
        ctx.closePath();
      }, C.cloth, { off: 8 });
      for (const [x, w] of [[44, 40], [82, 36], [118, 40]] as const) {
        cel(ctx, () => {
          ctx.moveTo(x, 146);
          ctx.lineTo(x + w, 146);
          ctx.lineTo(x + w + 4, 190);
          ctx.quadraticCurveTo(x + w / 2, 198, x - 4, 190);
          ctx.closePath();
        }, C.steel, { off: 6, lw: 4 });
      }
      // Breastplate
      const chest = () => {
        ctx.moveTo(30, 34);
        ctx.quadraticCurveTo(100, 10, 170, 34);
        ctx.quadraticCurveTo(178, 90, 150, 138);
        ctx.lineTo(50, 138);
        ctx.quadraticCurveTo(22, 90, 30, 34);
        ctx.closePath();
      };
      cel(ctx, chest, C.steel, { off: 14 });
      ctx.save();
      ctx.beginPath();
      chest();
      ctx.clip();
      ctx.strokeStyle = C.gold;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(30, 34);
      ctx.quadraticCurveTo(100, 10, 170, 34);
      ctx.stroke();
      ctx.strokeStyle = rgba(shade(C.steel, -0.4), 0.8);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(100, 30);
      ctx.lineTo(100, 136);
      ctx.stroke();
      ctx.restore();
      // Belt
      cel(ctx, () => {
        ctx.rect(44, 128, 112, 20);
      }, C.leather, { off: 4, lw: 4 });
      cel(ctx, () => {
        ctx.rect(88, 125, 26, 26);
      }, C.gold, { off: 4, lw: 4 });
      // Rune emblem
      glow(ctx, 100, 74, 40, C.rune, 0.6);
      glowStroke(ctx, () => {
        ctx.moveTo(100, 54);
        ctx.lineTo(116, 74);
        ctx.lineTo(100, 96);
        ctx.lineTo(84, 74);
        ctx.closePath();
      }, C.rune, 4);
    },
  };
}

function headTex(): TextureDef {
  return {
    key: 'guardian-head', w: 170, h: 176,
    draw: (ctx) => {
      // Plume sweeping back
      cel(ctx, () => {
        ctx.moveTo(86, 30);
        ctx.bezierCurveTo(40, 0, 10, 30, 6, 80);
        ctx.bezierCurveTo(20, 60, 36, 56, 50, 64);
        ctx.bezierCurveTo(30, 80, 26, 110, 30, 130);
        ctx.bezierCurveTo(46, 96, 70, 76, 96, 62);
        ctx.closePath();
      }, C.plume, { off: 10 });
      // Helmet dome
      const dome = () => {
        ctx.moveTo(40, 100);
        ctx.bezierCurveTo(36, 40, 80, 22, 112, 30);
        ctx.bezierCurveTo(150, 40, 160, 80, 156, 116);
        ctx.lineTo(150, 150);
        ctx.quadraticCurveTo(120, 166, 70, 160);
        ctx.quadraticCurveTo(44, 150, 40, 100);
        ctx.closePath();
      };
      cel(ctx, dome, C.steel, { off: 14 });
      // Crest ridge
      ctx.beginPath();
      ctx.moveTo(56, 52);
      ctx.bezierCurveTo(80, 26, 120, 24, 146, 50);
      ctx.strokeStyle = C.gold;
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.stroke();
      // Face plate
      cel(ctx, () => {
        ctx.moveTo(96, 80);
        ctx.lineTo(158, 84);
        ctx.lineTo(154, 140);
        ctx.quadraticCurveTo(128, 156, 100, 146);
        ctx.closePath();
      }, shade(C.steel, -0.12), { off: 8, lw: 4 });
      // T-visor glow
      ctx.fillStyle = '#05040a';
      ctx.beginPath();
      ctx.moveTo(104, 96);
      ctx.lineTo(160, 98);
      ctx.lineTo(160, 108);
      ctx.lineTo(134, 108);
      ctx.lineTo(132, 136);
      ctx.lineTo(122, 136);
      ctx.lineTo(122, 108);
      ctx.lineTo(104, 106);
      ctx.closePath();
      ctx.fill();
      glow(ctx, 138, 102, 34, C.rune, 0.75);
      ctx.fillStyle = C.rune;
      ctx.fillRect(126, 99, 30, 5);
      // Cheek rivets
      ctx.fillStyle = C.gold;
      for (const [x, y] of [[66, 120], [80, 138]] as const) {
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    },
  };
}

function armTex(key: string, dark: boolean, pauldron: boolean): TextureDef {
  const k = dark ? -0.3 : 0;
  return {
    key, w: 72, h: 170,
    draw: (ctx) => {
      cel(ctx, () => limbPath(ctx, 36, 24, 36, 92, 30, 26), shade(C.clothDark, k), { off: 5 });
      cel(ctx, () => limbPath(ctx, 36, 92, 36, 134, 30, 34), shade(C.steel, k), { off: 5 });
      cel(ctx, () => {
        ctx.ellipse(36, 146, 20, 18, 0, 0, Math.PI * 2);
      }, shade(C.steelDark, k), { off: 5, lw: 4 });
      if (pauldron) {
        cel(ctx, () => {
          ctx.moveTo(6, 40);
          ctx.bezierCurveTo(4, 4, 68, 0, 68, 36);
          ctx.quadraticCurveTo(66, 56, 52, 60);
          ctx.quadraticCurveTo(36, 50, 20, 60);
          ctx.quadraticCurveTo(6, 56, 6, 40);
          ctx.closePath();
        }, shade(C.steel, k + 0.06), { off: 8 });
        ctx.beginPath();
        ctx.moveTo(10, 30);
        ctx.bezierCurveTo(20, 8, 56, 6, 64, 28);
        ctx.strokeStyle = shade(C.gold, k);
        ctx.lineWidth = 5;
        ctx.stroke();
      }
    },
  };
}

export interface SwordLook {
  blade: string;
  edge: string;
  guard: string;
  grip: string;
  rune: string | null;
  glow: string | null;
  length: number;
  width: number;
}

const SWORD_TIERS: SwordLook[] = [
  { blade: '#9aa3b5', edge: '#dfe5ef', guard: '#7a6a5a', grip: '#4a3020', rune: null, glow: null, length: 250, width: 30 },
  { blade: '#b8c4d8', edge: '#f2f7ff', guard: '#e6b85c', grip: '#3a2440', rune: '#6ff3ff', glow: null, length: 270, width: 32 },
  { blade: '#8a72d8', edge: '#e6dcff', guard: '#f0c060', grip: '#2a1640', rune: '#7af6ff', glow: '#9a6aff', length: 290, width: 36 },
  { blade: '#fff2c8', edge: '#ffffff', guard: '#ffd56a', grip: '#4a2a10', rune: '#ffffff', glow: '#ffd56a', length: 310, width: 40 },
];

export const SWORD_TEX_W = 100;
export const SWORD_TEX_H = 360;
/** Grip position as a fraction of texture height (sword origin). */
export const SWORD_GRIP_Y = 0.86;

function swordTex(tier: number): TextureDef {
  const s = SWORD_TIERS[tier];
  return {
    key: `guardian-sword-${tier}`, w: SWORD_TEX_W, h: SWORD_TEX_H,
    draw: (ctx) => drawSword(ctx, s),
  };
}

export function drawSword(ctx: Ctx, s: SwordLook): void {
  const cx = SWORD_TEX_W / 2;
  const gripY = SWORD_TEX_H * SWORD_GRIP_Y;
  const guardY = gripY - 26;
  const tipY = guardY - s.length;
  const w = s.width;
  if (s.glow) glow(ctx, cx, (guardY + tipY) / 2, s.length * 0.55, s.glow, 0.45);
  const blade = () => {
    ctx.moveTo(cx - w / 2, guardY);
    ctx.lineTo(cx - w / 2 + 2, tipY + w * 1.6);
    ctx.lineTo(cx, tipY);
    ctx.lineTo(cx + w / 2 - 2, tipY + w * 1.6);
    ctx.lineTo(cx + w / 2, guardY);
    ctx.closePath();
  };
  cel(ctx, blade, s.blade, { off: 6, lw: 4 });
  ctx.beginPath();
  ctx.moveTo(cx, guardY - 6);
  ctx.lineTo(cx, tipY + 10);
  ctx.strokeStyle = s.edge;
  ctx.lineWidth = 4;
  ctx.stroke();
  if (s.rune) {
    for (let i = 0; i < 3; i++) {
      const y = guardY - 40 - i * 46;
      glowStroke(ctx, () => {
        ctx.moveTo(cx - 6, y);
        ctx.lineTo(cx + 6, y - 12);
        ctx.lineTo(cx - 6, y - 24);
      }, s.rune, 3);
    }
  }
  // Crossguard
  cel(ctx, () => {
    ctx.moveTo(cx - 44, guardY - 4);
    ctx.quadraticCurveTo(cx, guardY - 18, cx + 44, guardY - 4);
    ctx.lineTo(cx + 40, guardY + 10);
    ctx.quadraticCurveTo(cx, guardY + 2, cx - 40, guardY + 10);
    ctx.closePath();
  }, s.guard, { off: 5, lw: 4 });
  // Grip and pommel
  cel(ctx, () => {
    ctx.rect(cx - 8, guardY + 6, 16, 44);
  }, s.grip, { off: 3, lw: 3 });
  cel(ctx, () => {
    ctx.arc(cx, guardY + 56, 10, 0, Math.PI * 2);
  }, s.guard, { off: 3, lw: 3 });
  if (s.glow) {
    ctx.fillStyle = s.rune ?? '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, guardY - 4, 6, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function guardianSwordKey(tier: number): string {
  return `guardian-sword-${Math.max(0, Math.min(SWORD_TIERS.length - 1, tier))}`;
}

export function guardianSwordTextures(): TextureDef[] {
  return SWORD_TIERS.map((_, i) => swordTex(i));
}

export function guardianSwordGlow(tier: number): string | null {
  return SWORD_TIERS[Math.max(0, Math.min(SWORD_TIERS.length - 1, tier))].glow;
}

/** Simple portrait used in the HUD panel (drawn from the same head texture). */
export function drawGuardianPortrait(ctx: Ctx, size: number): void {
  const head = headTex();
  const scale = size / 180;
  ctx.save();
  ctx.scale(scale, scale);
  ctx.translate(4, 0);
  head.draw(ctx);
  ctx.restore();
}

function haloTex(): TextureDef {
  return {
    key: 'guardian-halo', w: 340, h: 340,
    draw: (ctx) => {
      glow(ctx, 170, 170, 166, C.rune, 0.5);
      glowStroke(ctx, () => ctx.arc(170, 170, 128, 0, Math.PI * 2), C.rune, 4);
      glowStroke(ctx, () => ctx.arc(170, 170, 104, 0.2, Math.PI * 2 - 0.2), C.rune, 2.5);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        glowStroke(ctx, () => {
          const x = 170 + Math.cos(a) * 128;
          const y = 170 + Math.sin(a) * 128;
          ctx.moveTo(x, y - 14);
          ctx.lineTo(x + 8, y);
          ctx.lineTo(x, y + 14);
          ctx.lineTo(x - 8, y);
          ctx.closePath();
        }, C.rune, 3);
      }
    },
  };
}

export function guardianBlueprint(): RigBlueprint {
  return {
    textures: [
      capeTex(),
      legTex('guardian-leg-back', true),
      legTex('guardian-leg-front', false),
      torsoTex(),
      headTex(),
      armTex('guardian-arm-back', true, false),
      armTex('guardian-arm-front', false, true),
      ...guardianSwordTextures(),
      haloTex(),
    ].map((tx) => (tx.key === 'guardian-halo' ? tx : { ...tx, polish: { color: rgba(C.rune, 0.65), blur: 12 } })),
    parts: [
      { name: 'halo', tex: 'guardian-halo', x: 0, y: -126, scale: 0.8, blend: 'add', alpha: 0.75, noFlash: true, idle: { spin: 0.3, alpha: 0.15, alphaSpeed: 1.8 } },
      { name: 'cape', tex: 'guardian-cape', x: -6, y: -166, ox: 0.66, oy: 0.04, idle: { rot: 0.05, rotSpeed: 1.7, sx: 0.04, scaleSpeed: 1.7 } },
      { name: 'armBack', tex: 'guardian-arm-back', x: -22, y: -150, ox: 0.5, oy: 0.12, rotation: 0.35, idle: { rot: 0.05, rotSpeed: 2.2, phase: 1 } },
      { name: 'legBack', tex: 'guardian-leg-back', x: -10, y: -90, ox: 0.5, oy: 0.08, rotation: 0.22 },
      { name: 'legFront', tex: 'guardian-leg-front', x: 12, y: -90, ox: 0.5, oy: 0.08, rotation: -0.2 },
      { name: 'torso', tex: 'guardian-torso', x: 0, y: -122, ox: 0.5, oy: 0.55, idle: { sy: 0.022, sx: 0.01, scaleSpeed: 2.4 } },
      { name: 'head', tex: 'guardian-head', x: 6, y: -168, ox: 0.5, oy: 0.84, idle: { y: 1.6, moveSpeed: 2.4, rot: 0.03, rotSpeed: 1.2, phase: 0.6 } },
      { name: 'armFront', tex: 'guardian-arm-front', x: 20, y: -152, ox: 0.5, oy: 0.12, rotation: -0.45, idle: { rot: 0.05, rotSpeed: 2.4 } },
      { name: 'weapon', tex: guardianSwordKey(0), parent: 'armFront', x: 0, y: 70, ox: 0.5, oy: SWORD_GRIP_Y, rotation: 1.15 },
    ],
    height: 240,
    width: 140,
    hover: 0,
    center: { x: 0, y: -120 },
    radius: { x: 40, y: 80 },
  };
}