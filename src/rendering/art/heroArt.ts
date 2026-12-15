import { buildExtras, type ExtraSpec } from './heroExtras';
import type { PartSpec, RigBlueprint, TextureDef } from '../rig/types';
import { drawSword, SWORD_GRIP_Y, SWORD_TEX_H, SWORD_TEX_W, type SwordLook } from './guardianArt';
import { OUTLINE, angryEye, cel, crystal, flame, glow, glowStroke, horn, limbPath, rgba, shade, type Ctx } from './paint';

/**
 * Procedural hero art for the party. Every hero shares one skeleton (so animation and the actor code are
 * common) but gets its own outfit, headgear, weapon and palette so the silhouettes read at small sizes.
 * Heroes are drawn facing right; the actor mirrors them as needed.
 */

export type OutfitStyle = 'plate' | 'heavy' | 'robe' | 'leather';
export type HeadStyle =
  | 'openHelm'
  | 'greatHelm'
  | 'horned'
  | 'hood'
  | 'wizard'
  | 'flame'
  | 'antlers'
  | 'sea'
  | 'crystal'
  | 'crown'
  | 'wolf'
  | 'brute';
export type WeaponStyle = 'sword' | 'greatsword' | 'moonStaff' | 'emberStaff' | 'seedStaff' | 'crystalStaff' | 'voidStaff' | 'bow' | 'trident' | 'stormAxe' | 'chainAxe' | 'hammer';

export interface HeroLook {
  id: string;
  outfit: OutfitStyle;
  head: HeadStyle;
  weapon: WeaponStyle;
  shield?: 'kite' | 'tower';
  orb?: boolean;
  cape?: boolean;
  skin: string;
  hair: string;
  eye: string;
  armor: string;
  cloth: string;
  trim: string;
  leather: string;
  glow: string;
  extras?: ExtraSpec[];
}

const key = (look: HeroLook, part: string) => `hero-${look.id}-${part}`;

// ---------------------------------------------------------------------------------------------- limbs

function capeTex(look: HeroLook): TextureDef {
  return {
    key: key(look, 'cape'), w: 240, h: 320,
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
      cel(ctx, path, look.cloth, { off: 16 });
      ctx.save();
      ctx.beginPath();
      path();
      ctx.clip();
      ctx.strokeStyle = rgba(shade(look.cloth, -0.5), 0.55);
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
      ctx.strokeStyle = look.trim;
      ctx.lineWidth = 5;
      ctx.stroke();
    },
  };
}

function legTex(look: HeroLook, name: string, dark: boolean): TextureDef {
  const k = dark ? -0.3 : 0;
  const thigh = look.outfit === 'heavy' ? look.armor : look.outfit === 'leather' ? look.leather : shade(look.cloth, -0.25);
  const shin = look.outfit === 'plate' || look.outfit === 'heavy' ? look.armor : look.outfit === 'leather' ? shade(look.leather, -0.1) : shade(look.cloth, -0.3);
  const boot = look.outfit === 'robe' ? look.leather : shade(look.outfit === 'leather' ? look.leather : look.armor, -0.35);
  return {
    key: key(look, name), w: 76, h: 190,
    draw: (ctx) => {
      const heavy = look.outfit === 'heavy' ? 6 : 0;
      cel(ctx, () => limbPath(ctx, 38, 22, 38, 92, 46 + heavy, 34 + heavy), shade(thigh, k), { off: 6 });
      cel(ctx, () => limbPath(ctx, 38, 96, 36, 150, 34 + heavy, 30 + heavy), shade(shin, k), { off: 6 });
      cel(ctx, () => {
        ctx.moveTo(14, 150);
        ctx.quadraticCurveTo(16, 132, 36, 132);
        ctx.quadraticCurveTo(58, 134, 60, 150);
        ctx.lineTo(70, 172);
        ctx.quadraticCurveTo(72, 184, 58, 184);
        ctx.lineTo(16, 184);
        ctx.quadraticCurveTo(8, 182, 10, 170);
        ctx.closePath();
      }, shade(boot, k), { off: 6 });
      if (look.outfit === 'plate' || look.outfit === 'heavy') {
        cel(ctx, () => ctx.ellipse(38, 98, 20, 15, 0, 0, Math.PI * 2), shade(look.trim, k * 0.8), { off: 5, lw: 4 });
      } else {
        ctx.beginPath();
        ctx.moveTo(14, 146);
        ctx.lineTo(62, 146);
        ctx.strokeStyle = shade(look.trim, k);
        ctx.lineWidth = 5;
        ctx.stroke();
      }
    },
  };
}

function armTex(look: HeroLook, name: string, dark: boolean, pauldron: boolean): TextureDef {
  const k = dark ? -0.3 : 0;
  const plate = look.outfit === 'plate' || look.outfit === 'heavy';
  const upper = plate ? shade(look.cloth, -0.2) : look.outfit === 'robe' ? look.cloth : look.leather;
  const lower = plate ? look.armor : look.outfit === 'robe' ? shade(look.cloth, 0.1) : shade(look.leather, 0.15);
  const hand = plate ? shade(look.armor, -0.25) : look.skin;
  return {
    key: key(look, name), w: 72, h: 170,
    draw: (ctx) => {
      const wide = look.outfit === 'robe' ? 8 : 0;
      cel(ctx, () => limbPath(ctx, 36, 24, 36, 92, 30 + wide, 26 + wide), shade(upper, k), { off: 5 });
      cel(ctx, () => limbPath(ctx, 36, 92, 36, 134, 30 + wide, 34 + wide), shade(lower, k), { off: 5 });
      if (look.outfit === 'robe') {
        ctx.beginPath();
        ctx.moveTo(14, 138);
        ctx.lineTo(58, 138);
        ctx.strokeStyle = shade(look.trim, k);
        ctx.lineWidth = 5;
        ctx.stroke();
      }
      cel(ctx, () => ctx.ellipse(36, 148, 17, 16, 0, 0, Math.PI * 2), shade(hand, k), { off: 5, lw: 4 });
      if (pauldron) {
        const heavy = look.outfit === 'heavy';
        cel(ctx, () => {
          ctx.moveTo(heavy ? 0 : 6, 42);
          ctx.bezierCurveTo(heavy ? -4 : 4, heavy ? -6 : 4, heavy ? 76 : 68, heavy ? -6 : 0, heavy ? 72 : 68, 38);
          ctx.quadraticCurveTo(66, 58, 52, 62);
          ctx.quadraticCurveTo(36, 52, 20, 62);
          ctx.quadraticCurveTo(6, 58, heavy ? 0 : 6, 42);
          ctx.closePath();
        }, shade(look.armor, k + 0.06), { off: 8 });
        ctx.beginPath();
        ctx.moveTo(12, 30);
        ctx.bezierCurveTo(22, 10, 54, 8, 62, 28);
        ctx.strokeStyle = shade(look.trim, k);
        ctx.lineWidth = 5;
        ctx.stroke();
      }
    },
  };
}

// ---------------------------------------------------------------------------------------------- torso

const ROBE_H = 290;
const TORSO_PIVOT_Y = 115;

