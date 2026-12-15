import Phaser from 'phaser';
import { FX } from '../art/fxTextures';
import { hexToInt } from '../art/paint';
import type { Rig } from '../rig/Rig';
import type { IdleBend } from '../rig/types';

/** What drifts off a figure: sparks of fire, falling frost, slow motes, quick flickers, or rising wisps. */
export type AuraKind = 'ember' | 'snow' | 'mote' | 'spark' | 'wisp';

export interface AuraSpec {
  kind: AuraKind;
  color: number;
  /** Particles per second at normal strength. */
  rate: number;
}

/** One look per figure, so a party reads as a party of different people and elements. */
export const AURAS: Record<string, AuraSpec> = {
  'crimson-reaver': { kind: 'ember', color: 0xff5a3a, rate: 5 },
  voidcaller: { kind: 'wisp', color: 0xb45cff, rate: 5 },
  'verdant-shade': { kind: 'mote', color: 0x3ff0c0, rate: 4.5 },
  'nightbow-ranger': { kind: 'mote', color: 0x5aa8ff, rate: 4 },
  frostward: { kind: 'snow', color: 0xbff4ff, rate: 6 },
  'kael-bladeborn': { kind: 'mote', color: 0xffd27a, rate: 3.5 },
  'lyra-moonweaver': { kind: 'mote', color: 0xcfe6ff, rate: 4 },
  'thorne-iron-sentinel': { kind: 'ember', color: 0xffb347, rate: 3.5 },
  'seraphina-flamecaller': { kind: 'ember', color: 0xff9a3c, rate: 6 },
  'vex-shadow-archer': { kind: 'mote', color: 0x8dffb0, rate: 3 },
  'darius-soul-knight': { kind: 'wisp', color: 0xc7a8ff, rate: 4 },
  'brannoc-stormhound': { kind: 'spark', color: 0x8fd8ff, rate: 5 },
  'sylvara-thornwarden': { kind: 'mote', color: 0xd8ff7a, rate: 5 },
  'nerith-tidecaller': { kind: 'wisp', color: 0x7fe8ff, rate: 4 },
  'ysolde-glassmaiden': { kind: 'snow', color: 0xe8f6ff, rate: 5 },
  'orin-the-unbroken': { kind: 'ember', color: 0xff7a5a, rate: 3 },
  'morrigan-void-regent': { kind: 'wisp', color: 0xff7bff, rate: 5 },
  'aurelion-sunforged': { kind: 'ember', color: 0xffcf4a, rate: 4.5 },
  'veyra-stormcaller': { kind: 'spark', color: 0x7fe0ff, rate: 5 },
  'malachar-bonewarden': { kind: 'wisp', color: 0x8dffb0, rate: 4 },
};

const MAX_MOTES = 9;

function hash01(id: string, salt: number): number {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return ((h >>> 0) % 1000) / 1000;
}

/** Each figure sways, ripples and breathes at its own pace; heavier fighters move less than casters and rogues. */
export function idleBendFor(id: string, kind: string): IdleBend {
  const heavy = kind === 'melee' || kind === 'axe' || kind === 'spear';
  const flowy = kind === 'magic' || kind === 'staff' || kind === 'daggers';
  return {
    sway: (heavy ? 0.026 : 0.034) + 0.012 * hash01(id, 1),
    swaySpeed: 0.8 + 0.55 * hash01(id, 2),
    ripple: (flowy ? 0.04 : heavy ? 0.022 : 0.03) + 0.008 * hash01(id, 3),
    rippleSpeed: 2.3 + 1.0 * hash01(id, 4),
    rippleLag: 3.2 + 1.4 * hash01(id, 5),
    breathe: (heavy ? 0.011 : 0.014) + 0.005 * hash01(id, 6),
    breatheSpeed: 1.6 + 0.6 * hash01(id, 7),
  };
}

interface Mote {
  img: Phaser.GameObjects.Image;
  life: number;
  max: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  sway: number;
  phase: number;
  alive: boolean;
}

export interface FigureOrigin {
  x: number;
  y: number;
  /** World scale of the figure (world units per rig unit). */
  scale: number;
}

/**
 * The life around a painted figure: soft lights that pulse on its orbs, eyes and gems (and follow them as the body
 * bends), a glow on the ground at its feet, and a few particles drifting off it. Everything is additive and cheap.
 */
export class FigureFx {
  private readonly scene: Phaser.Scene;
  private readonly rig: Rig;
  private readonly lights: { img: Phaser.GameObjects.Image; x: number; y: number; r: number; speed: number; a: number; phase: number }[] = [];
  private readonly floor: Phaser.GameObjects.Image;
  private readonly motes: Mote[] = [];
  private readonly aura: AuraSpec;
  private readonly width: number;
  private readonly height: number;
  private spawnCarry = Math.random();
  private depth = 0;
  private intensity = 1;
  private reduced = false;
  private time = Math.random() * 10;

  constructor(scene: Phaser.Scene, rig: Rig, id: string, accent: number) {
    this.scene = scene;
    this.rig = rig;
    this.aura = AURAS[id] ?? { kind: 'mote', color: accent, rate: 3 };
    this.width = rig.blueprint.width;
    this.height = rig.blueprint.height;
    const parent = rig.part('torso')?.container ?? rig.root;
    for (const g of rig.blueprint.anchors?.glows ?? []) {
      const img = scene.add.image(g.x, g.y, FX.soft).setBlendMode(Phaser.BlendModes.ADD).setTint(hexToInt(g.color)).setAlpha(0);
      img.setScale((g.r * 2) / 64);
      parent.add(img);
      this.lights.push({ img, x: g.x, y: g.y, r: g.r, speed: g.speed, a: g.a, phase: Math.random() * 6.28 });
    }
    this.floor = scene.add.image(0, -3, FX.soft).setBlendMode(Phaser.BlendModes.ADD).setTint(this.aura.color);
    this.floor.setScale((this.width * 1.0) / 64, (this.width * 0.2) / 64).setAlpha(0.22);
    rig.root.addAt(this.floor, 0);
  }

