import { getGearLook } from '../../content/gearLooks';
import type { Item } from '../../simulation/state';
import type { Slot } from '../../content/equipment';
import type { RigBlueprint, TextureDef } from '../rig/types';
import { allGearTextures, gearTextureKey, WEAPON_GRIP_Y, WEAPON_TEX_H, WEAPON_TEX_W } from './gearArt';
import { cel, glow, glowStroke, limbPath, rgba, shade, type Ctx } from './paint';

/** Kept for companion procedural art that still builds its own swords. */
export const SWORD_TEX_W = WEAPON_TEX_W;
export const SWORD_TEX_H = WEAPON_TEX_H;
export const SWORD_GRIP_Y = WEAPON_GRIP_Y;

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

export function drawSword(ctx: Ctx, s: SwordLook): void {
  const cx = SWORD_TEX_W / 2;
  const gripY = SWORD_TEX_H * SWORD_GRIP_Y;
  const guardY = gripY - 26;
  const tipY = guardY - s.length;
  const w = s.width;
  if (s.glow) glow(ctx, cx, (guardY + tipY) / 2, s.length * 0.55, s.glow, 0.45);
  cel(
    ctx,
    () => {
      ctx.moveTo(cx - w / 2, guardY);
      ctx.lineTo(cx - w / 2 + 2, tipY + w * 1.6);
      ctx.lineTo(cx, tipY);
      ctx.lineTo(cx + w / 2 - 2, tipY + w * 1.6);
      ctx.lineTo(cx + w / 2, guardY);
      ctx.closePath();
    },
    s.blade,
    { off: 6, lw: 4 },
  );
  ctx.beginPath();
  ctx.moveTo(cx, guardY - 6);
  ctx.lineTo(cx, tipY + 10);
  ctx.strokeStyle = s.edge;
  ctx.lineWidth = 4;
  ctx.stroke();
  if (s.rune) {
    for (let i = 0; i < 3; i++) {
      const y = guardY - 40 - i * 46;
      glowStroke(
        ctx,
        () => {
          ctx.moveTo(cx - 6, y);
          ctx.lineTo(cx + 6, y - 12);
          ctx.lineTo(cx - 6, y - 24);
        },
        s.rune,
        3,
      );
    }
  }
  cel(
    ctx,
    () => {
      ctx.moveTo(cx - 44, guardY - 4);
      ctx.quadraticCurveTo(cx, guardY - 18, cx + 44, guardY - 4);
      ctx.lineTo(cx + 40, guardY + 10);
      ctx.quadraticCurveTo(cx, guardY + 2, cx - 40, guardY + 10);
      ctx.closePath();
    },
    s.guard,
    { off: 5, lw: 4 },
  );
  cel(ctx, () => ctx.rect(cx - 8, guardY + 6, 16, 44), s.grip, { off: 3, lw: 3 });
  cel(ctx, () => ctx.arc(cx, guardY + 56, 10, 0, Math.PI * 2), s.guard, { off: 3, lw: 3 });
}

/** Soft muted kit for the unequipped Guardian: cloth and leather, no metal plate. */
const C = {
  skin: '#c89478',
  skinShadow: '#8a5a48',
  hair: '#2a1c28',
  cloth: '#4a3a58',
  clothLight: '#6a5478',
  clothDark: '#2a1e38',
  leather: '#5a3b2a',
  stitch: '#c8b090',
  eye: '#6ff3ff',
};

function polishRune(alpha = 0.5): TextureDef['polish'] {
  return { color: rgba(C.eye, alpha), blur: 12 };
}

function capeTex(): TextureDef {
  return {
    key: 'guardian-cape',
    w: 240,
    h: 320,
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
      cel(ctx, path, C.cloth, { off: 16 });
      ctx.save();
      ctx.beginPath();
      path();
      ctx.clip();
      ctx.strokeStyle = rgba(C.clothDark, 0.7);
      ctx.lineWidth = 6;
      for (const x of [90, 130]) {
        ctx.beginPath();
        ctx.moveTo(x + 40, 40);
        ctx.quadraticCurveTo(x, 160, x - 20, 300);
        ctx.stroke();
      }
      ctx.restore();
    },
    polish: polishRune(0.35),
  };
}

