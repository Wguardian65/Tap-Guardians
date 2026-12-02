import type { AttackStyle } from '../../content/characters';

/**
 * Whole-body attack motion for painted figures. A painting has no arms to swing, so the body does the work: it crouches
 * to wind up, throws its weight forward, and the strip it is drawn on bends after it. Values are in rig units:
 * `lean` and `stretch` are fractions of the figure's height, `dx`/`dy` move it (forward is the way the art faces),
 * `rot` tips it about its feet in radians and `whip` adds a ripple up its length.
 */
export interface Motion {
  lean: number;
  stretch: number;
  dx: number;
  dy: number;
  rot: number;
  whip: number;
}

export const REST_MOTION: Motion = { lean: 0, stretch: 0, dx: 0, dy: 0, rot: 0, whip: 0 };

type Ease = 'in' | 'out' | 'inout' | 'back';

export interface MotionKey {
  /** Time as a fraction of the animation. */
  t: number;
  to: Partial<Motion>;
  ease?: Ease;
  /** The blow lands (or the shot leaves) when playback reaches this key. */
  fire?: boolean;
  /** Draw the weapon trail while moving into this key. */
  trail?: boolean;
  /** Painted atlas frame to show from this key until the next framed key (Guardian HD). */
  frame?: string;
}

export interface MotionAnim {
  ms: number;
  keys: MotionKey[];
}

const easeOut = (t: number) => 1 - (1 - t) ** 3;
const easeIn = (t: number) => t * t;
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const easeBack = (t: number) => {
  const c = 2.1;
  return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2;
};

function ease(kind: Ease | undefined, t: number): number {
  switch (kind) {
    case 'out':
      return easeOut(t);
    case 'in':
      return easeIn(t);
    case 'back':
      return easeBack(t);
    default:
      return easeInOut(t);
  }
}

/** Where the animation puts the body at `t` (0 to 1), moving on from `from`, the motion it started in. */
export function sampleMotion(anim: MotionAnim, from: Motion, t: number): Motion {
  let prev: Motion = from;
  let prevT = 0;
  for (const key of anim.keys) {
    if (t <= key.t) {
      const u = (t - prevT) / Math.max(1e-4, key.t - prevT);
      const k = ease(key.ease, Math.min(1, Math.max(0, u)));
      const out = { ...prev };
      for (const name of Object.keys(prev) as (keyof Motion)[]) {
        const to = key.to[name];
        if (to !== undefined) out[name] = prev[name] + (to - prev[name]) * k;
      }
      return out;
    }
    prev = { ...prev, ...key.to };
    prevT = key.t;
  }
  return prev;
}

/** Time of the key that lands the blow, as a fraction of the animation. */
export function fireTime(anim: MotionAnim): number {
  return anim.keys.find((k) => k.fire)?.t ?? 1;
}

/** True while `t` lies in a stretch that draws the weapon trail. */
export function trailing(anim: MotionAnim, t: number): boolean {
  return anim.keys.some((k, i) => k.trail && t <= k.t && t >= (anim.keys[i - 1]?.t ?? 0));
}

/** Painted body frame active at `t`, if the animation specifies any. */
export function frameAt(anim: MotionAnim, t: number): string | null {
  let frame: string | null = null;
  for (const key of anim.keys) {
    if (key.frame !== undefined && t + 1e-6 >= key.t) frame = key.frame;
  }
  return frame;
}

/** What a companion does when its turn to strike comes round. */
export type CompanionStrike = 'melee' | 'ranged' | 'magic';

const companionSwing = (ms: number, motion: MotionKey[]): MotionAnim => ({
  ms,
  keys: [
    { t: 0, to: {}, frame: 'atk_windup' },
    ...motion,
    { t: 0.82, to: { ...REST_MOTION }, ease: 'out', frame: 'atk_recover' },
    { t: 1, to: { ...REST_MOTION }, ease: 'back', frame: 'body' },
  ],
});

