import { getGearLook } from '../../content/gearLooks';
import { GUARDIAN_GRIPS } from './guardianGrips';
import type { Item } from '../../simulation/state';
import { RARITY_INDEX, SLOTS, type Slot } from '../../content/equipment';
import type { AttackStyle, CharacterDef } from '../../content/characters';
import type { RigBlueprint, TextureDef } from '../rig/types';
import { WEAPON_GRIP_Y, WEAPON_TEX_H, WEAPON_TEX_W } from './gearArt';
import {
  bodyFrame,
  drawGuardianHdBody,
  ensureGuardianHdImage,
  guardianHdImage,
  GUARDIAN_HD_HEIGHT,
  GUARDIAN_HD_WIDTH,
  guardianHdBlueprint,
} from './guardianHd';
import { ART_SCALE, angryEye, cel, glow, glowStroke, limbPath, rgba, shade, type Ctx } from './paint';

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
  skin: '#d4a07e',
  skinMid: '#c08060',
  skinShadow: '#8a5240',
  hair: '#1a1224',
  hairLight: '#3a2a48',
  cloth: '#4a3560',
  clothLight: '#6a5080',
  clothDark: '#241830',
  leather: '#5a3b2a',
  leatherLight: '#7a5538',
  stitch: '#d0b888',
  eye: '#6ff3ff',
  lip: '#a06058',
};

function polishRune(alpha = 0.5): TextureDef['polish'] {
  return { color: rgba(C.eye, alpha), blur: 12 };
}

function capeTex(): TextureDef {
  return {
    key: 'guardian-cape-v2',
    w: 260,
    h: 340,
    draw: (ctx) => {
      const path = () => {
        ctx.moveTo(168, 18);
        ctx.bezierCurveTo(120, 36, 70, 110, 36, 220);
        ctx.lineTo(22, 318);
        ctx.lineTo(68, 292);
        ctx.lineTo(96, 324);
        ctx.lineTo(128, 296);
        ctx.lineTo(164, 326);
        ctx.lineTo(196, 294);
        ctx.bezierCurveTo(214, 210, 224, 110, 210, 24);
        ctx.closePath();
      };
      cel(ctx, path, C.clothDark, { off: 16 });
      ctx.save();
      ctx.beginPath();
      path();
      ctx.clip();
      ctx.strokeStyle = rgba(C.clothLight, 0.55);
      ctx.lineWidth = 5;
      for (const x of [100, 150]) {
        ctx.beginPath();
        ctx.moveTo(x + 36, 40);
        ctx.quadraticCurveTo(x, 170, x - 18, 310);
        ctx.stroke();
      }
      ctx.restore();
      cel(
        ctx,
        () => {
          ctx.moveTo(150, 20);
          ctx.quadraticCurveTo(170, 48, 186, 90);
          ctx.lineTo(170, 96);
          ctx.quadraticCurveTo(156, 56, 140, 28);
          ctx.closePath();
        },
        C.clothLight,
        { off: 6, lw: 3 },
      );
    },
    polish: polishRune(0.3),
  };
}

function legTex(key: string, dark: boolean): TextureDef {
  const k = dark ? -0.22 : 0;
  return {
    key: `${key}-v2`,
    w: 84,
    h: 200,
    draw: (ctx) => {
      cel(ctx, () => limbPath(ctx, 42, 18, 42, 96, 44, 36), shade(C.cloth, k), { off: 6 });
      cel(ctx, () => limbPath(ctx, 42, 96, 40, 152, 36, 30), shade(C.leather, k), { off: 6 });
      cel(
        ctx,
        () => {
          ctx.moveTo(16, 152);
          ctx.quadraticCurveTo(18, 138, 40, 136);
          ctx.quadraticCurveTo(64, 138, 66, 152);
          ctx.lineTo(74, 180);
          ctx.quadraticCurveTo(76, 192, 60, 194);
          ctx.lineTo(22, 194);
          ctx.quadraticCurveTo(12, 190, 14, 176);
          ctx.closePath();
        },
        shade(C.leatherLight, k - 0.08),
        { off: 5 },
      );
      ctx.strokeStyle = rgba(C.stitch, 0.7);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(28, 108);
      ctx.lineTo(56, 108);
      ctx.stroke();
    },
    polish: polishRune(0.28),
  };
}