function legTex(key: string, dark: boolean): TextureDef {
  const k = dark ? -0.25 : 0;
  return {
    key,
    w: 76,
    h: 190,
    draw: (ctx) => {
      cel(ctx, () => limbPath(ctx, 38, 22, 38, 100, 42, 34), shade(C.cloth, k), { off: 6 });
      cel(ctx, () => limbPath(ctx, 38, 100, 36, 150, 34, 28), shade(C.leather, k), { off: 6 });
      cel(
        ctx,
        () => {
          ctx.moveTo(14, 150);
          ctx.quadraticCurveTo(16, 136, 36, 136);
          ctx.quadraticCurveTo(58, 138, 60, 150);
          ctx.lineTo(68, 172);
          ctx.quadraticCurveTo(70, 184, 56, 184);
          ctx.lineTo(18, 184);
          ctx.quadraticCurveTo(10, 182, 12, 170);
          ctx.closePath();
        },
        shade(C.leather, k - 0.1),
        { off: 5 },
      );
    },
    polish: polishRune(0.3),
  };
}

/** Plain tunic — worn when the armor slot is empty. */
function plainTorsoTex(): TextureDef {
  return {
    key: 'guardian-torso-plain',
    w: 200,
    h: 210,
    draw: (ctx) => {
      cel(
        ctx,
        () => {
          ctx.moveTo(48, 140);
          ctx.lineTo(152, 140);
          ctx.lineTo(168, 200);
          ctx.quadraticCurveTo(100, 210, 32, 200);
          ctx.closePath();
        },
        C.clothDark,
        { off: 8 },
      );
      const tunic = () => {
        ctx.moveTo(36, 28);
        ctx.quadraticCurveTo(100, 8, 164, 28);
        ctx.quadraticCurveTo(172, 90, 150, 150);
        ctx.lineTo(50, 150);
        ctx.quadraticCurveTo(28, 90, 36, 28);
        ctx.closePath();
      };
      cel(ctx, tunic, C.cloth, { off: 12 });
      ctx.save();
      ctx.beginPath();
      tunic();
      ctx.clip();
      ctx.strokeStyle = C.stitch;
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.moveTo(100, 36);
      ctx.lineTo(100, 140);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      cel(ctx, () => ctx.rect(46, 132, 108, 18), C.leather, { off: 4, lw: 3 });
      cel(ctx, () => ctx.rect(90, 128, 22, 24), C.stitch, { off: 3, lw: 3 });
    },
    polish: polishRune(0.35),
  };
}

function armTex(key: string, dark: boolean): TextureDef {
  const k = dark ? -0.25 : 0;
  return {
    key,
    w: 72,
    h: 170,
    draw: (ctx) => {
      cel(ctx, () => limbPath(ctx, 36, 24, 36, 100, 28, 26), shade(C.cloth, k), { off: 5 });
      cel(ctx, () => {
        ctx.ellipse(36, 146, 18, 16, 0, 0, Math.PI * 2);
      }, shade(C.skin, k), { off: 5, lw: 3 });
    },
    polish: polishRune(0.3),
  };
}

/** Bare head — worn when the helmet slot is empty. */
function plainHeadTex(): TextureDef {
  return {
    key: 'guardian-head-plain',
    w: 170,
    h: 176,
    draw: (ctx) => {
      cel(
        ctx,
        () => {
          ctx.moveTo(48, 70);
          ctx.bezierCurveTo(40, 20, 90, 4, 128, 18);
          ctx.bezierCurveTo(160, 30, 168, 70, 160, 100);
          ctx.quadraticCurveTo(150, 40, 100, 36);
          ctx.quadraticCurveTo(60, 42, 48, 70);
          ctx.closePath();
        },
        C.hair,
        { off: 10 },
      );
      cel(
        ctx,
        () => {
          ctx.ellipse(100, 108, 48, 56, 0, 0, Math.PI * 2);
        },
        C.skin,
        { off: 12 },
      );
      cel(ctx, () => ctx.ellipse(78, 104, 8, 6, 0, 0, Math.PI * 2), '#1a1018', { off: 2, outline: null });
      cel(ctx, () => ctx.ellipse(122, 104, 8, 6, 0, 0, Math.PI * 2), '#1a1018', { off: 2, outline: null });
      glow(ctx, 78, 104, 10, C.eye, 0.55);
      glow(ctx, 122, 104, 10, C.eye, 0.55);
      ctx.strokeStyle = shade(C.skinShadow, 0.1);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(88, 130);
      ctx.quadraticCurveTo(100, 138, 112, 130);
      ctx.stroke();
    },
    polish: polishRune(0.4),
  };
}

