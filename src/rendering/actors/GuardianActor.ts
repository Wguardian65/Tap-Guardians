import Phaser from 'phaser';
import type { CharacterDef } from '../../content/characters';
import { RARITIES } from '../../content/equipment';
import { maxRarityIndex, rarityFx, type RarityFx } from '../../content/rarityFx';
import { FX } from '../art/fxTextures';
import { guardianBlueprint, loadoutAttackStyle, type GuardianLoadout } from '../art/guardianArt';
import { companionAtlasKey, companionHasFrame } from '../art/companions/sprites';
import { idleBendFor } from '../effects/FigureFx';
import { Rig, type RigPart } from '../rig/Rig';
import {
  GUARDIAN_STRIKES,
  REST_MOTION,
  fireTime,
  frameAt,
  sampleMotion,
  trailing,
  type Motion,
  type MotionAnim,
} from './strikeAnim';
import { GUARDIAN_HD_FRAME } from '../art/guardianHd';

const TRAIL_LIFE_MS = 220;
const CRIT_COLOR = 0xffc04a;

function parseHexColor(hex: string, fallback: number): number {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = Number.parseInt(full.slice(0, 6), 16);
  return Number.isFinite(n) ? n : fallback;
}

interface Point {
  x: number;
  y: number;
}

interface TrailPoint extends Point {
  at: number;
}

/**
 * The player's Guardian: a painted figure that throws its whole body into each tap.
 * Attacks come from GUARDIAN_STRIKES (bend + lunge + tip), cycling variants so swings stay fresh.
 */
export class GuardianActor {
  readonly root: Phaser.GameObjects.Container;
  readonly rig: Rig;
  readonly character: CharacterDef;
  private readonly scene: Phaser.Scene;
  private readonly shadow: Phaser.GameObjects.Image;
  private readonly strikes: MotionAnim[];
  private readonly matrix = new Phaser.GameObjects.Components.TransformMatrix();
  private readonly trail: Phaser.GameObjects.Graphics;
  private readonly trailPoints: TrailPoint[] = [];
  private nock: Phaser.GameObjects.Image | null = null;
  private attackIndex = 0;
  private motionAnim: MotionAnim | null = null;
  private motionT = 0;
  private motionFrom: Motion = { ...REST_MOTION };
  private motion: Motion = { ...REST_MOTION };
  private fired = false;
  private crit = false;
  private target: Point | null = null;
  private hop = 0;
  private hopVel = 0;
  private tier = -1;
  private effectsReduced = false;
  private readonly loadout: GuardianLoadout;
  private readonly gearFx: RarityFx;
  private readonly gearTint: number;
  private auraEmitter: Phaser.GameObjects.Particles.ParticleEmitter | null = null;
  private readonly baseIdle;
  private baseX = 0;
  private baseY = 0;
  private bodyScale = 1;
  private idleMul = 1;
  private poseFrame = GUARDIAN_HD_FRAME;
  private readonly framedAttacks: boolean;
  /** Seconds of life, for the idle breathing and sway. */
  private clock = Math.random() * 10;
  /** Flinch from a blow: 1 right after it, easing back to 0. */
  private flinchAmt = 0;
  /** Victory pose time left, in seconds. */
  private victoryLeft = 0;

  get reducedEffects(): boolean {
    return this.effectsReduced;
  }

  set reducedEffects(on: boolean) {
    this.effectsReduced = on;
    if (this.auraEmitter) this.auraEmitter.emitting = !on && this.gearFx.auraParticles > 0;
  }