/** Plain tunic with a deep collar pocket the chin/neck seats into. */
function plainTorsoTex(): TextureDef {
  return {
    key: 'guardian-torso-plain-v7',
    w: 210,
    h: 230,
    draw: (ctx) => {
      // Skirt panels
      cel(
        ctx,
        () => {
          ctx.moveTo(46, 158);
          ctx.lineTo(164, 158);
          ctx.lineTo(182, 220);
          ctx.quadraticCurveTo(105, 230, 28, 220);
          ctx.closePath();
        },
        C.clothDark,
        { off: 8 },
      );
      for (const [x0, x1] of [
        [44, 84],
        [84, 126],
        [126, 166],
      ] as const) {
        cel(
          ctx,
          () => {
            ctx.moveTo(x0, 162);
            ctx.lineTo(x1, 162);
            ctx.lineTo(x1 + 6, 214);
            ctx.quadraticCurveTo((x0 + x1) / 2, 222, x0 - 6, 214);
            ctx.closePath();
          },
          C.cloth,
          { off: 5, lw: 3 },
        );
      }
      // Tunic — wide high collar that cups outside the jaw
      const tunic = () => {
        ctx.moveTo(38, 60);
        ctx.quadraticCurveTo(46, 30, 62, 14);
        // left collar rise (outside the jaw)
        ctx.lineTo(58, 0);
        ctx.lineTo(82, 22);
        ctx.quadraticCurveTo(105, 36, 128, 22);
        ctx.lineTo(152, 0);
        // right collar rise
        ctx.lineTo(148, 14);
        ctx.quadraticCurveTo(164, 30, 172, 60);
        ctx.quadraticCurveTo(188, 92, 180, 132);
        ctx.quadraticCurveTo(174, 168, 160, 180);
        ctx.lineTo(50, 180);
        ctx.quadraticCurveTo(36, 168, 30, 132);
        ctx.quadraticCurveTo(22, 92, 38, 60);
        ctx.closePath();
      };
      cel(ctx, tunic, C.cloth, { off: 12 });
      // Throat skin — tall enough that the chin overlaps it cleanly (no black gap line)
      cel(
        ctx,
        () => {
          ctx.moveTo(82, 12);
          ctx.quadraticCurveTo(105, 28, 128, 12);
          ctx.lineTo(124, 64);
          ctx.quadraticCurveTo(105, 74, 86, 64);
          ctx.closePath();
        },
        shade(C.skin, -0.08),
        { off: 4, lw: 2 },
      );
      // Soft collar rim only — no heavy black stroke under the chin
      ctx.strokeStyle = rgba(C.clothLight, 0.55);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(60, 8);
      ctx.lineTo(78, 28);
      ctx.moveTo(150, 8);
      ctx.lineTo(132, 28);
      ctx.stroke();
      // Stitch seam and belt
      ctx.save();
      ctx.beginPath();
      tunic();
      ctx.clip();
      ctx.strokeStyle = rgba(C.stitch, 0.65);
      ctx.lineWidth = 2.5;
      ctx.setLineDash([5, 7]);
      ctx.beginPath();
      ctx.moveTo(105, 70);
      ctx.lineTo(105, 158);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      cel(ctx, () => ctx.rect(48, 152, 114, 18), C.leather, { off: 4, lw: 3 });
      cel(ctx, () => ctx.rect(94, 148, 24, 26), C.stitch, { off: 3, lw: 3 });
      // Shoulder patches
      for (const x of [44, 166]) {
        cel(
          ctx,
          () => {
            ctx.ellipse(x, 58, 26, 18, 0, 0, Math.PI * 2);
          },
          C.clothLight,
          { off: 5, lw: 3 },
        );
      }
    },
    polish: polishRune(0.32),
  };
}

