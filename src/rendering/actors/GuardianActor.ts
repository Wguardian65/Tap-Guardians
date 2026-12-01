import Phaser from 'phaser';
import type { CharacterDef } from '../../content/characters';
import { FX } from '../art/fxTextures';
import { guardianBlueprint } from '../art/guardianArt';
import { companionAtlasKey, companionBlueprint, companionHasFrame } from '../art/companions/sprites';
import { FigureFx, idleBendFor } from '../effects/FigureFx';
import { Rig, type RigPart } from '../rig/Rig';
import { GUARDIAN_STRIKES, fireTime, REST_MOTION, sampleMotion, trailing, type Motion, type MotionAnim } from './strikeAnim';
import { attackAnims, idleAt, IDLE_PROFILES, REST_POSE, type Anim, type IdleOffsets, type Pose } from './attackStyles';

const TRAIL_LIFE_MS = 190;
const CRIT_COLOR = 0xffc04a;

const easeOut = (t: number) => 1 - (1 - t) ** 3;
const easeIn = (t: number) => t * t;
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

interface Point {
  x: number;
  y: number;
}

interface TrailPoint extends Point {
  at: number;
}

/**
 * The player's hero: a painted rig that attacks in the style of its weapon (axe chop, staff cast, spear thrust,
 * twin dagger flurry, bow shot). Poses come from the keyframes in attackStyles.ts; this class plays them,
 * draws the weapon trail from the real weapon tip, and fires projectiles for ranged styles.
 */
export class GuardianActor {
  readonly root: Phaser.GameObjects.Container;
  readonly rig: Rig;
  readonly character: CharacterDef;
  private readonly scene: Phaser.Scene;
  private readonly shadow: Phaser.GameObjects.Image;
  private readonly anims: Anim[];
  private readonly matrix = new Phaser.GameObjects.Components.TransformMatrix();
  private readonly trail: Phaser.GameObjects.Graphics;
  private readonly trailPoints: TrailPoint[][] = [[], []];
  private readonly restArmF: number;
  private readonly restArmB: number;
  private nock: Phaser.GameObjects.Image | null = null;
  private attackIndex = 0;
  private anim: Anim | null = null;
  private animT = 0;
  private from: Pose;
  private pose: Pose;
  private idleTime = Math.random() * 20;
  private idleAmount = 1;
  private fired = false;
  private crit = false;
  private target: Point | null = null;
  private hop = 0;
  private hopVel = 0;
  private tier = -1;
  private effectsReduced = false;
  /** A painted hero is one bendable image: attacks are whole-body motion instead of arm and weapon poses. */
  private readonly painted: boolean;
  private readonly figureFx: FigureFx | null = null;
  private motionAnim: MotionAnim | null = null;
  private motionT = 0;
  private motionFrom: Motion = { ...REST_MOTION };
  private motion: Motion = { ...REST_MOTION };

  get reducedEffects(): boolean {
    return this.effectsReduced;
  }

  set reducedEffects(on: boolean) {
    this.effectsReduced = on;
    this.figureFx?.setReduced(on);
  }

  constructor(scene: Phaser.Scene, x: number, y: number, character: CharacterDef) {
    this.scene = scene;
    this.character = character;
    this.shadow = scene.add.image(x, y, FX.shadow).setScale(0.75, 0.6).setAlpha(0.85);
    this.rig = new Rig(scene, companionBlueprint(character.id) ?? guardianBlueprint());
    this.root = this.rig.root;
    this.root.setPosition(x, y);
    this.restArmF = this.rig.part('armFront')?.baseRot ?? -0.3;
    this.restArmB = this.rig.part('armBack')?.baseRot ?? 0.2;
    this.anims = attackAnims(character.style, { armF: this.restArmF, armB: this.restArmB });
    this.trail = scene.add.graphics().setBlendMode(Phaser.BlendModes.ADD);
    this.from = { ...REST_POSE, armF: this.restArmF, armB: this.restArmB };
    this.pose = { ...this.from };
    this.painted = !this.rig.part('armFront') && !!this.rig.part('torso')?.strip;
    if (this.painted) {
      this.rig.idleBend = idleBendFor(character.id, character.style);
      this.figureFx = new FigureFx(scene, this.rig, character.id, character.accent);
    } else {
      this.applyPose(this.pose);
    }
  }