  constructor(scene: Phaser.Scene, x: number, y: number, character: CharacterDef, loadout: GuardianLoadout = {}) {
    this.scene = scene;
    this.character = character;
    this.loadout = loadout;
    const best = Math.max(maxRarityIndex([loadout.weapon, loadout.helmet, loadout.armor, loadout.aura, loadout.attackEffect]), loadout.fxRarity ?? 0);
    this.gearFx = rarityFx(best);
    // A Guardian glows in its own colour; only the old gear dolls took the rarity's.
    this.gearTint = loadout.skin ? character.accent : parseHexColor(RARITIES[best]?.color ?? '', character.accent);
    this.baseX = x;
    this.baseY = y;
    this.shadow = scene.add.image(x, y, FX.shadow).setScale(0.75, 0.6).setAlpha(0.85);
    this.rig = new Rig(scene, guardianBlueprint(loadout));
    this.root = this.rig.root;
    this.root.setPosition(x, y);
    const style = loadoutAttackStyle(loadout);
    this.strikes = GUARDIAN_STRIKES[style];
    this.baseIdle = idleBendFor(character.id, style);
    this.rig.idleBend = { ...this.baseIdle };
    this.framedAttacks = this.rig.hasFrame('torso', 'atk_strike');
    this.trail = scene.add.graphics().setBlendMode(Phaser.BlendModes.ADD);
    this.spawnRarityAura();
  }

  /** Soft rising motes for high-rarity loadouts. */
  private spawnRarityAura(): void {
    const count = this.gearFx.auraParticles;
    if (count <= 0) return;
    this.auraEmitter = this.scene.add
      .particles(this.baseX, this.baseY - 90, FX.spark, {
        lifespan: { min: 900, max: 1600 },
        speedY: { min: -(18 + count * 4), max: -8 },
        speedX: { min: -(22 + count * 2), max: 22 + count * 2 },
        scale: { start: 0.16 + count * 0.02, end: 0 },
        alpha: { start: 0.5 + this.gearFx.glow * 0.4, end: 0 },
        frequency: Math.max(70, 240 - count * 20),
        blendMode: Phaser.BlendModes.ADD,
        tint: this.gearTint,
        emitting: !this.effectsReduced,
      })
      .setDepth(this.root.depth + 0.5);
  }

  /** Uniformly scales the hero and its ground shadow. */
  setSize(scale: number): void {
    this.bodyScale = scale;
    this.root.setScale(scale);
    this.shadow.setScale(0.75 * scale, 0.6 * scale);
  }

  /** Half the standing figure's on-screen width, so the party can stand clear of it. */
  halfWidth(): number {
    const torso = this.rig.part('torso')?.image;
    // The standing frame, whatever pose is showing: an attack pose would push the party around mid-swing.
    const w = torso ? torso.texture.get(GUARDIAN_HD_FRAME).realWidth * torso.scaleX : 150;
    return (w * this.bodyScale) / 2;
  }

  setPosition(x: number, y: number): void {
    this.baseX = x;
    this.baseY = y;
    this.shadow.setPosition(x, y);
    this.auraEmitter?.setPosition(x, y - 90);
    this.applyRoot();
  }

  get x(): number {
    return this.baseX;
  }

  get y(): number {
    return this.baseY;
  }

  setDepth(depth: number): void {
    this.shadow.setDepth(depth - 1);
    this.root.setDepth(depth);
    this.trail.setDepth(depth + 1);
    this.auraEmitter?.setDepth(depth + 0.5);
  }

  /** A higher weapon tier only cheers; the blade on screen comes from equipped gear. */
  setWeaponTier(tier: number, celebrate = true): void {
    if (tier === this.tier) return;
    const rose = tier > this.tier && this.tier >= 0;
    this.tier = tier;
    if (celebrate && rose) this.celebrate();
  }

  celebrate(): void {
    this.hopVel = -260;
    if (this.reducedEffects) return;
    const ring = this.scene.add.image(this.baseX, this.baseY - 120, FX.ring).setBlendMode(Phaser.BlendModes.ADD).setTint(this.character.accent).setScale(0.2).setDepth(this.root.depth + 1);
    this.scene.tweens.add({ targets: ring, scale: 1.4, alpha: 0, duration: 520, ease: 'Cubic.easeOut', onComplete: () => ring.destroy() });
  }