function armTex(key: string, dark: boolean): TextureDef {
  const k = dark ? -0.22 : 0;
  return {
    key: `${key}-v2`,
    w: 78,
    h: 178,
    draw: (ctx) => {
      // Sleeve
      cel(ctx, () => limbPath(ctx, 39, 20, 39, 88, 32, 28), shade(C.cloth, k), { off: 5 });
      cel(
        ctx,
        () => {
          ctx.moveTo(18, 78);
          ctx.quadraticCurveTo(39, 70, 60, 78);
          ctx.lineTo(56, 96);
          ctx.quadraticCurveTo(39, 90, 22, 96);
          ctx.closePath();
        },
        shade(C.clothDark, k),
        { off: 4, lw: 3 },
      );
      // Forearm skin
      cel(ctx, () => limbPath(ctx, 39, 92, 39, 132, 26, 24), shade(C.skin, k), { off: 5 });
      // Hand
      cel(
        ctx,
        () => {
          ctx.ellipse(39, 150, 18, 20, 0, 0, Math.PI * 2);
        },
        shade(C.skinMid, k),
        { off: 5, lw: 3 },
      );
      cel(
        ctx,
        () => {
          ctx.ellipse(28, 158, 6, 10, -0.3, 0, Math.PI * 2);
        },
        shade(C.skin, k),
        { off: 2, lw: 2 },
      );
    },
    polish: polishRune(0.28),
  };
}

/**
 * Bare head with a hard jaw silhouette (no circle, no floating neck). The chin is the bottom of
 * the texture — it nests into the tunic collar with no separate neck block.
 */
