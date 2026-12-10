/**
 * Rift Boss mechanics: the hands-on part of each Rift Boss, as plain rules with no DOM. The Rift simulation creates
 * one per boss fight, ticks it, asks it how much damage gets through the boss's guard, and passes player inputs to
 * it. The overlay reads the same state to draw glyphs, eggs, gears, runes and so on.
 */
import { RIFT, type RiftMechanic } from '../../content/rift';


/** Everything a mechanic may ask of the fight around it. */
export interface MechCtx {
  rng(): number;
  /** Run seconds (pauses with the run). */
  now: number;
  has(id: string): boolean;
  /** Heals the boss by a share of its maximum health. */
  heal(share: number): void;
  /** Aimed damage: a share of the boss's maximum health, through the open guard. */
  burst(share: number): void;
  /** An aimed tap at the boss (it skips the guard). True when it landed. */
  tap(): boolean;
  emit(result: 'hit' | 'miss' | 'open'): void;
  /** Too many misses: the fight is lost (one-use saves still apply). */
  fail(): void;
  notice(message: string): void;
  /** Multiplies timing windows (Steady Hand widens; Blindfold narrows). */
  wide: number;
}

export type RiftInput =
  | { kind: 'glyph'; index: number }
  | { kind: 'twin'; side: number }
  | { kind: 'beat' }
  | { kind: 'egg'; id: number }
  | { kind: 'gear'; index: number }
  | { kind: 'rune'; dirs: string }
  | { kind: 'mash' }
  | { kind: 'orb' }
  | { kind: 'side'; side: number };

export interface GlyphMech {
  kind: 'glyph';
  uid: number;
  /** Glyph spots, as shares of the battle area (0..1). */
  glyphs: { x: number; y: number }[];
  next: number;
  /** Seconds left to finish the sequence, or of the break between sequences. */
  timer: number;
  window: number;
  phase: 'show' | 'rest' | 'open' | 'shielded';
  mistakes: number;
  /** Grace: one wrong input per sequence is forgiven. */
  forgiven: boolean;
}

export interface TwinsMech {
  kind: 'twins';
  uid: number;
  /** 0 = left, 1 = right. */
  real: 0 | 1;
  swapIn: number;
  swapEvery: number;
  /** Seconds the twins spend shuffling before the new real side settles. */
  shuffling: number;
  /** The fake's tell: it flickers for a moment every `flickerEvery` seconds. */
  flickerEvery: number;
  mistakes: number;
}

export interface StormMech {
  kind: 'storm';
  uid: number;
  /** Run seconds of the next beat, the beat length and the hit window either side of it. */
  nextBeat: number;
  period: number;
  window: number;
  /** Seconds of stun left after a perfect beat. */
  stun: number;
  beatHit: boolean;
  mistakes: number;
  perfects: number;
}

export interface HiveMech {
  kind: 'hive';
  uid: number;
  eggs: { id: number; x: number; y: number; left: number; max: number; hits: number }[];
  nextId: number;
  spawnIn: number;
  spawnEvery: number;
  /** Seconds an egg takes to hatch, and taps each egg needs. */
  hatch: number;
  need: number;
  mistakes: number;
}

/** Clockwork Titan (gears) and Bone Choir (skulls): watch a pattern, repeat it. */
export interface SequenceMech {
  kind: 'sequence';
  variant: 'gears' | 'choir';
  uid: number;
  pattern: number[];
  phase: 'show' | 'input' | 'open' | 'closed';
  /** Seconds into the show, or left of the input, open or closed phase. */
  t: number;
  step: number;
  /** How many times the pattern plays (Memory Palace adds one). */
  plays: number;
  next: number;
  /** Bone Choir: the pattern grows after each success, and `maxMisses` misses lose the fight. */
  grow: boolean;
  maxMisses: number;
  mistakes: number;
  forgiven: boolean;
}

export interface RuneMech {
  kind: 'rune';
  uid: number;
  /** Directions, one letter each: U, D, L, R. */
  rune: string;
  phase: 'draw' | 'input' | 'open' | 'shielded';
  t: number;
  mistakes: number;
  forgiven: boolean;
}

