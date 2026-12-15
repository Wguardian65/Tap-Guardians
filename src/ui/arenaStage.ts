import { ARENA, FRONT_ROLES, type ArenaFighter } from '../content/arena';
import { getCharacter } from '../content/characters';
import { getCompanionDef } from '../content/companions';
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

// ------------------------------------------------------------------ Effects

/** The painted effect sprites shared with the main battlefield (public/assets/fx). */
type FxSprite = 'fx-slash' | 'fx-spark' | 'fx-ring' | 'fx-ember' | 'fx-shard' | 'fx-star' | 'fx-bubble' | 'fx-crack';
const FX_SPRITES: FxSprite[] = ['fx-slash', 'fx-spark', 'fx-ring', 'fx-ember', 'fx-shard', 'fx-star', 'fx-bubble', 'fx-crack'];
const fxImages = new Map<FxSprite, HTMLImageElement>();
/** Sprites tinted to a colour, drawn once and reused. */
const tinted = new Map<string, HTMLCanvasElement>();

function loadFx(): void {
  if (fxImages.size) return;
  for (const id of FX_SPRITES) {
    const img = new Image();
    img.decoding = 'async';
    img.src = `${import.meta.env.BASE_URL}assets/fx/${id}.webp`;
    fxImages.set(id, img);
  }
}

function tint(id: FxSprite, color: string): HTMLCanvasElement | HTMLImageElement | null {
  const img = fxImages.get(id);
  if (!img || !img.complete || !img.naturalWidth) return null;
  const key = `${id}|${color}`;
  let c = tinted.get(key);
  if (!c) {
    c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const x = c.getContext('2d');
    if (!x) return img;
    x.drawImage(img, 0, 0);
    // Keep the sprite's light and shape, take the fighter's colour.
    x.globalCompositeOperation = 'source-atop';
    x.globalAlpha = 0.65;
    x.fillStyle = color;
    x.fillRect(0, 0, c.width, c.height);
    tinted.set(key, c);
  }
  return c;
}

/** One effect on the field. Positions are CSS pixels; `life` counts down from `max`. */
interface Fx {
  kind: 'sprite' | 'orb' | 'streak' | 'glow' | 'pillar' | 'stars';
  sprite?: FxSprite;
  color: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Projectiles fly from (x, y) to (tx, ty). */
  tx?: number;
  ty?: number;
  size: number;
  grow: number;
  rot: number;
  spin: number;
  life: number;
  max: number;
  /** Follows a fighter (stun stars, shield bubbles). */
  follow?: number;
}

const FX_CAP = 260;

function hex(n: number): string {
  return `#${n.toString(16).padStart(6, '0')}`;
}

