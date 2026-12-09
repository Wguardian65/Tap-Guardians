import Phaser from 'phaser';

interface Entry {
  text: Phaser.GameObjects.Text;
  /** Gold-to-orange fill for critical hits, made once per pooled text. */
  critFill: CanvasGradient | string;
  active: boolean;
  life: number;
  maxLife: number;
  vx: number;
  vy: number;
  crit: boolean;
}

const NORMAL_STYLE: Phaser.Types.GameObjects.Text.TextStyle = {
  fontFamily: '"Lilita One", "Trebuchet MS", sans-serif',
  fontSize: '44px',
  color: '#ffffff',
  stroke: '#1a0f24',
  strokeThickness: 8,
};

/** Object-pooled floating damage numbers. */
export class DamageNumbers {
  private readonly pool: Entry[] = [];
  private readonly scene: Phaser.Scene;
  private readonly resolution: number;
  depth = 50;

  constructor(scene: Phaser.Scene, resolution: number, size = 36) {
    this.scene = scene;
    this.resolution = resolution;
    for (let i = 0; i < size; i++) this.pool.push(this.create());
  }

  private create(): Entry {
    const text = this.scene.add.text(0, 0, '', NORMAL_STYLE).setOrigin(0.5).setVisible(false).setResolution(this.resolution);
    text.setShadow(0, 4, 'rgba(0,0,0,0.5)', 6, true, true);
    let critFill: CanvasGradient | string = '#ffd34a';
    try {
      const g = text.context.createLinearGradient(0, 8, 0, 72);
      g.addColorStop(0, '#fff6c8');
      g.addColorStop(0.45, '#ffd34a');
      g.addColorStop(1, '#ff7a1a');
      critFill = g;
    } catch {
      /* a plain gold fill then */
    }
    return { text, critFill, active: false, life: 0, maxLife: 0, vx: 0, vy: 0, crit: false };
  }

  spawn(x: number, y: number, label: string, crit: boolean): void {
    let entry = this.pool.find((e) => !e.active);
    if (!entry) {
      // Recycle the oldest number rather than allocating during heavy tapping.
      entry = this.pool.reduce((a, b) => (a.life > b.life ? a : b));
    }
    const t = entry.text;
    t.setText(crit ? `${label}!` : label);
    if (crit) {
      t.setFontSize(66);
      t.setFill(entry.critFill);
      t.setStroke('#5a1a00', 10);
    } else {
      t.setFontSize(44);
      t.setFill('#ffffff');
      t.setStroke('#1a0f24', 8);
    }
    t.setPosition(x + (Math.random() * 2 - 1) * 24, y);
    t.setDepth(this.depth + (crit ? 1 : 0));
    t.setVisible(true).setAlpha(1).setScale(crit ? 0.4 : 0.6).setAngle(crit ? (Math.random() * 2 - 1) * 8 : 0);
    entry.active = true;
    entry.crit = crit;
    entry.life = 0;
    entry.maxLife = crit ? 0.95 : 0.7;
    entry.vx = (Math.random() * 2 - 1) * 60;
    entry.vy = crit ? -260 : -220;
  }

  update(dt: number): void {
    for (const e of this.pool) {
      if (!e.active) continue;
      e.life += dt;
      const t = e.life / e.maxLife;
      if (t >= 1) {
        e.active = false;
        e.text.setVisible(false);
        continue;
      }
      e.vy += 420 * dt;
      e.text.x += e.vx * dt;
      e.text.y += e.vy * dt;
      // Pop in past full size, settle back with a little bounce, then shrink away as it fades.
      const peak = e.crit ? 1.45 : 1.15;
      const rest = e.crit ? 1.2 : 1;
      const start = e.crit ? 0.4 : 0.6;
      const pop =
        t < 0.1
          ? start + (t / 0.1) * (peak - start)
          : t < 0.24
            ? peak + (rest - peak) * Math.sin(((t - 0.1) / 0.14) * (Math.PI / 2))
            : rest - (t - 0.24) * 0.25;
      e.text.setScale(pop);
      e.text.setAlpha(t > 0.6 ? 1 - (t - 0.6) / 0.4 : 1);
    }
  }

  clear(): void {
    for (const e of this.pool) {
      e.active = false;
      e.text.setVisible(false);
    }
  }
}