export interface FrostMech {
  kind: 'frost';
  uid: number;
  /** Armour plates (0 to 3); at 0 the guard is open until a plate grows back. */
  armour: number;
  regrowIn: number;
  orb: { x: number; y: number; left: number } | null;
  orbIn: number;
  /** Seconds left to break free while frozen (taps do nothing), and mashes still needed. */
  frozen: number;
  mash: number;
  freezeIn: number;
  mistakes: number;
}

export interface SerpentMech {
  kind: 'serpent';
  uid: number;
  /** The side about to be struck (0 left, 1 right), or null between strikes. */
  side: 0 | 1 | null;
  warn: number;
  warnFor: number;
  safe: boolean;
  strikeIn: number;
  /** Seconds the serpent stays open after a dodge. */
  counter: number;
  strikes: number;
  /** Earlier mechanics return: a short glyph set between strikes. */
  glyph: GlyphMech | null;
  mistakes: number;
}

export interface SovereignMech {
  kind: 'sovereign';
  uid: number;
  /** 0..4: glyphs, twins, storm, hive, choir. */
  phase: number;
  sub: RiftMech;
  mistakes: number;
}

export type RiftMech = GlyphMech | TwinsMech | StormMech | HiveMech | SequenceMech | RuneMech | FrostMech | SerpentMech | SovereignMech;

export const SOVEREIGN_PHASES: RiftMechanic[] = ['glyph', 'twins', 'storm', 'hive', 'choir'];
const SOVEREIGN_NAMES = ['The Seal', 'The Mirror', 'The Storm', 'The Brood', 'The Choir'];

// ------------------------------------------------------------------ Creating

export function createMech(mechanic: RiftMechanic, tier: number, uid: number, ctx: MechCtx): RiftMech {
  const t = tier;
  const wide = ctx.wide;
  switch (mechanic) {
    case 'glyph': {
      const window = Math.max(2.6, 6.5 - 0.9 * (t - 1)) * wide;
      return { kind: 'glyph', uid, glyphs: placeSpots(ctx, Math.min(7, 3 + t)), next: 0, timer: 1.4, window, phase: 'rest', mistakes: 0, forgiven: false };
    }
    case 'twins': {
      const every = Math.max(3, 7 - 1.4 * (t - 1));
      const flicker = Math.max(0.9, 1.4 + 0.3 * (t - 1)) / (ctx.has('true-sight') ? 2 : 1);
      return { kind: 'twins', uid, real: ctx.rng() < 0.5 ? 0 : 1, swapIn: every, swapEvery: every, shuffling: 0, flickerEvery: flicker, mistakes: 0 };
    }
    case 'storm': {
      const period = Math.max(0.7, 1.3 - 0.18 * (t - 1));
      return { kind: 'storm', uid, nextBeat: ctx.now + 1.5, period, window: Math.max(0.12, 0.24 - 0.035 * (t - 1)) * wide, stun: 0, beatHit: false, mistakes: 0, perfects: 0 };
    }
    case 'hive': {
      const need = Math.max(1, Math.round((t >= 3 ? 2 : 1) * (ctx.has('quick-hands') ? 0.75 : 1)));
      return { kind: 'hive', uid, eggs: [], nextId: 1, spawnIn: 1, spawnEvery: Math.max(0.9, 1.7 - 0.25 * (t - 1)), hatch: Math.max(2.2, 4.2 - 0.6 * (t - 1)) * wide, need, mistakes: 0 };
    }
    case 'gears':
    case 'choir': {
      const choir = mechanic === 'choir';
      const len = choir ? 3 + Math.max(0, t - 2) : 3 + t;
      return {
        kind: 'sequence',
        variant: choir ? 'choir' : 'gears',
        uid,
        pattern: pattern(ctx, len),
        phase: 'show',
        t: -1,
        step: Math.max(0.42, (choir ? 0.7 : 0.6) - 0.06 * (t - 1)) * Math.max(1, wide),
        plays: ctx.has('memory-palace') ? 2 : 1,
        next: 0,
        grow: choir,
        maxMisses: choir ? 3 : 0,
        mistakes: 0,
        forgiven: false,
      };
    }
    case 'rune':
      return { kind: 'rune', uid, rune: rune(ctx, Math.min(6, 2 + t)), phase: 'draw', t: 0, mistakes: 0, forgiven: false };
    case 'frost':
      return { kind: 'frost', uid, armour: 3, regrowIn: 0, orb: null, orbIn: 2, frozen: 0, mash: 0, freezeIn: 6, mistakes: 0 };
    case 'serpent':
      return { kind: 'serpent', uid, side: null, warn: 0, warnFor: Math.max(0.8, 1.5 - 0.15 * (t - 1)) * wide, safe: false, strikeIn: 2, counter: 0, strikes: 0, glyph: null, mistakes: 0 };
    case 'sovereign':
      return { kind: 'sovereign', uid, phase: 0, sub: createMech(SOVEREIGN_PHASES[0], 4, uid, ctx), mistakes: 0 };
  }
}

