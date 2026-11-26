import Phaser from 'phaser';
import { FX } from '../art/fxTextures';
import { guardianBlueprint, guardianSwordGlow, guardianSwordKey } from '../art/guardianArt';
import { companionBlueprint } from '../art/companions/sprites';
import { hexToInt } from '../art/paint';
import { Rig } from '../rig/Rig';

interface Swing {
  from: number;
  to: number;
  lunge: number;
  lean: number;
}

const ARM_BASE = -0.45;
const SWORD_REL = 1.15;
const PROCEDURAL_GEOMETRY = { armLen: 36, swordReach: 150 };
const PAINTED_GEOMETRY = { armLen: 63, swordReach: 118 };
const SWINGS: Swing[] = [
  { from: 2.5, to: -1.25, lunge: 26, lean: 0.14 },
  { from: 1.3, to: -2.05, lunge: 20, lean: 0.08 },
  { from: -2.7, to: 0.55, lunge: 16, lean: -0.06 },
];
const SWING_MS = 230;
const STRIKE_FRACTION = 0.3;

/** Trail colour per weapon tier: cool steel at the start, warming to gold and ember as the blade awakens. */
const TIER_TRAIL = [0xcff6ff, 0xd9b8ff, 0xffd56a, 0xff7a5a];

const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