/** A fighter's effect colour: a Guardian's accent, a companion's palette accent. */
function fighterColor(f: ArenaFighter): string {
  if (f.kind === 'guardian') return hex(getCharacter(f.id)?.accent ?? 0xffd27a);
  return getCompanionDef(f.id)?.art.palette.accent ?? '#ffd27a';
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
  color: string;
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
  private fx: Fx[] = [];

  constructor(battle: ArenaBattle, reduced: boolean) {
    this.reduced = reduced;
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'arena-stage';
    this.canvas.setAttribute('aria-hidden', 'true');
    this.ctx = this.canvas.getContext('2d');
    loadFx();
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
          color: fighterColor(u.fighter),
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

  // ---------------------------------------------------------------- effects API

  /** Where a fighter is now (feet), with its row's height. */
  private spot(index: number): { x: number; y: number; hf: number; fig: Fig } | null {
    const f = this.figs.get(index);
    if (!f) return null;
    const off = this.lunge(f);
    return { x: f.fx * this.w + off.x, y: f.fy * this.h + off.y, hf: this.figHeight() * f.fs, fig: f };
  }

  private add(fx: Fx): void {
    if (this.fx.length >= FX_CAP) this.fx.shift();
    this.fx.push(fx);
  }

  private burst(x: number, y: number, color: string, n: number, speed: number, sprite: FxSprite, size: number, life = 0.45): void {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.6;
      const v = speed * (0.6 + Math.random() * 0.6);
      this.add({ kind: 'sprite', sprite, color, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.2, size: size * (0.7 + Math.random() * 0.6), grow: -0.6, rot: a, spin: (Math.random() - 0.5) * 8, life, max: life });
    }
  }

  /** A shot in flight: arrows streak, magic flies as a glowing orb. */
  shot(from: number, to: number, magic: boolean): void {
    const a = this.spot(from);
    const b = this.spot(to);
    if (!a || !b) return;
    const ay = a.y - a.hf * 0.55;
    const by = b.y - b.hf * 0.55;
    const life = magic ? 0.28 : 0.2;
    this.add({ kind: magic ? 'orb' : 'streak', color: a.fig.color, x: a.x + a.fig.dir * a.hf * 0.2, y: ay, tx: b.x, ty: by, vx: 0, vy: 0, size: a.hf * (magic ? 0.12 : 0.05), grow: 0, rot: 0, spin: 0, life, max: life });
  }

  /** The impact on `to` from `from`: a painted slash for melee, a spark burst for shots, more for crits and ultimates. */
  impact(from: number, to: number, crit: boolean, source: 'attack' | 'ult' | 'burn'): void {
    const b = this.spot(to);
    const a = this.spot(from);
    if (!b) return;
    const color = a?.fig.color ?? '#ffffff';
    const x = b.x;
    const y = b.y - b.hf * 0.55;
    const hf = b.hf;
    if (source === 'burn') {
      if (!this.reduced) for (let i = 0; i < 3; i++) this.add({ kind: 'sprite', sprite: 'fx-ember', color: '#ff8a3c', x: x + (Math.random() - 0.5) * hf * 0.3, y: y + hf * 0.2, vx: (Math.random() - 0.5) * 20, vy: -60 - Math.random() * 40, size: hf * 0.07, grow: -0.5, rot: 0, spin: 0, life: 0.7, max: 0.7 });
      return;
    }
    const melee = a ? a.fig.unit.attackKind === 'melee' : true;
    const big = crit || source === 'ult';
    if (melee || source === 'ult') {
      const dir = a ? Math.sign(b.x - a.x) || 1 : 1;
      this.add({ kind: 'sprite', sprite: 'fx-slash', color, x, y, vx: 0, vy: 0, size: hf * (big ? 0.95 : 0.7), grow: 0.4, rot: dir > 0 ? -0.5 : Math.PI + 0.5, spin: dir * 1.5, life: 0.26, max: 0.26 });
    }
    if (!this.reduced) this.burst(x, y, color, big ? 10 : 6, hf * (big ? 3.2 : 2.2), 'fx-spark', hf * 0.18, 0.35);
    if (big) {
      this.add({ kind: 'sprite', sprite: 'fx-ring', color, x, y, vx: 0, vy: 0, size: hf * 0.4, grow: 3.2, rot: 0, spin: 0, life: 0.4, max: 0.4 });
      if (!this.reduced) this.burst(x, y, color, 5, hf * 2.6, 'fx-shard', hf * 0.12, 0.5);
    }
  }

  /** An ultimate: a pillar of light on the caster and a ring at its feet. */
  ultimate(index: number): void {
    const a = this.spot(index);
    if (!a) return;
    this.add({ kind: 'pillar', color: a.fig.color, x: a.x, y: a.y, vx: 0, vy: 0, size: a.hf, grow: 0, rot: 0, spin: 0, life: 0.8, max: 0.8 });
    this.add({ kind: 'sprite', sprite: 'fx-ring', color: a.fig.color, x: a.x, y: a.y, vx: 0, vy: 0, size: a.hf * 0.5, grow: 2.6, rot: 0, spin: 0, life: 0.6, max: 0.6 });
    if (!this.reduced) for (let i = 0; i < 10; i++) this.add({ kind: 'sprite', sprite: 'fx-spark', color: a.fig.color, x: a.x + (Math.random() - 0.5) * a.hf * 0.5, y: a.y - Math.random() * a.hf * 0.3, vx: (Math.random() - 0.5) * 30, vy: -a.hf * (1.2 + Math.random()), size: a.hf * 0.12, grow: -0.4, rot: -Math.PI / 2, spin: 0, life: 0.7, max: 0.7 });
  }

  heal(index: number): void {
    const a = this.spot(index);
    if (!a) return;
    this.add({ kind: 'glow', color: '#7dffa0', x: a.x, y: a.y - a.hf * 0.5, vx: 0, vy: 0, size: a.hf * 0.5, grow: 0.3, rot: 0, spin: 0, life: 0.5, max: 0.5 });
    if (!this.reduced) for (let i = 0; i < 6; i++) this.add({ kind: 'sprite', sprite: 'fx-star', color: '#8dffb0', x: a.x + (Math.random() - 0.5) * a.hf * 0.4, y: a.y - Math.random() * a.hf * 0.6, vx: 0, vy: -a.hf * 0.7, size: a.hf * 0.08, grow: -0.3, rot: 0, spin: 2, life: 0.7, max: 0.7 });
  }

  shield(index: number): void {
    const a = this.spot(index);
    if (!a) return;
    this.add({ kind: 'sprite', sprite: 'fx-bubble', color: '#bfe6ff', x: a.x, y: a.y - a.hf * 0.5, vx: 0, vy: 0, size: a.hf * 0.95, grow: 0.05, rot: 0, spin: 0, life: 0.9, max: 0.9, follow: index });
  }

  stun(index: number, seconds: number): void {
    const a = this.spot(index);
    if (!a) return;
    const life = Math.min(2.5, Math.max(0.6, seconds));
    this.add({ kind: 'stars', color: '#ffe680', x: a.x, y: a.y - a.hf * 1.02, vx: 0, vy: 0, size: a.hf * 0.16, grow: 0, rot: 0, spin: 5, life, max: life, follow: index });
  }

  drain(index: number): void {
    const a = this.spot(index);
    if (!a || this.reduced) return;
    for (let i = 0; i < 6; i++) this.add({ kind: 'sprite', sprite: 'fx-spark', color: '#c07bff', x: a.x + (Math.random() - 0.5) * a.hf * 0.4, y: a.y - a.hf * (0.3 + Math.random() * 0.5), vx: (Math.random() - 0.5) * 40, vy: -a.hf * 0.9, size: a.hf * 0.1, grow: -0.5, rot: -Math.PI / 2, spin: 0, life: 0.55, max: 0.55 });
  }

  revive(index: number): void {
    const a = this.spot(index);
    if (!a) return;
    this.add({ kind: 'pillar', color: '#fff2b0', x: a.x, y: a.y, vx: 0, vy: 0, size: a.hf * 1.2, grow: 0, rot: 0, spin: 0, life: 1, max: 1 });
  }

  taunt(index: number): void {
    const a = this.spot(index);
    if (!a) return;
    this.add({ kind: 'sprite', sprite: 'fx-ring', color: '#ff5a4a', x: a.x, y: a.y - a.hf * 0.1, vx: 0, vy: 0, size: a.hf * 0.4, grow: 3, rot: 0, spin: 0, life: 0.6, max: 0.6 });
  }

  death(index: number): void {
    const a = this.spot(index);
    if (!a || this.reduced) return;
    for (let i = 0; i < 7; i++) this.add({ kind: 'glow', color: '#b9aa9a', x: a.x + (Math.random() - 0.5) * a.hf * 0.5, y: a.y - Math.random() * a.hf * 0.15, vx: (Math.random() - 0.5) * 40, vy: -20 - Math.random() * 20, size: a.hf * 0.14, grow: 1.2, rot: 0, spin: 0, life: 0.8, max: 0.8 });
  }

  /** Moves and draws every effect. */
  private drawFx(ctx: CanvasRenderingContext2D, dt: number, now: number): void {
    const keep: Fx[] = [];
    for (const e of this.fx) {
      e.life -= dt;
      if (e.life <= 0) continue;
      keep.push(e);
      const k = 1 - e.life / e.max;
      if (e.follow !== undefined) {
        const s = this.spot(e.follow);
        if (s) {
          e.x = s.x;
          e.y = e.kind === 'stars' ? s.y - s.hf * 1.02 : s.y - s.hf * 0.5;
        }
      }
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      e.rot += e.spin * dt;
      e.size *= 1 + e.grow * dt;
      const fade = Math.min(1, e.life / Math.max(0.12, e.max * 0.4));
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      switch (e.kind) {
        case 'sprite': {
          const img = e.sprite ? tint(e.sprite, e.color) : null;
          if (!img) break;
          const w = e.size;
          const hgt = w * ((img.height || 1) / (img.width || 1));
          ctx.globalAlpha = fade;
          ctx.translate(e.x, e.y);
          ctx.rotate(e.rot);
          ctx.drawImage(img, -w / 2, -hgt / 2, w, hgt);
          break;
        }
        case 'orb':
        case 'streak': {
          const tx = e.tx ?? e.x;
          const ty = e.ty ?? e.y;
          const p = Math.min(1, k);
          const x = e.x + (tx - e.x) * p;
          const y = e.y + (ty - e.y) * p;
          if (e.kind === 'streak') {
            const tail = 0.35;
            const px = e.x + (tx - e.x) * Math.max(0, p - tail);
            const py = e.y + (ty - e.y) * Math.max(0, p - tail);
            const g = ctx.createLinearGradient(px, py, x, y);
            g.addColorStop(0, 'rgba(255,255,255,0)');
            g.addColorStop(1, e.color);
            ctx.strokeStyle = g;
            ctx.lineWidth = e.size;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(x, y);
            ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(x, y, e.size * 0.6, 0, Math.PI * 2);
            ctx.fill();
          } else {
            const r = e.size * (1 + 0.15 * Math.sin(now / 40));
            const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.2);
            g.addColorStop(0, '#ffffff');
            g.addColorStop(0.35, e.color);
            g.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(x, y, r * 2.2, 0, Math.PI * 2);
            ctx.fill();
            if (!this.reduced && Math.random() < 0.6) this.add({ kind: 'sprite', sprite: 'fx-spark', color: e.color, x, y, vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.5) * 30, size: e.size * 0.9, grow: -1, rot: Math.random() * 6, spin: 0, life: 0.2, max: 0.2 });
          }
          break;
        }
        case 'glow': {
          const g = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, e.size);
          g.addColorStop(0, e.color);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.globalAlpha = fade * 0.7;
          ctx.globalCompositeOperation = e.color === '#b9aa9a' ? 'source-over' : 'lighter';
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'pillar': {
          const w = e.size * 0.5 * (1 - k * 0.4);
          const top = e.y - e.size * 2.2;
          const g = ctx.createLinearGradient(e.x - w, 0, e.x + w, 0);
          g.addColorStop(0, 'rgba(0,0,0,0)');
          g.addColorStop(0.5, e.color);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.globalAlpha = Math.sin(Math.min(1, k * 1.4) * Math.PI) * 0.75;
          ctx.fillStyle = g;
          ctx.fillRect(e.x - w, top, w * 2, e.y - top);
          break;
        }
        case 'stars': {
          const img = tint('fx-star', e.color);
          if (!img) break;
          ctx.globalAlpha = fade;
          for (let i = 0; i < 3; i++) {
            const a = e.rot + (i * Math.PI * 2) / 3;
            const sx = e.x + Math.cos(a) * e.size * 1.6;
            const sy = e.y + Math.sin(a) * e.size * 0.45;
            ctx.drawImage(img, sx - e.size / 2, sy - e.size / 2, e.size, e.size);
          }
          break;
        }
      }
      ctx.restore();
    }
    this.fx = keep;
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
    this.drawFx(ctx, dt, now);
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