function placeSpots(ctx: MechCtx, n: number): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  for (let i = 0; i < n; i++) {
    for (let tries = 0; tries < 30; tries++) {
      const p = { x: 0.16 + ctx.rng() * 0.68, y: 0.16 + ctx.rng() * 0.56 };
      if (out.every((q) => Math.hypot(q.x - p.x, q.y - p.y) > 0.17)) {
        out.push(p);
        break;
      }
    }
  }
  return out;
}

function pattern(ctx: MechCtx, len: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < len; i++) {
    let n = Math.floor(ctx.rng() * 4) % 4;
    if (n === out[i - 1]) n = (n + 1 + (Math.floor(ctx.rng() * 3) % 3)) % 4;
    out.push(n);
  }
  return out;
}

const OPPOSITE: Record<string, string> = { U: 'D', D: 'U', L: 'R', R: 'L' };

function rune(ctx: MechCtx, len: number): string {
  let out = '';
  for (let i = 0; i < len; i++) {
    const options = 'UDLR'.split('').filter((d) => d !== out[i - 1] && d !== OPPOSITE[out[i - 1] ?? '']);
    out += options[Math.floor(ctx.rng() * options.length) % options.length];
  }
  return out;
}

/** Seconds the rune is drawn before the player may answer it. */
export function runeDrawSeconds(m: RuneMech): number {
  return 0.45 * m.rune.length + 0.4;
}

/** Seconds of a sequence's show, all plays included. */
export function showSeconds(m: SequenceMech): number {
  return m.pattern.length * m.step * m.plays + 0.3;
}

/** The gear or skull lit right now during a show, if any. */
export function litNow(m: SequenceMech): number | null {
  if (m.phase !== 'show' || m.t < 0) return null;
  const i = Math.floor(m.t / m.step);
  if (i >= m.pattern.length * m.plays || m.t % m.step > m.step * 0.72) return null;
  return m.pattern[i % m.pattern.length];
}

// ------------------------------------------------------------------ Ticking

/** Advances the mechanic. `hpShare` is the boss's health as a share of its maximum. */
export function tickMech(m: RiftMech, dt: number, hpShare: number, ctx: MechCtx): void {
  switch (m.kind) {
    case 'glyph':
      return tickGlyph(m, dt, ctx);
    case 'twins':
      if (m.shuffling > 0) {
        m.shuffling = Math.max(0, m.shuffling - dt);
        if (m.shuffling === 0) m.real = ctx.rng() < 0.5 ? 0 : 1;
        return;
      }
      m.swapIn -= dt;
      if (m.swapIn <= 0) {
        m.shuffling = 0.9;
        m.swapIn = m.swapEvery;
      }
      return;
    case 'storm':
      m.stun = Math.max(0, m.stun - dt);
      if (ctx.now > m.nextBeat + m.window) {
        if (!m.beatHit) ctx.heal(0.01);
        m.nextBeat += m.period;
        m.beatHit = false;
      }
      return;
    case 'hive':
      m.spawnIn -= dt;
      if (m.spawnIn <= 0 && m.eggs.length < 5) {
        m.spawnIn = m.spawnEvery;
        const [p] = placeSpots(ctx, 1);
        if (p && m.eggs.every((e) => Math.hypot(e.x - p.x, e.y - p.y) > 0.14)) m.eggs.push({ id: m.nextId++, x: p.x, y: p.y, left: m.hatch, max: m.hatch, hits: 0 });
      }
      for (const e of m.eggs) e.left -= dt;
      for (let hatched = m.eggs.filter((x) => x.left <= 0).length; hatched > 0; hatched--) {
        m.mistakes++;
        ctx.heal(0.035);
        ctx.emit('miss');
      }
      m.eggs = m.eggs.filter((e) => e.left > 0);
      return;
    case 'sequence':
      return tickSequence(m, dt, ctx);
    case 'rune':
      m.t += dt;
      if (m.phase === 'draw' && m.t >= runeDrawSeconds(m)) {
        m.phase = 'input';
        m.t = 0;
      } else if (m.phase === 'input' && m.t >= 7 * ctx.wide) {
        newRune(m, ctx);
      } else if (m.phase === 'open' && m.t >= 5) {
        newRune(m, ctx);
      } else if (m.phase === 'shielded' && m.t >= 1.5) {
        newRune(m, ctx);
      }
      return;
    case 'frost':
      return tickFrost(m, dt, ctx);
    case 'serpent':
      return tickSerpent(m, dt, ctx);
    case 'sovereign': {
      const phase = Math.min(4, Math.max(0, Math.floor((1 - hpShare) * 5)));
      if (phase > m.phase) {
        m.phase = phase;
        m.mistakes += mistakesOf(m.sub);
        m.sub = createMech(SOVEREIGN_PHASES[phase], 4, m.uid, ctx);
        ctx.notice(`Rift Sovereign: ${SOVEREIGN_NAMES[phase]}`);
        ctx.emit('open');
      }
      return tickMech(m.sub, dt, hpShare, ctx);
    }
  }
}