  /** Starts an attack. Returns immediately; the hit itself is resolved by the simulation. */
  attack(crit: boolean, target?: Point): void {
    const anim = this.strikes[this.attackIndex % this.strikes.length];
    this.attackIndex++;
    this.victoryLeft = 0;
    this.motionAnim = anim;
    this.motionT = 0;
    this.motionFrom = { ...this.motion };
    this.fired = false;
    this.crit = crit;
    this.target = target ?? null;
    if (this.style() === 'bow') this.showNock();
  }

  private style() {
    return loadoutAttackStyle(this.loadout);
  }

  private toWorld(part: RigPart | undefined, x: number, y: number): Point | null {
    if (!part) return null;
    const out = { x: 0, y: 0 };
    part.container.getWorldTransformMatrix(this.matrix).transformPoint(x, y, out);
    return out;
  }

  /** Tip of the painted swing — muzzle anchor when present, otherwise the upper torso. */
  private swingTip(): Point | null {
    // A weapon held in the painted fist (it moves with each frame): the trail follows its blade tip.
    const held = this.rig.part('weapon');
    if (held?.image && held.spec.frameAnchors) {
      return this.toWorld(held, 0, -held.image.displayHeight * held.image.originY);
    }
    const muzzle = this.rig.blueprint.anchors?.muzzle;
    const torso = this.rig.part('torso');
    if (muzzle && torso) {
      const p = this.rig.bendAnchor(muzzle, this.rig.blueprint.height);
      return this.toWorld(torso, p.x, p.y);
    }
    const weapon = this.rig.part('weapon');
    const img = weapon?.image;
    if (weapon && img) {
      return this.toWorld(weapon, 0, -img.displayHeight * img.originY);
    }
    if (torso) return this.toWorld(torso, 18, -this.rig.blueprint.height * 0.62);
    return null;
  }

  private hand(name: 'armFront' | 'armBack'): Point | null {
    const part = this.rig.part(name);
    const img = part?.image;
    if (!part || !img) return null;
    return this.toWorld(part, 0, img.displayHeight * (1 - img.originY));
  }

  private tip(name: 'weapon' | 'weapon2'): Point | null {
    const part = this.rig.part(name);
    const img = part?.image;
    if (!part || !img) return null;
    if (this.style() === 'daggers') return this.toWorld(part, 0, img.displayHeight * (1 - img.originY));
    return this.toWorld(part, 0, -img.displayHeight * img.originY);
  }

  private tint(): number {
    if (this.crit) return CRIT_COLOR;
    return this.gearFx.glow >= 0.45 ? this.gearTint : this.character.accent;
  }

  private recordTrail(now: number): void {
    if (this.style() === 'bow') return;
    const p = this.swingTip();
    if (p) this.trailPoints.push({ x: p.x, y: p.y, at: now });
  }

  private drawTrail(now: number): void {
    const g = this.trail;
    g.clear();
    const widthScale = this.root.scaleX * (1 + Math.max(0, this.tier) * 0.12) * this.gearFx.trailWidth;
    const soft = (this.reducedEffects ? 0.28 : 0.55) * (0.85 + this.gearFx.glow * 0.35);
    const life = TRAIL_LIFE_MS + Math.round(this.gearFx.glow * 90);
    while (this.trailPoints.length > 0 && now - this.trailPoints[0].at > life) this.trailPoints.shift();
    for (let i = 1; i < this.trailPoints.length; i++) {
      const a = this.trailPoints[i - 1];
      const b = this.trailPoints[i];
      const fade = 1 - (now - b.at) / life;
      if (fade <= 0) continue;
      g.lineStyle(18 * widthScale * fade, this.tint(), soft * fade);
      g.lineBetween(a.x, a.y, b.x, b.y);
      g.lineStyle(6 * widthScale * fade, 0xffffff, 0.92 * fade);
      g.lineBetween(a.x, a.y, b.x, b.y);
    }
  }

