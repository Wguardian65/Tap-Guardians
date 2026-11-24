import type { RigBlueprint, TextureDef } from '../../rig/types';
import { angryEye, cel, crystal, flame, glow, glowStroke, horn, limbPath, OUTLINE, rgba, shade, type Ctx } from '../paint';
import { antlers, auraTexture, barnacles, crownShape, FIRE, glowCracks, ICE, mossPatches, type BuildCtx } from './features';

export function knightBlueprint(b: BuildCtx): RigBlueprint {
  const { P } = b;
  const armor = P.primary;
  const trim = b.def.isBoss ? '#e6b85c' : shade(P.secondary, 0.1);
  const demonic = b.has('horns') && b.has('wings');

  const details = (ctx: Ctx, region: { x: number; y: number; w: number; h: number }) => {
    if (b.has('barnacles')) barnacles(ctx, b, region, 6);
    if (b.has('moss')) mossPatches(ctx, b, region, 2);
    if (b.has('void') || b.has('flames')) glowCracks(ctx, b, region, 4);
  };

  const cape: TextureDef = {
    key: b.key('cape'), w: 280, h: 400,
    draw: (ctx) => {
      cel(ctx, () => {
        ctx.moveTo(80, 10);
        ctx.lineTo(200, 10);
        ctx.bezierCurveTo(240, 140, 270, 280, 270, 380);
        ctx.lineTo(220, 350);
        ctx.lineTo(190, 396);
        ctx.lineTo(150, 352);
        ctx.lineTo(110, 398);
        ctx.lineTo(70, 350);
        ctx.lineTo(16, 384);
        ctx.bezierCurveTo(20, 280, 40, 140, 80, 10);
        ctx.closePath();
      }, P.secondary, { off: 18 });
    },
  };

  const wing: TextureDef = {
    key: b.key('wing'), w: 340, h: 320,
    draw: (ctx) => {
      const membrane = b.has('flames') ? shade(FIRE, -0.45) : shade(P.secondary, -0.1);
      cel(ctx, () => {
        ctx.moveTo(30, 280);
        ctx.lineTo(90, 70);
        ctx.lineTo(320, 20);
        ctx.lineTo(300, 120);
        ctx.lineTo(250, 110);
        ctx.lineTo(260, 200);
        ctx.lineTo(200, 180);
        ctx.lineTo(190, 260);
        ctx.lineTo(130, 220);
        ctx.closePath();
      }, membrane, { off: 14 });
      ctx.lineCap = 'round';
      for (const [w, c] of [[9, OUTLINE], [4, shade(armor, 0.1)]] as const) {
        ctx.strokeStyle = c;
        ctx.lineWidth = w;
        for (const [x, y] of [[320, 20], [250, 110], [200, 180], [130, 220]] as const) {
          ctx.beginPath();
          ctx.moveTo(40, 270);
          ctx.lineTo(x, y);
          ctx.stroke();
        }
      }
      if (b.has('void')) glowStroke(ctx, () => { ctx.moveTo(100, 200); ctx.lineTo(220, 120); }, P.accent, 3);
    },
  };

  const leg = (name: string, dark: boolean): TextureDef => ({
    key: b.key(name), w: 100, h: 270,
    draw: (ctx) => {
      const base = dark ? shade(armor, -0.32) : armor;
      cel(ctx, () => limbPath(ctx, 50, 20, 50, 130, 58, 46), shade(base, -0.15), { off: 8 });
      cel(ctx, () => limbPath(ctx, 50, 134, 48, 216, 48, 40), base, { off: 8 });
      cel(ctx, () => ctx.ellipse(50, 134, 28, 22, 0, 0, Math.PI * 2), dark ? shade(trim, -0.3) : trim, { off: 6, lw: 4 });
      cel(ctx, () => {
        ctx.moveTo(22, 220);
        ctx.lineTo(76, 220);
        ctx.lineTo(70, 262);
        ctx.lineTo(4, 262);
        ctx.quadraticCurveTo(4, 236, 22, 220);
        ctx.closePath();
      }, shade(base, -0.1), { off: 6 });
    },
  });

  const torso: TextureDef = {
    key: b.key('torso'), w: 280, h: 320,
    draw: (ctx) => {
      // Skirt / tassets
      cel(ctx, () => {
        ctx.moveTo(60, 200);
        ctx.lineTo(220, 200);
        ctx.lineTo(250, 312);
        ctx.lineTo(200, 296);
        ctx.lineTo(140, 316);
        ctx.lineTo(80, 296);
        ctx.lineTo(30, 312);
        ctx.closePath();
      }, b.has('cape') ? shade(P.secondary, -0.15) : shade(armor, -0.2), { off: 12 });
      const chest = () => {
        ctx.moveTo(30, 60);
        ctx.quadraticCurveTo(140, 20, 250, 60);
        ctx.quadraticCurveTo(262, 150, 214, 214);
        ctx.lineTo(66, 214);
        ctx.quadraticCurveTo(18, 150, 30, 60);
        ctx.closePath();
      };
      cel(ctx, chest, armor, { off: 18 });
      ctx.save();
      ctx.beginPath();
      chest();
      ctx.clip();
      ctx.strokeStyle = trim;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(30, 60);
      ctx.quadraticCurveTo(140, 20, 250, 60);
      ctx.stroke();
      ctx.strokeStyle = rgba(P.dark, 0.7);
      ctx.lineWidth = 4;
      for (const y of [110, 150, 190]) {
        ctx.beginPath();
        ctx.moveTo(50, y);
        ctx.quadraticCurveTo(140, y + 18, 230, y);
        ctx.stroke();
      }
      ctx.restore();
      glow(ctx, 140, 110, 50, P.accent, 0.6);
      glowStroke(ctx, () => {
        ctx.moveTo(140, 84);
        ctx.lineTo(160, 112);
        ctx.lineTo(140, 140);
        ctx.lineTo(120, 112);
        ctx.closePath();
      }, P.accent, 4);
      details(ctx, { x: 50, y: 80, w: 180, h: 120 });
      // Pauldrons
      for (const [x, dir] of [[40, -1], [240, 1]] as const) {
        cel(ctx, () => {
          ctx.moveTo(x - 46, 80);
          ctx.bezierCurveTo(x - 50, 20, x + 50, 14, x + 48, 72);
          ctx.quadraticCurveTo(x, 100, x - 46, 80);
          ctx.closePath();
        }, shade(armor, 0.08), { off: 10 });
        if (b.has('icicles')) crystal(ctx, x + dir * 10, 36, 70, 22, dir * 0.6, ICE, false);
        else if (demonic) horn(ctx, x + dir * 8, 36, 50, 20, dir * 0.7, dir * 14, '#d8ccb0');
        else if (b.has('flames')) flame(ctx, x, 40, 60, 40, FIRE);
      }
    },
  };

  const head: TextureDef = {
    key: b.key('head'), w: 220, h: 240,
    draw: (ctx) => {
      if (b.has('horns')) {
        horn(ctx, 54, 110, 110, 34, -0.8, -40, demonic ? '#2a1a1a' : '#d8ccb0');
        horn(ctx, 166, 110, 110, 34, 0.8, 40, demonic ? '#2a1a1a' : '#d8ccb0');
      }
      const hollow = b.has('antlers') || b.has('staff');
      if (hollow) {
        // Hood with a void for a face
        cel(ctx, () => {
          ctx.moveTo(110, 40);
          ctx.bezierCurveTo(40, 60, 30, 170, 50, 220);
          ctx.lineTo(170, 220);
          ctx.bezierCurveTo(190, 170, 180, 60, 110, 40);
          ctx.closePath();
        }, P.secondary, { off: 14 });
        ctx.fillStyle = '#05030a';
        ctx.beginPath();
        ctx.ellipse(110, 150, 50, 58, 0, 0, Math.PI * 2);
        ctx.fill();
        glow(ctx, 110, 150, 60, P.accent, 0.3);
        angryEye(ctx, 88, 146, 28, 13, P.eye, 0.35);
        angryEye(ctx, 132, 146, 28, 13, P.eye, -0.35);
      } else {
        const helm = () => {
          ctx.moveTo(110, 50);
          ctx.bezierCurveTo(50, 54, 40, 120, 46, 170);
          ctx.lineTo(60, 222);
          ctx.quadraticCurveTo(110, 236, 160, 222);
          ctx.lineTo(174, 170);
          ctx.bezierCurveTo(180, 120, 170, 54, 110, 50);
          ctx.closePath();
        };
        cel(ctx, helm, shade(armor, 0.05), { off: 14 });
        ctx.fillStyle = '#05030a';
        ctx.beginPath();
        ctx.moveTo(58, 132);
        ctx.lineTo(162, 132);
        ctx.lineTo(150, 152);
        ctx.lineTo(70, 152);
        ctx.closePath();
        ctx.fill();
        angryEye(ctx, 88, 142, 26, 10, P.eye, 0.25);
        angryEye(ctx, 132, 142, 26, 10, P.eye, -0.25);
        ctx.strokeStyle = trim;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(110, 54);
        ctx.lineTo(110, 128);
        ctx.stroke();
        if (b.has('barnacles')) barnacles(ctx, b, { x: 60, y: 170, w: 100, h: 40 }, 3);
        if (b.has('icicles')) {
          crystal(ctx, 80, 60, 50, 16, -0.4, ICE, false);
          crystal(ctx, 140, 60, 50, 16, 0.4, ICE, false);
        }
      }
      if (b.has('crown')) crownShape(ctx, 110, 62, 120, 66, '#e6b85c', P.accent);
    },
  };

  const antlerTex: TextureDef = {
    key: b.key('antlers'), w: 420, h: 280,
    draw: (ctx) => antlers(ctx, 210, 270, 230, shade(P.secondary, 0.25), P.accent),
  };

  const arm = (name: string, dark: boolean): TextureDef => ({
    key: b.key(name), w: 90, h: 220,
    draw: (ctx) => {
      const base = dark ? shade(armor, -0.32) : armor;
      cel(ctx, () => limbPath(ctx, 45, 24, 45, 120, 44, 38), shade(base, -0.12), { off: 7 });
      cel(ctx, () => limbPath(ctx, 45, 120, 45, 176, 40, 46), base, { off: 7 });
      cel(ctx, () => ctx.ellipse(45, 192, 26, 22, 0, 0, Math.PI * 2), shade(base, -0.05), { off: 6, lw: 4 });
    },
  });

  const weaponKind = b.has('trident') ? 'trident' : b.has('staff') ? 'staff' : b.has('axe') ? 'axe' : 'sword';
  const weapon: TextureDef = {
    key: b.key('weapon'), w: 160, h: 500,
    draw: (ctx) => drawWeapon(ctx, weaponKind, b),
  };

  const shield: TextureDef = {
    key: b.key('shield'), w: 200, h: 260,
    draw: (ctx) => {
      const shape = () => {
        ctx.moveTo(20, 30);
        ctx.quadraticCurveTo(100, 0, 180, 30);
        ctx.quadraticCurveTo(186, 170, 100, 250);
        ctx.quadraticCurveTo(14, 170, 20, 30);
        ctx.closePath();
      };
      cel(ctx, shape, shade(armor, 0.1), { off: 16 });
      ctx.strokeStyle = trim;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(100, 30);
      ctx.lineTo(100, 220);
      ctx.moveTo(40, 100);
      ctx.lineTo(160, 100);
      ctx.stroke();
      glow(ctx, 100, 100, 40, P.accent, 0.6);
      if (b.has('icicles')) crystal(ctx, 100, 60, 50, 18, 0, ICE, false);
    },
  };

  const textures: TextureDef[] = [leg('legNear', false), leg('legFar', true), torso, head, arm('armNear', false), arm('armFar', true), weapon];
  const parts: RigBlueprint['parts'] = [];
  if (b.def.isBoss) {
    textures.push(auraTexture(b, 360, 420));
    parts.push({ name: 'aura', tex: b.key('aura'), x: 0, y: -240, blend: 'add', noFlash: true, scale: 2, alpha: 0.7, idle: { alpha: 0.25, alphaSpeed: 1.5 } });
  }
  if (b.has('wings')) {
    textures.push(wing);
    parts.push({ name: 'wingFar', tex: b.key('wing'), x: 30, y: -300, ox: 0.1, oy: 0.85, rotation: -0.1, idle: { rot: 0.16, rotSpeed: 2.2, phase: 0.5 } });
    parts.push({ name: 'wingNear', tex: b.key('wing'), x: -30, y: -300, ox: 0.1, oy: 0.85, rotation: 0.1, flipX: true, idle: { rot: -0.16, rotSpeed: 2.2, phase: 0.5 } });
  }
  if (b.has('cape')) {
    textures.push(cape);
    parts.push({ name: 'cape', tex: b.key('cape'), x: 12, y: -306, ox: 0.5, oy: 0.03, idle: { rot: 0.04, rotSpeed: 1.4, sx: 0.04, scaleSpeed: 1.4 } });
  }
  parts.push(
    { name: 'armFar', tex: b.key('armFar'), x: 56, y: -268, ox: 0.5, oy: 0.1, rotation: -0.25, idle: { rot: 0.05, rotSpeed: 1.6, phase: 1 } },
    { name: 'legFar', tex: b.key('legFar'), x: 30, y: -134, ox: 0.5, oy: 0.06, rotation: -0.06 },
    { name: 'legNear', tex: b.key('legNear'), x: -28, y: -132, ox: 0.5, oy: 0.06, rotation: 0.08 },
    { name: 'torso', tex: b.key('torso'), x: 0, y: -210, ox: 0.5, oy: 0.5, idle: { sy: 0.022, sx: 0.01, scaleSpeed: 2 } },
    { name: 'head', tex: b.key('head'), x: -4, y: -282, ox: 0.5, oy: 0.86, idle: { y: 2.5, moveSpeed: 2, rot: 0.035, rotSpeed: 1.1 } },
  );
  if (b.has('antlers')) {
    textures.push(antlerTex);
    parts.push({ name: 'antlers', tex: b.key('antlers'), parent: 'head', behind: true, x: 0, y: -78, ox: 0.5, oy: 0.95, idle: { rot: 0.02, rotSpeed: 1.1 } });
  }
  if (b.has('shield')) {
    textures.push(shield);
    parts.push({ name: 'shield', tex: b.key('shield'), x: -46, y: -206, ox: 0.5, oy: 0.4, idle: { rot: 0.03, rotSpeed: 1.6, phase: 0.6 } });
  }
  parts.push(
    { name: 'armNear', tex: b.key('armNear'), x: -66, y: -268, ox: 0.5, oy: 0.1, rotation: 0.35, idle: { rot: 0.06, rotSpeed: 1.6 } },
    { name: 'weapon', tex: b.key('weapon'), parent: 'armNear', x: 0, y: 96, ox: 0.5, oy: 0.72, rotation: -0.55 },
  );
  return {
    textures,
    parts,
    height: b.has('antlers') ? 500 : 420,
    width: 340,
    hover: 0,
    center: { x: 0, y: -220 },
    radius: { x: 80, y: 130 },
  };
}