function tickGlyph(m: GlyphMech, dt: number, ctx: MechCtx): void {
  m.timer -= dt;
  if (m.timer > 0) return;
  if (m.phase === 'show') {
    // Too slow: the glyphs fade and come back elsewhere.
    m.phase = 'rest';
    m.timer = 1;
  } else {
    m.phase = 'show';
    m.glyphs = placeSpots(ctx, m.glyphs.length);
    m.next = 0;
    m.forgiven = false;
    m.timer = m.window;
  }
}

function tickSequence(m: SequenceMech, dt: number, ctx: MechCtx): void {
  m.t += dt;
  if (m.phase === 'show' && m.t >= showSeconds(m)) {
    m.phase = 'input';
    m.t = 0;
    m.next = 0;
    m.forgiven = false;
  } else if (m.phase === 'input' && m.t >= (3 + 0.8 * m.pattern.length) * ctx.wide) {
    sequenceMiss(m, ctx);
  } else if ((m.phase === 'open' && m.t >= 5) || (m.phase === 'closed' && m.t >= 1.4)) {
    m.phase = 'show';
    m.t = -0.6;
    if (!m.grow) m.pattern = pattern(ctx, m.pattern.length);
  }
}

function sequenceMiss(m: SequenceMech, ctx: MechCtx): void {
  m.mistakes++;
  ctx.emit('miss');
  if (m.maxMisses > 0 && m.mistakes >= m.maxMisses) {
    m.mistakes = 0;
    ctx.fail();
    return;
  }
  m.phase = 'closed';
  m.t = 0;
  if (m.grow) m.pattern = pattern(ctx, m.pattern.length);
}

function newRune(m: RuneMech, ctx: MechCtx): void {
  m.rune = rune(ctx, m.rune.length);
  m.phase = 'draw';
  m.t = 0;
  m.forgiven = false;
}

function tickFrost(m: FrostMech, dt: number, ctx: MechCtx): void {
  if (m.armour < 3) {
    m.regrowIn -= dt;
    if (m.regrowIn <= 0) {
      m.armour++;
      m.regrowIn = 7;
    }
  }
  if (m.orb) {
    m.orb.left -= dt;
    if (m.orb.left <= 0) m.orb = null;
  } else {
    m.orbIn -= dt;
    if (m.orbIn <= 0 && m.armour > 0) {
      const [p] = placeSpots(ctx, 1);
      m.orb = p ? { x: p.x, y: p.y, left: 2.6 * ctx.wide } : null;
      m.orbIn = 2.6;
    }
  }
  if (m.frozen > 0) {
    m.frozen -= dt;
    if (m.frozen <= 0) {
      // Still frozen when the cold sets in: it heals.
      m.frozen = 0;
      m.mash = 0;
      m.mistakes++;
      ctx.heal(0.04);
      ctx.emit('miss');
    }
  } else {
    m.freezeIn -= dt;
    if (m.freezeIn <= 0) {
      m.frozen = 3.2 * ctx.wide;
      m.mash = Math.round(14 * (ctx.has('quick-hands') ? 0.75 : 1));
      m.freezeIn = 11;
    }
  }
}

