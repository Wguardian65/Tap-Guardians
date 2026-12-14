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

const NUMBER_BURST = 4;
const NUMBERS_PER_SECOND = 8;

/** Object-pooled floating damage numbers. */
export class DamageNumbers {
  /** Normal and critical numbers keep separate pools, so a pooled text never changes style: restyling a
   *  Phaser text redraws its canvas and re-uploads the texture, which is what made heavy late-game tapping
   *  stutter on phones. */
  private readonly pool: Entry[] = [];
  private readonly critPool: Entry[] = [];
  private readonly scene: Phaser.Scene;
  private readonly resolution: number;
  /** Spawn budget: a burst of `BURST` numbers, refilled at `PER_SECOND`. Extra hits still land; they just
   *  don't each get a number, which a player could not read anyway. */
  private tokens = NUMBER_BURST;
  depth = 50;

  constructor(scene: Phaser.Scene, resolution: number, size = 14) {
    this.scene = scene;
    // Sharper than 2x costs a lot of texture upload for no visible gain on a moving number.
    this.resolution = Math.min(2, resolution);
    for (let i = 0; i < size; i++) {
      this.pool.push(this.create(false));
      this.critPool.push(this.create(true));
    }
  }

  private create(crit: boolean): Entry {
    const text = this.scene.add.text(0, 0, '', NORMAL_STYLE).setOrigin(0.5).setVisible(false).setResolution(this.resolution);
    // A hard offset shadow: a blurred canvas shadow is the slowest part of drawing text.
    text.setShadow(0, 4, 'rgba(0,0,0,0.45)', 0, true, true);
    let critFill: CanvasGradient | string = '#ffd34a';
    if (crit) {
      text.setFontSize(66);
      try {
        const g = text.context.createLinearGradient(0, 8, 0, 72);
        g.addColorStop(0, '#fff6c8');
        g.addColorStop(0.45, '#ffd34a');
        g.addColorStop(1, '#ff7a1a');
        critFill = g;
      } catch {
        /* a plain gold fill then */
      }
      text.setFill(critFill);
      text.setStroke('#5a1a00', 10);
    }
    return { text, critFill, active: false, life: 0, maxLife: 0, vx: 0, vy: 0, crit };
  }

  spawn(x: number, y: number, label: string, crit: boolean): void {
    if (this.tokens < 1) return;
    this.tokens -= 1;
    const pool = crit ? this.critPool : this.pool;
    const shown = crit ? `${label}!` : label;
    // Prefer a free text already showing this label: setText with the same string skips the redraw,
    // and late-game hits repeat the same number constantly.
    let entry = pool.find((e) => !e.active && e.text.text === shown) ?? pool.find((e) => !e.active);
    if (!entry) {
      // Recycle the oldest number rather than allocating during heavy tapping.
      entry = pool.reduce((a, b) => (a.life > b.life ? a : b));
    }
    const t = entry.text;
    t.setText(shown);
    t.setPosition(x + (Math.random() * 2 - 1) * 70, y + (Math.random() * 2 - 1) * 40);
    t.setDepth(this.depth + (crit ? 1 : 0));
    t.setVisible(true).setAlpha(1).setScale(crit ? 0.4 : 0.6).setAngle(crit ? (Math.random() * 2 - 1) * 8 : 0);
    entry.active = true;
    entry.crit = crit;
    entry.life = 0;
    entry.maxLife = crit ? 0.95 : 0.7;
    entry.vx = (Math.random() * 2 - 1) * 60;
    entry.vy = crit ? -260 : -220;
  }

  /** `dt` is real time: numbers keep floating through hit-stop so they never pile up. */
  update(dt: number): void {
    this.tokens = Math.min(NUMBER_BURST, this.tokens + dt * NUMBERS_PER_SECOND);
    for (const e of this.pool) this.step(e, dt);
    for (const e of this.critPool) this.step(e, dt);
  }

  private step(e: Entry, dt: number): void {
    if (!e.active) return;
    e.life += dt;
    const t = e.life / e.maxLife;
    if (t >= 1) {
      e.active = false;
      e.text.setVisible(false);
      return;
    }
    e.vy += 420 * dt;
    e.text.x += e.vx * dt;
    e.text.y += e.vy * dt;
    // Pop in past full size, settle back with a little bounce, then shrink away as it fades.
    const peak = e.crit ? 1.3 : 1.15;
    const rest = e.crit ? 1.05 : 1;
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

  clear(): void {
    for (const e of [...this.pool, ...this.critPool]) {
      e.active = false;
      e.text.setVisible(false);
    }
  }
}
