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
  idle?: IdleSpec;
  blend?: 'add';
  alpha?: number;
  rotation?: number;
  scale?: number;
  flipX?: boolean;
  /** Excluded from hit-flash tinting (glows, auras). */
  noFlash?: boolean;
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
}
