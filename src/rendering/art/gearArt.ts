import { GEAR_LOOKS, getGearLook, type GearLook } from '../../content/gearLooks';
import type { TextureDef } from '../rig/types';
import { GEAR_HD_SIZE, hasPaintedGear, paintedGearImage } from './gearHd';
import { cel, glow, glowStroke, rgba, shade, type Ctx } from './paint';

export const WEAPON_TEX_W = 100;
export const WEAPON_TEX_H = 360;
export const WEAPON_GRIP_Y = 0.86;
export const HELM_TEX_W = 180;
export const HELM_TEX_H = 180;
export const ARMOR_TEX_W = 200;
export const ARMOR_TEX_H = 210;
export const AURA_TEX_W = 340;
export const AURA_TEX_H = 340;

export function gearTextureKey(baseId: string): string {
  return `gear:${baseId}`;
}

/** Body-worn gear uses a separate key so inventory HD icons are never stretched onto the doll. */
export function wearableGearTextureKey(baseId: string): string {
  return `gear-wear:${baseId}`;
}

/** Every gear texture the Guardian and Equipment doll may need (inventory + wearable). */
export function allGearTextures(): TextureDef[] {
  const ids = Object.keys(GEAR_LOOKS);
  const out: TextureDef[] = [];
  for (const id of ids) {
    const inv = gearTexture(id);
    if (inv) out.push(inv);
    const wear = wearableGearTexture(id);
    if (wear) out.push(wear);
  }
  return out;
}

/**
 * Procedural textures sized for wearing on the Guardian.
 * Inventory HD product shots stay on `gear:` keys and are not used for body attach.
 */
export function wearableGearTexture(baseId: string): TextureDef | null {
  const look = getGearLook(baseId);
  if (!look || look.slot === 'attackEffect') return null;
  const key = wearableGearTextureKey(baseId);
  switch (look.slot) {
    case 'weapon':
      return { key, w: WEAPON_TEX_W, h: WEAPON_TEX_H, draw: (ctx) => drawWeapon(ctx, look), polish: polishFor(look) };
    case 'helmet':
      return { key, w: HELM_TEX_W, h: HELM_TEX_H, draw: (ctx) => drawHelm(ctx, look), polish: polishFor(look) };
    case 'armor':
      return { key, w: ARMOR_TEX_W, h: ARMOR_TEX_H, draw: (ctx) => drawArmor(ctx, look), polish: polishFor(look) };
    case 'aura':
      return { key, w: AURA_TEX_W, h: AURA_TEX_H, draw: (ctx) => drawAura(ctx, look) };
  }
}

export function gearTexture(baseId: string): TextureDef | null {
  const look = getGearLook(baseId);
  if (!look) return null;
  const key = gearTextureKey(baseId);

  // Painted HD gear when available (Phaser may also preload the same key as an image).
  if (hasPaintedGear(baseId)) {
    const size = GEAR_HD_SIZE[look.slot];
    return {
      key,
      w: size.w,
      h: size.h,
      draw: (ctx) => {
        const img = paintedGearImage(baseId);
        if (img) {
          ctx.drawImage(img, 0, 0, size.w, size.h);
          return;
        }
        // Procedural stand-in while the PNG loads.
        if (look.slot === 'attackEffect') {
          drawTrailIcon(ctx, look);
          return;
        }
        ctx.save();
        const pw = look.slot === 'weapon' ? WEAPON_TEX_W : look.slot === 'helmet' ? HELM_TEX_W : look.slot === 'armor' ? ARMOR_TEX_W : AURA_TEX_W;
        const ph = look.slot === 'weapon' ? WEAPON_TEX_H : look.slot === 'helmet' ? HELM_TEX_H : look.slot === 'armor' ? ARMOR_TEX_H : AURA_TEX_H;
        ctx.translate((size.w - pw) / 2, (size.h - ph) / 2);
        if (look.slot === 'weapon') drawWeapon(ctx, look);
        else if (look.slot === 'helmet') drawHelm(ctx, look);
        else if (look.slot === 'armor') drawArmor(ctx, look);
        else drawAura(ctx, look);
        ctx.restore();
      },
    };
  }

  if (look.slot === 'attackEffect') {
    return { key, w: 128, h: 128, draw: (ctx) => drawTrailIcon(ctx, look) };
  }

  switch (look.slot) {
    case 'weapon':
      return { key, w: WEAPON_TEX_W, h: WEAPON_TEX_H, draw: (ctx) => drawWeapon(ctx, look), polish: polishFor(look) };
    case 'helmet':
      return { key, w: HELM_TEX_W, h: HELM_TEX_H, draw: (ctx) => drawHelm(ctx, look), polish: polishFor(look) };
    case 'armor':
      return { key, w: ARMOR_TEX_W, h: ARMOR_TEX_H, draw: (ctx) => drawArmor(ctx, look), polish: polishFor(look) };
    case 'aura':
      return { key, w: AURA_TEX_W, h: AURA_TEX_H, draw: (ctx) => drawAura(ctx, look) };
  }
}