  /** Uniformly scales the hero and its ground shadow. */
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
    // A painted hero's swing arcs across its own face, so its trail passes behind the body.
    this.trail.setDepth(this.painted ? depth - 0.5 : depth + 1);
    this.figureFx?.setDepth(depth + 0.5);
  }

  /** Heroes keep the weapon they were drawn with; a higher weapon tier only strengthens the trail and cheers. */
  setWeaponTier(tier: number, celebrate = true): void {
    if (tier === this.tier) return;
    const rose = tier > this.tier && this.tier >= 0;
    this.tier = tier;
    this.figureFx?.setIntensity(1 + Math.min(6, Math.max(0, tier)) * 0.16);
    if (celebrate && rose) this.celebrate();
  }

  celebrate(): void {
    this.hopVel = -260;
    if (this.reducedEffects) return;
    const ring = this.scene.add.image(this.x, this.y - 120, FX.ring).setBlendMode(Phaser.BlendModes.ADD).setTint(this.character.accent).setScale(0.2).setDepth(this.root.depth + 1);
    this.scene.tweens.add({ targets: ring, scale: 1.4, alpha: 0, duration: 520, ease: 'Cubic.easeOut', onComplete: () => ring.destroy() });
  }

  /** Starts an attack. Returns immediately; the hit itself is resolved by the simulation. */
  attack(crit: boolean, target?: Point): void {
    if (this.painted) {
      this.attackPainted(crit, target);
      return;
    }
    const anim = this.anims[this.attackIndex % this.anims.length];
    this.attackIndex++;
    this.anim = anim;
    this.animT = 0;
    this.fired = false;
    this.crit = crit;
    this.target = target ?? null;
    this.from = this.currentPose();
    if (anim.nock) this.showNock();
  }

  private attackPainted(crit: boolean, target?: Point): void {
    const variants = GUARDIAN_STRIKES[this.character.style];
    this.motionAnim = variants[this.attackIndex % variants.length];
    this.attackIndex++;
    this.motionT = 0;
    this.motionFrom = { ...this.motion };
    this.fired = false;
    this.crit = crit;
    this.target = target ?? null;
  }

  private currentPose(): Pose {
    return { ...this.pose };
  }

  private poseAt(anim: Anim, t: number): Pose {
    let prev: Pose = this.from;
    let prevT = 0;
    for (const key of anim.keys) {
      if (t <= key.t) {
        const u = (t - prevT) / Math.max(1e-4, key.t - prevT);
        const k = key.ease === 'out' ? easeOut(u) : key.ease === 'in' ? easeIn(u) : easeInOut(u);
        const out = { ...prev };
        for (const name of Object.keys(prev) as (keyof Pose)[]) {
          const to = key.pose[name];
          if (to !== undefined) out[name] = prev[name] + (to - prev[name]) * k;
        }
        return out;
      }
      prev = { ...prev, ...key.pose };
      prevT = key.t;
    }
    return prev;
  }

  private toWorld(part: RigPart | undefined, x: number, y: number): Point | null {
    if (!part) return null;
    const out = { x: 0, y: 0 };
    part.container.getWorldTransformMatrix(this.matrix).transformPoint(x, y, out);
    return out;
  }

  /** A point painted on the hero, in world space, after the body has leaned and risen. */
  private anchorPoint(name: 'tip' | 'tip2' | 'muzzle'): Point | null {
    const anchor = this.rig.blueprint.anchors?.[name];
    const torso = this.rig.part('torso');
    if (!anchor || !torso) return null;
    const p = this.rig.bendAnchor(anchor, this.rig.blueprint.height);
    return this.toWorld(torso, p.x, p.y);
  }

  /** End of the arm (the hand), found from the arm sprite's own length. */
  private hand(name: 'armFront' | 'armBack'): Point | null {
    if (this.painted) return this.anchorPoint('muzzle');
    const part = this.rig.part(name);
    const img = part?.image;
    if (!part || !img) return null;
    return this.toWorld(part, 0, img.displayHeight * (1 - img.originY));
  }

  /** Business end of a weapon: the top of the sprite, except daggers, which are drawn blade-down. */
  private tip(name: 'weapon' | 'weapon2'): Point | null {
    if (this.painted) return this.anchorPoint(name === 'weapon2' ? 'tip2' : 'tip');
    const part = this.rig.part(name);
    const img = part?.image;
    if (!part || !img) return null;
    if (this.character.style === 'daggers') return this.toWorld(part, 0, img.displayHeight * (1 - img.originY));
    return this.toWorld(part, 0, -img.displayHeight * img.originY);
  }

  private tint(): number {
    return this.crit ? CRIT_COLOR : this.character.accent;
  }

  private recordTrail(now: number): void {
    if (this.character.style === 'bow') return;
    const tips = [this.tip('weapon'), this.character.style === 'daggers' ? this.tip('weapon2') : null];
    tips.forEach((p, i) => {
      if (p) this.trailPoints[i].push({ x: p.x, y: p.y, at: now });
    });
  }

  private drawTrail(now: number): void {
    const g = this.trail;
    g.clear();
    const widthScale = this.root.scaleX * (1 + Math.max(0, this.tier) * 0.12);
    const soft = this.reducedEffects ? 0.25 : 0.5;
    for (const pts of this.trailPoints) {
      while (pts.length > 0 && now - pts[0].at > TRAIL_LIFE_MS) pts.shift();
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1];
        const b = pts[i];
        const fade = 1 - (now - b.at) / TRAIL_LIFE_MS;
        if (fade <= 0) continue;
        g.lineStyle(16 * widthScale * fade, this.tint(), soft * fade);
        g.lineBetween(a.x, a.y, b.x, b.y);
        g.lineStyle(5 * widthScale * fade, 0xffffff, 0.9 * fade);
        g.lineBetween(a.x, a.y, b.x, b.y);
      }
    }
  }

  private projectileScale(): number {
    return (this.rig.part('weapon')?.spec.imgScale ?? 1) * this.root.scaleX;
  }

  private showNock(): void {
    if (this.nock || !companionHasFrame(this.character.id, 'proj')) return;
    this.nock = this.scene.add
      .image(0, 0, companionAtlasKey(this.character.id), 'proj')
      .setScale(this.projectileScale())
      .setDepth(this.root.depth + 0.5)
      .setVisible(false);
  }

  private hideNock(): void {
    this.nock?.destroy();
    this.nock = null;
  }

  /** Keeps a nocked arrow between the drawing hand and the bow. */
  private placeNock(): void {
    const nock = this.nock;
    const back = this.hand('armBack');
    const bow = this.toWorld(this.rig.part('weapon'), 0, 0);
    if (!nock || !back || !bow) return;
    const angle = Math.atan2(bow.y - back.y, bow.x - back.x);
    const half = nock.displayWidth * 0.5;
    nock.setRotation(angle);
    nock.setPosition(back.x + Math.cos(angle) * half, back.y + Math.sin(angle) * half);
    nock.setVisible(true);
  }

  /** The moment the blow lands: ranged styles let go of their shot. */
  private strike(): void {
    this.fired = true;
    const style = this.character.style;
    if (style === 'bow') {
      const from = this.nock?.visible ? { x: this.nock.x, y: this.nock.y } : this.hand('armBack');
      this.hideNock();
      if (from) this.launch(from, true);
    } else if (style === 'staff') {
      const from = this.tip('weapon');
      if (from) {
        this.flash(from, 1.1);
        this.launch(from, false);
      }
    } else if (style === 'spear') {
      const from = this.tip('weapon');
      if (from) this.flash(from, 0.8);
    }
  }

  private flash(at: Point, size: number): void {
    if (this.reducedEffects) return;
    const glow = this.scene.add
      .image(at.x, at.y, FX.soft)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setTint(this.tint())
      .setDepth(this.root.depth + 2)
      .setScale(0.6 * size * this.root.scaleX);
    this.scene.tweens.add({ targets: glow, scale: glow.scale * 2.4, alpha: 0, duration: 200, ease: 'Quad.easeOut', onComplete: () => glow.destroy() });
  }

  private launch(from: Point, arrow: boolean): void {
    const scale = this.root.scaleX;
    const to = this.target ?? { x: from.x + 380 * scale, y: from.y - 40 * scale };
    const angle = Math.atan2(to.y - from.y, to.x - from.x);
    const hasFrame = companionHasFrame(this.character.id, 'proj');
    const bolt = hasFrame
      ? this.scene.add.image(from.x, from.y, companionAtlasKey(this.character.id), 'proj').setScale(this.projectileScale() * (arrow ? 1 : 0.9))
      : arrow
        ? this.scene.add.image(from.x, from.y, FX.soft).setTint(this.character.accent).setBlendMode(Phaser.BlendModes.ADD).setScale(2.8 * scale, 0.2 * scale)
        : this.scene.add.image(from.x, from.y, FX.soft).setTint(this.character.accent).setScale(0.8 * scale);
    bolt.setDepth(this.root.depth + 2).setRotation(arrow || hasFrame ? angle : 0);
    const halo =
      arrow || this.reducedEffects
        ? null
        : this.scene.add.image(from.x, from.y, FX.soft).setBlendMode(Phaser.BlendModes.ADD).setTint(this.character.accent).setDepth(this.root.depth + 1.5).setScale(1.6 * scale).setAlpha(0.8);
    const dist = Math.hypot(to.x - from.x, to.y - from.y);
    this.scene.tweens.add({
      targets: halo ? [bolt, halo] : [bolt],
      x: to.x,
      y: to.y,
      duration: Phaser.Math.Clamp(dist / (arrow ? 3.2 : 2.2), 90, 240),
      ease: 'Quad.easeIn',
      onComplete: () => {
        bolt.destroy();
        halo?.destroy();
        this.flash(to, arrow ? 0.7 : 1.2);
      },
    });
  }

  update(dt: number): void {
    const now = this.scene.time.now;
    if (this.painted) {
      this.updatePainted(dt, now);
      return;
    }
    this.rig.update(dt);
    this.idleTime += dt;
    const calm = this.anim ? 0.15 : 1;
    this.idleAmount += (calm - this.idleAmount) * Math.min(1, dt * 8);
    if (this.anim) this.playAnim(dt, now);
    this.applyPose(this.pose);
    this.drawTrail(now);
    if (this.hop < 0 || this.hopVel < 0) {
      this.hopVel += 1400 * dt;
      this.hop += this.hopVel * dt;
      if (this.hop >= 0) {
        this.hop = 0;
        this.hopVel = 0;
      }
    }
    this.root.y = this.shadow.y + this.hop;
  }

  private updatePainted(dt: number, now: number): void {
    const anim = this.motionAnim;
    if (anim) {
      this.motionT = Math.min(1, this.motionT + (dt * 1000) / anim.ms);
      this.motion = sampleMotion(anim, this.motionFrom, this.motionT);
      if (trailing(anim, this.motionT)) this.recordTrail(now);
      if (!this.fired && this.motionT >= fireTime(anim)) this.strike();
      if (this.motionT >= 1) {
        this.motionAnim = null;
        this.motion = { ...REST_MOTION };
      }
    }
    const torso = this.rig.part('torso');
    if (torso) {
      torso.offset.x = this.motion.dx;
      torso.offset.y = this.motion.dy;
      torso.offset.rot = this.motion.rot;
    }
    this.rig.bend.lean = this.motion.lean;
    this.rig.bend.stretch = this.motion.stretch;
    this.rig.bend.whip = this.motion.whip;
    this.rig.update(dt);
    this.drawTrail(now);
    if (this.hop < 0 || this.hopVel < 0) {
      this.hopVel += 1400 * dt;
      this.hop += this.hopVel * dt;
      if (this.hop >= 0) {
        this.hop = 0;
        this.hopVel = 0;
      }
    }
    this.root.y = this.shadow.y + this.hop;
    this.figureFx?.update(dt, { x: this.root.x, y: this.shadow.y, scale: this.root.scaleX });
  }

  private playAnim(dt: number, now: number): void {
    const anim = this.anim;
    if (!anim) return;
    this.animT = Math.min(1, this.animT + (dt * 1000) / anim.ms);
    const t = this.animT;
    this.pose = this.poseAt(anim, t);
    const strikeAt = anim.keys.find((k) => k.fire)?.t ?? 1;
    if (anim.keys.some((k, i) => k.trail && t <= k.t && t >= (anim.keys[i - 1]?.t ?? 0))) this.recordTrail(now);
    if (!this.fired && t >= strikeAt) this.strike();
    if (this.nock) this.placeNock();
    if (t >= 1) {
      this.anim = null;
      this.from = { ...REST_POSE, armF: this.restArmF, armB: this.restArmB };
      this.pose = { ...this.from };
      this.hideNock();
    }
  }

  /**
   * Keeps a foot planted while the hips move: the leg follows the body's rise and fall by stretching, leans back
   * under a sideways shift, and lifts off the ground for a moment when it is its turn to shuffle.
   */
  private moveLeg(leg: RigPart | undefined, lunge: number, shift: number, drop: number, lift: number, stride: number): void {
    if (!leg) return;
    const len = Math.max(40, (leg.image?.displayHeight ?? 100) * leg.baseScale);
    leg.offset.x = lunge * 0.8 + shift;
    leg.offset.y = drop;
    leg.offset.sy = Math.max(0.6, (len - drop - lift) / len);
    leg.offset.rot = stride + shift / len - lift * 0.02;
  }

  private applyPose(pose: Pose): void {
    const armF = this.rig.part('armFront');
    const armB = this.rig.part('armBack');
    const torso = this.rig.part('torso');
    const head = this.rig.part('head');
    const cape = this.rig.part('cape');
    const quiver = this.rig.part('quiver');
    const legFront = this.rig.part('legFront');
    const legBack = this.rig.part('legBack');
    const weapon = this.rig.part('weapon');
    const weapon2 = this.rig.part('weapon2');
    const idle: IdleOffsets = idleAt(IDLE_PROFILES[this.character.style], this.idleTime, this.idleAmount);
    const lunge = pose.lunge + idle.shiftX;
    const dip = Math.min(14, Math.abs(pose.lean) * 70);
    const bodyY = idle.torsoY + dip;
    if (armF) {
      armF.offset.rot = pose.armF + idle.armF - armF.baseRot;
      armF.offset.y = idle.armY + dip;
    }
    if (armB) {
      armB.offset.rot = pose.armB + idle.armB - armB.baseRot;
      armB.offset.y = idle.armY + dip;
    }
    if (weapon) weapon.offset.rot = pose.wpn + idle.wpn;
    if (weapon2) weapon2.offset.rot = pose.wpn2 + idle.wpn2;
    for (const p of [armF, armB, torso, head, cape, quiver]) if (p) p.offset.x = lunge;
    this.moveLeg(legFront, pose.lunge, idle.shiftX, bodyY, idle.liftF, -pose.lunge * 0.012);
    this.moveLeg(legBack, pose.lunge, idle.shiftX, bodyY, idle.liftB, pose.lunge * 0.008);
    if (torso) {
      torso.offset.rot = pose.lean + idle.torsoRot;
      torso.offset.y = bodyY;
    }
    if (quiver) {
      quiver.offset.rot = pose.lean + idle.torsoRot;
      quiver.offset.y = bodyY;
    }
    if (head) {
      head.offset.rot = pose.lean * 0.6 + idle.headRot;
      head.offset.y = idle.headY + dip;
    }
    if (cape) {
      cape.offset.rot = -pose.lean * 1.5 - pose.lunge * 0.004 + idle.cape;
      cape.offset.y = idle.capeY + dip;
    }
    const eyes = this.rig.part('eyes')?.image;
    if (eyes) eyes.setAlpha(0.65 + 0.35 * Math.sin(this.idleTime * 2.1));
  }

  destroy(): void {
    this.figureFx?.destroy();
    this.hideNock();
    this.trail.destroy();
    this.shadow.destroy();
    this.rig.destroy();
  }
}