function plainHeadTex(): TextureDef {
  return {
    key: 'guardian-head-plain-v7',
    w: 200,
    h: 176,
    draw: (ctx) => {
      // Hair mass — tall crown + volume, soft silhouette (not a ball, not a crown spike)
      cel(
        ctx,
        () => {
          ctx.moveTo(42, 70);
          ctx.bezierCurveTo(36, 40, 56, 8, 88, 4);
          ctx.bezierCurveTo(110, 0, 138, 6, 156, 28);
          ctx.bezierCurveTo(172, 48, 174, 78, 168, 104);
          ctx.quadraticCurveTo(160, 128, 148, 140);
          ctx.quadraticCurveTo(140, 108, 128, 86);
          ctx.quadraticCurveTo(110, 62, 88, 60);
          ctx.quadraticCurveTo(64, 66, 50, 90);
          ctx.closePath();
        },
        C.hair,
        { off: 12 },
      );
      // Ears peeking under hair
      cel(
        ctx,
        () => {
          ctx.moveTo(46, 88);
          ctx.quadraticCurveTo(30, 98, 32, 118);
          ctx.quadraticCurveTo(36, 132, 52, 128);
          ctx.closePath();
        },
        shade(C.skin, -0.1),
        { off: 4, lw: 3 },
      );
      cel(
        ctx,
        () => {
          ctx.moveTo(154, 88);
          ctx.quadraticCurveTo(170, 98, 168, 118);
          ctx.quadraticCurveTo(164, 132, 148, 128);
          ctx.closePath();
        },
        shade(C.skin, -0.1),
        { off: 4, lw: 3 },
      );
      // Face: flat crown, wide cheeks, HARD jaw corners, broad chin that fills the collar
      const face = () => {
        ctx.moveTo(62, 48);
        ctx.lineTo(78, 32);
        ctx.lineTo(122, 32);
        ctx.lineTo(138, 48);
        ctx.lineTo(154, 74); // temple
        ctx.lineTo(160, 100); // cheek out
        ctx.lineTo(150, 126); // jaw hinge (hard corner)
        ctx.lineTo(128, 148);
        ctx.lineTo(112, 156);
        ctx.lineTo(88, 156); // broad chin shelf
        ctx.lineTo(72, 148);
        ctx.lineTo(50, 126); // jaw hinge
        ctx.lineTo(40, 100);
        ctx.lineTo(46, 74);
        ctx.closePath();
      };
      cel(ctx, face, C.skin, { off: 11, lw: 4 });
      ctx.save();
      ctx.beginPath();
      face();
      ctx.clip();
      ctx.fillStyle = rgba(C.skinShadow, 0.3);
      ctx.beginPath();
      ctx.moveTo(70, 36);
      ctx.lineTo(130, 36);
      ctx.lineTo(140, 58);
      ctx.lineTo(60, 58);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = rgba(C.skinMid, 0.45);
      ctx.beginPath();
      ctx.moveTo(48, 96);
      ctx.lineTo(64, 90);
      ctx.lineTo(70, 124);
      ctx.lineTo(52, 122);
      ctx.closePath();
      ctx.moveTo(152, 96);
      ctx.lineTo(136, 90);
      ctx.lineTo(130, 124);
      ctx.lineTo(148, 122);
      ctx.closePath();
      ctx.fill();
      // Jaw plane shade — sells the angle
      ctx.fillStyle = rgba(C.skinShadow, 0.28);
      ctx.beginPath();
      ctx.moveTo(50, 126);
      ctx.lineTo(72, 148);
      ctx.lineTo(88, 156);
      ctx.lineTo(112, 156);
      ctx.lineTo(128, 148);
      ctx.lineTo(150, 126);
      ctx.lineTo(132, 122);
      ctx.lineTo(100, 138);
      ctx.lineTo(68, 122);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      // Angry brows
      ctx.strokeStyle = rgba(C.skinShadow, 0.7);
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(56, 74);
      ctx.lineTo(92, 68);
      ctx.moveTo(108, 68);
      ctx.lineTo(144, 74);
      ctx.stroke();
      // Nose wedge
      ctx.strokeStyle = rgba(C.skinShadow, 0.7);
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(100, 78);
      ctx.lineTo(106, 108);
      ctx.lineTo(94, 114);
      ctx.stroke();
      angryEye(ctx, 74, 86, 18, 11, C.eye, 0.35);
      angryEye(ctx, 126, 86, 18, 11, C.eye, -0.35);
      ctx.strokeStyle = C.lip;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(84, 130);
      ctx.lineTo(100, 138);
      ctx.lineTo(116, 130);
      ctx.stroke();
      // Side locks that follow the jaw (hide circular feel)
      cel(
        ctx,
        () => {
          ctx.moveTo(40, 60);
          ctx.lineTo(24, 86);
          ctx.lineTo(28, 128);
          ctx.lineTo(54, 154);
          ctx.lineTo(60, 118);
          ctx.lineTo(56, 82);
          ctx.closePath();
        },
        C.hairLight,
        { off: 5, lw: 3 },
      );
      cel(
        ctx,
        () => {
          ctx.moveTo(160, 60);
          ctx.lineTo(176, 86);
          ctx.lineTo(172, 128);
          ctx.lineTo(146, 154);
          ctx.lineTo(140, 118);
          ctx.lineTo(144, 82);
          ctx.closePath();
        },
        C.hairLight,
        { off: 5, lw: 3 },
      );
      // Soft fringe
      cel(
        ctx,
        () => {
          ctx.moveTo(56, 50);
          ctx.bezierCurveTo(78, 28, 122, 26, 146, 50);
          ctx.quadraticCurveTo(130, 68, 112, 58);
          ctx.quadraticCurveTo(100, 70, 88, 58);
          ctx.quadraticCurveTo(72, 68, 56, 50);
          ctx.closePath();
        },
        C.hairLight,
        { off: 5, lw: 3 },
      );
    },
    polish: polishRune(0.4),
  };
}