  setDepth(depth: number): void {
    this.depth = depth;
    for (const m of this.motes) m.img.setDepth(depth + 0.4);
  }

  /** Strength of lights and particles: 1 is normal, a stronger weapon or a hero's moment of glory lifts it. */
  setIntensity(v: number): void {
    this.intensity = v;
  }

  setReduced(on: boolean): void {
    this.reduced = on;
    if (on) for (const m of this.motes) this.retire(m);
  }

  private retire(m: Mote): void {
    m.alive = false;
    m.img.setVisible(false);
  }

  private spawn(origin: FigureOrigin): void {
    let m = this.motes.find((p) => !p.alive);
    if (!m) {
      if (this.motes.length >= MAX_MOTES) return;
      const img = this.scene.add.image(0, 0, FX.soft).setBlendMode(Phaser.BlendModes.ADD).setDepth(this.depth + 0.4);
      m = { img, life: 0, max: 1, x: 0, y: 0, vx: 0, vy: 0, size: 0.3, sway: 0, phase: 0, alive: false };
      this.motes.push(m);
    }
    const s = origin.scale;
    const w = this.width * s;
    const h = this.height * s;
    const r = Math.random;
    const kind = this.aura.kind;
    let top = 0.1;
    let bottom = 0.7;
    if (kind === 'snow') [top, bottom] = [0.25, 0.8];
    if (kind === 'ember') [top, bottom] = [0.2, 0.75];
    if (kind === 'spark') [top, bottom] = [0.1, 0.8];
    m.x = origin.x + (r() - 0.5) * w * 0.75;
    m.y = origin.y - h * (top + (bottom - top) * r());
    m.phase = r() * 6.28;
    m.alive = true;
    m.life = 0;
    m.img.setVisible(true).setTint(this.aura.color);
    switch (kind) {
      case 'ember':
        m.max = 1.2 + r() * 0.9;
        m.vy = -(22 + r() * 34) * s * 1.6;
        m.vx = (r() - 0.5) * 10 * s;
        m.size = 0.2 + r() * 0.25;
        m.sway = 8 * s;
        break;
      case 'snow':
        m.max = 1.8 + r() * 1.2;
        m.vy = (8 + r() * 14) * s * 1.6;
        m.vx = (r() - 0.5) * 6 * s;
        m.size = 0.2 + r() * 0.2;
        m.sway = 14 * s;
        break;
      case 'spark':
        m.max = 0.28 + r() * 0.3;
        m.vy = (r() - 0.5) * 120 * s;
        m.vx = (r() - 0.5) * 120 * s;
        m.size = 0.14 + r() * 0.12;
        m.sway = 0;
        break;
      case 'wisp':
        m.max = 1.6 + r() * 1.0;
        m.vy = -(12 + r() * 18) * s * 1.6;
        m.vx = 0;
        m.size = 0.28 + r() * 0.3;
        m.sway = 20 * s;
        break;
      default:
        m.max = 1.8 + r() * 1.4;
        m.vy = -(4 + r() * 8) * s * 1.6;
        m.vx = (r() - 0.5) * 8 * s;
        m.size = 0.18 + r() * 0.2;
        m.sway = 10 * s;
    }
  }

  update(dt: number, origin: FigureOrigin, visible = true): void {
    this.time += dt;
    const clock = this.rig.clock;
    const power = this.intensity;
    for (const l of this.lights) {
      const p = this.rig.bendAnchor(l, this.height);
      l.img.setPosition(p.x, p.y);
      const pulse = 0.62 + 0.38 * Math.sin(clock * l.speed * 2 + l.phase);
      const flicker = this.aura.kind === 'ember' ? 0.9 + 0.1 * Math.sin(clock * 17 + l.phase * 3) : 1;
      l.img.setAlpha(Math.min(1, l.a * pulse * flicker * (0.75 + 0.25 * power)));
      l.img.setScale(((l.r * 2) / 64) * (0.92 + 0.12 * pulse) * (0.9 + 0.1 * power));
    }
    this.floor.setAlpha((0.16 + 0.07 * Math.sin(clock * 1.6)) * (0.8 + 0.2 * power));

    if (this.reduced || !visible) {
      for (const m of this.motes) if (m.alive) this.retire(m);
      return;
    }
    this.spawnCarry += dt * this.aura.rate * power;
    while (this.spawnCarry >= 1) {
      this.spawnCarry -= 1;
      this.spawn(origin);
    }
    for (const m of this.motes) {
      if (!m.alive) continue;
      m.life += dt;
      if (m.life >= m.max) {
        this.retire(m);
        continue;
      }
      const t = m.life / m.max;
      m.x += (m.vx + Math.sin(m.life * 2.4 + m.phase) * m.sway) * dt;
      m.y += m.vy * dt;
      const fade = Math.min(1, t * 6) * (1 - t) ** 1.2;
      m.img.setPosition(m.x, m.y);
      m.img.setAlpha(0.85 * fade);
      m.img.setScale(m.size * origin.scale * 1.6 * (this.aura.kind === 'ember' ? 1 - t * 0.6 : 1));
    }
  }

  destroy(): void {
    for (const l of this.lights) l.img.destroy();
    this.floor.destroy();
    for (const m of this.motes) m.img.destroy();
    this.lights.length = 0;
    this.motes.length = 0;
  }
}