function torsoTex(look: HeroLook): TextureDef {
  const robe = look.outfit === 'robe';
  return {
    key: key(look, 'torso'), w: 200, h: robe ? ROBE_H : 210,
    draw: (ctx) => {
      if (robe) drawRobe(ctx, look);
      else if (look.outfit === 'leather') drawTunic(ctx, look);
      else drawPlate(ctx, look);
    },
  };
}

function drawPlate(ctx: Ctx, look: HeroLook): void {
  const heavy = look.outfit === 'heavy';
  const half = heavy ? 82 : 70;
  cel(ctx, () => {
    ctx.moveTo(100 - half * 0.7, 140);
    ctx.lineTo(100 + half * 0.7, 140);
    ctx.lineTo(100 + half + 10, 202);
    ctx.quadraticCurveTo(100, 214, 100 - half - 10, 202);
    ctx.closePath();
  }, look.cloth, { off: 8 });
  for (const [x, w] of [[46, 40], [82, 36], [118, 40]] as const) {
    cel(ctx, () => {
      ctx.moveTo(x, 146);
      ctx.lineTo(x + w, 146);
      ctx.lineTo(x + w + 4, 192);
      ctx.quadraticCurveTo(x + w / 2, 200, x - 4, 192);
      ctx.closePath();
    }, shade(look.armor, -0.1), { off: 6, lw: 4 });
  }
  const chest = () => {
    ctx.moveTo(100 - half, 34);
    ctx.quadraticCurveTo(100, 8, 100 + half, 34);
    ctx.quadraticCurveTo(100 + half + 8, 90, 100 + half - 18, 138);
    ctx.lineTo(100 - half + 18, 138);
    ctx.quadraticCurveTo(100 - half - 8, 90, 100 - half, 34);
    ctx.closePath();
  };
  cel(ctx, chest, look.armor, { off: 14 });
  ctx.save();
  ctx.beginPath();
  chest();
  ctx.clip();
  ctx.strokeStyle = look.trim;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(100 - half, 34);
  ctx.quadraticCurveTo(100, 8, 100 + half, 34);
  ctx.stroke();
  ctx.strokeStyle = rgba(shade(look.armor, -0.5), 0.7);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(100, 30);
  ctx.lineTo(100, 136);
  ctx.moveTo(52, 100);
  ctx.quadraticCurveTo(100, 116, 148, 100);
  ctx.stroke();
  ctx.restore();
  cel(ctx, () => ctx.rect(100 - half + 14, 128, half * 2 - 28, 20), look.leather, { off: 4, lw: 4 });
  cel(ctx, () => ctx.rect(86, 124, 28, 28), look.trim, { off: 4, lw: 4 });
  glow(ctx, 100, 74, 36, look.glow, 0.55);
  glowStroke(ctx, () => {
    ctx.moveTo(100, 56);
    ctx.lineTo(114, 74);
    ctx.lineTo(100, 94);
    ctx.lineTo(86, 74);
    ctx.closePath();
  }, look.glow, 4);
}

function drawTunic(ctx: Ctx, look: HeroLook): void {
  cel(ctx, () => {
    ctx.moveTo(52, 140);
    ctx.lineTo(148, 140);
    ctx.lineTo(164, 196);
    ctx.lineTo(136, 186);
    ctx.lineTo(112, 204);
    ctx.lineTo(88, 188);
    ctx.lineTo(62, 204);
    ctx.lineTo(38, 196);
    ctx.closePath();
  }, shade(look.cloth, -0.1), { off: 8 });
  const body = () => {
    ctx.moveTo(34, 38);
    ctx.quadraticCurveTo(100, 12, 166, 38);
    ctx.quadraticCurveTo(176, 90, 152, 142);
    ctx.lineTo(48, 142);
    ctx.quadraticCurveTo(24, 90, 34, 38);
    ctx.closePath();
  };
  cel(ctx, body, look.cloth, { off: 14 });
  ctx.save();
  ctx.beginPath();
  body();
  ctx.clip();
  ctx.fillStyle = look.leather;
  ctx.beginPath();
  ctx.moveTo(40, 30);
  ctx.lineTo(70, 30);
  ctx.lineTo(166, 140);
  ctx.lineTo(136, 146);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = look.trim;
  for (const [x, y] of [[84, 66], [108, 90], [130, 114]] as const) {
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  cel(ctx, () => ctx.rect(44, 130, 112, 18), look.leather, { off: 4, lw: 4 });
  cel(ctx, () => ctx.rect(90, 127, 22, 24), look.trim, { off: 4, lw: 4 });
  glow(ctx, 60, 70, 24, look.glow, 0.4);
}

function drawRobe(ctx: Ctx, look: HeroLook): void {
  const robe = () => {
    ctx.moveTo(48, 36);
    ctx.quadraticCurveTo(100, 12, 152, 36);
    ctx.quadraticCurveTo(162, 100, 176, 190);
    ctx.quadraticCurveTo(184, 250, 190, 278);
    ctx.quadraticCurveTo(100, 296, 10, 278);
    ctx.quadraticCurveTo(16, 250, 24, 190);
    ctx.quadraticCurveTo(38, 100, 48, 36);
    ctx.closePath();
  };
  cel(ctx, robe, look.cloth, { off: 16 });
  ctx.save();
  ctx.beginPath();
  robe();
  ctx.clip();
  ctx.strokeStyle = rgba(shade(look.cloth, -0.5), 0.5);
  ctx.lineWidth = 5;
  for (const x of [62, 92, 126, 150]) {
    ctx.beginPath();
    ctx.moveTo(100 + (x - 100) * 0.4, 150);
    ctx.quadraticCurveTo(x, 220, x + (x - 100) * 0.1, 285);
    ctx.stroke();
  }
  ctx.fillStyle = look.trim;
  ctx.fillRect(0, 258, 200, 14);
  ctx.fillStyle = rgba(shade(look.trim, -0.4), 0.8);
  ctx.fillRect(0, 268, 200, 5);
  ctx.restore();
  ctx.beginPath();
  robe();
  ctx.lineWidth = 5;
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();
  cel(ctx, () => {
    ctx.moveTo(46, 34);
    ctx.quadraticCurveTo(100, 14, 154, 34);
    ctx.lineTo(146, 54);
    ctx.quadraticCurveTo(100, 40, 54, 54);
    ctx.closePath();
  }, look.trim, { off: 5, lw: 4 });
  cel(ctx, () => ctx.rect(48, 126, 104, 18), shade(look.cloth, 0.2), { off: 4, lw: 4 });
  cel(ctx, () => ctx.ellipse(100, 135, 15, 15, 0, 0, Math.PI * 2), look.trim, { off: 4, lw: 4 });
  glow(ctx, 100, 135, 22, look.glow, 0.8);
  ctx.fillStyle = look.glow;
  ctx.beginPath();
  ctx.arc(100, 135, 6, 0, Math.PI * 2);
  ctx.fill();
}

// ---------------------------------------------------------------------------------------------- head

function eye(ctx: Ctx, x: number, y: number, look: HeroLook, scale = 1): void {
  const s = scale * 1.2;
  ctx.beginPath();
  ctx.ellipse(x, y, 10 * s, 12 * s, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x + 2.5 * s, y + 1, 6.5 * s, 8.5 * s, 0, 0, Math.PI * 2);
  ctx.fillStyle = look.eye;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x + 3 * s, y + 1.5, 3 * s, 4.6 * s, 0, 0, Math.PI * 2);
  ctx.fillStyle = OUTLINE;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 5 * s, y - 4 * s, 2.6 * s, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
}

