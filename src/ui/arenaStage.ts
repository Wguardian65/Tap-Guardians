import { ARENA, FRONT_ROLES, type ArenaFighter } from '../content/arena';
import { getCharacter } from '../content/characters';
import type { ArenaBattle, ArenaUnit } from '../simulation/arena/ArenaBattle';

/**
 * The Arena as a battlefield: every fighter's own painting standing on the arena floor, your team on the left facing
 * right and the other team on the right, mirrored. Basic attacks play the painting's attack poses (wind-up, strike,
 * impact, recover) with a lunge for melee fighters, hits flash and knock back, the fallen keel over, and a fighter
 * whose ultimate is ready glows at its feet. Drawing only: the fight itself is `ArenaBattle`, and the overlay keeps
 * the bars, numbers and taps in the DOM on top (positioned from `box`).
 */

interface Sheet {
  img: HTMLImageElement;
  frames: Record<string, { x: number; y: number; w: number; h: number }>;
}

const sheets = new Map<string, Promise<Sheet | null>>();

function sheetBase(f: ArenaFighter): string {
  const base = import.meta.env.BASE_URL;
  if (f.kind === 'guardian') return `${base}assets/guardian/hd/guardian-${getCharacter(f.id)?.body ?? 'ironheart-vanguard'}`;
  return `${base}assets/companions/hd/${f.id}`;
}

function loadSheet(base: string): Promise<Sheet | null> {
  let p = sheets.get(base);
  if (!p) {
    p = (async () => {
      try {
        const res = await fetch(`${base}.json`);
        if (!res.ok) return null;
        const json = (await res.json()) as { frames: Record<string, { frame: { x: number; y: number; w: number; h: number } }> };
        const img = new Image();
        img.decoding = 'async';
        img.src = `${base}.webp`;
        await img.decode();
        const frames: Sheet['frames'] = {};
        for (const [k, v] of Object.entries(json.frames)) frames[k] = v.frame;
        return frames.body ? { img, frames } : null;
      } catch {
        return null;
      }
    })();
    sheets.set(base, p);
  }
  return p;
}

/** The attack poses in order, with how long each shows (seconds). */
const ATTACK: [string, number][] = [
  ['atk_windup', 0.1],
  ['atk_strike', 0.07],
  ['atk_impact', 0.13],
  ['atk_recover', 0.12],
];
const ATTACK_TIME = ATTACK.reduce((a, [, t]) => a + t, 0);

interface Fig {
  unit: ArenaUnit;
  /** 1 faces right, -1 left; `home` is the resting facing (inward), `dir` turns toward a target. */
  dir: 1 | -1;
  home: 1 | -1;
  side: 0 | 1;
  /** Feet position as a share of the field. */
  fx: number;
  fy: number;
  /** Perspective scale of its row. */
  fs: number;
  sheet: Sheet | null;
  /** Running attack: time into it and the lunge toward the target (px at full stretch). */
  attackT: number;
  lungeX: number;
  lungeY: number;
  melee: boolean;
  flash: number;
  knock: number;
  castT: number;
  deadT: number;
  phase: number;
}

/**
 * The formation, as on most portrait battlers: the other team at the top (further away, a little smaller), yours at
 * the bottom (nearer, larger), each in two ranks of two. The front ranks face each other across the middle of the
 * sand; front-line roles take them. [x, feet y, scale] as shares of the field; everyone faces inward.
 */
const SLOTS: Record<0 | 1, [number, number, number][]> = {
  0: [
    [0.27, 0.7, 0.98],
    [0.73, 0.7, 0.98],
    [0.38, 0.9, 1.06],
    [0.62, 0.9, 1.06],
  ],
  1: [
    [0.27, 0.51, 0.86],
    [0.73, 0.51, 0.86],
    [0.38, 0.33, 0.78],
    [0.62, 0.33, 0.78],
  ],
};

export class ArenaStage {
  readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D | null;
  private readonly figs = new Map<number, Fig>();
  private w = 0;
  private h = 0;
  private dpr = 1;
  private last = 0;
  private readonly reduced: boolean;