function polishFor(look: GearLook): TextureDef['polish'] {
  if (!look.glow) return { color: rgba(look.secondary, 0.45), blur: 10 };
  return { color: rgba(look.glow, 0.7), blur: 14 };
}

export function drawWeapon(ctx: Ctx, look: GearLook): void {
  const cx = WEAPON_TEX_W / 2;
  const gripY = WEAPON_TEX_H * WEAPON_GRIP_Y;
  const guardY = gripY - 26;
  if (look.glow) glow(ctx, cx, guardY - 120, 140, look.glow, 0.4);

  if (look.id === 'war-glaive') {
    drawGlaive(ctx, look, cx, gripY, guardY);
    return;
  }
  if (look.id === 'moon-saber') {
    drawSaber(ctx, look, cx, gripY, guardY);
    return;
  }
  if (look.id === 'shardedge') {
    drawShard(ctx, look, cx, gripY, guardY);
    return;
  }
  if (look.id === 'star-edge') {
    drawThinEdge(ctx, look, cx, gripY, guardY);
    return;
  }
  drawBroadBlade(ctx, look, cx, gripY, guardY, look.id === 'ember-brand' || look.id === 'dawn-blade');
}

function drawBroadBlade(ctx: Ctx, look: GearLook, cx: number, gripY: number, guardY: number, ornate: boolean): void {
  const tipY = guardY - (ornate ? 280 : 250);
  const w = ornate ? 38 : 30;
  cel(
    ctx,
    () => {
      ctx.moveTo(cx - w / 2, guardY);
      ctx.lineTo(cx - w / 2 + 2, tipY + w * 1.5);
      ctx.lineTo(cx, tipY);
      ctx.lineTo(cx + w / 2 - 2, tipY + w * 1.5);
      ctx.lineTo(cx + w / 2, guardY);
      ctx.closePath();
    },
    look.primary,
    { off: 6, lw: 4 },
  );
  ctx.beginPath();
  ctx.moveTo(cx, guardY - 4);
  ctx.lineTo(cx, tipY + 12);
  ctx.strokeStyle = look.secondary;
  ctx.lineWidth = 4;
  ctx.stroke();
  if (look.glow) {
    for (let i = 0; i < 3; i++) {
      const y = guardY - 48 - i * 50;
      glowStroke(
        ctx,
        () => {
          ctx.moveTo(cx - 7, y);
          ctx.lineTo(cx + 7, y - 12);
          ctx.lineTo(cx - 7, y - 24);
        },
        look.glow,
        3,
      );
    }
  }
  drawGuardAndGrip(ctx, look, cx, gripY, guardY, ornate ? 48 : 40);
}

function drawGlaive(ctx: Ctx, look: GearLook, cx: number, gripY: number, guardY: number): void {
  const tipY = guardY - 300;
  cel(ctx, () => ctx.rect(cx - 5, tipY + 40, 10, gripY - tipY - 20), look.cloth ?? look.metal, { off: 3, lw: 3 });
  cel(
    ctx,
    () => {
      ctx.moveTo(cx - 6, tipY + 70);
      ctx.lineTo(cx - 28, tipY + 30);
      ctx.lineTo(cx, tipY);
      ctx.lineTo(cx + 18, tipY + 40);
      ctx.lineTo(cx + 6, tipY + 70);
      ctx.closePath();
    },
    look.primary,
    { off: 6, lw: 4 },
  );
  ctx.beginPath();
  ctx.moveTo(cx - 10, tipY + 50);
  ctx.lineTo(cx, tipY + 8);
  ctx.strokeStyle = look.secondary;
  ctx.lineWidth = 3;
  ctx.stroke();
  drawGuardAndGrip(ctx, look, cx, gripY, guardY, 28);
}