  private projectileScale(): number {
    return (this.rig.part('weapon')?.spec.imgScale ?? 0.5) * this.root.scaleX;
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

  private placeNock(): void {
    const nock = this.nock;
    const tip = this.swingTip();
    const back = this.hand('armBack') ?? tip;
    if (!nock || !tip || !back) return;
    const angle = Math.atan2(tip.y - back.y, tip.x - back.x);
    const half = nock.displayWidth * 0.5;
    nock.setRotation(angle);
    nock.setPosition(back.x + Math.cos(angle) * half, back.y + Math.sin(angle) * half);
    nock.setVisible(true);
  }

  private strike(): void {
    this.fired = true;
    this.afterimages();
    this.dust();
    const style = this.style();
    const from = this.swingTip();
    if (from) this.flash(from, style === 'staff' ? 1.15 : 0.75);
    if (style === 'bow') {
      const start = this.nock?.visible ? { x: this.nock.x, y: this.nock.y } : this.hand('armBack') ?? from;
      this.hideNock();
      if (start) this.launch(start, true);
    } else if (style === 'staff') {
      const tip = this.tip('weapon') ?? from;
      if (tip) this.launch(tip, false);
    }
  }

  /** Fading copies of the figure trailing behind the blow, in the Guardian's colour. */
  private afterimages(): void {
    if (this.reducedEffects) return;
    const torso = this.rig.part('torso');
    const img = torso?.image;
    if (!torso || !img) return;
    const at = this.toWorld(torso, 0, 0);
    if (!at) return;
    const scale = this.root.scaleX;
    for (let i = 1; i <= 3; i++) {
      const ghost = this.scene.add
        .image(at.x - i * 9 * scale, at.y + i * 5 * scale, img.texture.key, img.frame.name)
        .setOrigin(img.originX, img.originY)
        .setScale(img.scaleX * this.root.scaleX, img.scaleY * this.root.scaleY)
        .setRotation(this.root.rotation)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setTint(this.crit ? CRIT_COLOR : this.character.accent)
        .setAlpha(0.42 - i * 0.1)
        .setDepth(this.root.depth - 0.2);
      this.scene.tweens.add({
        targets: ghost,
        alpha: 0,
        x: ghost.x - 10 * scale,
        duration: 170 + i * 50,
        ease: 'Quad.easeOut',
        onComplete: () => ghost.destroy(),
      });
    }
  }

  /** A kick of dust from the planted foot as the Guardian lunges. */
  private dust(): void {
    if (this.reducedEffects) return;
    const scale = this.root.scaleX;
    for (let i = 0; i < 3; i++) {
      const side = i === 1 ? 1 : -1;
      const puff = this.scene.add
        .image(this.baseX + side * (10 + i * 12) * scale, this.baseY - 4 * scale, FX.soft)
        .setTint(0xcdb998)
        .setAlpha(0.32)
        .setScale(0.35 * scale, 0.18 * scale)
        .setDepth(this.root.depth - 0.5);
      this.scene.tweens.add({
        targets: puff,
        x: puff.x + side * (26 + i * 10) * scale,
        y: puff.y - (8 + i * 4) * scale,
        scaleX: 0.9 * scale,
        scaleY: 0.4 * scale,
        alpha: 0,
        duration: 360 + i * 60,
        ease: 'Quad.easeOut',
        onComplete: () => puff.destroy(),
      });
    }
  }

  /** Recoils from a blow: rocks back and flashes white for a moment. */
  flinch(): void {
    this.flinchAmt = 1;
    const img = this.rig.part('torso')?.image;
    if (!img || this.reducedEffects) return;
    img.setTintFill(0xffffff);
    this.scene.time.delayedCall(70, () => {
      if (img.active) img.clearTint();
    });
  }

  /** Raises the weapon high and leaps when a boss falls. */
  victory(): void {
    if (this.motionAnim) return;
    this.victoryLeft = 0.9;
    this.setPoseFrame('atk_windup');
    this.hopVel = -320;
    if (this.reducedEffects) return;
    const ring = this.scene.add
      .image(this.baseX, this.baseY - 40 * this.root.scaleX, FX.ring)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setTint(this.character.accent)
      .setScale(0.3, 0.1)
      .setDepth(this.root.depth - 0.5);
    this.scene.tweens.add({ targets: ring, scaleX: 2.2, scaleY: 0.6, alpha: 0, duration: 620, ease: 'Cubic.easeOut', onComplete: () => ring.destroy() });
  }

  private flash(at: Point, size: number): void {
    if (this.reducedEffects) return;
    const tierBoost = (1 + Math.max(0, this.tier) * 0.18) * this.gearFx.strikeBoost;
    const glow = this.scene.add
      .image(at.x, at.y, FX.soft)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setTint(this.tint())
      .setDepth(this.root.depth + 2)
      .setScale(0.7 * size * this.root.scaleX * tierBoost);
    this.scene.tweens.add({ targets: glow, scale: glow.scale * 2.6, alpha: 0, duration: 210, ease: 'Quad.easeOut', onComplete: () => glow.destroy() });
    if (this.tier >= 1 || this.gearFx.sparks) {
      const spark = this.scene.add
        .image(at.x, at.y, FX.spark)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setTint(this.tint())
        .setDepth(this.root.depth + 3)
        .setScale(0.35 * this.root.scaleX * tierBoost)
        .setAlpha(0.95);
      this.scene.tweens.add({
        targets: spark,
        scale: spark.scale * 2.2,
        alpha: 0,
        angle: 90 + this.tier * 20 + this.gearFx.glow * 40,
        duration: 180 + this.tier * 40 + this.gearFx.glow * 60,
        ease: 'Quad.easeOut',
        onComplete: () => spark.destroy(),
      });
    }
    if (this.gearFx.corona) {
      const ring = this.scene.add
        .image(at.x, at.y, FX.ring)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setTint(this.gearTint)
        .setDepth(this.root.depth + 1.5)
        .setScale(0.15 * this.root.scaleX * this.gearFx.strikeBoost)
        .setAlpha(0.75);
      this.scene.tweens.add({
        targets: ring,
        scale: ring.scale * 3.2,
        alpha: 0,
        duration: 280 + this.gearFx.glow * 120,
        ease: 'Cubic.easeOut',
        onComplete: () => ring.destroy(),
      });
    }
  }

  private launch(from: Point, arrow: boolean): void {
    const scale = this.root.scaleX;
    const to = this.target ?? { x: from.x + 40 * scale, y: from.y - 360 * scale };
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

  /** Maps strike-space forward (dx) toward the monster above the Guardian. */
  private applyRoot(): void {
    const s = this.bodyScale || 1;
    // Painted frames already show the pose — root motion is a lighter weight transfer.
    const framed = this.framedAttacks && this.poseFrame !== GUARDIAN_HD_FRAME;
    const move = framed ? 0.45 : 1;
    const calm = this.idleMul;
    const breath = Math.sin(this.clock * 2.3) * calm;
    const sway = Math.sin(this.clock * 0.85 + 0.6) * calm;
    const ox = this.motion.dx * 0.45 * s * move - this.flinchAmt * 10 * s;
    const oy = (this.motion.dy - Math.abs(this.motion.dx) * 0.95) * s * move;
    this.root.setPosition(this.baseX + ox, this.baseY + this.hop + oy);
    this.root.rotation = this.motion.rot * (framed ? 0.28 : 1) + sway * 0.016 - this.flinchAmt * 0.09;
    // Impact punch: stretch the whole figure briefly around the fire key.
    const fire = this.motionAnim ? fireTime(this.motionAnim) : 1;
    const punch =
      this.motionAnim && this.fired && this.motionT < fire + 0.18
        ? 1 + Math.max(0, (framed ? 0.08 : 0.14) - Math.abs(this.motionT - fire) * 0.7)
        : 1;
    // Squash into the wind-up and stretch through the swing; breathe while standing; land from a hop with a squash.
    const reach = framed ? this.motion.stretch * 0.9 : 0;
    const landing = this.hop === 0 && this.hopVel === 0 ? 0 : Math.min(0.06, Math.abs(this.hopVel) / 6000);
    const sy = punch * (1 + reach + breath * 0.014 + landing);
    const sx = (2 - punch) * (1 - reach * 0.6 - breath * 0.008 - landing * 0.5);
    this.root.setScale(s * sx, s * sy);
  }

  private setPoseFrame(frame: string): void {
    if (frame === this.poseFrame) return;
    if (!this.rig.setPartFrame('torso', frame)) return;
    this.rig.setPartFrame('glow', frame);
    this.poseFrame = frame;
  }

  private playMotion(dt: number, now: number): void {
    const anim = this.motionAnim;
    if (!anim) {
      this.rig.bend.lean = 0;
      this.rig.bend.stretch = 0;
      this.rig.bend.whip = 0;
      return;
    }
    this.motionT = Math.min(1, this.motionT + (dt * 1000) / anim.ms);
    this.motion = sampleMotion(anim, this.motionFrom, this.motionT);
    // Painted attack frames already carry the pose — keep bend as a light weight accent only.
    const framed = this.framedAttacks ? frameAt(anim, this.motionT) : null;
    const bendScale = framed && framed !== GUARDIAN_HD_FRAME ? 0.22 : 1;
    this.rig.bend.lean = this.motion.lean * bendScale;
    this.rig.bend.stretch = this.motion.stretch * bendScale;
    this.rig.bend.whip = this.motion.whip * bendScale;
    if (framed) this.setPoseFrame(framed);
    if (trailing(anim, this.motionT)) this.recordTrail(now);
    if (!this.fired && this.motionT >= fireTime(anim)) this.strike();
    if (this.nock) this.placeNock();
    if (this.motionT >= 1) {
      this.motionAnim = null;
      this.motion = { ...REST_MOTION };
      this.rig.bend.lean = 0;
      this.rig.bend.stretch = 0;
      this.rig.bend.whip = 0;
      this.setPoseFrame(GUARDIAN_HD_FRAME);
      this.hideNock();
    }
  }

  update(dt: number): void {
    const now = this.scene.time.now;
    this.clock += dt;
    this.flinchAmt = Math.max(0, this.flinchAmt - dt * 4.5);
    if (this.victoryLeft > 0) {
      this.victoryLeft -= dt;
      if (this.victoryLeft <= 0 && !this.motionAnim) this.setPoseFrame(GUARDIAN_HD_FRAME);
    }
    this.playMotion(dt, now);
    const calm = this.motionAnim ? 0 : 1;
    this.idleMul += (calm - this.idleMul) * Math.min(1, dt * 10);
    // Freeze idle sway during a strike so the wind-up and snap stay readable.
    this.rig.idleBend = {
      ...this.baseIdle,
      sway: this.baseIdle.sway * this.idleMul,
      ripple: this.baseIdle.ripple * this.idleMul,
      breathe: this.baseIdle.breathe * Math.max(0.3, this.idleMul),
    };
    this.rig.update(dt);
    this.applyRoot();
    this.drawTrail(now);
    if (this.hop < 0 || this.hopVel < 0) {
      this.hopVel += 1400 * dt;
      this.hop += this.hopVel * dt;
      if (this.hop >= 0) {
        this.hop = 0;
        this.hopVel = 0;
      }
      this.applyRoot();
    }
  }

  destroy(): void {
    this.hideNock();
    this.auraEmitter?.destroy();
    this.auraEmitter = null;
    this.trail.destroy();
    this.shadow.destroy();
    this.rig.destroy();
  }
}