export const COMPANION_STRIKES: Record<CompanionStrike, MotionAnim> = {
  melee: companionSwing(420, [
    { t: 0.18, to: { lean: -0.07, stretch: -0.07, dx: -16, dy: 4, rot: -0.1, whip: 0.02 }, ease: 'out', frame: 'atk_windup' },
    { t: 0.38, to: { lean: 0.14, stretch: 0.05, dx: 64, dy: -18, rot: 0.16, whip: 0.09 }, ease: 'in', fire: true, frame: 'atk_strike' },
    { t: 0.55, to: { lean: 0.08, stretch: 0.01, dx: 48, dy: -6, rot: 0.08, whip: 0.04 }, ease: 'out', frame: 'atk_impact' },
  ]),
  ranged: companionSwing(380, [
    { t: 0.22, to: { lean: -0.08, stretch: 0.03, dx: -16, dy: -2, rot: -0.05, whip: 0.02 }, ease: 'out', frame: 'atk_windup' },
    { t: 0.4, to: { lean: 0.1, stretch: -0.01, dx: 12, dy: -8, rot: 0.05, whip: 0.06 }, ease: 'in', fire: true, frame: 'atk_strike' },
    { t: 0.62, to: { lean: 0.03, dx: -10, dy: -2, whip: 0.02 }, ease: 'out', frame: 'atk_impact' },
  ]),
  magic: companionSwing(480, [
    { t: 0.28, to: { lean: -0.06, stretch: 0.09, dx: -8, dy: -16, rot: -0.04, whip: 0.06 }, ease: 'out', frame: 'atk_windup' },
    { t: 0.48, to: { lean: 0.1, stretch: 0.0, dx: 22, dy: -10, rot: 0.08, whip: 0.11 }, ease: 'in', fire: true, frame: 'atk_strike' },
    { t: 0.68, to: { lean: 0.05, stretch: 0.03, dx: 10, dy: -4, whip: 0.04 }, ease: 'out', frame: 'atk_impact' },
  ]),
};

/** Short painted flinch when a monster takes a hit. */
export const MONSTER_HIT: MotionAnim = {
  ms: 280,
  keys: [
    { t: 0, to: { lean: -0.08, stretch: -0.04, dx: -10, whip: 0.05 }, frame: 'atk_impact' },
    { t: 0.45, to: { lean: -0.03, stretch: -0.01, dx: -4, whip: 0.02 }, ease: 'out', frame: 'atk_recover' },
    { t: 1, to: { ...REST_MOTION }, ease: 'back', frame: 'body' },
  ],
};

/**
 * The Guardian's attacks. Successive taps cycle through the variants so a long fight never repeats one swing.
 * Forward (`dx`) is remapped toward the monster (up the battlefield) by GuardianActor.
 */
/**
 * Painted swing frames with longer readable holds on strike/impact.
 * Timeline: windup → strike (fire) → impact hold → recover → idle.
 */
const swingFrames = (ms: number, motion: MotionKey[]): MotionAnim => ({
  ms,
  keys: [
    { t: 0, to: {}, frame: 'atk_windup' },
    ...motion,
    { t: 0.82, to: { ...REST_MOTION }, ease: 'out', frame: 'atk_recover' },
    { t: 1, to: { ...REST_MOTION }, ease: 'back', frame: 'body' },
  ],
});