function tickSerpent(m: SerpentMech, dt: number, ctx: MechCtx): void {
  m.counter = Math.max(0, m.counter - dt);
  if (m.glyph) {
    const before = m.glyph.phase;
    tickGlyph(m.glyph, dt, ctx);
    // One glyph set, then back to strikes.
    if (before !== 'rest' && m.glyph.phase !== before) m.glyph = null;
    return;
  }
  if (m.side !== null) {
    m.warn -= dt;
    if (m.warn > 0) return;
    if (m.safe) {
      m.counter = 2.6;
      ctx.emit('open');
    } else {
      m.mistakes++;
      ctx.heal(0.04);
      ctx.emit('miss');
    }
    m.side = null;
    m.strikes++;
    m.strikeIn = 1.1;
    if (m.strikes % 3 === 0) m.glyph = { kind: 'glyph', uid: m.uid, glyphs: placeSpots(ctx, 3), next: 0, timer: 0.6, window: 3.6 * ctx.wide, phase: 'rest', mistakes: 0, forgiven: false };
    return;
  }
  m.strikeIn -= dt;
  if (m.strikeIn <= 0) {
    m.side = ctx.rng() < 0.5 ? 0 : 1;
    m.warn = m.warnFor;
    m.safe = false;
  }
}

// ------------------------------------------------------------------ Guard and inputs

/** Share of a hit that gets through the guard. `aimed` hits come through a boss input and skip it. */
export function guardOf(m: RiftMech, ally: boolean, aimed: boolean, ctx: MechCtx): number {
  const GUARD_UP = RIFT.guardUp;
  const open = RIFT.guardDown * (ctx.has('exposed') ? 1.4 : 1);
  if (aimed) return open;
  switch (m.kind) {
    case 'glyph':
      return m.phase === 'open' ? open : GUARD_UP;
    case 'storm':
      return m.stun > 0 ? open : GUARD_UP * 4;
    case 'twins':
      // Companions strike both, so half lands; a tap that did not pick a twin glances off.
      return ally ? 0.4 : 0.12;
    case 'hive':
      return m.eggs.length === 0 ? open : 0.35;
    case 'sequence':
      return m.phase === 'open' ? open : GUARD_UP;
    case 'rune':
      return m.phase === 'open' ? open : GUARD_UP;
    case 'frost':
      return [open, 0.45, 0.2, GUARD_UP][m.armour] ?? GUARD_UP;
    case 'serpent':
      return m.counter > 0 || m.glyph?.phase === 'open' ? open : GUARD_UP * 2;
    case 'sovereign':
      return guardOf(m.sub, ally, aimed, ctx);
  }
}

/** Taps do nothing while frozen by the Frost Colossus. */
export function blocksTaps(m: RiftMech | null): boolean {
  if (!m) return false;
  if (m.kind === 'sovereign') return blocksTaps(m.sub);
  return m.kind === 'frost' && m.frozen > 0;
}

export function mistakesOf(m: RiftMech): number {
  return m.kind === 'sovereign' ? m.mistakes + mistakesOf(m.sub) : m.mistakes;
}

/** The innermost mechanic (the Sovereign's current phase, or the mechanic itself). */
export function activeMech(m: RiftMech): Exclude<RiftMech, SovereignMech> {
  return m.kind === 'sovereign' ? activeMech(m.sub) : m;
}

