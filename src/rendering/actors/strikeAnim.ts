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

const settle: MotionKey = { t: 1, to: { ...REST_MOTION }, ease: 'back' };

/** What a companion does when its turn to strike comes round. */
export type CompanionStrike = 'melee' | 'ranged' | 'magic';

export const COMPANION_STRIKES: Record<CompanionStrike, MotionAnim> = {
  melee: {
    ms: 340,
    keys: [
      { t: 0.24, to: { lean: -0.07, stretch: -0.045, dx: -10, rot: -0.03, whip: 0.01 }, ease: 'out' },
      { t: 0.46, to: { lean: 0.17, stretch: 0.03, dx: 70, dy: -6, rot: 0.06, whip: 0.05 }, ease: 'in', fire: true },
      { t: 0.58, to: { lean: 0.12, dx: 60, dy: 0, rot: 0.04, whip: 0.03 }, ease: 'out' },
      settle,
    ],
  },
  ranged: {
    ms: 320,
    keys: [
      { t: 0.3, to: { lean: -0.05, stretch: 0.015, dx: -10, rot: -0.025 }, ease: 'out' },
      { t: 0.46, to: { lean: 0.06, stretch: 0.0, dx: 6, rot: 0.02, whip: 0.03 }, ease: 'in', fire: true },
      { t: 0.64, to: { lean: 0.02, dx: -8, whip: 0.015 }, ease: 'out' },
      settle,
    ],
  },
  magic: {
    ms: 440,
    keys: [
      { t: 0.34, to: { lean: -0.04, stretch: 0.055, dx: -6, dy: -10, rot: -0.02, whip: 0.04 }, ease: 'out' },
      { t: 0.52, to: { lean: 0.09, stretch: 0.01, dx: 18, dy: -6, rot: 0.04, whip: 0.07 }, ease: 'in', fire: true },
      { t: 0.7, to: { lean: 0.04, stretch: 0.02, dx: 8, dy: -4, whip: 0.03 }, ease: 'out' },
      settle,
    ],
  },
};

/** The Guardian's attacks. Successive taps cycle through the variants so a long fight never repeats one swing. */
export const GUARDIAN_STRIKES: Record<AttackStyle, MotionAnim[]> = {
  axe: [
    {
      ms: 400,
      keys: [
        { t: 0.3, to: { lean: -0.12, stretch: 0.04, dx: -14, dy: -4, rot: -0.1, whip: 0.03 }, ease: 'out' },
        { t: 0.5, to: { lean: 0.26, stretch: -0.03, dx: 52, dy: 4, rot: 0.12, whip: 0.07 }, ease: 'in', fire: true, trail: true },
        { t: 0.64, to: { lean: 0.2, dx: 44, rot: 0.09, whip: 0.04 }, ease: 'out', trail: true },
        settle,
      ],
    },
    {
      ms: 380,
      keys: [
        { t: 0.28, to: { lean: -0.16, stretch: -0.04, dx: -16, dy: 0, rot: -0.08, whip: 0.02 }, ease: 'out' },
        { t: 0.48, to: { lean: 0.22, stretch: 0.02, dx: 60, dy: -8, rot: 0.1, whip: 0.08 }, ease: 'in', fire: true, trail: true },
        { t: 0.62, to: { lean: 0.16, dx: 50, dy: 0, rot: 0.06 }, ease: 'out', trail: true },
        settle,
      ],
    },
  ],
  spear: [
    {
      ms: 340,
      keys: [
        { t: 0.3, to: { lean: -0.1, stretch: -0.05, dx: -18, rot: -0.07, whip: 0.01 }, ease: 'out' },
        { t: 0.46, to: { lean: 0.2, stretch: 0.02, dx: 80, dy: -4, rot: 0.07, whip: 0.05 }, ease: 'in', fire: true, trail: true },
        { t: 0.6, to: { lean: 0.16, dx: 70, rot: 0.05 }, ease: 'out', trail: true },
        settle,
      ],
    },
  ],
  daggers: [
    {
      ms: 280,
      keys: [
        { t: 0.25, to: { lean: -0.06, stretch: -0.05, dx: -8, rot: -0.1, whip: 0.01 }, ease: 'out' },
        { t: 0.45, to: { lean: 0.14, stretch: -0.02, dx: 40, rot: 0.09, whip: 0.05 }, ease: 'in', fire: true, trail: true },
        { t: 0.62, to: { lean: 0.1, dx: 34, rot: 0.05 }, ease: 'out', trail: true },
        settle,
      ],
    },
    {
      ms: 260,
      keys: [
        { t: 0.24, to: { lean: -0.04, stretch: -0.06, dx: -4, rot: 0.1, whip: 0.01 }, ease: 'out' },
        { t: 0.44, to: { lean: 0.12, stretch: -0.02, dx: 36, rot: -0.08, whip: 0.05 }, ease: 'in', fire: true, trail: true },
        { t: 0.6, to: { lean: 0.08, dx: 30, rot: -0.04 }, ease: 'out', trail: true },
        settle,
      ],
    },
  ],
  staff: [
    {
      ms: 440,
      keys: [
        { t: 0.34, to: { lean: -0.06, stretch: 0.06, dx: -10, dy: -14, rot: -0.03, whip: 0.05 }, ease: 'out' },
        { t: 0.52, to: { lean: 0.12, stretch: 0.01, dx: 26, dy: -8, rot: 0.05, whip: 0.08 }, ease: 'in', fire: true },
        { t: 0.7, to: { lean: 0.05, stretch: 0.02, dx: 12, dy: -4, whip: 0.03 }, ease: 'out' },
        settle,
      ],
    },
  ],
  bow: [
    {
      ms: 380,
      keys: [
        { t: 0.4, to: { lean: -0.06, stretch: 0.02, dx: -14, rot: -0.04, whip: 0.01 }, ease: 'out' },
        { t: 0.52, to: { lean: 0.07, stretch: 0.0, dx: 6, rot: 0.03, whip: 0.04 }, ease: 'in', fire: true },
        { t: 0.72, to: { lean: 0.02, dx: -10, whip: 0.02 }, ease: 'out' },
        settle,
      ],
    },
  ],
};
