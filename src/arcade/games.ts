export type Rng = () => number;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** Common surface the overlay drives: advance time, read progress, ask for the normalised result. */
export interface ArcadeRound {
  readonly done: boolean;
  update(dt: number): void;
  /** Result from 0 (nothing) to 1 (flawless). */
  perf(): number;
  scoreLabel(): string;
  /** Ends the round now, keeping what has been earned so far. */
  finish(): void;
}

/** Combo multiplier shared by the score-chasing games: x2 at 5 in a row, x3 at 10, x4 at 15. */
export function comboMultiplier(combo: number): number {
  return Math.min(4, 1 + Math.floor(combo / 5));
}

// ---------------------------------------------------------------------------------------------------------------
// Gem Rush

export type OrbKind = 'gem' | 'gold' | 'bomb' | 'time';

export interface Orb {
  id: number;
  x: number;
  y: number;
  kind: OrbKind;
  life: number;
  maxLife: number;
}

export interface OrbTap {
  kind: OrbKind;
  /** Points added (negative for a bomb). */
  points: number;
  multiplier: number;
  combo: number;
}

export const ORB_RUSH = { seconds: 25, targetScore: 160, maxOrbs: 7, timeBonus: 2, bombPenalty: 3 };

/** Pop gems before they fade. Chain pops for a combo, grab clocks for time, dodge bombs. */
export class OrbRush implements ArcadeRound {
  orbs: Orb[] = [];
  score = 0;
  popped = 0;
  missed = 0;
  combo = 0;
  bestCombo = 0;
  timeLeft = ORB_RUSH.seconds;
  private spawnTimer = 0.3;
  private nextId = 1;
  private elapsed = 0;
  private ended = false;
  private rng: Rng;
  private expired: Orb[] = [];

  constructor(rng: Rng = Math.random) {
    this.rng = rng;
  }

  get done(): boolean {
    return this.ended || this.timeLeft <= 0;
  }

  get multiplier(): number {
    return comboMultiplier(this.combo);
  }

  /** Total seconds on the clock, including time bonuses, so a view can draw a bar. */
  get clockSeconds(): number {
    return ORB_RUSH.seconds;
  }