function face(ctx: Ctx, look: HeroLook, cx = 98, cy = 112, skin = look.skin): void {
  cel(ctx, () => ctx.ellipse(cx - 34, cy + 2, 11, 15, 0, 0, Math.PI * 2), skin, { off: 4, lw: 3 });
  cel(ctx, () => {
    ctx.moveTo(cx - 48, cy - 6);
    ctx.bezierCurveTo(cx - 50, cy - 50, cx + 6, cy - 54, cx + 40, cy - 38);
    ctx.bezierCurveTo(cx + 58, cy - 28, cx + 56, cy - 4, cx + 52, cy + 6);
    ctx.bezierCurveTo(cx + 54, cy + 14, cx + 48, cy + 20, cx + 40, cy + 24);
    ctx.bezierCurveTo(cx + 26, cy + 46, cx - 22, cy + 50, cx - 40, cy + 26);
    ctx.bezierCurveTo(cx - 48, cy + 14, cx - 50, cy + 4, cx - 48, cy - 6);
    ctx.closePath();
  }, skin, { off: 8, lw: 4 });
  ctx.beginPath();
  ctx.moveTo(cx + 52, cy + 2);
  ctx.quadraticCurveTo(cx + 58, cy + 8, cx + 51, cy + 12);
  ctx.strokeStyle = shade(skin, -0.45);
  ctx.lineWidth = 3;
  ctx.stroke();
  eye(ctx, cx + 26, cy - 8, look);
  ctx.beginPath();
  ctx.moveTo(cx + 14, cy - 26);
  ctx.quadraticCurveTo(cx + 28, cy - 32, cx + 40, cy - 24);
  ctx.strokeStyle = shade(look.hair, -0.2);
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx + 26, cy + 24);
  ctx.quadraticCurveTo(cx + 36, cy + 28, cx + 44, cy + 22);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(cx + 16, cy + 12, 8, 5, 0, 0, Math.PI * 2);
  ctx.fillStyle = rgba('#ff7a8a', 0.28);
  ctx.fill();
}

function branch(ctx: Ctx, pts: [number, number][], w: number, color: string): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = w + 5;
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.stroke();
  ctx.restore();
}

function leaf(ctx: Ctx, x: number, y: number, len: number, angle: number, color: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  cel(ctx, () => {
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.35, -len * 0.34, len, 0);
    ctx.quadraticCurveTo(len * 0.35, len * 0.34, 0, 0);
  }, color, { off: 3, lw: 3 });
  ctx.restore();
}

function longHair(ctx: Ctx, color: string, drop = 170): void {
  cel(ctx, () => {
    ctx.moveTo(98, 48);
    ctx.bezierCurveTo(40, 40, 18, 96, 30, 130);
    ctx.bezierCurveTo(34, 156, 22, drop - 8, 44, drop);
    ctx.bezierCurveTo(62, drop - 14, 70, 140, 92, 120);
    ctx.lineTo(112, 70);
    ctx.closePath();
  }, color, { off: 8 });
}