function drawSaber(ctx: Ctx, look: GearLook, cx: number, gripY: number, guardY: number): void {
  const tipY = guardY - 260;
  cel(
    ctx,
    () => {
      ctx.moveTo(cx - 8, guardY);
      ctx.quadraticCurveTo(cx - 34, (guardY + tipY) / 2, cx - 4, tipY + 20);
      ctx.lineTo(cx + 6, tipY);
      ctx.quadraticCurveTo(cx + 22, (guardY + tipY) / 2, cx + 14, guardY);
      ctx.closePath();
    },
    look.primary,
    { off: 6, lw: 4 },
  );
  ctx.beginPath();
  ctx.moveTo(cx + 2, guardY - 8);
  ctx.quadraticCurveTo(cx - 8, (guardY + tipY) / 2, cx + 2, tipY + 16);
  ctx.strokeStyle = look.secondary;
  ctx.lineWidth = 3;
  ctx.stroke();
  drawGuardAndGrip(ctx, look, cx, gripY, guardY, 36);
}

function drawShard(ctx: Ctx, look: GearLook, cx: number, gripY: number, guardY: number): void {
  const tipY = guardY - 255;
  const pts = [
    [cx - 18, guardY],
    [cx - 26, guardY - 80],
    [cx - 10, guardY - 140],
    [cx - 22, tipY + 40],
    [cx, tipY],
    [cx + 16, tipY + 50],
    [cx + 8, guardY - 120],
    [cx + 20, guardY - 60],
    [cx + 12, guardY],
  ];
  cel(
    ctx,
    () => {
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (const [x, y] of pts.slice(1)) ctx.lineTo(x, y);
      ctx.closePath();
    },
    look.primary,
    { off: 7, lw: 4 },
  );
  if (look.glow) glow(ctx, cx, guardY - 120, 70, look.glow, 0.55);
  drawGuardAndGrip(ctx, look, cx, gripY, guardY, 34);
}

function drawThinEdge(ctx: Ctx, look: GearLook, cx: number, gripY: number, guardY: number): void {
  const tipY = guardY - 270;
  cel(
    ctx,
    () => {
      ctx.moveTo(cx - 8, guardY);
      ctx.lineTo(cx - 4, tipY + 16);
      ctx.lineTo(cx, tipY);
      ctx.lineTo(cx + 4, tipY + 16);
      ctx.lineTo(cx + 8, guardY);
      ctx.closePath();
    },
    look.primary,
    { off: 4, lw: 3 },
  );
  for (let i = 0; i < 5; i++) {
    const y = guardY - 40 - i * 42;
    glow(ctx, cx + ((i % 2) * 2 - 1) * 10, y, 8, look.glow ?? look.secondary, 0.7);
  }
  drawGuardAndGrip(ctx, look, cx, gripY, guardY, 30);
}

function drawGuardAndGrip(ctx: Ctx, look: GearLook, cx: number, gripY: number, guardY: number, span: number): void {
  cel(
    ctx,
    () => {
      ctx.moveTo(cx - span, guardY - 4);
      ctx.quadraticCurveTo(cx, guardY - 16, cx + span, guardY - 4);
      ctx.lineTo(cx + span - 4, guardY + 10);
      ctx.quadraticCurveTo(cx, guardY + 2, cx - span + 4, guardY + 10);
      ctx.closePath();
    },
    look.metal,
    { off: 5, lw: 4 },
  );
  cel(ctx, () => ctx.rect(cx - 8, guardY + 6, 16, 44), look.cloth ?? shade(look.metal, -0.35), { off: 3, lw: 3 });
  cel(ctx, () => ctx.arc(cx, guardY + 56, 10, 0, Math.PI * 2), look.secondary, { off: 3, lw: 3 });
  void gripY;
}