export function drawGuardianPortrait(ctx: Ctx, size: number, helmId?: string | null): void {
  const scale = size / 180;
  ctx.save();
  ctx.scale(scale, scale);
  ctx.translate(4, 0);
  plainHeadTex().draw(ctx);
  if (helmId) {
    const helm = allGearTextures().find((t) => t.key === gearTextureKey(helmId));
    if (helm) {
      ctx.translate(-5, -8);
      ctx.scale(170 / 180, 170 / 180);
      helm.draw(ctx);
    }
  }
  ctx.restore();
}

export interface GuardianLoadout {
  weapon?: Item | null;
  helmet?: Item | null;
  armor?: Item | null;
  aura?: Item | null;
  attackEffect?: Item | null;
}

export function loadoutFromEquipped(equipped: Partial<Record<Slot, Item>>): GuardianLoadout {
  return {
    weapon: equipped.weapon ?? null,
    helmet: equipped.helmet ?? null,
    armor: equipped.armor ?? null,
    aura: equipped.aura ?? null,
    attackEffect: equipped.attackEffect ?? null,
  };
}

/** Slash tint: attack-effect gear first, then the weapon's accent, then the default cyan. */
export function loadoutTrailColor(loadout: GuardianLoadout): number {
  const effect = loadout.attackEffect ? getGearLook(loadout.attackEffect.baseId) : undefined;
  if (effect) return effect.accent;
  const weapon = loadout.weapon ? getGearLook(loadout.weapon.baseId) : undefined;
  if (weapon) return weapon.accent;
  return 0xe8fbff;
}

/** Attack style follows the equipped weapon; bare fists keep a heavy axe chop. */
export function loadoutAttackStyle(loadout: GuardianLoadout): 'axe' | 'staff' | 'spear' | 'daggers' | 'bow' {
  const weapon = loadout.weapon ? getGearLook(loadout.weapon.baseId) : undefined;
  return weapon?.style ?? 'axe';
}

/**
 * Assembles the modular Guardian. Empty slots stay plain clothes; equipped pieces swap in their
 * gear textures. Halo / aura only appears when an aura is worn.
 */
