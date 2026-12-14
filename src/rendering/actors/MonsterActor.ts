import Phaser from 'phaser';
import { SPECIAL_DISPLAY_HEIGHT, specialKindFromArtId } from '../../content/specials';
import type { MonsterDef } from '../../content/types';
import { FX } from '../art/fxTextures';
import { ARCHETYPE_SCALE, monsterBlueprint } from '../art/monsters';
import { hexToInt } from '../art/paint';
import { FigureFx, idleBendFor } from '../effects/FigureFx';
import { Rig } from '../rig/Rig';
import type { RigBlueprint } from '../rig/types';
import {
  COMPANION_STRIKES,
  fireTime,
  frameAt,
  MONSTER_HIT,
  REST_MOTION,
  sampleMotion,
  type CompanionStrike,
  type Motion,
  type MotionAnim,
} from './strikeAnim';

const IDLE_FRAME = 'body';

type ActorState = 'entering' | 'idle' | 'dying' | 'leaving' | 'gone';

/** Critically damped-ish spring used for hit reactions so rapid hits never accumulate drift. */
class Spring {
  value = 0;
  velocity = 0;
  stiffness: number;
  damping: number;

  constructor(stiffness: number, damping: number) {
    this.stiffness = stiffness;
    this.damping = damping;
  }

  kick(v: number): void {
    this.velocity += v;
  }

  update(dt: number): void {
    const steps = Math.max(1, Math.ceil(dt / (1 / 120)));
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      const a = -this.stiffness * this.value - this.damping * this.velocity;
      this.velocity += a * h;
      this.value += this.velocity * h;
    }
    if (Math.abs(this.value) < 0.0005 && Math.abs(this.velocity) < 0.005) {
      this.value = 0;
      this.velocity = 0;
    }
  }
}

/** Monsters are drawn noticeably larger than the Guardian; bosses grow further via their def scale. */
export const MONSTER_WORLD_SCALE = 1.4;

export interface ActorOptions {
  /** Draws this rig instead of the archetype art (used by party heroes). */
  blueprint?: RigBlueprint;
  /** World direction the supplied art faces. Monster art faces left (-1); hero art faces right (1). */
  artDir?: 1 | -1;
  baseScale?: number;
  /** Gives a painted party member its own sway, lights and drifting particles. */
  life?: { id: string; accent: number; kind: string };
}

export class MonsterActor {
  readonly def: MonsterDef;
  readonly uid: number;
  readonly rig: Rig;
  private readonly holder: Phaser.GameObjects.Container;
  private readonly shadow: Phaser.GameObjects.Image;
  private state: ActorState = 'entering';
  private readonly knock = new Spring(260, 18);
  private readonly squash = new Spring(320, 14);
  private readonly swing = new Spring(190, 11);
  private readonly swingPart: ReturnType<Rig['part']>;
  private flashTimer = 0;
  /** Real seconds before the next hit may flash the monster white again. */
  private flashGap = 0;
  private time = Math.random() * 10;
  private baseScale: number;
  private fitScale = 1;
  private facing: 1 | -1 = 1;
  private artDir: 1 | -1 = -1;
  private boost = 1;
  private enterT = 0;
  private enterDuration = 0.3;
  private enterBoss = false;
  private exitT = 0;
  private exitDuration = 0.4;
  private onGone: (() => void) | null = null;
  private readonly figureFx: FigureFx | null = null;
  private motionAnim: MotionAnim | null = null;
  private motionT = 0;
  private motionFrom: Motion = { ...REST_MOTION };
  private motion: Motion = { ...REST_MOTION };
  private readonly framePart: string | null;
  private readonly framedAttacks: boolean;
  private poseFrame = IDLE_FRAME;
  /** Evolution aura (companions): a soft glow and, for the last form, a turning halo, drawn behind the figure. */
  private aura: Phaser.GameObjects.Image[] = [];