  update(dt: number): void {
    if (this.done) return;
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    this.elapsed += dt;
    for (const orb of this.orbs) orb.life -= dt;
    const faded = this.orbs.filter((o) => o.life <= 0);
    if (faded.length > 0) {
      this.orbs = this.orbs.filter((o) => o.life > 0);
      for (const orb of faded) {
        this.expired.push(orb);
        if (orb.kind === 'gem' || orb.kind === 'gold') {
          this.missed++;
          this.combo = 0;
        }
      }
    }
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && !this.done) {
      this.spawn();
      const pace = clamp01(this.elapsed / ORB_RUSH.seconds);
      this.spawnTimer = 0.58 - 0.26 * pace + this.rng() * 0.1;
    }
  }

  private pickSpot(): { x: number; y: number } {
    let best = { x: 0.5, y: 0.5 };
    let bestGap = -1;
    for (let attempt = 0; attempt < 6; attempt++) {
      const spot = { x: 0.12 + this.rng() * 0.76, y: 0.12 + this.rng() * 0.76 };
      const gap = this.orbs.reduce((min, o) => Math.min(min, Math.hypot(o.x - spot.x, o.y - spot.y)), 1);
      if (gap > bestGap) {
        best = spot;
        bestGap = gap;
      }
      if (gap > 0.22) break;
    }
    return best;
  }

  private spawn(): void {
    if (this.orbs.length >= ORB_RUSH.maxOrbs) return;
    const roll = this.rng();
    const kind: OrbKind = roll < 0.13 ? 'bomb' : roll < 0.19 ? 'time' : roll < 0.31 ? 'gold' : 'gem';
    const pace = clamp01(this.elapsed / ORB_RUSH.seconds);
    const base = kind === 'gold' ? 1.15 : kind === 'time' ? 1.4 : 1.75;
    const maxLife = base - 0.45 * pace;
    const spot = this.pickSpot();
    this.orbs.push({ id: this.nextId++, ...spot, kind, life: maxLife, maxLife });
  }

  /** Returns what the tap was worth, or null if the orb is already gone. */
  tap(id: number): OrbTap | null {
    if (this.done) return null;
    const index = this.orbs.findIndex((o) => o.id === id);
    if (index < 0) return null;
    const [orb] = this.orbs.splice(index, 1);
    if (orb.kind === 'bomb') {
      this.combo = 0;
      this.score = Math.max(0, this.score - ORB_RUSH.bombPenalty);
      return { kind: 'bomb', points: -ORB_RUSH.bombPenalty, multiplier: 1, combo: 0 };
    }
    this.combo++;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    this.popped++;
    const multiplier = this.multiplier;
    if (orb.kind === 'time') {
      this.timeLeft = Math.min(ORB_RUSH.seconds, this.timeLeft + ORB_RUSH.timeBonus);
      this.score += multiplier;
      return { kind: 'time', points: multiplier, multiplier, combo: this.combo };
    }
    const points = (orb.kind === 'gold' ? 3 : 1) * multiplier;
    this.score += points;
    return { kind: orb.kind, points, multiplier, combo: this.combo };
  }

  /** Orbs that faded unpopped since the view last asked, so it can show a puff. */
  drainExpired(): Orb[] {
    const out = this.expired;
    this.expired = [];
    return out;
  }

  finish(): void {
    this.ended = true;
  }

  perf(): number {
    return clamp01(this.score / ORB_RUSH.targetScore);
  }

  scoreLabel(): string {
    return `${this.score} pts`;
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Rune Echo

export const RUNE_ECHO = { runes: 4, startLength: 3, maxRounds: 8, lives: 3, gapSeconds: 0.16, pauseSeconds: 0.8 };

export type RunePhase = 'intro' | 'showing' | 'input' | 'between' | 'done';

/** Memory game: repeat a growing sequence of runes. A wrong rune costs a heart and replays the pattern. */
export class RuneEcho implements ArcadeRound {
  readonly sequence: number[];
  phase: RunePhase = 'intro';
  round = 1;
  roundsCompleted = 0;
  lives = RUNE_ECHO.lives;
  mistakes = 0;
  /** True once the last heart is gone. */
  failed = false;
  /** Rune currently lit by the demonstration, or -1. */
  lit = -1;
  /** Rune the player last pressed, for feedback. */
  pressedLast = -1;
  /** How many runes of the current round have been entered correctly. */
  inputIndex = 0;
  private showIndex = 0;
  private timer = 0.5;
  private showingLit = false;

  constructor(rng: Rng = Math.random) {
    const total = RUNE_ECHO.startLength + RUNE_ECHO.maxRounds - 1;
    this.sequence = Array.from({ length: total }, () => Math.floor(rng() * RUNE_ECHO.runes) % RUNE_ECHO.runes);
  }

  get done(): boolean {
    return this.phase === 'done';
  }

  get roundLength(): number {
    return RUNE_ECHO.startLength + this.round - 1;
  }

  /** The demonstration speeds up as the rounds go on. */
  get litSeconds(): number {
    return Math.max(0.3, 0.5 - 0.025 * (this.round - 1));
  }

  update(dt: number): void {
    if (this.phase === 'done' || this.phase === 'input') return;
    this.timer -= dt;
    if (this.timer > 0) return;
    if (this.phase === 'intro' || this.phase === 'between') {
      this.phase = 'showing';
      this.showIndex = 0;
      this.showingLit = false;
      this.timer = 0;
    }
    if (this.phase === 'showing') {
      if (!this.showingLit) {
        if (this.showIndex >= this.roundLength) {
          this.phase = 'input';
          this.lit = -1;
          this.inputIndex = 0;
          return;
        }
        this.lit = this.sequence[this.showIndex];
        this.showingLit = true;
        this.timer = this.litSeconds;
      } else {
        this.lit = -1;
        this.showingLit = false;
        this.showIndex++;
        this.timer = RUNE_ECHO.gapSeconds;
      }
    }
  }

  /** Returns true when the press was the right rune. Presses outside the input phase are ignored. */
  press(rune: number): boolean | null {
    if (this.phase !== 'input') return null;
    this.pressedLast = rune;
    if (rune !== this.sequence[this.inputIndex]) {
      this.mistakes++;
      this.lives--;
      this.inputIndex = 0;
      if (this.lives <= 0) {
        this.failed = true;
        this.phase = 'done';
      } else {
        this.phase = 'between';
        this.timer = RUNE_ECHO.pauseSeconds;
      }
      return false;
    }
    this.inputIndex++;
    if (this.inputIndex >= this.roundLength) {
      this.roundsCompleted++;
      if (this.roundsCompleted >= RUNE_ECHO.maxRounds) {
        this.phase = 'done';
      } else {
        this.round++;
        this.phase = 'between';
        this.timer = RUNE_ECHO.pauseSeconds;
      }
    }
    return true;
  }

  /** Ends the game early, keeping the rounds cleared so far. */
  finish(): void {
    this.phase = 'done';
  }

  perf(): number {
    return clamp01(this.roundsCompleted / RUNE_ECHO.maxRounds);
  }

  scoreLabel(): string {
    return `${this.roundsCompleted} / ${RUNE_ECHO.maxRounds} rounds`;
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Perfect Strike

export const PERFECT_STRIKE = { attempts: 8, maxPointsPerAttempt: 3 };

export type StrikeGrade = 'perfect' | 'good' | 'ok' | 'miss';

const circularDistance = (a: number, b: number): number => {
  const d = Math.abs(a - b) % 1;
  return Math.min(d, 1 - d);
};

/** Timing game: a needle sweeps a dial, and each strike must stop it inside a shrinking glowing arc. */
export class PerfectStrike implements ArcadeRound {
  attempt = 0;
  points = 0;
  /** Needle position as a fraction of a full turn, 0 at the top, increasing clockwise. */
  position = 0;
  /** Centre of the target arc, as a fraction of a full turn. */
  zoneCenter = 0.5;
  lastGrade: StrikeGrade | null = null;
  grades: StrikeGrade[] = [];
  private direction = 1;
  private rng: Rng;

  constructor(rng: Rng = Math.random) {
    this.rng = rng;
    this.zoneCenter = this.pickCenter();
  }

  get done(): boolean {
    return this.attempt >= PERFECT_STRIKE.attempts;
  }

  /** Half of the arc's width, as a fraction of a full turn. */
  get zoneHalfWidth(): number {
    return Math.max(0.035, 0.085 - 0.007 * this.attempt);
  }

  /** Turns per second. */
  get speed(): number {
    return 0.5 + 0.075 * this.attempt;
  }

  private pickCenter(): number {
    const ahead = 0.22 + this.rng() * 0.5;
    return (((this.position + this.direction * ahead) % 1) + 1) % 1;
  }

  update(dt: number): void {
    if (this.done) return;
    this.position = (((this.position + this.direction * this.speed * dt) % 1) + 1) % 1;
  }

  strike(): StrikeGrade | null {
    if (this.done) return null;
    const d = circularDistance(this.position, this.zoneCenter);
    const w = this.zoneHalfWidth;
    const grade: StrikeGrade = d <= w * 0.3 ? 'perfect' : d <= w * 0.65 ? 'good' : d <= w ? 'ok' : 'miss';
    this.points += grade === 'perfect' ? 3 : grade === 'good' ? 2 : grade === 'ok' ? 1 : 0;
    this.lastGrade = grade;
    this.grades.push(grade);
    this.attempt++;
    this.direction = -this.direction;
    this.zoneCenter = this.pickCenter();
    return grade;
  }

  finish(): void {
    this.attempt = PERFECT_STRIKE.attempts;
  }

  perf(): number {
    return clamp01(this.points / (PERFECT_STRIKE.attempts * PERFECT_STRIKE.maxPointsPerAttempt));
  }

  scoreLabel(): string {
    return `${this.points} / ${PERFECT_STRIKE.attempts * PERFECT_STRIKE.maxPointsPerAttempt} pts`;
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Meteor Dash

export type FallKind = 'gem' | 'gold' | 'rock';

export interface Faller {
  id: number;
  x: number;
  y: number;
  kind: FallKind;
  /** Fall speed in field heights per second. */
  speed: number;
  /** Radius as a fraction of the field width. */
  radius: number;
  spin: number;
}

export type DashEvent = { type: 'collect'; kind: 'gem' | 'gold'; points: number; multiplier: number; x: number; y: number } | { type: 'hit'; x: number; y: number } | { type: 'miss' };

export const METEOR_DASH = {
  seconds: 25,
  lives: 3,
  targetScore: 90,
  /** Catcher half width as a fraction of the field width. */
  catcherHalfWidth: 0.09,
  /** Catcher height as a fraction of the field height. */
  catcherY: 0.9,
  /** Field widths per second the catcher can travel. */
  catcherSpeed: 2.6,
  invulnerableSeconds: 1.2,
};

/** Slide the catcher to scoop falling gems and slip past the meteors. */
export class MeteorDash implements ArcadeRound {
  items: Faller[] = [];
  playerX = 0.5;
  targetX = 0.5;
  lives = METEOR_DASH.lives;
  score = 0;
  caught = 0;
  combo = 0;
  bestCombo = 0;
  timeLeft = METEOR_DASH.seconds;
  invulnerable = 0;
  /** Things that happened since the view last drained them, for effects and sound. */
  events: DashEvent[] = [];
  private spawnTimer = 0.25;
  private nextId = 1;
  private elapsed = 0;
  private ended = false;
  private rng: Rng;

  constructor(rng: Rng = Math.random) {
    this.rng = rng;
  }

  get done(): boolean {
    return this.ended || this.timeLeft <= 0 || this.lives <= 0;
  }

  get multiplier(): number {
    return comboMultiplier(this.combo);
  }

  moveTo(x: number): void {
    this.targetX = Math.max(0.05, Math.min(0.95, x));
  }

  update(dt: number): void {
    if (this.done) return;
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    this.elapsed += dt;
    this.invulnerable = Math.max(0, this.invulnerable - dt);

    const maxStep = METEOR_DASH.catcherSpeed * dt;
    const delta = this.targetX - this.playerX;
    this.playerX += Math.max(-maxStep, Math.min(maxStep, delta));

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawn();
      const pace = clamp01(this.elapsed / METEOR_DASH.seconds);
      this.spawnTimer = 0.5 - 0.22 * pace + this.rng() * 0.12;
    }

    const remaining: Faller[] = [];
    for (const item of this.items) {
      item.y += item.speed * dt;
      item.spin += dt * (item.kind === 'rock' ? 3 : 1.5);
      const reach = METEOR_DASH.catcherHalfWidth + item.radius * 0.6;
      const atCatcher = item.y >= METEOR_DASH.catcherY - 0.035 && item.y <= METEOR_DASH.catcherY + 0.04;
      if (atCatcher && Math.abs(item.x - this.playerX) <= reach) {
        this.resolveCatch(item);
        continue;
      }
      if (item.y > 1.08) {
        if (item.kind !== 'rock') {
          this.combo = 0;
          this.events.push({ type: 'miss' });
        }
        continue;
      }
      remaining.push(item);
    }
    this.items = remaining;
  }

  private resolveCatch(item: Faller): void {
    if (item.kind === 'rock') {
      if (this.invulnerable > 0) return;
      this.lives--;
      this.combo = 0;
      this.invulnerable = METEOR_DASH.invulnerableSeconds;
      this.events.push({ type: 'hit', x: item.x, y: item.y });
      return;
    }
    this.combo++;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    this.caught++;
    const multiplier = this.multiplier;
    const points = (item.kind === 'gold' ? 3 : 1) * multiplier;
    this.score += points;
    this.events.push({ type: 'collect', kind: item.kind, points, multiplier, x: item.x, y: item.y });
  }

  private spawn(): void {
    const pace = clamp01(this.elapsed / METEOR_DASH.seconds);
    const roll = this.rng();
    const kind: FallKind = roll < 0.3 + 0.12 * pace ? 'rock' : roll < 0.42 + 0.1 * pace ? 'gold' : 'gem';
    const speed = (kind === 'rock' ? 0.5 : 0.42) + 0.22 * pace + this.rng() * 0.08;
    const radius = kind === 'rock' ? 0.055 : kind === 'gold' ? 0.04 : 0.036;
    this.items.push({ id: this.nextId++, x: 0.08 + this.rng() * 0.84, y: -0.06, kind, speed, radius, spin: this.rng() * 6 });
  }

  /** Hands the pending effects to the view and clears them. */
  drainEvents(): DashEvent[] {
    const out = this.events;
    this.events = [];
    return out;
  }

  finish(): void {
    this.ended = true;
  }

  perf(): number {
    return clamp01(this.score / METEOR_DASH.targetScore);
  }

  scoreLabel(): string {
    return `${this.score} pts`;
  }
}