function drawWeapon(ctx: Ctx, kind: 'sword' | 'axe' | 'trident' | 'staff', b: BuildCtx): void {
  const { P } = b;
  const cx = 80;
  const metal = b.has('icicles') ? ICE : b.has('void') ? shade(P.dark, 0.3) : '#a8aec0';
  // Shaft (grip at 72% of height)
  const shaftTop = kind === 'sword' ? 300 : 70;
  const shaftColor = kind === 'sword' ? '#3a2a20' : kind === 'staff' ? '#4a3424' : '#3a3040';
  cel(ctx, () => ctx.rect(cx - 9, shaftTop, 18, 480 - shaftTop), shaftColor, { off: 4, lw: 4 });
  if (kind === 'sword') {
    cel(ctx, () => {
      ctx.moveTo(cx - 20, 300);
      ctx.lineTo(cx - 16, 50);
      ctx.lineTo(cx, 10);
      ctx.lineTo(cx + 16, 50);
      ctx.lineTo(cx + 20, 300);
      ctx.closePath();
    }, metal, { off: 6, lw: 4 });
    cel(ctx, () => ctx.rect(cx - 50, 296, 100, 18), shade(P.secondary, 0.1), { off: 4, lw: 4 });
    glowStroke(ctx, () => { ctx.moveTo(cx, 280); ctx.lineTo(cx, 60); }, P.accent, 3);
  } else if (kind === 'axe') {
    cel(ctx, () => {
      ctx.moveTo(cx + 6, 80);
      ctx.bezierCurveTo(cx + 90, 40, cx + 80, 200, cx + 6, 190);
      ctx.closePath();
    }, metal, { off: 8, lw: 4 });
    cel(ctx, () => {
      ctx.moveTo(cx - 6, 90);
      ctx.bezierCurveTo(cx - 60, 80, cx - 60, 170, cx - 6, 170);
      ctx.closePath();
    }, metal, { off: 6, lw: 4 });
    if (b.has('flames')) flame(ctx, cx + 50, 110, 70, 40, FIRE, 0.5);
    glowStroke(ctx, () => { ctx.moveTo(cx + 60, 70); ctx.quadraticCurveTo(cx + 80, 130, cx + 50, 186); }, P.accent, 3);
  } else if (kind === 'trident') {
    for (const dx of [-36, 0, 36]) {
      cel(ctx, () => {
        ctx.moveTo(cx + dx - 6, 110);
        ctx.lineTo(cx + dx, dx === 0 ? 10 : 30);
        ctx.lineTo(cx + dx + 6, 110);
        ctx.closePath();
      }, metal, { off: 3, lw: 3 });
    }
    cel(ctx, () => {
      ctx.moveTo(cx - 44, 100);
      ctx.quadraticCurveTo(cx, 140, cx + 44, 100);
      ctx.lineTo(cx + 40, 120);
      ctx.quadraticCurveTo(cx, 160, cx - 40, 120);
      ctx.closePath();
    }, metal, { off: 4, lw: 4 });
    glow(ctx, cx, 120, 30, P.accent, 0.6);
  } else {
    // Gnarled staff with a glowing orb
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(cx - 30, 30);
    ctx.quadraticCurveTo(cx - 10, 80, cx, 80);
    ctx.moveTo(cx + 34, 26);
    ctx.quadraticCurveTo(cx + 12, 80, cx, 80);
    ctx.stroke();
    ctx.strokeStyle = '#5a4030';
    ctx.lineWidth = 5;
    ctx.stroke();
    glow(ctx, cx, 50, 60, P.accent, 0.9);
    ctx.fillStyle = shade(P.accent, 0.5);
    ctx.beginPath();
    ctx.arc(cx, 50, 18, 0, Math.PI * 2);
    ctx.fill();
  }
}