export const GUARDIAN_STRIKES: Record<AttackStyle, MotionAnim[]> = {
  axe: [
    swingFrames(480, [
      { t: 0.2, to: { lean: -0.06, stretch: 0.04, dx: -10, dy: -4, rot: -0.12, whip: 0.02 }, ease: 'out', frame: 'atk_windup' },
      { t: 0.36, to: { lean: 0.1, stretch: -0.04, dx: 22, dy: -28, rot: 0.16, whip: 0.05 }, ease: 'in', fire: true, trail: true, frame: 'atk_strike' },
      { t: 0.55, to: { lean: 0.06, stretch: -0.02, dx: 14, dy: -10, rot: 0.08, whip: 0.03 }, ease: 'out', trail: true, frame: 'atk_impact' },
    ]),
    swingFrames(500, [
      { t: 0.18, to: { lean: -0.05, stretch: -0.05, dx: -8, dy: 4, rot: -0.08, whip: 0.02 }, ease: 'out', frame: 'atk_windup' },
      { t: 0.36, to: { lean: 0.08, stretch: 0.05, dx: 14, dy: -36, rot: 0.12, whip: 0.05 }, ease: 'in', fire: true, trail: true, frame: 'atk_strike' },
      { t: 0.56, to: { lean: 0.04, stretch: 0.02, dx: 8, dy: -16, rot: 0.06, whip: 0.03 }, ease: 'out', trail: true, frame: 'atk_impact' },
    ]),
    swingFrames(460, [
      { t: 0.18, to: { lean: -0.05, stretch: -0.03, dx: -12, dy: 2, rot: 0.08, whip: 0.02 }, ease: 'out', frame: 'atk_windup' },
      { t: 0.34, to: { lean: 0.08, stretch: 0.03, dx: 26, dy: -18, rot: -0.12, whip: 0.05 }, ease: 'in', fire: true, trail: true, frame: 'atk_strike' },
      { t: 0.54, to: { lean: 0.04, dx: 16, dy: -6, rot: -0.06, whip: 0.02 }, ease: 'out', trail: true, frame: 'atk_impact' },
    ]),
  ],
  spear: [
    swingFrames(440, [
      { t: 0.2, to: { lean: -0.05, stretch: -0.04, dx: -16, dy: 2, rot: -0.08, whip: 0.02 }, ease: 'out', frame: 'atk_windup' },
      { t: 0.36, to: { lean: 0.1, stretch: 0.05, dx: 36, dy: -20, rot: 0.08, whip: 0.04 }, ease: 'in', fire: true, trail: true, frame: 'atk_strike' },
      { t: 0.55, to: { lean: 0.05, stretch: 0.02, dx: 24, dy: -8, rot: 0.04, whip: 0.02 }, ease: 'out', trail: true, frame: 'atk_impact' },
    ]),
    swingFrames(460, [
      { t: 0.2, to: { lean: -0.04, stretch: -0.05, dx: -10, dy: 4, rot: -0.05, whip: 0.02 }, ease: 'out', frame: 'atk_windup' },
      { t: 0.36, to: { lean: 0.08, stretch: 0.06, dx: 14, dy: -28, rot: 0.06, whip: 0.04 }, ease: 'in', fire: true, trail: true, frame: 'atk_strike' },
      { t: 0.56, to: { lean: 0.04, stretch: 0.02, dx: 8, dy: -12, rot: 0.03 }, ease: 'out', trail: true, frame: 'atk_impact' },
    ]),
  ],
  daggers: [
    swingFrames(360, [
      { t: 0.16, to: { lean: -0.04, stretch: -0.05, dx: -8, rot: -0.1, whip: 0.02 }, ease: 'out', frame: 'atk_windup' },
      { t: 0.32, to: { lean: 0.08, dx: 22, dy: -10, rot: 0.1, whip: 0.04 }, ease: 'in', fire: true, trail: true, frame: 'atk_strike' },
      { t: 0.5, to: { lean: 0.04, dx: 14, dy: -4, rot: 0.05, whip: 0.02 }, ease: 'out', trail: true, frame: 'atk_impact' },
    ]),
    swingFrames(340, [
      { t: 0.16, to: { lean: -0.03, stretch: -0.05, dx: -4, rot: 0.1, whip: 0.02 }, ease: 'out', frame: 'atk_windup' },
      { t: 0.32, to: { lean: 0.07, dx: 20, dy: -10, rot: -0.1, whip: 0.04 }, ease: 'in', fire: true, trail: true, frame: 'atk_strike' },
      { t: 0.5, to: { lean: 0.03, dx: 12, dy: -4, rot: -0.05, whip: 0.02 }, ease: 'out', trail: true, frame: 'atk_impact' },
    ]),
  ],
  staff: [
    swingFrames(520, [
      { t: 0.24, to: { lean: -0.05, stretch: 0.06, dx: -8, dy: -12, rot: -0.06, whip: 0.04 }, ease: 'out', frame: 'atk_windup' },
      { t: 0.42, to: { lean: 0.08, dx: 14, dy: -10, rot: 0.08, whip: 0.06 }, ease: 'in', fire: true, frame: 'atk_strike' },
      { t: 0.62, to: { lean: 0.04, stretch: 0.02, dx: 6, dy: -4, whip: 0.03 }, ease: 'out', frame: 'atk_impact' },
    ]),
    swingFrames(540, [
      { t: 0.26, to: { lean: -0.04, stretch: 0.08, dy: -18, rot: -0.04, whip: 0.05 }, ease: 'out', frame: 'atk_windup' },
      { t: 0.44, to: { lean: 0.06, stretch: -0.02, dx: 8, dy: -6, rot: 0.06, whip: 0.08 }, ease: 'in', fire: true, frame: 'atk_strike' },
      { t: 0.64, to: { lean: 0.03, stretch: 0.01, dy: -2, whip: 0.03 }, ease: 'out', frame: 'atk_impact' },
    ]),
  ],
  bow: [
    swingFrames(460, [
      { t: 0.26, to: { lean: -0.06, stretch: 0.02, dx: -12, rot: -0.05, whip: 0.02 }, ease: 'out', frame: 'atk_windup' },
      { t: 0.4, to: { lean: 0.06, dx: 8, dy: -4, rot: 0.04, whip: 0.03 }, ease: 'in', fire: true, frame: 'atk_strike' },
      { t: 0.62, to: { lean: 0.02, dx: -6, whip: 0.02 }, ease: 'out', frame: 'atk_impact' },
    ]),
    swingFrames(480, [
      { t: 0.26, to: { lean: -0.04, stretch: -0.05, dx: -8, dy: 4, rot: -0.04, whip: 0.02 }, ease: 'out', frame: 'atk_windup' },
      { t: 0.42, to: { lean: 0.05, stretch: -0.02, dx: 5, dy: 2, rot: 0.04, whip: 0.03 }, ease: 'in', fire: true, frame: 'atk_strike' },
      { t: 0.64, to: { lean: 0.02, dx: -6, whip: 0.02 }, ease: 'out', frame: 'atk_impact' },
    ]),
  ],
};