  constructor(scene: Phaser.Scene, def: MonsterDef, uid: number, x: number, y: number, options: ActorOptions = {}) {
    this.def = def;
    this.uid = uid;
    const bp = options.blueprint ?? monsterBlueprint(def);
    this.artDir = options.artDir ?? -1;
    const specialKind = specialKindFromArtId(def.id);
    this.baseScale =
      options.baseScale ??
      (specialKind ? SPECIAL_DISPLAY_HEIGHT[specialKind] / Math.max(1, bp.height) : ARCHETYPE_SCALE[def.archetype] * def.scale * MONSTER_WORLD_SCALE);
    this.shadow = scene.add.image(x, y, FX.shadow);
    this.shadow.setScale((bp.width / 256) * this.baseScale * 1.1, 1.4 * this.baseScale);
    this.rig = new Rig(scene, bp);
    const weapon = this.rig.part('weapon')?.spec.parent;
    this.swingPart = weapon ? this.rig.part(weapon) : undefined;
    this.framePart = this.rig.part('torso') ? 'torso' : this.rig.part('body') ? 'body' : null;
    this.framedAttacks = Boolean(this.framePart && this.rig.hasFrame(this.framePart, 'atk_strike'));
    this.holder = scene.add.container(x, y, [this.rig.root]);
    this.rig.root.y = -bp.hover;
    if (options.life && this.rig.part('torso')?.strip) {
      this.rig.idleBend = idleBendFor(options.life.id, options.life.kind);
      this.figureFx = new FigureFx(scene, this.rig, options.life.id, options.life.accent);
    }
    this.applyScale();
  }

  /** True when this actor is a painted figure that bends, so attacks play as whole-body motion. */
  get bends(): boolean {
    return this.figureFx !== null;
  }

  /** True when the atlas includes painted attack / hit frames. */
  get hasAttackFrames(): boolean {
    return this.framedAttacks;
  }

  setReducedEffects(on: boolean): void {
    this.figureFx?.setReduced(on);
  }

  get blueprint() {
    return this.rig.blueprint;
  }

  get alive(): boolean {
    return this.state === 'entering' || this.state === 'idle';
  }

  get x(): number {
    return this.holder.x;
  }

  get y(): number {
    return this.holder.y;
  }

  get scale(): number {
    return this.baseScale * this.boost * this.fitScale;
  }

  setDepth(depth: number): void {
    this.shadow.setDepth(depth - 1);
    this.holder.setDepth(depth);
    this.figureFx?.setDepth(depth);
  }

  /** Shrinks the monster if the battlefield is too short or narrow to show it fully; `maxScale` above 1 lets it grow into spare room. */
  fit(availableHeight: number, availableWidth: number, maxScale = 1): void {
    const h = (this.blueprint.height * this.baseScale + this.blueprint.hover) * this.boost;
    const w = this.blueprint.width * this.baseScale * this.boost;
    this.fitScale = Math.min(maxScale, availableHeight / h, availableWidth / w);
    this.applyScale();
  }

  setPosition(x: number, y: number): void {
    this.holder.setPosition(x, y);
    this.shadow.setPosition(x, y);
  }

  /** Monster art faces left. Allies are mirrored so they face the monster on the right. */
  setFacing(direction: 1 | -1): void {
    this.facing = direction;
    this.applyScale();
  }

  /** Turns the actor to look towards a world direction (-1 left, 1 right), whichever way its art faces. */
  setWorldFacing(direction: 1 | -1): void {
    this.setFacing((direction * this.artDir) as 1 | -1);
  }

  /** World direction the actor looks towards: -1 for left, 1 for right. */
  get faceDir(): 1 | -1 {
    return (this.facing * this.artDir) as 1 | -1;
  }

  /** Makes the actor larger or smaller than its art default; call fit() afterwards. */
  setBoost(boost: number): void {
    this.boost = boost;
  }