/**
 * Live portrait of the equipped Guardian — bust crop of the paper doll.
 * Returns false when the painted body is still loading so the caller can retry.
 */
export function drawGuardianPortrait(ctx: Ctx, size: number, loadout: GuardianLoadout = {}): boolean {
  if (loadout.skin && loadout.portrait) return drawSkinPortrait(ctx, size, loadout.skin, loadout.portrait);
  void ensureGuardianHdImage();
  const dollSize = 480;
  const bust = document.createElement('canvas');
  bust.width = dollSize;
  bust.height = dollSize;
  const bctx = bust.getContext('2d');
  if (!bctx) return false;
  const painted = drawGuardianDoll(bctx, dollSize, loadout);

  // Match drawGuardianDoll canvas-fit placement so the face stays centred in the HUD tile.
  const layout = dollLayout(dollSize, dollSize, dollSize);
  // Face sits high on the painted body; keep shoulders in frame without drifting sideways.
  const headY = layout.feetY - layout.bodyH * 0.86;
  const crop = layout.bodyH * 0.5;
  const sx = Math.max(0, Math.min(dollSize - crop, layout.cx - crop * 0.5));
  const sy = Math.max(0, Math.min(dollSize - crop, headY - crop * 0.22));

  ctx.save();
  ctx.clearRect(0, 0, size, size);
  const bg = ctx.createRadialGradient(size * 0.5, size * 0.42, size * 0.1, size * 0.5, size * 0.5, size * 0.7);
  bg.addColorStop(0, 'rgba(74, 53, 112, 0.55)');
  bg.addColorStop(1, 'rgba(18, 10, 32, 0.95)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);
  ctx.beginPath();
  ctx.rect(0, 0, size, size);
  ctx.clip();
  ctx.drawImage(bust, sx, sy, crop, crop, 0, 0, size, size);
  ctx.restore();
  return painted;
}

/** Head-and-shoulders crop of a Guardian's standing painting, framed by its roster `portrait` box. */
function drawSkinPortrait(ctx: Ctx, size: number, body: string, crop: { x: number; y: number; size: number }): boolean {
  const img = guardianHdImage(body);
  if (!img) return false;
  const frame = bodyFrame(body);
  const side = crop.size * frame.h;
  const sx = frame.x + crop.x * frame.w - side / 2;
  const sy = frame.y + crop.y * frame.h - side / 2;
  ctx.save();
  ctx.clearRect(0, 0, size, size);
  const bg = ctx.createRadialGradient(size * 0.5, size * 0.42, size * 0.1, size * 0.5, size * 0.5, size * 0.7);
  bg.addColorStop(0, 'rgba(74, 53, 112, 0.55)');
  bg.addColorStop(1, 'rgba(18, 10, 32, 0.95)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);
  // Only the part of the square inside the frame is drawn, so nothing from a neighbouring pose shows.
  const x0 = Math.max(sx, frame.x);
  const y0 = Math.max(sy, frame.y);
  const x1 = Math.min(sx + side, frame.x + frame.w);
  const y1 = Math.min(sy + side, frame.y + frame.h);
  const k = size / side;
  if (x1 > x0 && y1 > y0) ctx.drawImage(img, x0, y0, x1 - x0, y1 - y0, (x0 - sx) * k, (y0 - sy) * k, (x1 - x0) * k, (y1 - y0) * k);
  ctx.restore();
  return true;
}

/** Horizontal / vertical origin for the painted body inside a doll canvas (fractions of size). */
export const DOLL_ORIGIN_X = 0.5;
/** Feet sit above the bottom edge so boots are not clipped. */
export const DOLL_ORIGIN_Y = 0.92;
/** Uniform shrink so helm, aura and boots stay inside the frame. */
export const DOLL_FIT = 0.82;

/** Shared placement for paper-doll and bust crops. */
export function dollLayout(canvasW: number, canvasH: number, preferredSize: number): {
  cx: number;
  feetY: number;
  bodyH: number;
  scale: number;
} {
  const pad = 0.06;
  const usableW = canvasW * (1 - pad * 2);
  const usableH = canvasH * (DOLL_ORIGIN_Y - pad);
  const scaleBySize = preferredSize / GUARDIAN_HD_HEIGHT;
  const scaleByW = usableW / GUARDIAN_HD_WIDTH;
  const scaleByH = usableH / GUARDIAN_HD_HEIGHT;
  const scale = Math.min(scaleBySize, scaleByW, scaleByH) * DOLL_FIT;
  return {
    cx: canvasW * DOLL_ORIGIN_X,
    feetY: canvasH * DOLL_ORIGIN_Y,
    bodyH: GUARDIAN_HD_HEIGHT * scale,
    scale,
  };
}

export interface GuardianLoadout {
  /** The Guardian's painted body. Set for every playable Guardian (see `loadoutForGuardian`). */
  skin?: string;
  /** Rarity index of the glow, sparks and motes the Guardian shows. */
  fxRarity?: number;
  /** How the Guardian attacks, and the colour of its trails. */
  style?: AttackStyle;
  /** Head-and-shoulders crop of the standing painting, for portraits. */
  portrait?: CharacterDef['portrait'];
  accent?: number;
  weapon?: Item | null;
  helmet?: Item | null;
  armor?: Item | null;
  aura?: Item | null;
  attackEffect?: Item | null;
  /** When true, always use the plain body so vault cosmetic sheets can layer on top. */
  forcePlain?: boolean;
  /** Set while the painted armor body is still downloading. */
  paintedBodyPending?: boolean;
}

export function loadoutFromEquipped(
  equipped: Partial<Record<Slot, Item>>,
  slotLooks: Partial<Record<Slot, string>> = {},
): GuardianLoadout {
  const hasVaultLook = SLOTS.some((slot) => !!slotLooks[slot]);
  const slot = (s: Slot): Item | null => {
    const lookId = slotLooks[s];
    const item = equipped[s] ?? null;
    if (!lookId) return item;
    if (item) return { ...item, baseId: lookId };
    return {
      uid: 0,
      baseId: lookId,
      slot: s,
      rarity: 7,
      level: 1,
      primary: { stat: 'tapDamage', value: 0 },
      secondaries: [],
      setId: null,
      locked: true,
    };
  };
  return {
    weapon: slot('weapon'),
    helmet: slot('helmet'),
    armor: slot('armor'),
    aura: slot('aura'),
    attackEffect: slot('attackEffect'),
    forcePlain: hasVaultLook,
  };
}

/** Signature weapon held by a Guardian painted empty-handed: art only, it adds nothing to the numbers. */
function signatureItem(baseId: string): Item {
  return {
    uid: 0,
    baseId,
    slot: 'weapon',
    rarity: 0,
    level: 1,
    primary: { stat: 'tapDamage', value: 0 },
    secondaries: [],
    setId: null,
    locked: true,
  };
}

/** Glow level of each Guardian: Vault ones shine at their Vault rarity, Tower conquerors at Legendary. */
function guardianFxRarity(def: CharacterDef): number {
  const u = def.unlock;
  if (u.kind === 'vault') return RARITY_INDEX.get(u.rarity) ?? 0;
  if (u.kind === 'tower') return RARITY_INDEX.get('legendary') ?? 0;
  return 0;
}

/** Everything the renderers need to draw this Guardian. Equipped gear plays no part: it is numbers only. */
/**
 * What a Guardian is drawn with. `heldWeapon` (a Relic Vault set weapon) replaces the signature weapon of Guardians
 * painted empty-handed, the only ones with a grip to hold it; Guardians who paint their own weapon keep it.
 */
export function loadoutForGuardian(def: CharacterDef, heldWeapon?: string): GuardianLoadout {
  const held = heldWeapon && GUARDIAN_GRIPS[def.body] ? heldWeapon : def.signatureWeapon;
  return {
    skin: def.body,
    weapon: held ? signatureItem(held) : null,
    fxRarity: guardianFxRarity(def),
    style: def.style,
    accent: def.accent,
    portrait: def.portrait,
  };
}

/** Slash tint: the Guardian's own colour, else attack-effect gear, then the weapon's accent, then the default cyan. */
export function loadoutTrailColor(loadout: GuardianLoadout): number {
  if (loadout.accent !== undefined) return loadout.accent;
  const effect = loadout.attackEffect ? getGearLook(loadout.attackEffect.baseId) : undefined;
  if (effect) return effect.accent;
  const weapon = loadout.weapon ? getGearLook(loadout.weapon.baseId) : undefined;
  if (weapon) return weapon.accent;
  return 0xe8fbff;
}

/** Attack style follows the equipped weapon; bare fists keep a heavy axe chop. */
export function loadoutAttackStyle(loadout: GuardianLoadout): 'axe' | 'staff' | 'spear' | 'daggers' | 'bow' {
  if (loadout.style) return loadout.style;
  const weapon = loadout.weapon ? getGearLook(loadout.weapon.baseId) : undefined;
  return weapon?.style ?? 'axe';
}

/** Procedural plain-clothes textures kept as a soft fallback / portrait stand-in. */
export function proceduralGuardianTextures(): TextureDef[] {
  return [
    capeTex(),
    legTex('guardian-leg-back', true),
    legTex('guardian-leg-front', false),
    plainTorsoTex(),
    plainHeadTex(),
    armTex('guardian-arm-back', true),
    armTex('guardian-arm-front', false),
  ];
}

/**
 * Assembles the Guardian from the painted HD body plus equipped gear overlays.
 * Arm/head pivots stay for attack poses even though the body is a single painting.
 */
export function guardianBlueprint(loadout: GuardianLoadout = {}): RigBlueprint {
  return guardianHdBlueprint(loadout);
}

/** Draws the painted Guardian + equipped gear into the Equipment panel paper doll. */
export function drawGuardianDoll(ctx: Ctx, size: number, loadout: GuardianLoadout = {}): boolean {
  void ensureGuardianHdImage();
  const bp = guardianBlueprint(loadout);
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

  const canvasW = typeof ctx.canvas?.width === 'number' && ctx.canvas.width > 0 ? ctx.canvas.width : size;
  const canvasH = typeof ctx.canvas?.height === 'number' && ctx.canvas.height > 0 ? ctx.canvas.height : size;
  const layout = dollLayout(canvasW, canvasH, size);

  ctx.save();
  // Keep the figure centred with headroom so helm / aura / boots stay inside the frame.
  ctx.translate(layout.cx, layout.feetY);
  ctx.scale(layout.scale, layout.scale);

  // Parts marked `behind` (the held weapon) go under the painted body, the rest on top, as in the rig.
  const drawParts = (behind: boolean): void => {
    for (const part of bp.parts) {
      if (!part.tex || part.tex.startsWith('guardian-hd:')) continue;
      if (!!part.behind !== behind) continue;
      const tex = byKey.get(part.tex);
      if (!tex) continue;
      const pose = world(part.name);
      const ox = part.ox ?? 0.5;
      const oy = part.oy ?? 0.5;
      // Match Phaser Rig: image scale (imgScale) times container scale.
      const ps = (part.imgScale ?? 1 / ART_SCALE) * (part.scale ?? 1);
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
  };

  drawParts(true);
  // Painted body (feet at origin); body art swaps with equipped set armor.
  const painted = drawGuardianHdBody(ctx, bp.height, loadout);
  drawParts(false);
  ctx.restore();
  return painted;
}