/** Handles one player input. True when it was right. */
export function inputMech(m: RiftMech, input: RiftInput, ctx: MechCtx): boolean {
  switch (m.kind) {
    case 'sovereign':
      return inputMech(m.sub, input, ctx);
    case 'glyph':
      return input.kind === 'glyph' && glyphInput(m, input.index, ctx);
    case 'twins': {
      if (input.kind !== 'twin' || m.shuffling > 0) return false;
      if (input.side !== m.real) {
        m.mistakes++;
        if (!ctx.has('true-sight')) ctx.heal(0.03);
        ctx.emit('miss');
        return false;
      }
      const hit = ctx.tap();
      if (hit) ctx.emit('hit');
      return hit;
    }
    case 'storm': {
      if (input.kind !== 'beat') return false;
      const prev = m.nextBeat - m.period;
      const off = Math.min(Math.abs(ctx.now - m.nextBeat), Math.abs(ctx.now - prev));
      if (off <= m.window && !m.beatHit) {
        m.beatHit = true;
        m.perfects++;
        m.stun = 1.6;
        if (ctx.has('perfect-rhythm') && off <= m.window * 0.35) ctx.burst(0.012);
        ctx.emit('open');
        return true;
      }
      m.mistakes++;
      ctx.heal(0.02);
      ctx.emit('miss');
      return false;
    }
    case 'hive': {
      if (input.kind !== 'egg') return false;
      const egg = m.eggs.find((e) => e.id === input.id);
      if (!egg) return false;
      egg.hits++;
      if (egg.hits < m.need) {
        ctx.emit('hit');
        return true;
      }
      m.eggs = m.eggs.filter((e) => e !== egg);
      ctx.burst(0.004);
      ctx.emit(m.eggs.length === 0 ? 'open' : 'hit');
      return true;
    }
    case 'sequence': {
      if (input.kind !== 'gear' || m.phase !== 'input') return false;
      if (input.index !== m.pattern[m.next]) {
        if (ctx.has('grace') && !m.forgiven) {
          m.forgiven = true;
          ctx.emit('miss');
          return false;
        }
        sequenceMiss(m, ctx);
        return false;
      }
      m.next++;
      ctx.burst(0.003 * (ctx.has('glyph-breaker') ? 4 : 1));
      if (m.next >= m.pattern.length) {
        m.phase = 'open';
        m.t = 0;
        if (m.grow) m.pattern = [...m.pattern, ...pattern(ctx, 1)].slice(0, 9);
        ctx.emit('open');
      } else ctx.emit('hit');
      return true;
    }
    case 'rune': {
      if (input.kind !== 'rune' || m.phase !== 'input') return false;
      if (input.dirs !== m.rune) {
        if (ctx.has('grace') && !m.forgiven) {
          m.forgiven = true;
          ctx.emit('miss');
          return false;
        }
        m.mistakes++;
        m.phase = 'shielded';
        m.t = 0;
        ctx.emit('miss');
        return false;
      }
      m.phase = 'open';
      m.t = 0;
      ctx.burst(0.01 * (ctx.has('glyph-breaker') ? 3 : 1));
      ctx.emit('open');
      return true;
    }
    case 'frost': {
      if (input.kind === 'mash') {
        if (m.frozen <= 0) return false;
        m.mash--;
        if (m.mash <= 0) {
          m.frozen = 0;
          ctx.emit('open');
        }
        return true;
      }
      if (input.kind !== 'orb' || !m.orb || m.frozen > 0) return false;
      m.orb = null;
      m.armour = Math.max(0, m.armour - 1);
      m.regrowIn = 7;
      ctx.burst(0.003);
      ctx.emit(m.armour === 0 ? 'open' : 'hit');
      return true;
    }
    case 'serpent': {
      if (input.kind === 'glyph' && m.glyph) return glyphInput(m.glyph, input.index, ctx);
      if (input.kind !== 'side' || m.side === null) return false;
      if (input.side === m.side) {
        m.safe = false;
        m.mistakes++;
        ctx.emit('miss');
        return false;
      }
      m.safe = true;
      ctx.emit('hit');
      return true;
    }
  }
}

function glyphInput(m: GlyphMech, index: number, ctx: MechCtx): boolean {
  if (m.phase !== 'show') return false;
  if (index !== m.next) {
    if (ctx.has('grace') && !m.forgiven) {
      m.forgiven = true;
      ctx.emit('miss');
      return false;
    }
    m.mistakes++;
    m.phase = 'shielded';
    m.timer = 2;
    ctx.emit('miss');
    return false;
  }
  m.next++;
  ctx.burst(0.006 * (ctx.has('glyph-breaker') ? 10 : 1));
  if (m.next >= m.glyphs.length) {
    m.phase = 'open';
    m.timer = 5;
    ctx.emit('open');
  } else ctx.emit('hit');
  return true;
}
