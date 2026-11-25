export type Rng = () => number;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** Common surface the overlay drives: advance time, read progress, ask for the normalised result. */
export interface ArcadeRound {
  readonly done: boolean;
  update(dt: number): void;
  /** Result from 0 (nothing) to 1 (flawless). */
  perf(): number;
  scoreLabel(): string;
}

export type OrbKind = 'gem' | 'gold' | 'bomb';

export interface Orb {
  id: number;
  x: number;
  y: number;
  kind: OrbKind;
  life: number;
  maxLife: number;
}

export const ORB_RUSH = { seconds: 20, targetScore: 32, maxOrbs: 6 };

/** Tap orbs before they fade. Coordinates are fractions of the play field. */
export class OrbRush implements ArcadeRound {
  orbs: Orb[] = [];
  score = 0;
  popped = 0;
  timeLeft = ORB_RUSH.seconds;
  private spawnTimer = 0.2;
  private nextId = 1;
  private elapsed = 0;

  private rng: Rng;

  constructor(rng: Rng = Math.random) {
    this.rng = rng;
  }

  get done(): boolean {
    return this.timeLeft <= 0;
  }

  update(dt: number): void {
    if (this.done) return;
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    this.elapsed += dt;
    for (const orb of this.orbs) orb.life -= dt;
    this.orbs = this.orbs.filter((o) => o.life > 0);
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && !this.done) {
      this.spawn();
      const pace = clamp01(this.elapsed / ORB_RUSH.seconds);
      this.spawnTimer = 0.62 - 0.3 * pace + this.rng() * 0.12;
    }
  }

  private spawn(): void {
    if (this.orbs.length >= ORB_RUSH.maxOrbs) return;
    const roll = this.rng();
    const kind: OrbKind = roll < 0.14 ? 'bomb' : roll < 0.26 ? 'gold' : 'gem';
    const pace = clamp01(this.elapsed / ORB_RUSH.seconds);
    const maxLife = (kind === 'gold' ? 1.1 : 1.7) - 0.4 * pace;
    this.orbs.push({ id: this.nextId++, x: 0.1 + this.rng() * 0.8, y: 0.1 + this.rng() * 0.8, kind, life: maxLife, maxLife });
  }

  /** Returns the points the tap was worth (negative for a bomb), or null if the orb is already gone. */
  tap(id: number): number | null {
    if (this.done) return null;
    const index = this.orbs.findIndex((o) => o.id === id);
    if (index < 0) return null;
    const [orb] = this.orbs.splice(index, 1);
    const points = orb.kind === 'gold' ? 3 : orb.kind === 'bomb' ? -2 : 1;
    this.score = Math.max(0, this.score + points);
    if (points > 0) this.popped++;
    return points;
  }

  perf(): number {
    return clamp01(this.score / ORB_RUSH.targetScore);
  }

  scoreLabel(): string {
    return `${this.score} pts`;
  }
}

export const RUNE_ECHO = { runes: 4, startLength: 3, maxRounds: 8, litSeconds: 0.5, gapSeconds: 0.18, pauseSeconds: 0.7 };

export type RunePhase = 'intro' | 'showing' | 'input' | 'between' | 'done';

/** Memory game: repeat a growing sequence of runes. */
export class RuneEcho implements ArcadeRound {
  readonly sequence: number[];
  phase: RunePhase = 'intro';
  round = 1;
  roundsCompleted = 0;
  failed = false;
  /** Rune currently lit by the demonstration, or -1. */
  lit = -1;
  /** Rune the player last pressed, for feedback. */
  pressedLast = -1;
  private showIndex = 0;
  private timer = 0.8;
  private inputIndex = 0;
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
        this.timer = RUNE_ECHO.litSeconds;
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
      this.failed = true;
      this.phase = 'done';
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

export const PERFECT_STRIKE = { attempts: 8, maxPointsPerAttempt: 3 };

export type StrikeGrade = 'perfect' | 'good' | 'ok' | 'miss';

/** Timing game: stop a bouncing marker inside a shrinking zone. */
export class PerfectStrike implements ArcadeRound {
  attempt = 0;
  points = 0;
  position = 0;
  zoneCenter = 0.5;
  lastGrade: StrikeGrade | null = null;
  private direction = 1;
  private rng: Rng;

  constructor(rng: Rng = Math.random) {
    this.rng = rng;
    this.zoneCenter = this.pickCenter();
  }

  get done(): boolean {
    return this.attempt >= PERFECT_STRIKE.attempts;
  }

  get zoneHalfWidth(): number {
    return Math.max(0.05, 0.15 - 0.012 * this.attempt);
  }

  get speed(): number {
    return 0.85 + 0.14 * this.attempt;
  }

  private pickCenter(): number {
    return 0.22 + this.rng() * 0.56;
  }

  update(dt: number): void {
    if (this.done) return;
    this.position += this.direction * this.speed * dt;
    if (this.position >= 1) {
      this.position = 1 - (this.position - 1);
      this.direction = -1;
    } else if (this.position <= 0) {
      this.position = -this.position;
      this.direction = 1;
    }
  }

  strike(): StrikeGrade | null {
    if (this.done) return null;
    const d = Math.abs(this.position - this.zoneCenter);
    const w = this.zoneHalfWidth;
    const grade: StrikeGrade = d <= w * 0.3 ? 'perfect' : d <= w * 0.65 ? 'good' : d <= w ? 'ok' : 'miss';
    this.points += grade === 'perfect' ? 3 : grade === 'good' ? 2 : grade === 'ok' ? 1 : 0;
    this.lastGrade = grade;
    this.attempt++;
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
