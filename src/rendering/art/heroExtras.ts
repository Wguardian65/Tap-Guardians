import type { PartSpec, TextureDef } from '../rig/types';
import type { HeroLook } from './heroArt';
import { OUTLINE, cel, crystal, flame, glow, glowStroke, rgba, shade, type Ctx } from './paint';

/**
 * Signature extras that give each hero a silhouette and a glow of their own: wings, tails, scarves,
 * banners, auras and orbiting motes. All are drawn procedurally and ride on the shared hero skeleton.
 */

export type ExtraKind =
  | 'aura'
  | 'sunburst'
  | 'wings'
  | 'tail'
  | 'scarf'
  | 'quiver'
  | 'moon'
  | 'rift'
  | 'chainRing'
  | 'storm'
  | 'banner'
  | 'orbiters';

export type WingStyle = 'fire' | 'crystal' | 'ghost' | 'leaf' | 'fin' | 'void';
export type OrbiterStyle = 'bubble' | 'leaf' | 'spark' | 'shard' | 'soul' | 'ember';

export interface ExtraSpec {
  kind: ExtraKind;
  style?: WingStyle | OrbiterStyle;
  color?: string;
}

export interface ExtraParts {
  textures: TextureDef[];
  /** Drawn behind the hero's body. */
  back: PartSpec[];
  /** Drawn in front of the hero. */
  front: PartSpec[];
}

const xkey = (look: HeroLook, name: string) => `hero-${look.id}-x-${name}`;

function tex(look: HeroLook, name: string, w: number, h: number, draw: (ctx: Ctx) => void): TextureDef {
  return { key: xkey(look, name), w, h, draw };
}

function feather(ctx: Ctx, angle: number, len: number, width: number, color: string): void {
  ctx.save();
  ctx.rotate(angle);
  const path = () => {
    ctx.moveTo(-width * 0.5, 0);
    ctx.quadraticCurveTo(-width * 0.85, -len * 0.55, 0, -len);
    ctx.quadraticCurveTo(width * 0.85, -len * 0.55, width * 0.5, 0);
    ctx.closePath();
  };
  const g = ctx.createLinearGradient(0, 0, 0, -len);
  g.addColorStop(0, rgba(color, 0.95));
  g.addColorStop(1, rgba(shade(color, 0.4), 0.25));
  ctx.beginPath();
  path();
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = rgba(shade(color, 0.5), 0.9);
  ctx.stroke();
  ctx.restore();
}

function wingTex(look: HeroLook, style: WingStyle, color: string): TextureDef {
  const bx = 250;
  const by = 275;
  return tex(look, `wing-${style}`, 280, 320, (ctx) => {
    const angles = [-1.5, -1.17, -0.84, -0.5, -0.18, 0.12];
    const lens = [120, 160, 195, 215, 200, 150];
    ctx.save();
    ctx.translate(bx, by);
    angles.forEach((a, i) => {
      ctx.save();
      switch (style) {
        case 'fire':
          flame(ctx, 0, 0, lens[i] * 1.1, 62, i % 2 ? '#ff7a1c' : color, a);
          break;
        case 'crystal':
          crystal(ctx, 0, 0, lens[i], 38, a, i % 2 ? color : shade(color, -0.12));
          break;
        case 'leaf':
          feather(ctx, a, lens[i], 52, i % 2 ? color : shade(color, -0.15));
          break;
        case 'fin':
          feather(ctx, a, lens[i] * 0.95, 60, i % 2 ? color : shade(color, 0.12));
          break;
        case 'ghost':
        case 'void':
          feather(ctx, a, lens[i], 46, i % 2 ? color : shade(color, -0.2));
          glow(ctx, Math.sin(a) * lens[i] * 0.8, -Math.cos(a) * lens[i] * 0.8, 34, color, 0.35);
          break;
      }
      ctx.restore();
    });
    ctx.restore();
    cel(ctx, () => ctx.ellipse(bx, by, 22, 18, 0, 0, Math.PI * 2), shade(color, -0.3), { off: 4, lw: 3 });
  });
}