export function guardianBlueprint(loadout: GuardianLoadout = {}): RigBlueprint {
  const armorTex = loadout.armor ? gearTextureKey(loadout.armor.baseId) : 'guardian-torso-plain';
  const helmTex = loadout.helmet ? gearTextureKey(loadout.helmet.baseId) : null;
  const weaponTex = loadout.weapon ? gearTextureKey(loadout.weapon.baseId) : null;
  const auraTex = loadout.aura ? gearTextureKey(loadout.aura.baseId) : null;

  const textures: TextureDef[] = [
    capeTex(),
    legTex('guardian-leg-back', true),
    legTex('guardian-leg-front', false),
    plainTorsoTex(),
    plainHeadTex(),
    armTex('guardian-arm-back', true),
    armTex('guardian-arm-front', false),
    ...allGearTextures(),
  ];

  const parts: RigBlueprint['parts'] = [];
  if (auraTex) {
    parts.push({
      name: 'halo',
      tex: auraTex,
      x: 0,
      y: -126,
      scale: 0.8,
      blend: 'add',
      alpha: 0.78,
      noFlash: true,
      idle: { spin: 0.28, alpha: 0.14, alphaSpeed: 1.8 },
    });
  }
  parts.push(
    { name: 'cape', tex: 'guardian-cape', x: -6, y: -166, ox: 0.66, oy: 0.04, idle: { rot: 0.05, rotSpeed: 1.7, sx: 0.04, scaleSpeed: 1.7 } },
    { name: 'armBack', tex: 'guardian-arm-back', x: -22, y: -150, ox: 0.5, oy: 0.12, rotation: 0.35, idle: { rot: 0.05, rotSpeed: 2.2, phase: 1 } },
    { name: 'legBack', tex: 'guardian-leg-back', x: -10, y: -90, ox: 0.5, oy: 0.08, rotation: 0.22 },
    { name: 'legFront', tex: 'guardian-leg-front', x: 12, y: -90, ox: 0.5, oy: 0.08, rotation: -0.2 },
    { name: 'torso', tex: armorTex, x: 0, y: -122, ox: 0.5, oy: 0.55, idle: { sy: 0.022, sx: 0.01, scaleSpeed: 2.4 } },
    { name: 'head', tex: 'guardian-head-plain', x: 6, y: -168, ox: 0.5, oy: 0.84, idle: { y: 1.6, moveSpeed: 2.4, rot: 0.03, rotSpeed: 1.2, phase: 0.6 } },
  );
  if (helmTex) {
    parts.push({
      name: 'helm',
      tex: helmTex,
      parent: 'head',
      x: 0,
      y: -18,
      ox: 0.5,
      oy: 0.55,
      scale: 0.92,
    });
  }
  parts.push({ name: 'armFront', tex: 'guardian-arm-front', x: 20, y: -152, ox: 0.5, oy: 0.12, rotation: -0.45, idle: { rot: 0.05, rotSpeed: 2.4 } });
  if (weaponTex) {
    parts.push({
      name: 'weapon',
      tex: weaponTex,
      parent: 'armFront',
      x: 0,
      y: 70,
      ox: 0.5,
      oy: WEAPON_GRIP_Y,
      rotation: 1.15,
    });
  }

  return {
    textures,
    parts,
    height: 240,
    width: 150,
    hover: 0,
    center: { x: 0, y: -120 },
    radius: { x: 42, y: 80 },
  };
}

/** Draws the current loadout into a canvas for the Equipment panel paper doll. */
export function drawGuardianDoll(ctx: Ctx, size: number, loadout: GuardianLoadout = {}): void {
  const bp = guardianBlueprint(loadout);
  const scale = size / bp.height;
  const byKey = new Map(bp.textures.map((t) => [t.key, t]));
  const byName = new Map(bp.parts.map((p) => [p.name, p]));

  const world = (name: string): { x: number; y: number; rot: number } => {
    const part = byName.get(name);
    if (!part) return { x: 0, y: 0, rot: 0 };
    const parent = part.parent ? world(part.parent) : { x: 0, y: 0, rot: 0 };
    const localRot = part.rotation ?? 0;
    const cos = Math.cos(parent.rot);
    const sin = Math.sin(parent.rot);
    return {
      x: parent.x + part.x * cos - part.y * sin,
      y: parent.y + part.x * sin + part.y * cos,
      rot: parent.rot + localRot,
    };
  };

  ctx.save();
  ctx.translate(size * 0.42, size * 0.92);
  ctx.scale(scale, scale);

  for (const part of bp.parts) {
    if (!part.tex) continue;
    const tex = byKey.get(part.tex);
    if (!tex) continue;
    const pose = world(part.name);
    const ox = part.ox ?? 0.5;
    const oy = part.oy ?? 0.5;
    const ps = part.scale ?? 1;
    ctx.save();
    ctx.translate(pose.x, pose.y);
    ctx.rotate(pose.rot);
    ctx.scale(ps, ps);
    ctx.translate(-tex.w * ox, -tex.h * oy);
    if (part.blend === 'add') ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = part.alpha ?? 1;
    tex.draw(ctx);
    ctx.restore();
  }
  ctx.restore();
}