export class GuardianActor {
  readonly root: Phaser.GameObjects.Container;
  readonly rig: Rig;
  private readonly scene: Phaser.Scene;
  private readonly shadow: Phaser.GameObjects.Image;
  private readonly weaponGlow: Phaser.GameObjects.Image;
  private swingIndex = 0;
  private swing: Swing | null = null;
  private swingT = 0;
  private hop = 0;
  private hopVel = 0;
  private tier = -1;
  private glowColor = 0xffffff;
  private readonly painted: boolean;
  private readonly armLen: number;
  private readonly swordReach: number;
  reducedEffects = false;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.scene = scene;
    this.shadow = scene.add.image(x, y, FX.shadow).setScale(0.75, 0.6).setAlpha(0.85);
    const painted = companionBlueprint('guardian');
    this.painted = painted !== null;
    const geometry = painted ? PAINTED_GEOMETRY : PROCEDURAL_GEOMETRY;
    this.armLen = geometry.armLen;
    this.swordReach = geometry.swordReach;
    this.rig = new Rig(scene, painted ?? guardianBlueprint());
    this.root = this.rig.root;
    this.root.setPosition(x, y);
    const weapon = this.rig.part('weapon');
    this.weaponGlow = scene.add.image(0, -150, FX.soft).setBlendMode(Phaser.BlendModes.ADD).setScale(2.2, 5).setAlpha(0);
    weapon?.container.addAt(this.weaponGlow, 0);
    this.setWeaponTier(0, false);
  }

  /** Uniformly scales the Guardian and its ground shadow. */
  setSize(scale: number): void {
    this.root.setScale(scale);
    this.shadow.setScale(0.75 * scale, 0.6 * scale);
  }

  setPosition(x: number, y: number): void {
    this.root.setPosition(x, y);
    this.shadow.setPosition(x, y);
  }

  get x(): number {
    return this.root.x;
  }

  get y(): number {
    return this.root.y;
  }

  setDepth(depth: number): void {
    this.shadow.setDepth(depth - 1);
    this.root.setDepth(depth);
  }

  setWeaponTier(tier: number, celebrate = true): void {
    if (tier === this.tier) return;
    this.tier = tier;
    const weapon = this.rig.part('weapon');
    if (this.painted) weapon?.image?.setFrame(`sword_${Math.max(0, Math.min(3, tier))}`);
    else weapon?.image?.setTexture(guardianSwordKey(tier));
    const glowHex = guardianSwordGlow(tier);
    this.glowColor = glowHex ? hexToInt(glowHex) : 0xffffff;
    this.weaponGlow.setTint(this.glowColor);
    this.weaponGlow.setAlpha(this.painted ? 0 : glowHex ? 0.5 : tier > 0 ? 0.18 : 0);
    if (celebrate) this.celebrate();
  }

  celebrate(): void {
    this.hopVel = -260;
    if (this.reducedEffects) return;
    const ring = this.scene.add.image(this.x, this.y - 120, FX.ring).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffd56a).setScale(0.2).setDepth(this.root.depth + 1);
    this.scene.tweens.add({ targets: ring, scale: 1.4, alpha: 0, duration: 520, ease: 'Cubic.easeOut', onComplete: () => ring.destroy() });
  }

  /** Shoulder position in world space (approximate, ignoring idle sway). */
  private shoulder(): { x: number; y: number } {
    const arm = this.rig.part('armFront');
    return { x: this.root.x + (arm?.baseX ?? 20) + this.rigLunge(), y: this.root.y + (arm?.baseY ?? -152) };
  }

  private rigLunge(): number {
    return this.rig.part('torso')?.offset.x ?? 0;
  }

  private tipAngle(armAbs: number): number {
    const hx = -Math.sin(armAbs) * this.armLen;
    const hy = Math.cos(armAbs) * this.armLen;
    const s = armAbs + SWORD_REL;
    const tx = hx + Math.sin(s) * this.swordReach;
    const ty = hy - Math.cos(s) * this.swordReach;
    return Math.atan2(ty, tx);
  }

  /** Starts a swing. Returns immediately; the hit itself is resolved by the simulation. */
  attack(crit: boolean): void {
    const swing = SWINGS[this.swingIndex % SWINGS.length];
    this.swingIndex++;
    this.swing = swing;
    this.swingT = 0;
    this.spawnTrail(swing, crit);
  }

  private spawnTrail(swing: Swing, crit: boolean): void {
    const s = this.shoulder();
    const a0 = this.tipAngle(swing.from);
    let a1 = this.tipAngle(swing.to);
    const clockwise = swing.to > swing.from;
    // Normalise so the arc runs the short way the arm actually travels.
    if (clockwise && a1 < a0) a1 += Math.PI * 2;
    if (!clockwise && a1 > a0) a1 -= Math.PI * 2;
    const trail = this.scene.add.image(s.x + swing.lunge * 0.6, s.y, FX.trail).setBlendMode(Phaser.BlendModes.ADD);
    trail.setDepth(this.root.depth + 1);
    const size = (this.swordReach + this.armLen) / 186;
    trail.setScale(size * 0.5);
    const tint = crit ? 0xffc04a : TIER_TRAIL[Math.max(0, Math.min(TIER_TRAIL.length - 1, this.tier))];
    trail.setTint(tint);
    if (clockwise) {
      trail.setRotation(a0 + Math.PI / 2);
    } else {
      trail.setFlipY(true);
      trail.setRotation(a0 - Math.PI / 2);
    }
    trail.setAlpha(this.reducedEffects ? 0.5 : 0.95);
    this.scene.tweens.add({ targets: trail, alpha: 0, duration: 170, ease: 'Quad.easeIn', onComplete: () => trail.destroy() });
  }

  update(dt: number): void {
    this.rig.update(dt);
    const arm = this.rig.part('armFront');
    const torso = this.rig.part('torso');
    const head = this.rig.part('head');
    const cape = this.rig.part('cape');
    if (this.swing && arm && torso) {
      this.swingT += (dt * 1000) / SWING_MS;
      const t = Math.min(1, this.swingT);
      let armAbs: number;
      let lunge: number;
      let lean: number;
      if (t < STRIKE_FRACTION) {
        const k = easeOutCubic(t / STRIKE_FRACTION);
        armAbs = this.swing.from + (this.swing.to - this.swing.from) * k;
        lunge = this.swing.lunge * k;
        lean = this.swing.lean * k;
      } else {
        const k = easeInOut((t - STRIKE_FRACTION) / (1 - STRIKE_FRACTION));
        armAbs = this.swing.to + (ARM_BASE - this.swing.to) * k;
        lunge = this.swing.lunge * (1 - k);
        lean = this.swing.lean * (1 - k);
      }
      arm.offset.rot = armAbs - ARM_BASE;
      for (const p of [arm, torso, head, cape, this.rig.part('armBack')]) {
        if (p) p.offset.x = lunge;
      }
      const legFront = this.rig.part('legFront');
      const legBack = this.rig.part('legBack');
      if (this.painted) {
        // Hips travel with the body while the legs open into a stride: front foot steps forward, back foot trails.
        if (legFront) {
          legFront.offset.x = lunge * 0.8;
          legFront.offset.rot = -lunge * 0.012;
        }
        if (legBack) {
          legBack.offset.x = lunge * 0.8;
          legBack.offset.rot = lunge * 0.008;
        }
      } else if (legFront) {
        legFront.offset.x = lunge;
      }
      torso.offset.rot = lean;
      if (head) head.offset.rot = lean * 0.6;
      if (cape) cape.offset.rot = -lean * 1.5 - lunge * 0.004;
      if (t >= 1) {
        this.swing = null;
        arm.offset.rot = 0;
        torso.offset.rot = 0;
      }
    }
    // Small ballistic hop for level-ups
    if (this.hop < 0 || this.hopVel < 0) {
      this.hopVel += 1400 * dt;
      this.hop += this.hopVel * dt;
      if (this.hop >= 0) {
        this.hop = 0;
        this.hopVel = 0;
      }
    }
    const root = this.rig.root;
    root.y = this.shadow.y + this.hop;
    if (!this.painted && this.weaponGlow.alpha > 0 && this.tier >= 2) {
      this.weaponGlow.setAlpha(0.4 + Math.sin(this.scene.time.now / 300) * 0.15);
    }
  }

  destroy(): void {
    this.shadow.destroy();
    this.rig.destroy();
  }
}
