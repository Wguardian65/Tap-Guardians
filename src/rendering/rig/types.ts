import type { Ctx } from '../art/paint';

export interface TextureDef {
  key: string;
  /** Size in texture pixels (ART_SCALE per world unit). */
  w: number;
  h: number;
  draw: (ctx: Ctx) => void;
  /** Adds a soft coloured rim glow and top-down lighting so flat cel art pops against busy backgrounds. */
  polish?: { color: string; blur?: number; alpha?: number };
}

export interface IdleSpec {
  rot?: number;
  rotSpeed?: number;
  x?: number;
  y?: number;
  moveSpeed?: number;
  /** Breathing: scale amplitude applied as (1 + sx*sin, 1 + sy*sin). */
  sx?: number;
  sy?: number;
  scaleSpeed?: number;
  phase?: number;
  alpha?: number;
  alphaSpeed?: number;
  /** Continuous rotation in radians per second. */
  spin?: number;
  /** Elliptical orbit around the base position. */
  orbitRx?: number;
  orbitRy?: number;
  orbitSpeed?: number;
}

export interface PartSpec {
  name: string;
  /** Texture key, or null for an empty pivot container (orbits, sockets). */
  tex: string | null;
  /** Frame inside an atlas texture (sprite monsters). */
  frame?: string;
  /** World units per texture pixel; defaults to 1 / ART_SCALE. Sprite art is authored at its own scale. */
  imgScale?: number;
  /** Pivot position in world units relative to the parent pivot. */
  x: number;
  y: number;
  /** Texture origin (0..1) placed at the pivot. */
  ox?: number;
  oy?: number;
  parent?: string;
  /** Render behind the parent's own image instead of on top. */
  behind?: boolean;
  /**
   * Pose per atlas frame of the parent, in world units: when the parent switches frame (painted attack
   * poses), this part moves to that frame's spot and angle, e.g. a held weapon following the fist.
   */
  frameAnchors?: Record<string, { x: number; y: number; rot: number }>;
  idle?: IdleSpec;
  blend?: 'add';
  alpha?: number;
  rotation?: number;
  scale?: number;
  flipX?: boolean;
  /** Excluded from hit-flash tinting (glows, auras). */
  noFlash?: boolean;
  /** Draws the frame as a vertical strip that the rig can bend (lean, sway, billow) instead of a rigid image. */
  bend?: boolean;
}

export interface AnchorPoint {
  x: number;
  y: number;
}

/** A soft additive light fixed to a spot on the painting (the orb of a staff, a pair of eyes, a gem). */
export interface GlowSpec extends AnchorPoint {
  /** Radius in world units at scale 1. */
  r: number;
  color: string;
  /** Pulses per few seconds; the light breathes at this rate. */
  speed: number;
  /** Peak opacity, 0 to 1. */
  a: number;
}

/** Points on the figure, in world units relative to its feet, with +x towards the direction the art faces. */
export interface RigAnchors {
  tip?: AnchorPoint;
  tip2?: AnchorPoint;
  muzzle?: AnchorPoint;
  glows?: GlowSpec[];
}

export interface RigBlueprint {
  textures: TextureDef[];
  parts: PartSpec[];
  /** Approximate visual height/width in world units at scale 1. */
  height: number;
  width: number;
  /** Hover height for floating creatures (world units). */
  hover: number;
  /** Body centre relative to the rig root (feet), for hit effects and damage numbers. */
  center: { x: number; y: number };
  /** Half extents of the body for randomised impact positions. */
  radius: { x: number; y: number };
  anchors?: RigAnchors;
}

/** How a bendable rig moves while standing still; every figure gets its own mix so a party never sways in unison. */
export interface IdleBend {
  /** Lean of the top of the figure, as a fraction of its height. */
  sway: number;
  swaySpeed: number;
  /** A ripple that travels up the figure, as a fraction of its height (cloth, hair, fur). */
  ripple: number;
  rippleSpeed: number;
  /** Phase lag of the ripple from the feet to the top, in radians. */
  rippleLag: number;
  /** Rise and fall of the chest as a fraction of height. */
  breathe: number;
  breatheSpeed: number;
}

/** What an actor adds on top of the idle bend: attacks, hits, celebrations. */
export interface BendState {
  /** Sideways lean of the top, as a fraction of height (+ towards the direction the art faces). */
  lean: number;
  /** Extra ripple strength, as a fraction of height. */
  whip: number;
  /** Extra height, as a fraction of the figure's own (negative crouches). */
  stretch: number;
}