  /**
   * Marks an evolved companion: tier 2 gets a warm glow behind the figure, tier 3 a stronger violet glow with a
   * turning halo. Tier 1 removes it. Drawn in code; painted evolved figures can replace it later.
   */
  setEvolution(tier: number): void {
    for (const img of this.aura) img.destroy();
    this.aura = [];
    if (tier < 2) return;
    const scene = this.holder.scene;
    const bp = this.blueprint;
    const cy = bp.center.y - bp.hover;
    const size = Math.max(bp.width, bp.height);
    const color = tier >= 3 ? 0xb98cff : 0xffc457;
    const glow = scene.add.image(bp.center.x, cy, FX.soft).setBlendMode(Phaser.BlendModes.ADD).setTint(color);
    glow.setScale((size * (tier >= 3 ? 1.35 : 1.15)) / 64).setAlpha(tier >= 3 ? 0.55 : 0.42);
    this.aura.push(glow);
    if (tier >= 3) {
      const halo = scene.add.image(bp.center.x, cy, FX.ring).setBlendMode(Phaser.BlendModes.ADD).setTint(0xe6d0ff);
      halo.setScale((size * 1.05) / Math.max(1, halo.width)).setAlpha(0.5);
      this.aura.push(halo);
    }
    this.holder.addAt(this.aura, 0);
  }

  /** A short stretch used when an ally attacks. */
  pulse(strength = 1): void {
    if (!this.alive) return;
    this.squash.kick(-3.4 * strength);
  }

  /** An ally attack: the stretch of pulse() plus a swing of the arm that holds the weapon, when the rig has one. */
  strike(strength = 1): void {
    if (!this.alive) return;
    this.pulse(strength);
    this.swing.kick(-24 * strength);
  }

  /** Plays an attack as body motion and returns how many milliseconds pass before the blow lands or the shot leaves. */
  strikeAs(kind: CompanionStrike, strength = 1): number {
    if (!this.alive) return 0;
    if (!this.figureFx && !this.framedAttacks) {
      this.strike(strength);
      return 100;
    }
    const anim = COMPANION_STRIKES[kind];
    this.motionAnim = anim;
    this.motionT = 0;
    this.motionFrom = { ...this.motion };
    return anim.ms * fireTime(anim);
  }

  /** World position of the weapon-hand glow or muzzle painted for this figure, if it has one. */
  muzzle(): { x: number; y: number } | null {
    const m = this.blueprint.anchors?.muzzle;
    const torso = this.rig.part('torso');
    if (!m || !torso) return null;
    const p = this.rig.bendAnchor(m, this.blueprint.height);
    const out = { x: 0, y: 0 };
    torso.container.getWorldTransformMatrix().transformPoint(p.x, p.y, out);
    return out;
  }

  private applyScale(): void {
    this.holder.setScale(this.scale * this.facing, this.scale);
    this.shadow.setScale((this.blueprint.width / 256) * this.scale * 1.05, 1.4 * this.scale);
  }

  /** World position of the body centre. */
  center(): { x: number; y: number } {
    const c = this.blueprint.center;
    return { x: this.holder.x + c.x * this.scale, y: this.holder.y + (c.y - this.blueprint.hover) * this.scale };
  }

  randomImpactPoint(): { x: number; y: number } {
    const c = this.center();
    const r = this.blueprint.radius;
    return {
      x: c.x + (Math.random() * 2 - 1) * r.x * this.scale * 0.7,
      y: c.y + (Math.random() * 2 - 1) * r.y * this.scale * 0.7,
    };
  }

  /** True if a world point is roughly on the monster's body. */
  contains(x: number, y: number): boolean {
    const c = this.center();
    const r = this.blueprint.radius;
    const dx = (x - c.x) / (r.x * this.scale * 1.4);
    const dy = (y - c.y) / (r.y * this.scale * 1.5);
    return dx * dx + dy * dy <= 1;
  }