  constructor(battle: ArenaBattle, reduced: boolean) {
    this.reduced = reduced;
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'arena-stage';
    this.canvas.setAttribute('aria-hidden', 'true');
    this.ctx = this.canvas.getContext('2d');
    for (const side of [0, 1] as const) {
      const units = battle.side(side);
      // Front-line roles take the front slots; the rest stand behind.
      const order = [...units].sort((a, b) => Number(FRONT_ROLES.has(b.kit.role)) - Number(FRONT_ROLES.has(a.kit.role)) || a.slot - b.slot);
      order.forEach((u, i) => {
        const slots = SLOTS[side];
        const [x, y, sc] = slots[i] ?? slots[slots.length - 1]!;
        const fig: Fig = {
          unit: u,
          side,
          dir: x < 0.5 ? 1 : -1,
          home: x < 0.5 ? 1 : -1,
          fx: x,
          fy: y,
          fs: sc,
          sheet: null,
          attackT: -1,
          lungeX: 0,
          lungeY: 0,
          melee: true,
          flash: 0,
          knock: 0,
          castT: -1,
          deadT: u.alive ? -1 : 1,
          phase: (u.index * 1.7) % (Math.PI * 2),
        };
        this.figs.set(u.index, fig);
        void loadSheet(sheetBase(u.fighter)).then((s) => {
          fig.sheet = s;
        });
      });
    }
  }

  /** Matches the canvas to the field's size (CSS pixels). */
  resize(w: number, h: number): void {
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.w = w;
    this.h = h;
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
  }

  /** A fighter's standing height on screen (px). */
  private figHeight(): number {
    return Math.min(this.h * 0.17, this.w * 0.36);
  }

  /** The screen box a fighter stands in (CSS px): bars and the tap target sit over it. */
  box(index: number): { x: number; y: number; w: number; h: number } | null {
    const f = this.figs.get(index);
    if (!f) return null;
    const hgt = this.figHeight() * f.fs;
    const wd = Math.max(60, hgt * 0.62);
    const fx = f.fx * this.w;
    const fy = f.fy * this.h;
    return { x: fx - wd / 2, y: fy - hgt, w: wd, h: hgt };
  }

  attack(from: number, to: number, melee: boolean): void {
    const a = this.figs.get(from);
    const b = this.figs.get(to);
    if (!a || !b) return;
    a.attackT = 0;
    a.melee = melee;
    if (Math.abs(b.fx - a.fx) > 0.02) a.dir = b.fx > a.fx ? 1 : -1;
    const dx = (b.fx - a.fx) * this.w;
    const dy = (b.fy - a.fy) * this.h;
    // Melee runs most of the way in; ranged and magic only lean into the shot.
    const reach = melee ? Math.max(0, Math.hypot(dx, dy) - this.figHeight() * 0.34) / Math.max(1, Math.hypot(dx, dy)) : 0.05;
    a.lungeX = dx * reach;
    a.lungeY = dy * reach;
  }

  hit(index: number, big: boolean): void {
    const f = this.figs.get(index);
    if (!f) return;
    f.flash = 1;
    f.knock = big ? 1 : 0.6;
  }

  cast(index: number): void {
    const f = this.figs.get(index);
    if (!f) return;
    f.castT = 0;
    if (f.attackT < 0) {
      f.attackT = 0;
      f.lungeX = 0;
      f.lungeY = 0;
    }
  }

