import Phaser from 'phaser';
import { FX } from '../art/fxTextures';

interface Coin {
  img: Phaser.GameObjects.Image;
  active: boolean;
  phase: 'pop' | 'rest' | 'fly';
  x: number;
  y: number;
  vx: number;
  vy: number;
  ground: number;
  timer: number;
  flyT: number;
  fromX: number;
  fromY: number;
  spin: number;
}

/** Pooled gold coins that burst out of defeated monsters, bounce, then fly to the gold counter. */
export class CoinShower {
  private readonly coins: Coin[] = [];
  private target = { x: 0, y: 0 };
  depth = 40;
  onCollect: (() => void) | null = null;

  constructor(scene: Phaser.Scene, size = 40) {
    for (let i = 0; i < size; i++) {
      const img = scene.add.image(0, 0, FX.coin).setVisible(false).setScale(0.6);
      this.coins.push({ img, active: false, phase: 'pop', x: 0, y: 0, vx: 0, vy: 0, ground: 0, timer: 0, flyT: 0, fromX: 0, fromY: 0, spin: 0 });
    }
  }

  setTarget(x: number, y: number): void {
    this.target = { x, y };
  }

  burst(x: number, y: number, groundY: number, count: number): void {
    let spawned = 0;
    for (const c of this.coins) {
      if (spawned >= count) break;
      if (c.active) continue;
      spawned++;
      c.active = true;
      c.phase = 'pop';
      c.x = x + (Math.random() * 2 - 1) * 30;
      c.y = y + (Math.random() * 2 - 1) * 30;
      c.vx = (Math.random() * 2 - 1) * 260;
      c.vy = -380 - Math.random() * 280;
      c.ground = groundY + (Math.random() * 2 - 1) * 26;
      c.timer = 0.25 + Math.random() * 0.25;
      c.flyT = 0;
      c.spin = Math.random() * 10;
      c.img.setVisible(true).setAlpha(1).setDepth(this.depth).setScale(0.6);
    }
  }

  update(dt: number): void {
    for (const c of this.coins) {
      if (!c.active) continue;
      c.spin += dt * 9;
      if (c.phase === 'pop') {
        c.vy += 1500 * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        if (c.y >= c.ground && c.vy > 0) {
          c.y = c.ground;
          c.vy *= -0.38;
          c.vx *= 0.6;
          if (Math.abs(c.vy) < 90) {
            c.phase = 'rest';
          }
        }
      } else if (c.phase === 'rest') {
        c.timer -= dt;
        if (c.timer <= 0) {
          c.phase = 'fly';
          c.fromX = c.x;
          c.fromY = c.y;
          c.flyT = 0;
        }
      } else {
        c.flyT += dt / 0.45;
        const t = Math.min(1, c.flyT);
        const e = t * t * (3 - 2 * t);
        const arc = Math.sin(t * Math.PI) * 120;
        c.x = c.fromX + (this.target.x - c.fromX) * e;
        c.y = c.fromY + (this.target.y - c.fromY) * e - arc;
        c.img.setScale(0.6 - 0.25 * t);
        if (t >= 1) {
          c.active = false;
          c.img.setVisible(false);
          this.onCollect?.();
        }
      }
      c.img.setPosition(c.x, c.y);
      c.img.scaleX = Math.abs(Math.cos(c.spin)) * (c.phase === 'fly' ? c.img.scaleY : 0.6) + 0.05;
    }
  }
}