  enter(seconds: number, isBoss: boolean): void {
    this.state = 'entering';
    this.enterT = 0;
    this.enterDuration = Math.max(0.12, seconds);
    this.enterBoss = isBoss;
    this.holder.setAlpha(0);
    if (isBoss) this.rig.speed = 1.55;
  }

  hit(crit: boolean, strength = 1): void {
    if (!this.alive) return;
    this.knock.kick((crit ? 620 : 360) * strength);
    this.squash.kick((crit ? -7.5 : -4.6) * strength);
    // Painted bodies flinch with a quick reverse lean so hits read as body impact, not a bob.
    if (this.figureFx) {
      this.rig.bend.lean = (crit ? -0.12 : -0.07) * strength;
      this.rig.bend.whip = (crit ? 0.08 : 0.045) * strength;
      this.rig.bend.stretch = (crit ? -0.05 : -0.03) * strength;
    }
    if (this.framedAttacks && !this.motionAnim) {
      this.motionAnim = MONSTER_HIT;
      this.motionT = 0;
      this.motionFrom = { ...this.motion };
    }
    // A short white blink, then a gap before the next one: under rapid hits a flash on every hit kept the
    // monster solid white. Light hits (companions) never flash.
    if (strength >= 0.5 && this.flashGap <= 0) {
      this.flashTimer = crit ? 0.08 : 0.05;
      this.flashGap = this.flashTimer + 0.12;
      this.rig.flash(true);
    }
  }

  die(seconds: number, onGone: () => void): void {
    if (this.state === 'dying' || this.state === 'gone') return;
    this.state = 'dying';
    this.exitT = 0;
    this.exitDuration = Math.max(0.15, seconds);
    this.onGone = onGone;
    this.rig.flash(true, 0xffffff);
    this.flashTimer = 0.09;
  }

  /** Leaves without dying (boss timer ran out, retreat, replaced). */
  leave(onGone: () => void): void {
    if (this.state === 'dying' || this.state === 'gone' || this.state === 'leaving') return;
    this.state = 'leaving';
    this.exitT = 0;
    this.exitDuration = 0.5;
    this.onGone = onGone;
  }

  /** `real` is unslowed time; the hit flash runs on it so hit-stop can never leave the monster white. */
  update(dt: number, real = dt): void {
    if (this.state === 'gone') return;
    this.time += dt;
    this.swing.update(dt);
    if (this.swingPart) this.swingPart.offset.rot = this.swing.value;
    this.playMotion(dt);
    this.rig.update(dt);
    if (this.aura.length) {
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 2.2);
      this.aura[0].setAlpha((this.aura.length > 1 ? 0.55 : 0.45) + pulse * 0.2);
      if (this.aura[1]) this.aura[1].rotation = this.time * 0.6;
    }
    this.knock.update(dt);
    this.squash.update(dt);
    this.flashGap = Math.max(0, this.flashGap - real);
    if (this.flashTimer > 0) {
      this.flashTimer -= real;
      if (this.flashTimer <= 0 && this.state !== 'dying') this.rig.flash(false);
    }
    const bp = this.blueprint;
    const hoverBob = bp.hover > 0 ? Math.sin(this.time * 1.8) * 8 : 0;
    const root = this.rig.root;
    const sq = Math.max(-0.35, Math.min(0.35, this.squash.value));
    let sx = 1 - sq * 0.35;
    let sy = 1 + sq * 0.5;
    let alpha = 1;
    let yOff = 0;
    let xOff = this.knock.value * 0.1;
    let rot = this.knock.value * 0.00135;
    // Ease hit flinch bend back to rest so the body does not stay twisted.
    if (!this.motionAnim && this.figureFx) {
      this.rig.bend.lean *= Math.max(0, 1 - dt * 7);
      this.rig.bend.whip *= Math.max(0, 1 - dt * 7);
      this.rig.bend.stretch *= Math.max(0, 1 - dt * 7);
    }