  /** Advances the animations and draws a frame. */
  draw(battle: ArenaBattle): void {
    const ctx = this.ctx;
    if (!ctx || !this.w) return;
    const now = performance.now();
    const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 0;
    this.last = now;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.w, this.h);
    const hgt = this.figHeight();
    const list = [...this.figs.values()].sort((a, b) => a.fy - b.fy);
    for (const f of list) this.step(f, dt);
    // Shadows and ready glows first, so no figure stands under another's shadow.
    for (const f of list) {
      const x = f.fx * this.w + this.lunge(f).x;
      const y = f.fy * this.h + this.lunge(f).y;
      const ready = f.unit.alive && f.unit.energy >= ARENA.energyMax && f.unit.stun <= 0;
      const hf = hgt * f.fs;
      ctx.save();
      ctx.globalAlpha = f.deadT >= 0 ? 0.25 : 0.45;
      ctx.fillStyle = '#000';
      ctx.beginPath();
      ctx.ellipse(x, y, hf * 0.24, hf * 0.065, 0, 0, Math.PI * 2);
      ctx.fill();
      if (ready && f.deadT < 0) {
        const pulse = 0.55 + 0.45 * Math.sin(now / 180 + f.phase);
        ctx.globalAlpha = 0.5 + pulse * 0.4;
        const g = ctx.createRadialGradient(x, y, 0, x, y, hf * 0.32);
        const c = f.side === 0 ? '255, 214, 90' : '255, 90, 90';
        g.addColorStop(0, `rgba(${c}, 0.95)`);
        g.addColorStop(1, `rgba(${c}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(x, y, hf * 0.34, hf * 0.1, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    for (const f of list) this.drawFig(ctx, f, hgt * f.fs, now);
    void battle;
  }

  private step(f: Fig, dt: number): void {
    if (f.attackT >= 0) {
      f.attackT += dt;
      if (f.attackT >= ATTACK_TIME) {
        f.attackT = -1;
        f.dir = f.home;
      }
    }
    if (f.castT >= 0) {
      f.castT += dt;
      if (f.castT > 0.7) f.castT = -1;
    }
    f.flash = Math.max(0, f.flash - dt * 6);
    f.knock = Math.max(0, f.knock - dt * 5);
    if (!f.unit.alive) f.deadT = f.deadT < 0 ? 0 : Math.min(1, f.deadT + dt * 2.2);
    else f.deadT = -1;
  }

  /** The lunge offset now: out to full stretch at the strike, back by the end. */
  private lunge(f: Fig): { x: number; y: number } {
    if (f.attackT < 0) return { x: 0, y: 0 };
    const peak = ATTACK[0]![1] + ATTACK[1]![1];
    const t = f.attackT;
    const k = t < peak ? Math.sin((t / peak) * (Math.PI / 2)) : Math.cos(((t - peak) / (ATTACK_TIME - peak)) * (Math.PI / 2));
    return { x: f.lungeX * k, y: f.lungeY * k };
  }

  private pose(f: Fig): string {
    if (f.attackT < 0 || !f.sheet) return 'body';
    let t = f.attackT;
    for (const [name, len] of ATTACK) {
      if (t < len) return f.sheet.frames[name] ? name : 'body';
      t -= len;
    }
    return 'body';
  }

  private drawFig(ctx: CanvasRenderingContext2D, f: Fig, hgt: number, now: number): void {
    const sheet = f.sheet;
    const off = this.lunge(f);
    const knock = this.reduced ? 0 : f.knock * hgt * 0.06 * -f.dir;
    const x = f.fx * this.w + off.x + knock;
    const y = f.fy * this.h + off.y;
    if (!sheet) {
      // Still downloading: a soft silhouette keeps the slot.
      ctx.save();
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = '#c9b8ff';
      ctx.beginPath();
      ctx.ellipse(x, y - hgt * 0.45, hgt * 0.16, hgt * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }
    const body = sheet.frames.body!;
    // Fitted to the same box for everyone: tall paintings by height, wide ones (wings, shields) by width.
    const scale = Math.min(hgt / body.h, (hgt * 0.72) / body.w);
    const fr = sheet.frames[this.pose(f)] ?? body;
    const dw = fr.w * scale;
    const dh = fr.h * scale;
    const bob = this.reduced || f.deadT >= 0 || f.attackT >= 0 ? 0 : Math.sin(now / 520 + f.phase) * hgt * 0.008;
    ctx.save();
    ctx.translate(x, y);
    if (f.deadT >= 0) {
      // Keels over backwards and fades.
      ctx.rotate(-f.dir * f.deadT * 1.2);
      ctx.globalAlpha = 1 - f.deadT * 0.65;
    }
    if (f.unit.stun > 0 && f.deadT < 0) ctx.rotate(Math.sin(now / 90) * 0.03);
    ctx.scale(f.dir, 1);
    const castGlow = f.castT >= 0 ? Math.sin(Math.min(1, f.castT / 0.7) * Math.PI) : 0;
    ctx.drawImage(sheet.img, fr.x, fr.y, fr.w, fr.h, -dw / 2, -dh + bob, dw, dh);
    // Flashes: a hit whitens the figure for a moment, a cast glows gold. Drawn as a brighter copy on top.
    const glow = Math.max(f.flash * 0.3, castGlow * 0.35);
    if (glow > 0.02) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha *= glow;
      ctx.drawImage(sheet.img, fr.x, fr.y, fr.w, fr.h, -dw / 2, -dh + bob, dw, dh);
    }
    ctx.restore();
    if (castGlow > 0.02 && !this.reduced) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = castGlow * 0.8;
      const r = hgt * (0.3 + (f.castT / 0.7) * 0.5);
      const g = ctx.createRadialGradient(x, y - hgt * 0.5, 0, x, y - hgt * 0.5, r);
      g.addColorStop(0, f.side === 0 ? 'rgba(255, 230, 140, 0.9)' : 'rgba(255, 120, 120, 0.9)');
      g.addColorStop(1, 'rgba(255, 200, 120, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y - hgt * 0.5, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}