export function drawHelm(ctx: Ctx, look: GearLook): void {
  const cx = HELM_TEX_W / 2;
  if (look.glow) glow(ctx, cx, 78, 70, look.glow, 0.45);

  if (look.id === 'moon-circlet') {
    cel(
      ctx,
      () => {
        ctx.ellipse(cx, 108, 62, 18, 0, 0, Math.PI * 2);
      },
      look.primary,
      { off: 6, lw: 4 },
    );
    glowStroke(ctx, () => ctx.arc(cx, 96, 40, Math.PI * 1.15, Math.PI * 1.85), look.glow ?? look.secondary, 5);
    cel(ctx, () => ctx.arc(cx, 70, 14, 0, Math.PI * 2), look.secondary, { off: 4, lw: 3 });
    return;
  }

  if (look.id === 'ember-crown' || look.id === 'thronebreaker-crown') {
    for (let i = -1; i <= 1; i++) {
      const x = cx + i * 28;
      cel(
        ctx,
        () => {
          ctx.moveTo(x - 10, 110);
          ctx.lineTo(x - 4, 48 - Math.abs(i) * 8);
          ctx.lineTo(x + 4, 48 - Math.abs(i) * 8);
          ctx.lineTo(x + 10, 110);
          ctx.closePath();
        },
        i === 0 ? look.secondary : look.primary,
        { off: 5, lw: 3 },
      );
      if (look.glow) glow(ctx, x, 52, 18, look.glow, 0.65);
    }
    cel(ctx, () => ctx.rect(cx - 48, 108, 96, 22), look.metal, { off: 5, lw: 4 });
    return;
  }

  const dome = () => {
    ctx.moveTo(40, 100);
    ctx.bezierCurveTo(36, 40, 80, 22, 112, 30);
    ctx.bezierCurveTo(150, 40, 160, 80, 156, 116);
    ctx.lineTo(150, 150);
    ctx.quadraticCurveTo(120, 166, 70, 160);
    ctx.quadraticCurveTo(44, 150, 40, 100);
    ctx.closePath();
  };
  cel(ctx, dome, look.primary, { off: 14 });
  ctx.beginPath();
  ctx.moveTo(56, 52);
  ctx.bezierCurveTo(80, 26, 120, 24, 146, 50);
  ctx.strokeStyle = look.secondary;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.stroke();
  cel(
    ctx,
    () => {
      ctx.moveTo(96, 80);
      ctx.lineTo(158, 84);
      ctx.lineTo(154, 140);
      ctx.quadraticCurveTo(128, 156, 100, 146);
      ctx.closePath();
    },
    shade(look.primary, -0.12),
    { off: 8, lw: 4 },
  );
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
  if (look.glow) {
    glow(ctx, 138, 102, 30, look.glow, 0.7);
    ctx.fillStyle = look.glow;
    ctx.fillRect(126, 99, 30, 5);
  }
}