    if (this.state === 'entering') {
      this.enterT += dt;
      const t = Math.min(1, this.enterT / this.enterDuration);
      const back = 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
      const grow = this.enterBoss ? 0.42 + 0.58 * back : 0.55 + 0.45 * back;
      sx *= grow;
      sy *= grow;
      yOff = -(this.enterBoss ? 140 : 60) * (1 - t) ** 2;
      alpha = Math.min(1, t * (this.enterBoss ? 1.6 : 2.2));
      if (t >= 1) this.state = 'idle';
    } else if (this.state === 'dying') {
      this.exitT += dt;
      const t = Math.min(1, this.exitT / this.exitDuration);
      if (t > 0.35) this.rig.tint(0x6a5a7a);
      sy *= 1 - 0.75 * t * t;
      sx *= 1 + 0.25 * t;
      alpha = 1 - t * t;
      rot += 0.15 * t;
      if (t >= 1) this.finish();
    } else if (this.state === 'leaving') {
      this.exitT += dt;
      const t = Math.min(1, this.exitT / this.exitDuration);
      xOff += 160 * t * t;
      alpha = 1 - t;
      if (t >= 1) this.finish();
    }

    root.setPosition(xOff + this.motion.dx, -bp.hover + hoverBob + yOff + this.motion.dy);
    root.setScale(sx, sy);
    root.rotation = rot + this.motion.rot;
    this.holder.setAlpha(alpha);
    this.figureFx?.update(dt, { x: this.holder.x, y: this.holder.y, scale: this.scale }, this.state === 'idle');
    this.shadow.setAlpha(alpha * (bp.hover > 0 ? 0.55 : 0.9));
  }

  private setPoseFrame(frame: string): void {
    if (!this.framePart || frame === this.poseFrame) return;
    if (!this.rig.setPartFrame(this.framePart, frame)) return;
    this.rig.setPartFrame('glow', frame);
    this.poseFrame = frame;
  }

  private playMotion(dt: number): void {
    const anim = this.motionAnim;
    if (anim) {
      this.motionT = Math.min(1, this.motionT + (dt * 1000) / anim.ms);
      this.motion = sampleMotion(anim, this.motionFrom, this.motionT);
      const framed = this.framedAttacks ? frameAt(anim, this.motionT) : null;
      const bendScale = framed && framed !== IDLE_FRAME ? 0.28 : 1;
      this.rig.bend.lean = this.motion.lean * bendScale;
      this.rig.bend.stretch = this.motion.stretch * bendScale;
      this.rig.bend.whip = this.motion.whip * bendScale;
      if (framed) this.setPoseFrame(framed);
      // Soften root travel when the painting already shows the pose.
      const move = framed && framed !== IDLE_FRAME ? 0.55 : 1;
      this.motion = {
        ...this.motion,
        dx: this.motion.dx * move,
        dy: this.motion.dy * move,
        rot: this.motion.rot * (framed && framed !== IDLE_FRAME ? 0.35 : 1),
      };
      if (this.motionT >= 1) {
        this.motionAnim = null;
        this.motion = { ...REST_MOTION };
        this.setPoseFrame(IDLE_FRAME);
      }
      return;
    }
    this.rig.bend.lean = this.motion.lean;
    this.rig.bend.stretch = this.motion.stretch;
    this.rig.bend.whip = this.motion.whip;
  }

  private finish(): void {
    this.state = 'gone';
    this.holder.setVisible(false);
    this.shadow.setVisible(false);
    const cb = this.onGone;
    this.onGone = null;
    cb?.();
  }

  get accentColor(): number {
    return hexToInt(this.def.palette.accent);
  }

  get primaryColor(): number {
    return hexToInt(this.def.palette.primary);
  }

  destroy(): void {
    this.figureFx?.destroy();
    this.shadow.destroy();
    this.holder.destroy(true);
  }
}
