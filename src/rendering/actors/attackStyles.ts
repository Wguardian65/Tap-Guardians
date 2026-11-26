import type { AttackStyle } from '../../content/characters';

/**
 * Pose values. Arm angles are absolute rotations in radians (0 hangs straight down, negative reaches forward,
 * positive swings back and up). `wpn`/`wpn2` are the weapon's rotation in its hand relative to the arm.
 * `lunge` moves the body forward in rig units and `lean` tips the torso.
 */
export interface Pose {
  armF: number;
  armB: number;
  wpn: number;
  wpn2: number;
  lunge: number;
  lean: number;
}

export interface Key {
  t: number;
  pose: Partial<Pose>;
  ease?: 'in' | 'out' | 'inout';
  /** The blow lands (or the shot is released) when playback reaches this key. */
  fire?: boolean;
  /** Draw the weapon trail while moving into this key. */
  trail?: boolean;
}

export interface Anim {
  ms: number;
  keys: Key[];
  /** Show a nocked arrow between the hands while drawing. */
  nock?: boolean;
}

export const REST_POSE: Pose = { armF: 0, armB: 0, wpn: 0, wpn2: 0, lunge: 0, lean: 0 };

interface Rest {
  armF: number;
  armB: number;
}

/**
 * Keyframed attacks per weapon, written against the rest pose each rig is built in. Successive taps cycle through
 * the variants so a long fight does not repeat one swing. Every animation starts from wherever the hero currently
 * is, so rapid taps flow into each other instead of snapping back to the rest pose.
 */
export function attackAnims(style: AttackStyle, rest: Rest): Anim[] {
  /** Weapon rotation in the hand that keeps the weapon turned `screen` radians from its rest direction at this arm angle. */
  const held = (arm: number, screen: number) => screen - (arm - rest.armF);
  const settle: Key = { t: 1, pose: { armF: rest.armF, armB: rest.armB, wpn: 0, wpn2: 0, lunge: 0, lean: 0 } };
  const hold = (t: number): Key => ({ t, pose: {} });

  switch (style) {
    case 'axe':
      return [
        {
          ms: 380,
          keys: [
            { t: 0.22, pose: { armF: 2.3, armB: 0.8, wpn: 0.3, lean: -0.12, lunge: -8 } },
            { t: 0.44, pose: { armF: -1.1, armB: -0.4, wpn: -0.25, lean: 0.2, lunge: 26 }, ease: 'out', fire: true, trail: true },
            hold(0.6),
            settle,
          ],
        },
        {
          ms: 360,
          keys: [
            { t: 0.25, pose: { armF: 1.2, armB: 0.6, wpn: 0.2, lean: -0.1, lunge: -6 } },
            { t: 0.45, pose: { armF: -1.7, armB: -0.2, wpn: -0.1, lean: 0.2, lunge: 20 }, ease: 'out', fire: true, trail: true },
            hold(0.62),
            settle,
          ],
        },
      ];
    case 'staff':
      return [
        {
          ms: 420,
          keys: [
            { t: 0.28, pose: { armF: 0.6, armB: 0.5, wpn: held(0.6, -0.45), lean: -0.1, lunge: -6 } },
            { t: 0.5, pose: { armF: -1.15, armB: -0.3, wpn: held(-1.15, 0.95), lean: 0.12, lunge: 12 }, ease: 'out', fire: true, trail: true },
            hold(0.68),
            settle,
          ],
        },
        {
          ms: 420,
          keys: [
            { t: 0.3, pose: { armF: 2.0, armB: 0.9, wpn: held(2.0, -0.1), lean: -0.12, lunge: -4 } },
            { t: 0.52, pose: { armF: -0.85, armB: -0.2, wpn: held(-0.85, 0.8), lean: 0.14, lunge: 10 }, ease: 'out', fire: true, trail: true },
            hold(0.7),
            settle,
          ],
        },
      ];
    case 'spear':
      return [
        {
          ms: 340,
          keys: [
            { t: 0.3, pose: { armF: 0.3, armB: 0.6, wpn: held(0.3, 1.2), lunge: -14, lean: -0.12 } },
            { t: 0.52, pose: { armF: -1.4, armB: -0.5, wpn: held(-1.4, 1.5), lunge: 36, lean: 0.16 }, ease: 'out', fire: true, trail: true },
            hold(0.7),
            settle,
          ],
        },
        {
          ms: 340,
          keys: [
            { t: 0.3, pose: { armF: 0.1, armB: 0.5, wpn: held(0.1, 1.0), lunge: -12, lean: -0.08 } },
            { t: 0.52, pose: { armF: -1.0, armB: -0.3, wpn: held(-1.0, 1.35), lunge: 34, lean: 0.12 }, ease: 'out', fire: true, trail: true },
            hold(0.7),
            settle,
          ],
        },
      ];
    case 'daggers': {
      const front: Anim = {
        ms: 250,
        keys: [
          { t: 0.28, pose: { armF: 1.5, wpn: 0.2, lean: -0.08, lunge: -4 } },
          { t: 0.5, pose: { armF: -1.3, wpn: -0.2, lean: 0.12, lunge: 16 }, ease: 'out', fire: true, trail: true },
          hold(0.62),
          settle,
        ],
      };
      const back: Anim = {
        ms: 250,
        keys: [
          { t: 0.28, pose: { armB: 1.5, wpn2: 0.2, lean: -0.08, lunge: -4 } },
          { t: 0.5, pose: { armB: -1.3, wpn2: -0.2, lean: 0.12, lunge: 16 }, ease: 'out', fire: true, trail: true },
          hold(0.62),
          settle,
        ],
      };
      const cross: Anim = {
        ms: 280,
        keys: [
          { t: 0.28, pose: { armF: 1.2, armB: 1.2, wpn: 0.2, wpn2: 0.2, lean: -0.1, lunge: -6 } },
          { t: 0.5, pose: { armF: -1.4, armB: -1.4, wpn: -0.2, wpn2: -0.2, lean: 0.14, lunge: 20 }, ease: 'out', fire: true, trail: true },
          hold(0.64),
          settle,
        ],
      };
      return [front, back, front, cross];
    }
    case 'bow':
      return [
        {
          ms: 430,
          nock: true,
          keys: [
            { t: 0.3, pose: { armF: -1.45, armB: -1.2, wpn: held(-1.45, 0), lean: -0.04, lunge: -2 } },
            { t: 0.58, pose: { armF: -1.5, armB: -0.25, wpn: held(-1.5, 0), lean: -0.08, lunge: -6 } },
            { t: 0.66, pose: { armF: -1.5, armB: 0.1, wpn: held(-1.5, -0.1), lean: 0.02, lunge: 2 }, ease: 'out', fire: true },
            hold(0.8),
            settle,
          ],
        },
      ];
  }
}
