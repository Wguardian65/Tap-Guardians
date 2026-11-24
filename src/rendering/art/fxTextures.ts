import type { TextureDef } from '../rig/types';
import { cel, glow, OUTLINE, rgba } from './paint';

/** Shared effect textures. White where possible so they can be tinted per realm or event. */
export const FX = {
  soft: 'fx-soft',
  spark: 'fx-spark',
  slash: 'fx-slash',
  trail: 'fx-trail',
  ring: 'fx-ring',
  coin: 'fx-coin',
  star: 'fx-star',
  snow: 'fx-snow',
  bubble: 'fx-bubble',
  shard: 'fx-shard',
  ember: 'fx-ember',
  shadow: 'fx-shadow',
  beam: 'fx-beam',
  fog: 'fx-fog',
  vignette: 'fx-vignette',
  crack: 'fx-crack',
} as const;

export function fxTextures(): TextureDef[] {
  return [
    {
      key: FX.soft, w: 64, h: 64,
      draw: (ctx) => {
        const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(0.4, 'rgba(255,255,255,0.45)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 64, 64);
      },
    },
    {
      key: FX.spark, w: 96, h: 16,
      draw: (ctx) => {
        const g = ctx.createLinearGradient(0, 8, 96, 8);
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(0.7, 'rgba(255,255,255,1)');
        g.addColorStop(1, 'rgba(255,255,255,0.2)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(0, 8);
        ctx.quadraticCurveTo(60, 0, 96, 8);
        ctx.quadraticCurveTo(60, 16, 0, 8);
        ctx.fill();
      },
    },
    {
      // Crescent slash mark
      key: FX.slash, w: 360, h: 160,
      draw: (ctx) => {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const layers: [number, string][] = [
          [1, 'rgba(255,255,255,0.18)'],
          [0.7, 'rgba(255,255,255,0.45)'],
          [0.4, 'rgba(255,255,255,1)'],
        ];
        for (const [k, c] of layers) {
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.moveTo(10, 120);
          ctx.quadraticCurveTo(180, -30 + (1 - k) * 40, 350, 120);
          ctx.quadraticCurveTo(180, 20 + (1 - k) * 70 + 40 * k, 10, 120);
          ctx.fill();
        }
        ctx.restore();
      },
    },
    {
      // Weapon swing trail: a thick arc segment, brightest at the leading edge
      key: FX.trail, w: 400, h: 400,
      draw: (ctx) => {
        ctx.save();
        ctx.translate(200, 200);
        ctx.globalCompositeOperation = 'lighter';
        const steps = 24;
        for (let i = 0; i < steps; i++) {
          const t = i / steps;
          const a0 = -Math.PI * 0.5 + t * Math.PI * 1.05;
          const a1 = a0 + Math.PI * 1.05 / steps + 0.02;
          ctx.beginPath();
          ctx.arc(0, 0, 186, a0, a1);
          ctx.arc(0, 0, 186 - 70 * (0.3 + t * 0.7), a1, a0, true);
          ctx.closePath();
          ctx.fillStyle = `rgba(255,255,255,${0.05 + t * t * 0.85})`;
          ctx.fill();
        }
        ctx.restore();
      },
    },
    {
      key: FX.ring, w: 256, h: 256,
      draw: (ctx) => {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const [lw, a] of [[22, 0.2], [10, 0.5], [4, 1]] as const) {
          ctx.strokeStyle = `rgba(255,255,255,${a})`;
          ctx.lineWidth = lw;
          ctx.beginPath();
          ctx.arc(128, 128, 110, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      },
    },
    {
      key: FX.coin, w: 64, h: 64,
      draw: (ctx) => {
        glow(ctx, 32, 32, 32, '#ffd56a', 0.5);
        cel(ctx, () => ctx.arc(32, 32, 20, 0, Math.PI * 2), '#f2b632', { off: 6, lw: 4 });
        ctx.strokeStyle = '#ffe9a0';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(32, 32, 12, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#8a5a10';
        ctx.font = 'bold 18px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('G', 32, 33);
      },
    },
    {
      key: FX.star, w: 64, h: 64,
      draw: (ctx) => {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = 'rgba(255,255,255,1)';
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const r = i % 2 === 0 ? 30 : 7;
          ctx.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        glow(ctx, 32, 32, 20, '#ffffff', 0.7);
      },
    },
    {
      key: FX.snow, w: 24, h: 24,
      draw: (ctx) => {
        const g = ctx.createRadialGradient(12, 12, 0, 12, 12, 12);
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(0.5, 'rgba(255,255,255,0.7)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 24, 24);
      },
    },
    {
      key: FX.bubble, w: 40, h: 40,
      draw: (ctx) => {
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(20, 20, 15, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.beginPath();
        ctx.arc(14, 13, 4, 0, Math.PI * 2);
        ctx.fill();
      },
    },
    {
      key: FX.shard, w: 30, h: 50,
      draw: (ctx) => {
        ctx.fillStyle = 'rgba(255,255,255,0.95)';
        ctx.beginPath();
        ctx.moveTo(15, 2);
        ctx.lineTo(27, 22);
        ctx.lineTo(15, 48);
        ctx.lineTo(3, 22);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.beginPath();
        ctx.moveTo(15, 2);
        ctx.lineTo(15, 48);
        ctx.lineTo(3, 22);
        ctx.closePath();
        ctx.fill();
      },
    },
    {
      key: FX.ember, w: 20, h: 20,
      draw: (ctx) => {
        const g = ctx.createRadialGradient(10, 10, 0, 10, 10, 10);
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(0.35, 'rgba(255,255,255,0.8)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 20, 20);
      },
    },
    {
      key: FX.shadow, w: 256, h: 64,
      draw: (ctx) => {
        const g = ctx.createRadialGradient(128, 32, 0, 128, 32, 128);
        g.addColorStop(0, 'rgba(0,0,0,0.6)');
        g.addColorStop(0.6, 'rgba(0,0,0,0.3)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.save();
        ctx.scale(1, 0.25);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 256, 256);
        ctx.restore();
      },
    },
    {
      key: FX.beam, w: 128, h: 512,
      draw: (ctx) => {
        const g = ctx.createLinearGradient(0, 0, 128, 0);
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(0.5, 'rgba(255,255,255,0.55)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 128, 512);
        const fade = ctx.createLinearGradient(0, 0, 0, 512);
        fade.addColorStop(0, 'rgba(0,0,0,0)');
        fade.addColorStop(1, 'rgba(0,0,0,1)');
        ctx.globalCompositeOperation = 'destination-out';
        ctx.fillStyle = fade;
        ctx.fillRect(0, 0, 128, 512);
      },
    },
    {
      key: FX.fog, w: 512, h: 128,
      draw: (ctx) => {
        let s = 99;
        const r = () => {
          s = (s * 1664525 + 1013904223) >>> 0;
          return s / 4294967296;
        };
        for (let i = 0; i < 40; i++) {
          const x = r() * 512;
          const y = 40 + r() * 50;
          const rad = 30 + r() * 50;
          for (const dx of [-512, 0, 512]) {
            const g = ctx.createRadialGradient(x + dx, y, 0, x + dx, y, rad);
            g.addColorStop(0, 'rgba(255,255,255,0.22)');
            g.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.fillStyle = g;
            ctx.fillRect(x + dx - rad, y - rad, rad * 2, rad * 2);
          }
        }
      },
    },
    {
      key: FX.vignette, w: 256, h: 456,
      draw: (ctx) => {
        const g = ctx.createRadialGradient(128, 228, 80, 128, 228, 300);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(0.6, 'rgba(0,0,0,0.25)');
        g.addColorStop(1, 'rgba(0,0,0,0.85)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 256, 456);
      },
    },
    {
      key: FX.crack, w: 128, h: 128,
      draw: (ctx) => {
        ctx.strokeStyle = rgba('#ffffff', 0.9);
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * Math.PI * 2 + 0.3;
          ctx.beginPath();
          ctx.moveTo(64, 64);
          ctx.lineTo(64 + Math.cos(a) * 30, 64 + Math.sin(a) * 30);
          ctx.lineTo(64 + Math.cos(a + 0.2) * 58, 64 + Math.sin(a + 0.2) * 58);
          ctx.stroke();
        }
        ctx.strokeStyle = OUTLINE;
      },
    },
  ];
}