export function drawArmor(ctx: Ctx, look: GearLook): void {
  const cloth = look.cloth ?? shade(look.primary, -0.35);
  cel(
    ctx,
    () => {
      ctx.moveTo(48, 140);
      ctx.lineTo(152, 140);
      ctx.lineTo(170, 200);
      ctx.quadraticCurveTo(100, 212, 30, 200);
      ctx.closePath();
    },
    cloth,
    { off: 8 },
  );
  if (look.id === 'moon-mantle') {
    cel(
      ctx,
      () => {
        ctx.moveTo(24, 40);
        ctx.quadraticCurveTo(100, 8, 176, 40);
        ctx.quadraticCurveTo(188, 120, 160, 180);
        ctx.lineTo(40, 180);
        ctx.quadraticCurveTo(12, 120, 24, 40);
        ctx.closePath();
      },
      look.primary,
      { off: 12 },
    );
    if (look.glow) {
      glow(ctx, 100, 90, 50, look.glow, 0.35);
      for (const x of [60, 100, 140]) glowStroke(ctx, () => ctx.arc(x, 70, 10, 0, Math.PI * 2), look.glow, 2);
    }
    return;
  }
  if (look.id === 'watch-mail') {
    for (let row = 0; row < 6; row++) {
      for (let col = 0; col < 5; col++) {
        const x = 48 + col * 22 + (row % 2) * 11;
        const y = 40 + row * 16;
        ctx.beginPath();
        ctx.arc(x, y, 7, 0, Math.PI * 2);
        ctx.strokeStyle = look.secondary;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
  }
  const chest = () => {
    ctx.moveTo(30, 34);
    ctx.quadraticCurveTo(100, 10, 170, 34);
    ctx.quadraticCurveTo(178, 90, 150, 138);
    ctx.lineTo(50, 138);
    ctx.quadraticCurveTo(22, 90, 30, 34);
    ctx.closePath();
  };
  cel(ctx, chest, look.primary, { off: 14 });
  ctx.save();
  ctx.beginPath();
  chest();
  ctx.clip();
  ctx.strokeStyle = look.secondary;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(30, 34);
  ctx.quadraticCurveTo(100, 10, 170, 34);
  ctx.stroke();
  ctx.strokeStyle = rgba(shade(look.primary, -0.4), 0.8);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(100, 30);
  ctx.lineTo(100, 136);
  ctx.stroke();
  ctx.restore();
  cel(ctx, () => ctx.rect(44, 128, 112, 20), shade(cloth, 0.1), { off: 4, lw: 4 });
  cel(ctx, () => ctx.rect(88, 125, 26, 26), look.metal, { off: 4, lw: 4 });
  if (look.glow) {
    glow(ctx, 100, 74, 36, look.glow, 0.55);
    glowStroke(
      ctx,
      () => {
        ctx.moveTo(100, 54);
        ctx.lineTo(116, 74);
        ctx.lineTo(100, 96);
        ctx.lineTo(84, 74);
        ctx.closePath();
      },
      look.glow,
      4,
    );
  }
}

export function drawAura(ctx: Ctx, look: GearLook): void {
  const cx = AURA_TEX_W / 2;
  const cy = AURA_TEX_H / 2;
  const color = look.glow ?? look.primary;
  glow(ctx, cx, cy, 166, color, 0.5);
  glowStroke(ctx, () => ctx.arc(cx, cy, 128, 0, Math.PI * 2), color, 4);
  glowStroke(ctx, () => ctx.arc(cx, cy, 104, 0.2, Math.PI * 2 - 0.2), look.secondary, 2.5);
  const tips = look.id === 'star-halo' ? 12 : look.id === 'heart-of-eternity' ? 6 : 8;
  for (let i = 0; i < tips; i++) {
    const a = (i / tips) * Math.PI * 2;
    const x = cx + Math.cos(a) * 128;
    const y = cy + Math.sin(a) * 128;
    if (look.id === 'heart-of-eternity') {
      glow(ctx, x, y, 14, color, 0.8);
    } else {
      glowStroke(
        ctx,
        () => {
          ctx.moveTo(x, y - 12);
          ctx.lineTo(x + 7, y);
          ctx.lineTo(x, y + 12);
          ctx.lineTo(x - 7, y);
          ctx.closePath();
        },
        color,
        3,
      );
    }
  }
  if (look.id === 'heart-of-eternity') {
    cel(
      ctx,
      () => {
        ctx.moveTo(cx, cy + 28);
        ctx.bezierCurveTo(cx + 48, cy - 10, cx + 28, cy - 48, cx, cy - 18);
        ctx.bezierCurveTo(cx - 28, cy - 48, cx - 48, cy - 10, cx, cy + 28);
        ctx.closePath();
      },
      look.primary,
      { off: 8, lw: 4 },
    );
  }
}

function drawTrailIcon(ctx: Ctx, look: GearLook): void {
  glow(ctx, 64, 64, 50, look.glow ?? look.primary, 0.55);
  ctx.beginPath();
  ctx.moveTo(24, 96);
  ctx.quadraticCurveTo(64, 20, 104, 96);
  ctx.strokeStyle = look.secondary;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(32, 88);
  ctx.quadraticCurveTo(64, 36, 96, 88);
  ctx.strokeStyle = look.primary;
  ctx.lineWidth = 4;
  ctx.stroke();
}