function orbiterTex(look: HeroLook, style: OrbiterStyle, color: string): TextureDef {
  return tex(look, `orbiter-${style}`, 64, 64, (ctx) => {
    switch (style) {
      case 'bubble':
        ctx.beginPath();
        ctx.arc(32, 32, 20, 0, Math.PI * 2);
        ctx.fillStyle = rgba(color, 0.28);
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = rgba('#ffffff', 0.85);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(25, 25, 5, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        break;
      case 'leaf':
        ctx.translate(10, 32);
        cel(ctx, () => {
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(20, -24, 44, 0);
          ctx.quadraticCurveTo(20, 24, 0, 0);
        }, color, { off: 4, lw: 3 });
        break;
      case 'spark':
        glow(ctx, 32, 32, 30, color, 0.9);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(32, 8);
        ctx.lineTo(37, 27);
        ctx.lineTo(56, 32);
        ctx.lineTo(37, 37);
        ctx.lineTo(32, 56);
        ctx.lineTo(27, 37);
        ctx.lineTo(8, 32);
        ctx.lineTo(27, 27);
        ctx.closePath();
        ctx.fill();
        break;
      case 'shard':
        crystal(ctx, 32, 52, 44, 20, 0.3, color);
        break;
      case 'soul':
        glow(ctx, 32, 32, 28, color, 0.8);
        ctx.fillStyle = rgba('#ffffff', 0.9);
        ctx.beginPath();
        ctx.moveTo(32, 12);
        ctx.quadraticCurveTo(48, 20, 44, 40);
        ctx.quadraticCurveTo(40, 54, 32, 46);
        ctx.quadraticCurveTo(24, 54, 20, 40);
        ctx.quadraticCurveTo(16, 20, 32, 12);
        ctx.fill();
        ctx.fillStyle = OUTLINE;
        ctx.fillRect(25, 26, 4, 6);
        ctx.fillRect(35, 26, 4, 6);
        break;
      case 'ember':
        flame(ctx, 32, 54, 44, 28, color);
        break;
    }
  });
}

export function buildExtras(look: HeroLook): ExtraParts {
  const out: ExtraParts = { textures: [], back: [], front: [] };
  for (const spec of look.extras ?? []) {
    const color = spec.color ?? look.glow;
    switch (spec.kind) {
      case 'aura': {
        out.textures.push(tex(look, 'aura', 280, 280, (ctx) => {
          glow(ctx, 140, 140, 136, color, 0.75);
          glow(ctx, 140, 140, 80, color, 0.5);
        }));
        out.back.push({ name: 'aura', tex: xkey(look, 'aura'), x: 0, y: -118, scale: 2.1, blend: 'add', alpha: 0.95, noFlash: true, idle: { alpha: 0.18, alphaSpeed: 2, sx: 0.06, sy: 0.06, scaleSpeed: 1.7 } });
        break;
      }
      case 'sunburst': {
        out.textures.push(tex(look, 'sunburst', 340, 340, (ctx) => {
          glow(ctx, 170, 170, 168, color, 0.55);
          ctx.save();
          ctx.translate(170, 170);
          for (let i = 0; i < 16; i++) {
            ctx.rotate((Math.PI * 2) / 16);
            const long = i % 2 === 0;
            ctx.beginPath();
            ctx.moveTo(-10, 40);
            ctx.lineTo(0, long ? 164 : 120);
            ctx.lineTo(10, 40);
            ctx.closePath();
            ctx.fillStyle = rgba(long ? '#fff2c0' : color, long ? 0.75 : 0.5);
            ctx.fill();
          }
          ctx.restore();
        }));
        out.back.push({ name: 'sunburst', tex: xkey(look, 'sunburst'), x: 0, y: -126, scale: 1.3, blend: 'add', alpha: 0.9, noFlash: true, idle: { spin: 0.22, alpha: 0.15, alphaSpeed: 1.6 } });
        break;
      }
      case 'wings': {
        const style = (spec.style ?? 'ghost') as WingStyle;
        out.textures.push(wingTex(look, style, color));
        const ox = 250 / 280;
        const oy = 275 / 320;
        out.back.push(
          { name: 'wingFar', tex: xkey(look, `wing-${style}`), x: -8, y: -152, ox, oy, rotation: 0.38, scale: 0.78, alpha: 0.75, idle: { rot: 0.07, rotSpeed: 2.1, phase: 1.2 } },
          { name: 'wing', tex: xkey(look, `wing-${style}`), x: -14, y: -148, ox, oy, rotation: -0.1, scale: 0.92, idle: { rot: 0.06, rotSpeed: 2.3 } },
        );
        break;
      }
      case 'tail': {
        out.textures.push(tex(look, 'tail', 140, 200, (ctx) => {
          cel(ctx, () => {
            ctx.moveTo(116, 190);
            ctx.bezierCurveTo(20, 170, 4, 70, 64, 10);
            ctx.bezierCurveTo(70, 70, 92, 112, 132, 134);
            ctx.closePath();
          }, look.skin, { off: 8 });
          cel(ctx, () => {
            ctx.moveTo(64, 10);
            ctx.bezierCurveTo(46, 36, 38, 60, 40, 84);
            ctx.bezierCurveTo(60, 70, 76, 70, 84, 62);
            ctx.bezierCurveTo(78, 44, 72, 28, 64, 10);
          }, look.hair, { off: 4, lw: 3 });
        }));
        out.back.push({ name: 'tail', tex: xkey(look, 'tail'), x: -18, y: -80, ox: 0.85, oy: 0.95, rotation: 0.15, idle: { rot: 0.2, rotSpeed: 3.2 } });
        break;
      }
      case 'scarf': {
        out.textures.push(tex(look, 'scarf', 260, 90, (ctx) => {
          cel(ctx, () => {
            ctx.moveTo(0, 22);
            ctx.bezierCurveTo(70, 6, 130, 52, 250, 14);
            ctx.lineTo(220, 40);
            ctx.lineTo(256, 70);
            ctx.bezierCurveTo(140, 84, 80, 52, 0, 62);
            ctx.closePath();
          }, color, { off: 6 });
          ctx.strokeStyle = rgba('#ffffff', 0.45);
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(10, 34);
          ctx.bezierCurveTo(80, 22, 140, 60, 230, 28);
          ctx.stroke();
        }));
        out.back.push({ name: 'scarf', tex: xkey(look, 'scarf'), x: -2, y: -160, ox: 0.02, oy: 0.4, rotation: 3.3, idle: { rot: 0.16, rotSpeed: 3.4 } });
        break;
      }
      case 'quiver': {
        out.textures.push(tex(look, 'quiver', 80, 170, (ctx) => {
          for (const [x, a] of [[26, -0.12], [42, 0], [58, 0.12]] as const) {
            ctx.save();
            ctx.translate(x, 40);
            ctx.rotate(a);
            ctx.fillStyle = look.leather;
            ctx.fillRect(-2, -34, 4, 40);
            cel(ctx, () => {
              ctx.moveTo(-9, -36);
              ctx.lineTo(0, -62);
              ctx.lineTo(9, -36);
              ctx.closePath();
            }, color, { off: 2, lw: 2.5 });
            ctx.restore();
          }
          cel(ctx, () => {
            ctx.moveTo(14, 44);
            ctx.lineTo(70, 44);
            ctx.lineTo(62, 160);
            ctx.lineTo(22, 160);
            ctx.closePath();
          }, look.leather, { off: 7, lw: 4 });
          ctx.fillStyle = look.trim;
          ctx.fillRect(14, 70, 56, 8);
        }));
        out.back.push({ name: 'quiver', tex: xkey(look, 'quiver'), x: -26, y: -140, ox: 0.5, oy: 0.35, rotation: -0.4 });
        break;
      }
      case 'moon': {
        out.textures.push(tex(look, 'moon', 240, 240, (ctx) => {
          glow(ctx, 120, 120, 118, color, 0.55);
          cel(ctx, () => {
            ctx.arc(120, 120, 78, 0, Math.PI * 2);
            ctx.moveTo(212, 106);
            ctx.arc(146, 106, 66, 0, Math.PI * 2, true);
          }, '#f2f6ff', { off: 7, lw: 4, lightAlpha: 0.25 });
        }));
        out.back.push({ name: 'moon', tex: xkey(look, 'moon'), x: -2, y: -214, scale: 1.45, noFlash: true, idle: { y: 4, moveSpeed: 1.3, rot: 0.05, rotSpeed: 1.1 } });
        break;
      }
      case 'rift': {
        out.textures.push(tex(look, 'rift', 340, 340, (ctx) => {
          const g = ctx.createRadialGradient(170, 170, 10, 170, 170, 160);
          g.addColorStop(0, 'rgba(4,0,12,0.95)');
          g.addColorStop(0.6, rgba(shade(color, -0.6), 0.7));
          g.addColorStop(1, rgba(color, 0));
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(170, 170, 160, 0, Math.PI * 2);
          ctx.fill();
          for (let i = 0; i < 3; i++) {
            glowStroke(ctx, () => {
              ctx.arc(170, 170, 64 + i * 30, i * 2.1, i * 2.1 + 3.4);
            }, color, 6 - i);
          }
        }));
        out.back.push({ name: 'rift', tex: xkey(look, 'rift'), x: 0, y: -125, scale: 1.25, noFlash: true, idle: { spin: 0.55, alpha: 0.1, alphaSpeed: 2 } });
        break;
      }
      case 'chainRing': {
        out.textures.push(tex(look, 'chains', 280, 280, (ctx) => {
          glow(ctx, 140, 140, 130, color, 0.35);
          const n = 16;
          for (let i = 0; i < n; i++) {
            if (i % 8 === 5) continue;
            const a = (i / n) * Math.PI * 2;
            ctx.save();
            ctx.translate(140 + Math.cos(a) * 108, 140 + Math.sin(a) * 108);
            ctx.rotate(a + (i % 2 ? Math.PI / 2 : 0));
            ctx.beginPath();
            ctx.ellipse(0, 0, 17, 9, 0, 0, Math.PI * 2);
            ctx.lineWidth = 8;
            ctx.strokeStyle = OUTLINE;
            ctx.stroke();
            ctx.lineWidth = 4;
            ctx.strokeStyle = i % 2 ? '#a8a8b8' : '#7c7c8c';
            ctx.stroke();
            ctx.restore();
          }
        }));
        out.back.push({ name: 'chains', tex: xkey(look, 'chains'), x: 0, y: -112, scale: 1.25, noFlash: true, idle: { spin: -0.5 } });
        break;
      }
      case 'storm': {
        out.textures.push(tex(look, 'storm', 300, 300, (ctx) => {
          glow(ctx, 150, 150, 140, color, 0.4);
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2 + 0.3;
            const r1 = 70;
            const r2 = 138;
            glowStroke(ctx, () => {
              ctx.moveTo(150 + Math.cos(a) * r1, 150 + Math.sin(a) * r1);
              ctx.lineTo(150 + Math.cos(a + 0.18) * (r1 + 24), 150 + Math.sin(a + 0.18) * (r1 + 24));
              ctx.lineTo(150 + Math.cos(a - 0.1) * (r1 + 44), 150 + Math.sin(a - 0.1) * (r1 + 44));
              ctx.lineTo(150 + Math.cos(a + 0.05) * r2, 150 + Math.sin(a + 0.05) * r2);
            }, color, 4);
          }
        }));
        out.back.push({ name: 'storm', tex: xkey(look, 'storm'), x: 0, y: -118, scale: 1.3, blend: 'add', alpha: 0.9, noFlash: true, idle: { spin: 0.35, alpha: 0.4, alphaSpeed: 11 } });
        break;
      }
      case 'banner': {
        out.textures.push(tex(look, 'banner', 170, 340, (ctx) => {
          cel(ctx, () => ctx.rect(120, 8, 10, 322), '#6a5238', { off: 3, lw: 3 });
          cel(ctx, () => ctx.arc(125, 10, 10, 0, Math.PI * 2), look.trim, { off: 3, lw: 3 });
          cel(ctx, () => {
            ctx.moveTo(120, 30);
            ctx.bezierCurveTo(90, 18, 50, 46, 14, 30);
            ctx.lineTo(14, 120);
            ctx.lineTo(34, 142);
            ctx.lineTo(60, 120);
            ctx.lineTo(84, 142);
            ctx.lineTo(120, 116);
            ctx.closePath();
          }, look.cloth, { off: 8 });
          glow(ctx, 68, 80, 28, color, 0.6);
          glowStroke(ctx, () => {
            ctx.moveTo(68, 52);
            ctx.lineTo(88, 82);
            ctx.lineTo(68, 108);
            ctx.lineTo(48, 82);
            ctx.closePath();
          }, color, 3.5);
        }));
        out.back.push({ name: 'banner', tex: xkey(look, 'banner'), x: -30, y: -112, ox: 0.74, oy: 0.55, rotation: -0.06, idle: { rot: 0.035, rotSpeed: 2 } });
        break;
      }
      case 'orbiters': {
        const style = (spec.style ?? 'spark') as OrbiterStyle;
        out.textures.push(orbiterTex(look, style, color));
        const additive = style === 'spark' || style === 'soul' || style === 'ember';
        for (let i = 0; i < 3; i++) {
          out.front.push({
            name: `orbiter${i}`, tex: xkey(look, `orbiter-${style}`), x: 0, y: -118, scale: 0.7 + i * 0.1, noFlash: true,
            blend: additive ? 'add' : undefined, alpha: 0.95,
            idle: { orbitRx: 70 + i * 8, orbitRy: 44 + i * 6, orbitSpeed: 1.2 + i * 0.25, phase: i * 2.1, rot: 0.3, rotSpeed: 2 + i },
          });
        }
        break;
      }
    }
  }
  return out;
}