function headTex(look: HeroLook): TextureDef {
  return {
    key: key(look, 'head'), w: 170, h: 176,
    draw: (ctx) => {
      switch (look.head) {
        case 'openHelm': {
          cel(ctx, () => {
            ctx.moveTo(60, 56);
            ctx.bezierCurveTo(30, 30, 8, 52, 6, 96);
            ctx.bezierCurveTo(20, 74, 34, 74, 46, 82);
            ctx.bezierCurveTo(30, 100, 26, 126, 32, 146);
            ctx.bezierCurveTo(46, 112, 70, 92, 96, 82);
            ctx.closePath();
          }, look.trim, { off: 8 });
          face(ctx, look);
          cel(ctx, () => {
            ctx.moveTo(40, 120);
            ctx.bezierCurveTo(30, 54, 74, 22, 116, 28);
            ctx.bezierCurveTo(146, 34, 160, 62, 156, 84);
            ctx.lineTo(116, 80);
            ctx.bezierCurveTo(100, 78, 92, 86, 90, 100);
            ctx.lineTo(86, 142);
            ctx.lineTo(54, 138);
            ctx.closePath();
          }, look.armor, { off: 12 });
          ctx.beginPath();
          ctx.moveTo(56, 52);
          ctx.bezierCurveTo(80, 24, 122, 22, 148, 48);
          ctx.strokeStyle = look.trim;
          ctx.lineWidth = 7;
          ctx.lineCap = 'round';
          ctx.stroke();
          cel(ctx, () => ctx.rect(146, 78, 9, 40), shade(look.armor, -0.1), { off: 3, lw: 3 });
          break;
        }
        case 'greatHelm':
        case 'horned': {
          const horned = look.head === 'horned';
          if (horned) {
            horn(ctx, 92, 54, 92, 26, -0.75, -22, shade(look.armor, -0.15));
            horn(ctx, 124, 50, 74, 24, 0.4, 16, shade(look.armor, -0.05));
          }
          cel(ctx, () => {
            ctx.moveTo(48, 152);
            ctx.lineTo(46, 70);
            ctx.quadraticCurveTo(48, 32, 96, 30);
            ctx.lineTo(124, 30);
            ctx.quadraticCurveTo(160, 34, 160, 70);
            ctx.lineTo(160, 140);
            ctx.quadraticCurveTo(130, 164, 96, 160);
            ctx.closePath();
          }, look.armor, { off: 14 });
          ctx.beginPath();
          ctx.moveTo(52, 50);
          ctx.quadraticCurveTo(100, 22, 154, 50);
          ctx.strokeStyle = look.trim;
          ctx.lineWidth = 7;
          ctx.stroke();
          if (horned) {
            ctx.fillStyle = '#05040a';
            ctx.beginPath();
            ctx.moveTo(100, 88);
            ctx.lineTo(160, 82);
            ctx.lineTo(160, 112);
            ctx.lineTo(112, 110);
            ctx.closePath();
            ctx.fill();
            angryEye(ctx, 138, 98, 34, 11, look.glow, 0.25);
          } else {
            ctx.fillStyle = '#05040a';
            ctx.fillRect(98, 84, 62, 17);
            glow(ctx, 140, 92, 34, look.glow, 0.7);
            ctx.fillStyle = look.glow;
            ctx.fillRect(108, 90, 48, 5);
          }
          ctx.strokeStyle = rgba(shade(look.armor, -0.5), 0.8);
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(130, 104);
          ctx.lineTo(130, 150);
          ctx.stroke();
          ctx.fillStyle = look.trim;
          for (const [x, y] of [[70, 80], [70, 120], [150, 124]] as const) {
            ctx.beginPath();
            ctx.arc(x, y, 4, 0, Math.PI * 2);
            ctx.fill();
          }
          break;
        }
        case 'hood': {
          cel(ctx, () => {
            ctx.moveTo(34, 150);
            ctx.bezierCurveTo(22, 60, 64, 14, 112, 20);
            ctx.bezierCurveTo(158, 28, 172, 84, 154, 118);
            ctx.lineTo(120, 150);
            ctx.closePath();
          }, look.cloth, { off: 14 });
          ctx.beginPath();
          ctx.ellipse(112, 104, 38, 42, 0, 0, Math.PI * 2);
          ctx.fillStyle = '#0a070d';
          ctx.fill();
          ctx.strokeStyle = OUTLINE;
          ctx.lineWidth = 4;
          ctx.stroke();
          glow(ctx, 126, 98, 22, look.eye, 0.8);
          ctx.fillStyle = look.eye;
          ctx.beginPath();
          ctx.ellipse(126, 98, 9, 5, -0.18, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(106, 100, 7, 4.5, -0.1, 0, Math.PI * 2);
          ctx.fill();
          cel(ctx, () => {
            ctx.moveTo(78, 118);
            ctx.quadraticCurveTo(116, 112, 150, 122);
            ctx.lineTo(140, 154);
            ctx.lineTo(90, 156);
            ctx.closePath();
          }, shade(look.cloth, -0.3), { off: 5, lw: 4 });
          ctx.beginPath();
          ctx.moveTo(52, 52);
          ctx.bezierCurveTo(80, 26, 124, 24, 150, 56);
          ctx.strokeStyle = look.trim;
          ctx.lineWidth = 5;
          ctx.stroke();
          break;
        }
        case 'wizard': {
          longHair(ctx, look.hair);
          face(ctx, look);
          cel(ctx, () => ctx.ellipse(98, 66, 66, 13, -0.1, 0, Math.PI * 2), shade(look.cloth, -0.1), { off: 5 });
          cel(ctx, () => {
            ctx.moveTo(64, 66);
            ctx.bezierCurveTo(66, 40, 92, 20, 124, 6);
            ctx.bezierCurveTo(120, 26, 134, 48, 146, 66);
            ctx.closePath();
          }, look.cloth, { off: 8 });
          ctx.beginPath();
          ctx.moveTo(66, 60);
          ctx.quadraticCurveTo(104, 68, 144, 58);
          ctx.strokeStyle = look.trim;
          ctx.lineWidth = 8;
          ctx.stroke();
          glow(ctx, 104, 40, 16, look.glow, 0.8);
          ctx.fillStyle = look.glow;
          ctx.beginPath();
          ctx.arc(104, 40, 5, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'flame': {
          flame(ctx, 48, 100, 66, 38, '#e8501c', -0.95);
          flame(ctx, 66, 74, 74, 44, '#ff7a1c', -0.55);
          flame(ctx, 98, 62, 92, 52, '#ff9a3c', -0.12);
          flame(ctx, 128, 64, 70, 40, '#ffb347', 0.35);
          face(ctx, look);
          ctx.beginPath();
          ctx.moveTo(62, 76);
          ctx.quadraticCurveTo(104, 56, 146, 76);
          ctx.strokeStyle = look.trim;
          ctx.lineWidth = 6;
          ctx.stroke();
          glow(ctx, 104, 66, 14, look.glow, 0.9);
          cel(ctx, () => ctx.arc(104, 66, 6, 0, Math.PI * 2), '#ff4a2a', { off: 2, lw: 3 });
          break;
        }
        case 'antlers': {
          longHair(ctx, look.hair, 160);
          branch(ctx, [[84, 64], [66, 38], [50, 24]], 9, '#8a6a3c');
          branch(ctx, [[66, 38], [44, 40]], 7, '#8a6a3c');
          branch(ctx, [[76, 52], [60, 54]], 6, '#8a6a3c');
          branch(ctx, [[112, 62], [126, 34], [142, 22]], 9, '#9a7a46');
          branch(ctx, [[126, 34], [150, 36]], 7, '#9a7a46');
          branch(ctx, [[120, 48], [138, 50]], 6, '#9a7a46');
          for (const [x, y, a] of [[50, 24, -2.2], [44, 40, 3.14], [142, 22, -0.8], [150, 36, 0.3]] as const) leaf(ctx, x, y, 22, a, look.glow);
          face(ctx, look);
          for (const [x, y, a] of [[76, 70, -2.6], [96, 64, -1.6], [118, 68, -0.6]] as const) leaf(ctx, x, y, 22, a, shade(look.glow, -0.1));
          break;
        }
        case 'sea': {
          longHair(ctx, look.hair, 172);
          cel(ctx, () => {
            ctx.moveTo(70, 104);
            ctx.lineTo(28, 70);
            ctx.lineTo(38, 100);
            ctx.lineTo(18, 118);
            ctx.lineTo(44, 124);
            ctx.lineTo(70, 124);
            ctx.closePath();
          }, shade(look.armor, 0.1), { off: 5, lw: 3 });
          face(ctx, look);
          cel(ctx, () => {
            ctx.moveTo(64, 74);
            ctx.quadraticCurveTo(100, 36, 140, 74);
            ctx.lineTo(128, 84);
            ctx.quadraticCurveTo(100, 62, 76, 84);
            ctx.closePath();
          }, look.hair, { off: 6 });
          cel(ctx, () => {
            ctx.moveTo(100, 66);
            ctx.lineTo(80, 50);
            ctx.quadraticCurveTo(100, 30, 120, 50);
            ctx.closePath();
          }, look.trim, { off: 4, lw: 3 });
          ctx.strokeStyle = rgba('#ffffff', 0.7);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(100, 64);
          ctx.lineTo(100, 42);
          ctx.moveTo(100, 64);
          ctx.lineTo(88, 48);
          ctx.moveTo(100, 64);
          ctx.lineTo(112, 48);
          ctx.stroke();
          break;
        }
        case 'crystal': {
          crystal(ctx, 52, 112, 62, 24, -1.2, look.glow);
          crystal(ctx, 68, 80, 74, 28, -0.7, shade(look.glow, -0.1));
          crystal(ctx, 98, 66, 90, 32, -0.12, look.glow);
          crystal(ctx, 128, 70, 68, 26, 0.4, shade(look.glow, 0.1));
          face(ctx, look);
          crystal(ctx, 108, 70, 24, 12, 0, '#ffffff', false);
          break;
        }
        case 'crown': {
          longHair(ctx, look.hair, 172);
          face(ctx, look);
          cel(ctx, () => {
            ctx.moveTo(60, 76);
            ctx.lineTo(62, 40);
            ctx.lineTo(78, 62);
            ctx.lineTo(86, 22);
            ctx.lineTo(102, 58);
            ctx.lineTo(116, 16);
            ctx.lineTo(126, 58);
            ctx.lineTo(144, 34);
            ctx.lineTo(146, 76);
            ctx.quadraticCurveTo(104, 84, 60, 76);
            ctx.closePath();
          }, shade(look.armor, -0.2), { off: 6, lw: 4 });
          for (const [x, y] of [[86, 28], [116, 22], [102, 68]] as const) {
            glow(ctx, x, y, 14, look.glow, 0.9);
            ctx.fillStyle = look.glow;
            ctx.beginPath();
            ctx.arc(x, y, 4.5, 0, Math.PI * 2);
            ctx.fill();
          }
          break;
        }
        case 'wolf': {
          const fur = look.skin;
          cel(ctx, () => {
            ctx.moveTo(52, 60);
            ctx.lineTo(60, 14);
            ctx.lineTo(88, 48);
            ctx.closePath();
          }, shade(fur, -0.1), { off: 5, lw: 4 });
          cel(ctx, () => {
            ctx.moveTo(92, 46);
            ctx.lineTo(114, 10);
            ctx.lineTo(128, 56);
            ctx.closePath();
          }, fur, { off: 5, lw: 4 });
          cel(ctx, () => ctx.ellipse(86, 108, 50, 46, 0, 0, Math.PI * 2), fur, { off: 10 });
          cel(ctx, () => {
            ctx.moveTo(96, 100);
            ctx.quadraticCurveTo(140, 90, 166, 112);
            ctx.quadraticCurveTo(170, 132, 150, 144);
            ctx.quadraticCurveTo(116, 156, 90, 138);
            ctx.closePath();
          }, shade(look.hair, 0.1), { off: 6 });
          ctx.beginPath();
          ctx.ellipse(162, 110, 8, 6, 0.2, 0, Math.PI * 2);
          ctx.fillStyle = OUTLINE;
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(110, 132);
          ctx.quadraticCurveTo(138, 142, 158, 130);
          ctx.strokeStyle = OUTLINE;
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.fillStyle = '#fff';
          for (const x of [124, 140]) {
            ctx.beginPath();
            ctx.moveTo(x, 136);
            ctx.lineTo(x + 5, 146);
            ctx.lineTo(x + 10, 135);
            ctx.fill();
          }
          angryEye(ctx, 112, 92, 26, 10, look.eye, 0.28);
          ctx.beginPath();
          ctx.moveTo(60, 80);
          ctx.lineTo(80, 100);
          ctx.strokeStyle = rgba(look.glow, 0.9);
          ctx.lineWidth = 3;
          ctx.stroke();
          break;
        }
        case 'brute': {
          face(ctx, look, 98, 114);
          cel(ctx, () => {
            ctx.moveTo(60, 120);
            ctx.quadraticCurveTo(80, 170, 120, 160);
            ctx.quadraticCurveTo(150, 150, 150, 126);
            ctx.quadraticCurveTo(110, 146, 60, 120);
          }, shade(look.hair, 0), { off: 5, lw: 3 });
          ctx.strokeStyle = rgba('#3a1a1a', 0.8);
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(86, 76);
          ctx.lineTo(112, 104);
          ctx.moveTo(94, 74);
          ctx.lineTo(104, 88);
          ctx.stroke();
          angryEye(ctx, 126, 104, 26, 10, look.glow, 0.32);
          cel(ctx, () => {
            ctx.moveTo(52, 82);
            ctx.lineTo(60, 52);
            ctx.lineTo(76, 70);
            ctx.lineTo(90, 40);
            ctx.lineTo(106, 68);
            ctx.lineTo(124, 44);
            ctx.lineTo(132, 74);
            ctx.lineTo(148, 62);
            ctx.lineTo(148, 84);
            ctx.quadraticCurveTo(100, 94, 52, 82);
            ctx.closePath();
          }, shade(look.armor, -0.1), { off: 5, lw: 4 });
          ctx.strokeStyle = OUTLINE;
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.moveTo(52, 86);
          ctx.quadraticCurveTo(40, 120, 54, 144);
          ctx.stroke();
          ctx.strokeStyle = shade(look.armor, 0.15);
          ctx.lineWidth = 3;
          ctx.stroke();
          break;
        }
      }
    },
  };
}

// ---------------------------------------------------------------------------------------------- gear

const GEAR_W = SWORD_TEX_W;
const GEAR_H = SWORD_TEX_H;

interface WeaponSpec {
  grip: number;
  rotation: number;
  draw: (ctx: Ctx, look: HeroLook) => void;
}

function shaft(ctx: Ctx, top: number, bottom: number, color: string, w = 11): void {
  cel(ctx, () => ctx.rect(GEAR_W / 2 - w / 2, top, w, bottom - top), color, { off: 3, lw: 3 });
}

function bands(ctx: Ctx, ys: number[], color: string): void {
  for (const y of ys) cel(ctx, () => ctx.rect(GEAR_W / 2 - 9, y, 18, 8), color, { off: 2, lw: 3 });
}

const WEAPONS: Record<WeaponStyle, WeaponSpec> = {
  sword: {
    grip: SWORD_GRIP_Y, rotation: 1.15,
    draw: (ctx, look) => drawSword(ctx, { blade: '#c4d0e6', edge: '#ffffff', guard: look.trim, grip: look.leather, rune: null, glow: null, length: 250, width: 30 } satisfies SwordLook),
  },
  greatsword: {
    grip: SWORD_GRIP_Y, rotation: 1.15,
    draw: (ctx, look) => drawSword(ctx, { blade: '#4a3f8a', edge: '#d6c2ff', guard: look.trim, grip: '#1a1230', rune: '#d6baff', glow: look.glow, length: 296, width: 40 } satisfies SwordLook),
  },
  moonStaff: {
    grip: 0.7, rotation: 0.3,
    draw: (ctx, look) => {
      shaft(ctx, 56, 352, '#8a6a4a');
      bands(ctx, [170, 250], look.trim);
      glow(ctx, 50, 40, 46, look.glow, 0.6);
      cel(ctx, () => {
        ctx.arc(50, 40, 28, 0, Math.PI * 2);
        ctx.moveTo(84, 34);
        ctx.arc(62, 34, 22, 0, Math.PI * 2, true);
      }, '#eef4ff', { off: 4, lw: 3, lightAlpha: 0.2 });
    },
  },
  emberStaff: {
    grip: 0.7, rotation: 0.3,
    draw: (ctx, look) => {
      shaft(ctx, 60, 352, '#4a2a22');
      bands(ctx, [180, 260], look.trim);
      flame(ctx, 50, 66, 70, 40, '#ff7a1c');
      glow(ctx, 50, 38, 40, look.glow, 0.8);
      cel(ctx, () => {
        ctx.moveTo(30, 70);
        ctx.quadraticCurveTo(24, 30, 36, 24);
        ctx.moveTo(70, 70);
        ctx.quadraticCurveTo(76, 30, 64, 24);
      }, look.trim, { off: 2, lw: 3, outline: null });
    },
  },
  seedStaff: {
    grip: 0.7, rotation: 0.3,
    draw: (ctx, look) => {
      shaft(ctx, 70, 352, '#6a4a2a', 12);
      branch(ctx, [[50, 90], [24, 60], [30, 26], [52, 18]], 9, '#7a5a30');
      branch(ctx, [[50, 90], [76, 60], [70, 26], [48, 18]], 9, '#7a5a30');
      glow(ctx, 50, 52, 38, look.glow, 0.8);
      ctx.beginPath();
      ctx.arc(50, 52, 14, 0, Math.PI * 2);
      ctx.fillStyle = look.glow;
      ctx.fill();
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 3;
      ctx.stroke();
      leaf(ctx, 30, 40, 22, -2.4, shade(look.glow, -0.2));
      leaf(ctx, 70, 40, 22, -0.7, shade(look.glow, -0.2));
    },
  },
  crystalStaff: {
    grip: 0.7, rotation: 0.3,
    draw: (ctx, look) => {
      shaft(ctx, 80, 352, '#9ab8d0', 10);
      bands(ctx, [180, 260], '#ffffff');
      crystal(ctx, 50, 96, 80, 36, 0, look.glow);
      crystal(ctx, 36, 100, 40, 18, -0.6, shade(look.glow, 0.1));
      crystal(ctx, 64, 100, 44, 18, 0.6, shade(look.glow, -0.1));
    },
  },
  voidStaff: {
    grip: 0.7, rotation: 0.3,
    draw: (ctx, look) => {
      shaft(ctx, 70, 352, '#20142e', 11);
      bands(ctx, [180, 260], look.glow);
      glow(ctx, 50, 44, 50, look.glow, 0.7);
      ctx.beginPath();
      ctx.arc(50, 44, 20, 0, Math.PI * 2);
      ctx.fillStyle = '#07040f';
      ctx.fill();
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 3;
      ctx.stroke();
      glowStroke(ctx, () => ctx.ellipse(50, 44, 30, 9, -0.5, 0, Math.PI * 2), look.glow, 3);
      crystal(ctx, 20, 36, 26, 10, -0.5, look.glow, false);
      crystal(ctx, 82, 30, 22, 9, 0.5, look.glow, false);
    },
  },
  bow: {
    grip: 0.5, rotation: 0.1,
    draw: (ctx, look) => {
      const limb = () => {
        ctx.moveTo(72, 20);
        ctx.bezierCurveTo(18, 100, 18, 260, 72, 340);
      };
      ctx.save();
      ctx.lineCap = 'round';
      ctx.beginPath();
      limb();
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 17;
      ctx.stroke();
      ctx.strokeStyle = '#7a4e2c';
      ctx.lineWidth = 11;
      ctx.stroke();
      ctx.strokeStyle = shade(look.cloth, 0.3);
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(72, 20);
      ctx.lineTo(48, 180);
      ctx.lineTo(72, 340);
      ctx.strokeStyle = rgba('#e8f4e8', 0.9);
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(48, 180);
      ctx.lineTo(98, 180);
      ctx.strokeStyle = '#d8c8a0';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
      glow(ctx, 96, 180, 14, look.glow, 0.9);
      cel(ctx, () => {
        ctx.moveTo(90, 172);
        ctx.lineTo(100, 180);
        ctx.lineTo(90, 188);
        ctx.closePath();
      }, look.glow, { off: 1, lw: 2 });
    },
  },
  trident: {
    grip: 0.7, rotation: 0.3,
    draw: (ctx, look) => {
      shaft(ctx, 74, 352, '#c9a24a', 10);
      glow(ctx, 50, 52, 44, look.glow, 0.5);
      cel(ctx, () => {
        ctx.moveTo(44, 78);
        ctx.lineTo(44, 24);
        ctx.lineTo(50, 6);
        ctx.lineTo(56, 24);
        ctx.lineTo(56, 78);
        ctx.closePath();
      }, '#9fe8e0', { off: 3, lw: 3 });
      for (const s of [-1, 1]) {
        cel(ctx, () => {
          ctx.moveTo(50, 84);
          ctx.quadraticCurveTo(50 + s * 38, 86, 50 + s * 34, 34);
          ctx.lineTo(50 + s * 40, 16);
          ctx.lineTo(50 + s * 26, 30);
          ctx.quadraticCurveTo(50 + s * 22, 66, 50, 72);
          ctx.closePath();
        }, '#8fdcd4', { off: 3, lw: 3 });
      }
    },
  },
  stormAxe: {
    grip: 0.78, rotation: 0.55,
    draw: (ctx, look) => {
      shaft(ctx, 40, 352, '#6a4a2a', 11);
      cel(ctx, () => {
        ctx.moveTo(56, 52);
        ctx.bezierCurveTo(112, 20, 124, 120, 56, 140);
        ctx.lineTo(56, 112);
        ctx.quadraticCurveTo(86, 96, 56, 78);
        ctx.closePath();
      }, '#b8c4d0', { off: 6, lw: 4 });
      cel(ctx, () => {
        ctx.moveTo(44, 56);
        ctx.lineTo(50, 14);
        ctx.lineTo(58, 56);
        ctx.closePath();
      }, '#9aa6b4', { off: 2, lw: 3 });
      glowStroke(ctx, () => {
        ctx.moveTo(70, 58);
        ctx.lineTo(82, 82);
        ctx.lineTo(70, 90);
        ctx.lineTo(84, 118);
      }, look.glow, 3);
    },
  },
  chainAxe: {
    grip: 0.78, rotation: 0.55,
    draw: (ctx, look) => {
      shaft(ctx, 40, 352, '#2a2a30', 13);
      for (const s of [-1, 1]) {
        cel(ctx, () => {
          ctx.moveTo(50, 54);
          ctx.bezierCurveTo(50 + s * 62, 14, 50 + s * 70, 116, 50, 138);
          ctx.lineTo(50, 106);
          ctx.quadraticCurveTo(50 + s * 28, 96, 50, 82);
          ctx.closePath();
        }, '#6a6a76', { off: 6, lw: 4 });
      }
      glowStroke(ctx, () => {
        ctx.moveTo(50, 60);
        ctx.lineTo(44, 100);
        ctx.lineTo(52, 130);
      }, look.glow, 3);
      ctx.strokeStyle = '#8a8a96';
      ctx.lineWidth = 4;
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.ellipse(50 + (i % 2) * 6, 300 + i * 10, 6, 4, i % 2 ? 0.5 : -0.5, 0, Math.PI * 2);
        ctx.stroke();
      }
    },
  },
  hammer: {
    grip: 0.78, rotation: 0.55,
    draw: (ctx, look) => {
      shaft(ctx, 60, 352, '#5a4a3a', 12);
      cel(ctx, () => ctx.roundRect(8, 24, 84, 56, 8), '#8c94a4', { off: 7, lw: 4 });
      cel(ctx, () => ctx.rect(8, 40, 84, 10), look.trim, { off: 2, lw: 3 });
      glowStroke(ctx, () => {
        ctx.moveTo(30, 62);
        ctx.lineTo(40, 70);
        ctx.lineTo(60, 62);
        ctx.lineTo(70, 70);
      }, look.glow, 2.5);
    },
  },
};

function weaponTex(look: HeroLook): TextureDef {
  return { key: key(look, 'weapon'), w: GEAR_W, h: GEAR_H, draw: (ctx) => WEAPONS[look.weapon].draw(ctx, look) };
}

function shieldTex(look: HeroLook): TextureDef {
  const tower = look.shield === 'tower';
  return {
    key: key(look, 'shield'), w: 120, h: 160,
    draw: (ctx) => {
      const path = () => {
        if (tower) {
          ctx.roundRect(14, 8, 92, 144, 14);
        } else {
          ctx.moveTo(10, 14);
          ctx.quadraticCurveTo(60, 0, 110, 14);
          ctx.lineTo(108, 72);
          ctx.quadraticCurveTo(98, 124, 60, 152);
          ctx.quadraticCurveTo(22, 124, 12, 72);
          ctx.closePath();
        }
      };
      cel(ctx, path, tower ? look.armor : look.cloth, { off: 12 });
      ctx.save();
      ctx.beginPath();
      path();
      ctx.lineWidth = 8;
      ctx.strokeStyle = look.trim;
      ctx.stroke();
      ctx.restore();
      if (tower) {
        glow(ctx, 60, 80, 30, look.glow, 0.5);
        glowStroke(ctx, () => {
          ctx.moveTo(60, 38);
          ctx.lineTo(60, 122);
          ctx.moveTo(34, 70);
          ctx.lineTo(86, 70);
        }, look.glow, 4);
        ctx.fillStyle = look.trim;
        for (const [x, y] of [[28, 22], [92, 22], [28, 138], [92, 138]] as const) {
          ctx.beginPath();
          ctx.arc(x, y, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        cel(ctx, () => {
          ctx.moveTo(60, 34);
          ctx.lineTo(70, 62);
          ctx.lineTo(98, 62);
          ctx.lineTo(76, 80);
          ctx.lineTo(84, 108);
          ctx.lineTo(60, 92);
          ctx.lineTo(36, 108);
          ctx.lineTo(44, 80);
          ctx.lineTo(22, 62);
          ctx.lineTo(50, 62);
          ctx.closePath();
        }, look.trim, { off: 4, lw: 3 });
      }
    },
  };
}

function orbTex(look: HeroLook): TextureDef {
  return {
    key: key(look, 'orb'), w: 90, h: 90,
    draw: (ctx) => {
      glow(ctx, 45, 45, 44, look.glow, 0.95);
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.arc(45, 45, 9, 0, Math.PI * 2);
      ctx.fill();
    },
  };
}

// ---------------------------------------------------------------------------------------------- blueprint

export function heroBlueprint(look: HeroLook): RigBlueprint {
  const robe = look.outfit === 'robe';
  const heavy = look.outfit === 'heavy';
  const weapon = WEAPONS[look.weapon];
  const textures: TextureDef[] = [
    legTex(look, 'leg-back', true),
    legTex(look, 'leg-front', false),
    torsoTex(look),
    headTex(look),
    armTex(look, 'arm-back', true, false),
    armTex(look, 'arm-front', false, look.outfit === 'plate' || heavy),
    weaponTex(look),
  ];
  if (look.cape) textures.unshift(capeTex(look));
  if (look.shield) textures.push(shieldTex(look));
  if (look.orb) textures.push(orbTex(look));
  for (const t of textures) t.polish = { color: rgba(look.glow, 0.7), blur: 12 };
  const extras = buildExtras(look);
  textures.push(...extras.textures);

  const torsoH = robe ? ROBE_H : 210;
  const parts: PartSpec[] = [...extras.back];
  if (look.cape) parts.push({ name: 'cape', tex: key(look, 'cape'), x: -6, y: -166, ox: 0.66, oy: 0.04, idle: { rot: 0.05, rotSpeed: 1.7, sx: 0.04, scaleSpeed: 1.7 } });
  parts.push(
    { name: 'armBack', tex: key(look, 'arm-back'), x: -22, y: -150, ox: 0.5, oy: 0.12, rotation: 0.35, idle: { rot: 0.05, rotSpeed: 2.2, phase: 1 } },
    { name: 'legBack', tex: key(look, 'leg-back'), x: -10, y: -90, ox: 0.5, oy: 0.08, rotation: 0.22 },
    { name: 'legFront', tex: key(look, 'leg-front'), x: 12, y: -90, ox: 0.5, oy: 0.08, rotation: -0.2 },
    { name: 'torso', tex: key(look, 'torso'), x: 0, y: -122, ox: 0.5, oy: TORSO_PIVOT_Y / torsoH, idle: { sy: 0.02, sx: 0.01, scaleSpeed: 2.4 } },
  );
  if (look.shield) parts.push({ name: 'shield', tex: key(look, 'shield'), x: 30, y: -108, ox: 0.5, oy: 0.5, rotation: 0.08, scale: 0.78, idle: { y: 1.5, moveSpeed: 2.2, rot: 0.03, rotSpeed: 1.8 } });
  parts.push(
    { name: 'head', tex: key(look, 'head'), x: 6, y: -168, ox: 0.5, oy: 0.84, idle: { y: 1.6, moveSpeed: 2.4, rot: 0.03, rotSpeed: 1.2, phase: 0.6 } },
    { name: 'armFront', tex: key(look, 'arm-front'), x: 20, y: -152, ox: 0.5, oy: 0.12, rotation: -0.45, idle: { rot: 0.05, rotSpeed: 2.4 } },
    { name: 'weapon', tex: key(look, 'weapon'), parent: 'armFront', x: 0, y: 70, ox: 0.5, oy: weapon.grip, rotation: weapon.rotation },
  );
  if (look.orb) {
    parts.push({ name: 'orb', tex: key(look, 'orb'), x: -34, y: -176, ox: 0.5, oy: 0.5, blend: 'add', noFlash: true, idle: { orbitRx: 12, orbitRy: 9, orbitSpeed: 1.6, alpha: 0.12, alphaSpeed: 3 } });
  }
  parts.push(...extras.front);
  const wide = (look.extras ?? []).some((e) => e.kind === 'wings' || e.kind === 'banner' || e.kind === 'orbiters');
  return {
    textures,
    parts,
    height: robe ? 250 : 240,
    width: (heavy ? 160 : 140) + (wide ? 60 : 0),
    hover: 0,
    center: { x: 0, y: -120 },
    radius: { x: 40, y: 80 },
  };
}

// ---------------------------------------------------------------------------------------------- roster

export const HERO_LOOKS: Record<string, HeroLook> = {
  'kael-bladeborn': {
    id: 'kael', outfit: 'plate', head: 'openHelm', weapon: 'sword', shield: 'kite', cape: true,
    skin: '#f2cba0', hair: '#7a4a24', eye: '#2f6fe0', armor: '#8ea4cc', cloth: '#2f5fb0', trim: '#f2c040', leather: '#5a3b2a', glow: '#8fd0ff',
    extras: [{ kind: 'sunburst', color: '#ffd56a' }, { kind: 'aura', color: '#8fd0ff' }],
  },
  'lyra-moonweaver': {
    id: 'lyra', outfit: 'robe', head: 'wizard', weapon: 'moonStaff',
    skin: '#f6dcc8', hair: '#e4eaff', eye: '#4fd0ff', armor: '#c8d4ff', cloth: '#3a4aa0', trim: '#d8e4ff', leather: '#5a4a6a', glow: '#9ff3ff',
    extras: [{ kind: 'moon', color: '#9ff3ff' }, { kind: 'orbiters', style: 'spark', color: '#bff8ff' }, { kind: 'aura', color: '#7fb4ff' }],
  },
  'thorne-iron-sentinel': {
    id: 'thorne', outfit: 'heavy', head: 'greatHelm', weapon: 'hammer', shield: 'tower',
    skin: '#d8b090', hair: '#444', eye: '#ffd98a', armor: '#7a8292', cloth: '#3a3e48', trim: '#d9a43c', leather: '#4a3a2a', glow: '#ffb347',
    extras: [{ kind: 'banner', color: '#ffb347' }, { kind: 'orbiters', style: 'ember', color: '#ff9a3c' }, { kind: 'aura', color: '#ff9a3c' }],
  },
  'seraphina-flamecaller': {
    id: 'seraphina', outfit: 'robe', head: 'flame', weapon: 'emberStaff',
    skin: '#f0bc90', hair: '#ff7a1c', eye: '#ff5a1c', armor: '#e0a030', cloth: '#b02a18', trim: '#f2b632', leather: '#4a2a22', glow: '#ffb347',
    extras: [{ kind: 'wings', style: 'fire', color: '#ff9a3c' }, { kind: 'orbiters', style: 'ember', color: '#ffb347' }, { kind: 'aura', color: '#ff6a2a' }],
  },
  'vex-shadow-archer': {
    id: 'vex', outfit: 'leather', head: 'hood', weapon: 'bow', cape: true,
    skin: '#d8b090', hair: '#1a2a20', eye: '#7dffa8', armor: '#2c4a38', cloth: '#1f4a34', trim: '#8dffb0', leather: '#4a3622', glow: '#8dffb0',
    extras: [{ kind: 'scarf', color: '#3dd68c' }, { kind: 'quiver', color: '#8dffb0' }, { kind: 'aura', color: '#3dd68c' }],
  },
  'darius-soul-knight': {
    id: 'darius', outfit: 'plate', head: 'horned', weapon: 'greatsword', cape: true,
    skin: '#b0a0d0', hair: '#222', eye: '#d6baff', armor: '#3c3a6c', cloth: '#2a1a50', trim: '#9a7ae0', leather: '#1c1630', glow: '#c7a8ff',
    extras: [{ kind: 'wings', style: 'ghost', color: '#8a5cf0' }, { kind: 'orbiters', style: 'soul', color: '#c7a8ff' }, { kind: 'aura', color: '#8a5cf0' }],
  },
  'brannoc-stormhound': {
    id: 'brannoc', outfit: 'leather', head: 'wolf', weapon: 'stormAxe',
    skin: '#9a7a58', hair: '#d6c3a0', eye: '#8fd8ff', armor: '#6a6a74', cloth: '#4a5a7a', trim: '#8fd8ff', leather: '#6a4a30', glow: '#8fd8ff',
    extras: [{ kind: 'tail' }, { kind: 'storm', color: '#8fd8ff' }, { kind: 'aura', color: '#5ab0ff' }],
  },
  'sylvara-thornwarden': {
    id: 'sylvara', outfit: 'robe', head: 'antlers', weapon: 'seedStaff',
    skin: '#e0ecc0', hair: '#4a8a3a', eye: '#a8ff7a', armor: '#8aca5a', cloth: '#3a6a2a', trim: '#c8e87a', leather: '#5a3a1a', glow: '#c8ff7a',
    extras: [{ kind: 'wings', style: 'leaf', color: '#7acb4a' }, { kind: 'orbiters', style: 'leaf', color: '#a8e86a' }, { kind: 'aura', color: '#8fe85a' }],
  },
  'nerith-tidecaller': {
    id: 'nerith', outfit: 'robe', head: 'sea', weapon: 'trident',
    skin: '#bfe8e0', hair: '#2a9aa8', eye: '#ffe38a', armor: '#5ac0c8', cloth: '#1d6a80', trim: '#ffd66b', leather: '#3a3a4a', glow: '#7fe8ff',
    extras: [{ kind: 'wings', style: 'fin', color: '#43c8d8' }, { kind: 'orbiters', style: 'bubble', color: '#9ff3ff' }, { kind: 'aura', color: '#3fd0e8' }],
  },
  'ysolde-glassmaiden': {
    id: 'ysolde', outfit: 'robe', head: 'crystal', weapon: 'crystalStaff',
    skin: '#e6f4ff', hair: '#bfeaff', eye: '#2a8ae0', armor: '#ffffff', cloth: '#4a82c0', trim: '#e8f6ff', leather: '#5a6a8a', glow: '#9fdcff',
    extras: [{ kind: 'wings', style: 'crystal', color: '#9fdcff' }, { kind: 'orbiters', style: 'shard', color: '#d8f7ff' }, { kind: 'aura', color: '#9fdcff' }],
  },
  'orin-the-unbroken': {
    id: 'orin', outfit: 'heavy', head: 'brute', weapon: 'chainAxe', cape: true,
    skin: '#9a9aa4', hair: '#3a3a42', eye: '#ff7a5a', armor: '#585862', cloth: '#2a2a32', trim: '#a0a0ac', leather: '#3a2a22', glow: '#ff6a4a',
    extras: [{ kind: 'chainRing', color: '#ff6a4a' }, { kind: 'aura', color: '#ff4a2a' }],
  },
  'morrigan-void-regent': {
    id: 'morrigan', outfit: 'robe', head: 'crown', weapon: 'voidStaff', cape: true,
    skin: '#d8c8f0', hair: '#14081f', eye: '#ff7bff', armor: '#2a1a45', cloth: '#32195a', trim: '#b86bff', leather: '#1a1028', glow: '#ff7bff',
    extras: [{ kind: 'rift', color: '#c24bff' }, { kind: 'orbiters', style: 'shard', color: '#ff7bff' }, { kind: 'aura', color: '#9a3bff' }],
  },
  'aurelion-sunforged': {
    id: 'aurelion', outfit: 'plate', head: 'greatHelm', weapon: 'hammer', cape: true,
    skin: '#e8b888', hair: '#d8a040', eye: '#fff0a0', armor: '#d8a83c', cloth: '#8a3a12', trim: '#fff0b0', leather: '#5a3a1a', glow: '#ffcf4a',
    extras: [{ kind: 'sunburst', color: '#ffd56a' }, { kind: 'orbiters', style: 'ember', color: '#ffcf4a' }, { kind: 'aura', color: '#ffb02a' }],
  },
  'veyra-stormcaller': {
    id: 'veyra', outfit: 'leather', head: 'hood', weapon: 'bow', cape: true,
    skin: '#e8c8a8', hair: '#d8ecff', eye: '#7fe0ff', armor: '#3a5a8a', cloth: '#24406e', trim: '#9fd0ff', leather: '#3a2a20', glow: '#7fe0ff',
    extras: [{ kind: 'storm', color: '#7fe0ff' }, { kind: 'orbiters', style: 'spark', color: '#bff8ff' }, { kind: 'aura', color: '#4aa8ff' }],
  },
  'malachar-bonewarden': {
    id: 'malachar', outfit: 'robe', head: 'horned', weapon: 'voidStaff', cape: true,
    skin: '#c8d0b8', hair: '#1a1f14', eye: '#8dffb0', armor: '#3a4a36', cloth: '#1f2a1c', trim: '#d8e8c0', leather: '#2a2018', glow: '#8dffb0',
    extras: [{ kind: 'wings', style: 'ghost', color: '#6ad88a' }, { kind: 'orbiters', style: 'soul', color: '#bfffd0' }, { kind: 'aura', color: '#3dd68c' }],
  },
};
