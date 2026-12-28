import { ELITE_TRAIT_INFO } from '../content/battleFlow';
import { requestPaintedFx } from '../rendering/art/paintedFx';
import Phaser from 'phaser';
import { haptic } from '../platform/native';
import { BALANCE } from '../config/balance';
import { PointerWatchdog } from '../input/PointerWatchdog';
import { getExclusiveCosmetic, getSlashTrail } from '../content/cosmetics';
import { COMPANIONS, companionArtDef } from '../content/companions';
import { shownCompanions } from '../systems/companions';
import {
  companionArtLoaded,
  companionBlueprint,
  preloadCompanionSprites,
  registerLoadedCompanionSprites,
  SPRITE_COMPANION_IDS,
} from '../rendering/art/companions/sprites';
import { HERO_LOOKS, heroBlueprint } from '../rendering/art/heroArt';
import { championArtDef, getMonsterDef, guardianArtDef } from '../content/monsters';
import { RIFT_BOSSES, RIFT_ENEMIES } from '../content/rift';
import { getSpecialDef, specialArtDef } from '../content/specials';
import { blightAt, corruptionTier, romanTier } from '../content/corruption';
import { realmForStage, REALMS } from '../content/realms';
import type { RealmDef } from '../content/types';
import { formatNumber } from '../core/format';
import { isRealmGuardianStage, weaponTier } from '../economy/formulas';
import type { GameController } from '../game/GameController';
import { DEFAULT_CHARACTER, getCharacter } from '../content/characters';
import { GuardianActor } from '../rendering/actors/GuardianActor';
import { MonsterActor } from '../rendering/actors/MonsterActor';
import { loadoutForGuardian } from '../rendering/art/guardianArt';
import { guardianBodyForLoadout, loadGuardianBody } from '../rendering/art/guardianHd';
import { getScene, LAYERED_SCENES, queueFlatBackdrop, queueRealmBackdrop, realmBackdropReady, SCENE_H, SCENE_W } from '../rendering/art/backgrounds';
import { queueExtraMonsterSprites, queueMonsterSpriteFor, queueRealmMonsterSprites, realmMonsterSpritesReady, spriteArtPending } from '../rendering/art/monsters/sprites';
import { FX } from '../rendering/art/fxTextures';
import { hexToInt } from '../rendering/art/paint';
import { Battlefield } from '../rendering/Battlefield';
import { AbilityFx } from '../rendering/effects/AbilityFx';
import { CoinShower } from '../rendering/effects/CoinShower';
import { DamageNumbers } from '../rendering/effects/DamageNumbers';
import { HitEffects } from '../rendering/effects/HitEffects';
import type { BarrierKind, MonsterState } from '../simulation/state';
import type { UiBridge } from '../ui/UiBridge';

const DEPTH = { monster: 22, guardian: 30, fx: 40, numbers: 50 };

const BARRIER_COLOR: Record<BarrierKind, number> = { crystal: 0x9fe9ff, seal: 0xffd76a, shadow: 0x7a4cff };

/** Cast-tell colours for Tower finale abilities. */
const BOSS_ABILITY_TINT: Record<string, number> = {
  'kings-wrath': 0xff6a3d,
  'royal-judgment': 0xffd76a,
  'unbroken-will': 0xffe8b0,
  'shattered-dominion': 0x9fe9ff,
  'soul-tax': 0xb07cff,
  'reality-collapse': 0x7a4cff,
  'temporal-prison': 0x6dffb4,
  'companion-banishment': 0xff5a8a,
  'devourer-of-magic': 0x59e6ff,
  'primordial-seal': 0xffd23f,
  'echoes-of-oblivion': 0x8a6bff,
  'eternal-rebirth': 0xd4a0ff,
};

/** How close a tap must land to a weak point, in world units: about a fingertip and a half on a phone. */
const WEAK_POINT_REACH = 72;
const TRICK_HELPERS = 3;

const MAX_BUFFERED_TAPS = 5;
const BUFFERED_TAP_TTL_SECONDS = 1.6;

/** The fold arrow rises about 23 px above the ability bar, so the party's feet stop this many screen pixels above the bottom of the battlefield. */
const FEET_CLEARANCE_PX = 26;
/** How far the front row stands below the ground line the monster's feet are measured from. */
const FRONT_ROW_DROP = 46;
/** Battlefield height (world units) from which the menu is hidden: the monster grows into the spare room. */
const ROOMY_HEIGHT = 800;
/** How much larger than its natural size a monster may grow into the spare room when the menu is hidden. */
const MONSTER_ROOMY_GROWTH = 1.3;

/**
 * Party formation when no floating-island perch is usable. The Guardian stands at the centre and four companions stand
 * two to each side: the nearer pair in front, the outer pair a step back and a little smaller, so nobody covers the
 * Guardian or a neighbour. Spare width is shared out evenly between them instead of packing them against the Guardian.
 */
const RING_SCALE = [0.94, 0.86];
/** How far each ring's feet sit above the front line, in screen pixels: the outer pair stands further back. */
const RING_LIFT = [0, 14];
/** Party member index to ring and side of the Guardian. */
const RING_SLOTS: ReadonlyArray<{ ring: number; side: 1 | -1 }> = [
  { ring: 0, side: 1 },
  { ring: 0, side: -1 },
  { ring: 1, side: 1 },
  { ring: 1, side: -1 },
];
/** How far the monster's feet tuck behind the companions' heads, as a share of the Guardian's height. */
const MONSTER_TUCK = 0.08;
/** Least height kept above the monster's feet for its body. */
const MONSTER_MIN_ROOM = 230;
/** Smallest gap between neighbours, in screen pixels. */
const PARTY_GAP = 8;
/** Room kept between the outermost companion and the edge of the screen. */
const PARTY_EDGE = 10;
/** Largest gap between neighbours, as a share of the Guardian's height, so wide screens do not scatter the party. */
const PARTY_MAX_GAP = 0.32;

export class BattleScene extends Phaser.Scene {
  private controller!: GameController;
  private ui!: UiBridge;
  private renderScale = 1;
  /** Seconds of hit-stop left, and how fast the figures move meanwhile. */
  private hitStop = 0;
  private hitStopScale = 1;
  /** Real seconds before another hit-stop may start. Without it, a late-game player who crits on nearly
   *  every tap kept the whole battle in slow motion: numbers piled up and the monster stayed flashed white. */
  private hitStopCooldown = 0;
  /** Last real time (ms) a crit shook the camera and burst, so constant crits don't stack effects. */
  private lastCritFxAt = 0;
  private battlefield!: Battlefield;
  private guardian!: GuardianActor;
  private monster: MonsterActor | null = null;
  private leaving: MonsterActor[] = [];
  private numbers!: DamageNumbers;
  private coins!: CoinShower;
  private fx!: HitEffects;
  private realm: RealmDef | null = null;
  private viewW = 720;
  private viewH = 1280;
  private groundY = 900;
  private battleTop = 200;
  private battleBottom = 700;
  /** Simulation-paced seconds, so buffered taps expire with the game rather than with a slow frame rate. */
  private tapClock = 0;
  private faults = 0;
  private pointerWatchdog!: PointerWatchdog;
  private crystalGfx: Phaser.GameObjects.Graphics | null = null;
  private auraGfx: Phaser.GameObjects.Graphics | null = null;
  private auraSprite: Phaser.GameObjects.Image | null = null;
  private flowGfx: Phaser.GameObjects.Graphics | null = null;
  private ringGfx: Phaser.GameObjects.Graphics | null = null;
  private eliteGlow: Phaser.GameObjects.Image | null = null;
  private readonly barrierSprites: Phaser.GameObjects.Image[] = [];
  private shieldFlash: Phaser.GameObjects.Image | null = null;
  private bossGlow: Phaser.GameObjects.Image | null = null;
  private unstableIn = 2;
  /** Boss tell: warning ring while the boss winds up, cool ring while it is staggered. */
  private tellGfx: Phaser.GameObjects.Graphics | null = null;
  private tellGlow: Phaser.GameObjects.Image | null = null;
  private bufferedTaps: { x: number; y: number; at: number }[] = [];
  private pendingImpact: { x: number; y: number } | null = null;
  private unsubscribers: (() => void)[] = [];
  private dimmer!: Phaser.GameObjects.Rectangle;

  private abilityFx!: AbilityFx;
  private activeAbilityKey = '';
  private realmToken = 0;
  private nextFlashAt = 0;
  private realmTimer: Phaser.Time.TimerEvent | null = null;
  private loadingRealms = new Set<string>();
  /** Companions shown with stand-in art because their painting had not loaded yet. */
  private readonly companionsDrawnWithoutArt = new Set<string>();
  private companionActors = new Map<string, MonsterActor>();
  /** Companion ids in the order they take their perches, and how far each perch has already carried them. */
  private partyOrder: string[] = [];
  private perchOffsets = new Map<string, { x: number; y: number }>();
  private nudges = new Map<MonsterActor, { t: number; tween: Phaser.Tweens.Tween }>();
  private lastHitSoundAt = 0;
  private heroLoadoutKey = '';

  constructor() {
    super('battle');
  }

  create(): void {
    this.controller = this.registry.get('controller') as GameController;
    this.ui = this.registry.get('ui') as UiBridge;
    this.renderScale = this.registry.get('renderScale') as number;

    const cam = this.cameras.main;
    cam.setOrigin(0, 0);
    cam.setZoom(this.renderScale);
    cam.setBackgroundColor('#0b0812');

    this.battlefield = new Battlefield(this);
    this.buildHero();
    this.numbers = new DamageNumbers(this, this.renderScale * 1.25);
    this.numbers.depth = DEPTH.numbers;
    this.coins = new CoinShower(this);
    this.coins.depth = DEPTH.fx;
    this.coins.onCollect = () => {
      if (this.controller.settings.coinSound) this.controller.audio.play('coin');
      this.ui.pulseGold();
    };
    this.fx = new HitEffects(this, DEPTH.fx);
    this.abilityFx = new AbilityFx(this, DEPTH.fx + 4);
    this.abilityFx.textResolution = this.renderScale * 1.25;
    this.dimmer = this.add.rectangle(0, 0, 10, 10, 0x000000, 1).setOrigin(0).setDepth(65).setAlpha(0);
    // Slow-device mode, switched by the frame-rate watch in main.ts before it lowers the resolution.
    const lite = () => this.battlefield.setLite(Boolean(this.registry.get('liteRender')));
    this.registry.events.on('changedata-liteRender', lite);
    this.events.once('shutdown', () => this.registry.events.off('changedata-liteRender', lite));
    this.time.delayedCall(2500, () => this.loadRestInBackground());

    this.applySettings();
    this.setRealm(realmForStage(this.controller.sim.state.stage), false);
    this.guardian.setWeaponTier(weaponTier(this.controller.sim.state.guardianLevel), false);

    this.input.addPointer(3);
    this.pointerWatchdog = new PointerWatchdog(this.input);
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.guarded('tap', () => this.handleTap(p)));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.pointerWatchdog.destroy());
    this.time.delayedCall(400, () => this.guarded('prewarm', () => this.abilityFx.prewarm()));

    this.scale.on('resize', () => this.layout());
    this.ui.onLayoutChange(() => this.layout());
    this.layout();
    this.syncCompanions();

    this.bindSimulation();
    this.unsubscribers.push(
      this.controller.events.on('settingsChanged', () => this.applySettings()),
      this.controller.events.on('reset', () => this.handleReset()),
      this.controller.events.on('modeChanged', () => this.handleReset()),
      this.controller.events.on('characterChanged', () => this.buildHero()),
    );
    this.events.once('shutdown', () => this.unsubscribers.forEach((u) => u()));

    // The simulation may already have spawned a monster before the scene existed.
    const m = this.controller.sim.state.monster;
    if (m) this.spawnActor(m, false);

    this.preloadOtherRealms();
  }

  /** Fetches the realms the player can reach next (the one after, the one before, and the first after a Rebirth). */
  private preloadOtherRealms(): void {
    const at = REALMS.findIndex((r) => r.id === this.realm?.id);
    const wanted = new Set([at + 1, at - 1, 0].map((i) => REALMS[((i % REALMS.length) + REALMS.length) % REALMS.length]));
    let queued = false;
    for (const r of wanted) {
      if (r.id !== this.realm?.id && !this.loadingRealms.has(r.id) && queueRealmBackdrop(this, r)) queued = true;
      if (r.id !== this.realm?.id && queueRealmMonsterSprites(this, r.id)) queued = true;
    }
    if (queued && !this.load.isLoading()) this.load.start();
  }

  private bindSimulation(): void {
    const ev = this.controller.sim.events;
    this.unsubscribers.push(
      ev.on('monsterSpawned', ({ monster }) => {
        this.spawnActor(monster, true);
        this.followTowerRealm(monster);
      }),
      ev.on('monsterDamaged', ({ monster, amount, crit, ally }) => this.onDamaged(monster, amount.toString(), crit, ally)),
      ev.on('monsterKilled', ({ monster }) => this.onKilled(monster)),
      ev.on('monsterDespawned', ({ monster }) => this.onDespawned(monster)),
      ev.on('bossPhase', ({ monster, index }) => this.onBossPhase(monster, index)),
      ev.on('bossAbility', ({ monster, ability, phase }) => this.onBossAbility(monster, ability, phase)),
      ev.on('bossBlocked', ({ monster, source, kind }) => this.onBossBlocked(monster, source, kind)),
      ev.on('bossBarrierBroken', ({ monster, kind }) => this.onBarrierBroken(monster, kind)),
      ev.on('bossRebirth', ({ monster }) => this.onBossRebirth(monster)),
      ev.on('companionStrike', ({ companionId }) => this.onCompanionStrike(companionId)),
      ev.on('companionChanged', ({ companionId, recruited }) => {
        // A newly recruited companion's painting downloads now; it is drawn as a stand-in until it arrives.
        if (recruited && !companionArtLoaded(companionId)) this.loadCompanionArt([companionId]);
        this.syncCompanions();
      }),
      ev.on('companionEvolved', ({ companionId, tier }) => this.companionActors.get(companionId)?.setEvolution(tier)),
      ev.on('loadoutChanged', () => {
        this.buildHero();
        this.syncCompanions();
      }),
      ev.on('specialFound', () => this.onSpecialDefeated()),
      ev.on('seasonCurrency', ({ amount, source }) => {
        // Only kills pop a number on the battlefield; the daily present shows in its own screen.
        if (source !== 'kill') return;
        const currency = this.controller.sim.seasonEvent?.event.currency;
        if (!currency) return;
        this.numbers.spawn(this.monsterX(), this.monsterGround() - 220, `+${amount} ${amount === 1 ? currency.one : currency.many}`, amount > 1);
      }),
      ev.on('towerStarted', () => this.onRunSwapped()),
      ev.on('towerEnded', () => this.onRunSwapped()),
      ev.on('raidStarted', () => this.onRunSwapped()),
      ev.on('raidEnded', () => this.onRunSwapped()),
      ev.on('rebirthed', ({ stage }) => this.onRebirthed(stage)),
      ev.on('ascended', () => this.onRebirthed(this.controller.sim.state.stage)),
      ev.on('abilityUsed', ({ abilityId }) => this.onAbilityUsed(abilityId)),
      ev.on('abilityPulse', (pulse) => this.onAbilityPulse(pulse)),
      ev.on('autoTapped', ({ crit }) => this.onAutoTapped(crit)),
      ev.on('bossStarted', ({ monster }) => this.onBossStarted(monster)),
      ev.on('weakPointHit', ({ monster }) => this.onWeakPointHit(monster)),
      ev.on('furyStarted', () => this.onFury()),
      ev.on('bossTrick', ({ monster, trick }) => this.onBossTrick(monster, trick.def.color)),
      ev.on('bossTrickEnded', ({ monster, trick, beaten }) => this.onBossTrickEnded(monster, trick.def.color, beaten)),
      ev.on('bossTell', ({ monster }) => this.onBossTell(monster)),
      ev.on('bossParried', ({ monster }) => this.onBossParried(monster)),
      ev.on('bossTellMissed', ({ monster, healed }) => this.onBossTellMissed(monster, healed.div(monster.maxHp).toNumber())),
      ev.on('bossFailed', ({ reason }) => this.onBossFailed(reason)),
      ev.on('stageAdvanced', (e) => this.onStageAdvanced(e.to, e.realmChanged)),
      ev.on('guardianUpgraded', (e) => {
        if (e.weaponTierChanged) {
          this.guardian.setWeaponTier(weaponTier(e.level));
          this.ui.banner('Weapon Awakened', `Your blade grows stronger at level ${e.level}`, 'level');
        } else if (e.levels >= 10 || Math.random() < 0.35) {
          this.guardian.celebrate();
        }
      }),
    );
  }

  private handleReset(): void {
    this.unsubscribers.forEach((u) => u());
    this.unsubscribers = [
      this.controller.events.on('settingsChanged', () => this.applySettings()),
      this.controller.events.on('reset', () => this.handleReset()),
      this.controller.events.on('modeChanged', () => this.handleReset()),
      this.controller.events.on('characterChanged', () => this.buildHero()),
    ];
    this.buildHero();
    this.monster?.destroy();
    this.monster = null;
    this.numbers.clear();
    this.controller.audio.setBossMode(false);
    this.bindSimulation();
    this.setRealm(realmForStage(this.controller.sim.state.stage), false);
    this.guardian.setWeaponTier(weaponTier(this.controller.sim.state.guardianLevel), false);
    this.syncCompanions();
    // Rift enemies are not in any realm list, so their atlases are not prefetched with the backdrop.
    if (this.controller.mode === 'rift') this.queueRiftEnemySprites();
    const m = this.controller.sim.state.monster;
    if (m) this.spawnActor(m, false);
  }

  /** Fetches every Rift enemy and boss painting so swap-in is not racing the modeChanged rebuild. */
  private queueRiftEnemySprites(): void {
    let queued = false;
    for (const e of RIFT_ENEMIES) if (queueMonsterSpriteFor(this, e.art)) queued = true;
    for (const b of RIFT_BOSSES) if (queueMonsterSpriteFor(this, b.art)) queued = true;
    if (queued && !this.load.isLoading()) this.load.start();
  }

  private visibleCompanions(): typeof COMPANIONS {
    const state = this.controller.sim.state;
    return shownCompanions(state.companions, state.cosmetics.shownCompanions);
  }

  /**
   * After the first screen is up: fetches the companions not yet recruited and the special and seasonal monsters
   * (the boot skipped them to start faster). A companion recruited before its painting arrived is redrawn with it.
   */
  /**
   * Companion paintings stay out of memory until the companion is recruited: each is a large texture, and loading
   * all of them up front cost a new player tens of megabytes of graphics memory for companions they did not have.
   */
  private loadRestInBackground(): void {
    const owned = Object.entries(this.controller.main.state.companions)
      .filter(([, level]) => level > 0)
      .map(([id]) => id);
    const queuedCompanions = this.queueCompanionArt(owned);
    const queuedMonsters = queueExtraMonsterSprites(this);
    if (!queuedCompanions && !queuedMonsters) return;
    this.whenLoaded();
    if (!this.load.isLoading()) this.load.start();
  }

  private queueCompanionArt(ids: string[]): boolean {
    const want = ids.filter((id) => SPRITE_COMPANION_IDS.includes(id) && !companionArtLoaded(id));
    if (want.length) preloadCompanionSprites(this, want);
    return want.length > 0;
  }

  private loadCompanionArt(ids: string[]): void {
    if (!this.queueCompanionArt(ids)) return;
    this.whenLoaded();
    if (!this.load.isLoading()) this.load.start();
  }

  /** Registers loaded companion art and redraws any stand-ins with their paintings. */
  private whenLoaded(): void {
    this.load.once('complete', () => {
      registerLoadedCompanionSprites(this);
      let redraw = false;
      for (const [id, actor] of this.companionActors) {
        if (!this.companionsDrawnWithoutArt.has(id) || !companionArtLoaded(id)) continue;
        this.stopNudge(actor);
        actor.destroy();
        this.companionActors.delete(id);
        redraw = true;
      }
      this.companionsDrawnWithoutArt.clear();
      if (redraw) this.syncCompanions();
    });
  }

  private syncCompanions(): void {
    const visible = this.visibleCompanions();
    const visibleIds = new Set(visible.map((c) => c.id));
    for (const [id, actor] of this.companionActors) {
      if (visibleIds.has(id)) continue;
      this.stopNudge(actor);
      actor.destroy();
      this.companionActors.delete(id);
    }
    visible.forEach((def) => {
      if (this.companionActors.has(def.id)) return;
      const index = COMPANIONS.indexOf(def);
      const painted = companionBlueprint(def.id);
      if (!painted && !companionArtLoaded(def.id)) this.companionsDrawnWithoutArt.add(def.id);
      const look = HERO_LOOKS[def.id];
      const life = { id: def.id, accent: hexToInt(def.art.palette.accent), kind: def.attack };
      const options = painted ? { blueprint: painted, artDir: 1 as const, baseScale: 1, life } : look ? { blueprint: heroBlueprint(look), artDir: 1 as const, baseScale: 1 } : {};
      const actor = new MonsterActor(this, companionArtDef(def), -(index + 1), 0, this.groundY, options);
      actor.setDepth(DEPTH.guardian - 1);
      actor.setReducedEffects(this.controller.settings.reducedEffects);
      actor.enter(0.35, false);
      actor.setEvolution(this.controller.sim.evolutionOf(def.id));
      this.companionActors.set(def.id, actor);
    });
    this.layoutCompanions();
  }

  /** Tower floors are fought against enemies from every realm, so the backdrop follows the enemy on the current floor. */
  private followTowerRealm(monster: MonsterState): void {
    if (!(monster.tower || monster.raid) || monster.realmId === this.realm?.id) return;
    const realm = REALMS.find((r) => r.id === monster.realmId);
    if (realm) this.setRealm(realm, true);
  }

  /** Starting or leaving a Tower climb swaps the fight, so the battlefield is rebuilt to match the current state. */
  private onRunSwapped(): void {
    const s = this.controller.sim.state;
    this.realmTimer?.remove(false);
    this.realmTimer = null;
    this.tweens.killTweensOf(this.dimmer);
    this.dimmer.setAlpha(0);
    this.bufferedTaps = [];
    this.pendingImpact = null;
    this.activeAbilityKey = '';
    this.syncAbilityAuras();
    this.controller.audio.setBossMode(s.boss.active);
    this.ensureMonsterActor();
    this.guardian.setWeaponTier(weaponTier(s.guardianLevel), false);
    const towerRealm = (s.tower || s.raid) && s.monster ? REALMS.find((r) => r.id === s.monster?.realmId) : undefined;
    this.setRealm(towerRealm ?? realmForStage(s.stage), false);
    this.syncCompanions();
  }

  private slashColor(): number {
    const cosmetics = this.controller.sim.state.cosmetics;
    const skin = cosmetics.weaponSkin ? getExclusiveCosmetic(cosmetics.weaponSkin) : undefined;
    if (skin) return skin.color;
    const own = (getCharacter(this.controller.character) ?? getCharacter(DEFAULT_CHARACTER)!).accent;
    if (cosmetics.equippedTrail) return getSlashTrail(cosmetics.equippedTrail)?.color ?? own;
    return own;
  }

  /** Painted trail / weapon-skin texture when present; otherwise undefined so HitEffects tints FX.slash. */
  private slashTextureKey(): string | undefined {
    const cosmetics = this.controller.sim.state.cosmetics;
    if (cosmetics.weaponSkin) {
      const key = `fx-cos-${cosmetics.weaponSkin}`;
      if (this.textures.exists(key)) return key;
    }
    if (cosmetics.equippedTrail) {
      requestPaintedFx(this, 'trails', cosmetics.equippedTrail);
      const key = `fx-trail-${cosmetics.equippedTrail}`;
      if (this.textures.exists(key)) return key;
    }
    return undefined;
  }

  private onRebirthed(stage: number): void {
    this.guardian.setWeaponTier(weaponTier(this.controller.sim.state.guardianLevel), false);
    const realm = realmForStage(stage);
    if (realm.id !== this.realm?.id) this.realmTimer = this.time.delayedCall(320, () => this.setRealm(realm, true));
    this.syncCompanions();
  }

  /**
   * Each party member stands on its floating-island perch in the scene. A perch hidden behind the monster, or one
   * that would make a companion look like it rides the monster, falls back to the foot-of-battlefield rows.
   */
  private layoutCompanions(): void {
    const frontY = this.groundY + FRONT_ROW_DROP;
    const height = this.heroHeight();
    const party = this.visibleCompanions();
    this.partyOrder = party.map((c) => c.id);
    const fallback: { actor: MonsterActor; index: number }[] = [];
    party.forEach((def, index) => {
      const actor = this.companionActors.get(def.id);
      if (!actor) return;
      const perch = this.battlefield.perch(index);
      if (perch && !this.perchBlockedByMonster(perch)) {
        const sf = perch.size;
        actor.setBoost(1);
        actor.setWorldFacing(perch.face);
        actor.setPosition(this.onStageX(perch.x + perch.ox), perch.y + perch.oy);
        this.perchOffsets.set(def.id, { x: perch.ox, y: perch.oy });
        actor.fit(height * sf, 150 * sf);
        actor.setDepth(24 + Phaser.Math.Clamp((sf - 0.72) / 0.28, 0, 1) * 4);
        return;
      }
      this.perchOffsets.delete(def.id);
      if (RING_SLOTS[index]) fallback.push({ actor, index });
    });
    this.layoutRings(fallback, height, frontY);
  }

  /**
   * Places the party in rings around the Guardian. Sizes shrink together only when the outer members would otherwise
   * leave the screen, so the formation keeps its proportions on narrow phones; when there is room to spare, it is
   * shared out as even gaps on each side.
   */
  private layoutRings(members: { actor: MonsterActor; index: number }[], height: number, frontY: number): void {
    if (members.length === 0) return;
    const centre = this.viewW / 2;
    const guardianHalf = this.guardian.halfWidth();
    const available = centre - PARTY_EDGE;
    const maxGap = height * PARTY_MAX_GAP;
    let k = 1;
    let placed: { actor: MonsterActor; ring: number; side: 1 | -1; offset: number }[] = [];
    for (let pass = 0; pass < 6; pass++) {
      placed = [];
      let reach = 0;
      for (const side of [1, -1] as const) {
        const row = members
          .filter((m) => RING_SLOTS[m.index].side === side)
          .sort((a, b) => RING_SLOTS[a.index].ring - RING_SLOTS[b.index].ring);
        if (row.length === 0) continue;
        const widths = row.map((m) => {
          const sf = RING_SCALE[RING_SLOTS[m.index].ring] * k;
          return this.fitCompanion(m.actor, height * sf, sf);
        });
        const used = guardianHalf + widths.reduce((a, b) => a + b, 0) + PARTY_GAP * row.length;
        const gap = PARTY_GAP + Math.min(maxGap, Math.max(0, available - used) / (row.length + 1));
        let cursor = guardianHalf + gap;
        row.forEach((m, i) => {
          placed.push({ actor: m.actor, ring: RING_SLOTS[m.index].ring, side, offset: cursor + widths[i] / 2 });
          cursor += widths[i];
          reach = Math.max(reach, cursor);
          cursor += gap;
        });
      }
      if (reach <= available) break;
      k *= available / reach;
    }
    for (const p of placed) {
      p.actor.setWorldFacing(p.side < 0 ? 1 : -1);
      p.actor.setPosition(centre + p.side * p.offset, frontY - RING_LIFT[p.ring]);
      p.actor.setDepth(DEPTH.guardian - 1 - p.ring);
    }
  }

  /** Fits a party member to a ring size and returns its on-screen width. */
  private fitCompanion(actor: MonsterActor, height: number, sf: number): number {
    actor.setBoost(1);
    actor.fit(height, 150 * sf);
    return actor.blueprint.width * actor.scale;
  }

  /** A perch behind the monster's feet that sits within its body would make the companion look like it rides the monster. */
  private perchBlockedByMonster(perch: { x: number; y: number; ox: number; oy: number }): boolean {
    const m = this.monster;
    if (!m) return false;
    const behindFeet = perch.y + perch.oy < this.monsterGround() - 24;
    const halfWidth = (m.blueprint.width * m.scale) / 2;
    return behindFeet && Math.abs(perch.x + perch.ox - m.x) < halfWidth * 0.85;
  }

  /** Carries each companion along with the moving part of the scene it stands on. */
  private followPerches(): void {
    if (!this.battlefield.animatedBackgrounds) return;
    this.partyOrder.forEach((id, index) => {
      const actor = this.companionActors.get(id);
      const perch = this.battlefield.perch(index);
      const prev = this.perchOffsets.get(id);
      if (!actor || !perch || !prev) return;
      const dx = perch.ox - prev.x;
      const dy = perch.oy - prev.y;
      if (dx === 0 && dy === 0) return;
      actor.setPosition(this.onStageX(actor.x + dx), actor.y + dy);
      this.perchOffsets.set(id, { x: perch.ox, y: perch.oy });
    });
  }

  /** On-screen height of a party member in the foreground: small, so the monster stays the focus. */
  /** Creates the Guardian paper doll for the current loadout. */
  private buildHero(force = false): void {
    const character = getCharacter(this.controller.character) ?? getCharacter(DEFAULT_CHARACTER)!;
    const held = this.controller.sim.state.cosmetics.heldWeapon;
    const loadout = loadoutForGuardian(character, held);
    // Guardian bodies download on demand; show the fallback body until this one arrives.
    const body = guardianBodyForLoadout(loadout);
    if (!loadGuardianBody(this, body, () => this.scene.isActive() && this.buildHero(true))) loadout.paintedBodyPending = true;
    const key = `${character.id}|${loadout.weapon?.baseId ?? ''}${loadout.paintedBodyPending ? '|pending' : ''}`;
    if (!force && this.guardian && this.guardian.character.id === character.id && this.heroLoadoutKey === key) return;
    this.heroLoadoutKey = key;
    const x = this.guardian?.x ?? 150;
    const y = this.guardian?.y ?? 900;
    const depth = DEPTH.guardian;
    this.guardian?.destroy();
    this.guardian = new GuardianActor(this, x, y, character, loadout);
    this.guardian.setDepth(depth);
    this.guardian.reducedEffects = this.controller.settings.reducedEffects;
    this.guardian.setWeaponTier(weaponTier(this.controller.sim.state.guardianLevel), false);
    if (this.viewW > 0) {
      this.guardian.setSize((this.heroHeight() * 1.08) / 240);
      this.guardian.setPosition(this.viewW * 0.5, this.groundY + FRONT_ROW_DROP);
    }
  }

  private heroHeight(): number {
    return Math.max(96, Math.min(this.isRoomy() ? 188 : 158, (this.groundY - this.battleTop) * 0.4));
  }

  private isRoomy(): boolean {
    return this.battleBottom - this.battleTop >= ROOMY_HEIGHT;
  }

  private onSpecialDefeated(): void {
    if (this.controller.settings.reducedEffects) return;
    this.fx.ring(this.monsterX(), this.monsterGround() - 10, 0xffd76a, 0.35, 3, 0.6);
  }

  private onCompanionStrike(companionId: string): void {
    const actor = this.companionActors.get(companionId);
    const def = COMPANIONS.find((c) => c.id === companionId);
    if (!actor || !def) return;
    if (actor.bends) {
      this.paintedCompanionStrike(actor, def);
      return;
    }
    actor.strike(def.attack === 'melee' ? 1 : 0.6);
    const tint = actor.accentColor;
    const target = this.monster?.alive ? this.monster.randomImpactPoint() : null;
    const aim = target ?? { x: this.monsterX(), y: this.monsterGround() - 80 };
    const ax = aim.x - actor.x;
    const ay = aim.y - actor.y;
    const al = Math.hypot(ax, ay) || 1;
    const ux = ax / al;
    const uy = ay / al;
    if (def.attack === 'melee') {
      this.nudgeActor(actor, ux * 26, uy * 26, 110);
      if (target) this.time.delayedCall(100, () => this.allyImpact(target.x, target.y, tint, true));
      return;
    }
    this.nudgeActor(actor, ux * -7, uy * -7, 100);
    if (!target) return;
    const from = actor.center();
    if (this.controller.settings.reducedEffects) {
      this.allyImpact(target.x, target.y, tint, false);
      return;
    }
    const magic = def.attack === 'magic';
    if (magic) this.fx.ring(actor.x, from.y, tint, 0.15, 0.9, 0.3);
    this.fireProjectile(from.x + ux * 14, from.y + uy * 10, target.x, target.y, tint, magic);
  }

  /** A painted party member throws its whole body into the attack; the blow or shot lands when the wind-up ends. */
  private paintedCompanionStrike(actor: MonsterActor, def: (typeof COMPANIONS)[number]): void {
    const delay = actor.strikeAs(def.attack);
    const tint = actor.accentColor;
    this.time.delayedCall(delay, () => {
      if (!this.companionActors.has(def.id)) return;
      const target = this.monster?.alive ? this.monster.randomImpactPoint() : null;
      if (!target) return;
      const reduced = this.controller.settings.reducedEffects;
      if (def.attack === 'melee') {
        this.allyImpact(target.x, target.y, tint, true);
        return;
      }
      const from = actor.muzzle() ?? actor.center();
      if (reduced) {
        this.allyImpact(target.x, target.y, tint, false);
        return;
      }
      const magic = def.attack === 'magic';
      this.fx.ring(from.x, from.y, tint, magic ? 0.2 : 0.12, magic ? 1.1 : 0.7, 0.3);
      this.fireProjectile(from.x, from.y, target.x, target.y, tint, magic);
    });
  }

  private allyImpact(x: number, y: number, tint: number, slash: boolean): void {
    if (slash) this.fx.slash(x, y, -50 + Math.random() * 100, false, tint);
    this.fx.impact(x, y, false, tint);
  }

  private fireProjectile(x0: number, y0: number, x1: number, y1: number, tint: number, magic: boolean): void {
    const orb = this.add.image(x0, y0, FX.soft).setTint(tint).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.fx);
    orb.setScale(magic ? 0.55 : 0.34, magic ? 0.55 : 0.34);
    const dist = Math.hypot(x1 - x0, y1 - y0);
    const arc = magic ? -50 : -14;
    const proxy = { t: 0 };
    this.tweens.add({
      targets: proxy,
      t: 1,
      duration: Math.max(120, Math.min(300, dist * 1.1)),
      ease: 'Sine.easeIn',
      onUpdate: () => {
        orb.setPosition(x0 + (x1 - x0) * proxy.t, y0 + (y1 - y0) * proxy.t + Math.sin(proxy.t * Math.PI) * arc);
        orb.setRotation(Math.atan2(y1 - y0, x1 - x0));
      },
      onComplete: () => {
        orb.destroy();
        this.allyImpact(x1, y1, tint, false);
      },
    });
  }

  private stopNudge(actor: MonsterActor): void {
    this.nudges.get(actor)?.tween.stop();
    this.nudges.delete(actor);
  }

  /** Moves an actor out and back. Actors expose read-only x/y, so a plain proxy value is tweened instead. */
  private nudgeActor(actor: MonsterActor, dx: number, dy: number, duration: number): void {
    const running = this.nudges.get(actor);
    if (running) {
      running.tween.stop();
      actor.setPosition(actor.x - dx * running.t, actor.y - dy * running.t);
    }
    const state = { t: 0, tween: null as unknown as Phaser.Tweens.Tween };
    const apply = (next: number) => {
      actor.setPosition(actor.x + dx * (next - state.t), actor.y + dy * (next - state.t));
      state.t = next;
    };
    const proxy = { v: 0 };
    state.tween = this.tweens.add({
      targets: proxy,
      v: 1,
      duration,
      yoyo: true,
      ease: 'Quad.easeOut',
      onUpdate: () => apply(proxy.v),
      onComplete: () => {
        apply(0);
        if (this.nudges.get(actor) === state) this.nudges.delete(actor);
      },
    });
    this.nudges.set(actor, state);
  }

  private onAbilityUsed(abilityId: string): void {
    const center = this.monster?.alive ? this.monster.center() : { x: this.monsterX(), y: this.monsterGround() - 120 };
    const party = this.visibleCompanions()
      .map((def) => this.companionActors.get(def.id))
      .filter((a): a is MonsterActor => Boolean(a));
    this.abilityFx.cast(abilityId, this.abilityStage(center, party));
    if (abilityId === 'rally-cry' || abilityId === 'frenzy' || abilityId === 'titans-might') {
      party.forEach((a, i) => this.time.delayedCall(80 + i * 70, () => a.pulse()));
    }
    this.guardian.celebrate();
    this.syncAbilityAuras();
  }

  private abilityStage(center: { x: number; y: number }, party: MonsterActor[]) {
    const g = this.guardian;
    return {
      viewW: this.viewW,
      viewH: this.viewH,
      groundY: this.groundY,
      guardian: { x: g.x, y: g.y, height: this.heroHeight() * 1.08 },
      monster: center,
      companions: party.map((a) => ({ x: a.x, y: a.y })),
    };
  }

  private onAbilityPulse(pulse: { abilityId: string; crit?: boolean; kind?: 'meteors' | 'autoTap' }): void {
    if (pulse.kind === 'autoTap' || pulse.abilityId === 'spirit-barrage') {
      this.playAutoSwing(!!pulse.crit);
      return;
    }
    const center = this.monster?.alive ? this.monster.center() : { x: this.monsterX(), y: this.monsterGround() - 120 };
    this.abilityFx.meteor(this.abilityStage(center, []));
  }

  private onAutoTapped(crit: boolean): void {
    this.playAutoSwing(crit);
  }

  private playAutoSwing(crit: boolean): void {
    const impact = this.monster?.alive ? this.monster.randomImpactPoint() : undefined;
    this.guardian.attack(crit, impact);
    this.controller.audio.play('swing');
  }

  private syncAbilityAuras(): void {
    const abilities = this.controller.sim.state.abilities;
    const ids = Object.keys(abilities).filter((id) => abilities[id].active > 0);
    const key = ids.join(',');
    if (key === this.activeAbilityKey) return;
    this.activeAbilityKey = key;
    this.abilityFx.setActive(ids);
  }

  private applySettings(): void {
    const s = this.controller.settings;
    if (this.fx) this.fx.reducedEffects = s.reducedEffects;
    if (this.abilityFx) {
      this.abilityFx.reducedEffects = s.reducedEffects;
      this.activeAbilityKey = '';
      this.syncAbilityAuras();
    }
    if (this.guardian) this.guardian.reducedEffects = s.reducedEffects;
    for (const actor of this.companionActors.values()) actor.setReducedEffects(s.reducedEffects);
    this.battlefield?.setReducedEffects(s.reducedEffects);
    if (this.battlefield?.animatedBackgrounds !== s.animatedBackgrounds) {
      this.battlefield?.setAnimatedBackgrounds(s.animatedBackgrounds);
      this.layoutCompanions();
    }
  }

  private setRealm(realm: RealmDef, animate: boolean): void {
    const token = ++this.realmToken;
    const apply = () => {
      if (token !== this.realmToken) return;
      this.realm = realm;
      this.battlefield.setRealm(realm);
      const st = this.controller.sim.state;
      this.battlefield.setCorrupted(this.controller.mode === 'main' && !st.tower && !st.raid && corruptionTier(st.stage) > 0);
      this.battlefield.setLite(Boolean(this.registry.get('liteRender')));
      this.battlefield.layout(this.viewW, this.viewH, this.groundY);
      this.controller.audio.setStyle(realm.music);
      this.layoutCompanions();
      this.preloadOtherRealms();
    };
    const ensureLoaded = (whenDone: () => void) => {
      const callback = () => this.whenMonsterArtReady(realm.id, whenDone);
      let settled = false;
      const cb = () => {
        if (settled) return;
        settled = true;
        timeout.remove(false);
        callback();
      };
      // A backdrop that never finishes loading must not leave the screen dark or the realm stuck.
      const timeout = this.time.delayedCall(6000, () => {
        if (!settled) {
          settled = true;
          callback();
        }
      });
      if (realmBackdropReady(this.textures, realm)) {
        cb();
        return;
      }
      const scene = getScene(realm.id);
      const flat = () => {
        if (queueFlatBackdrop(this, realm)) {
          this.load.once(`filecomplete-image-${realm.background.key}`, cb);
          if (!this.load.isLoading()) this.load.start();
        } else cb();
      };
      if (!scene) {
        flat();
        return;
      }
      const done = `filecomplete-atlas-${scene.atlas}`;
      const failed = (file: Phaser.Loader.File) => {
        if (file.key !== scene.atlas) return;
        this.load.off('loaderror', failed);
        this.load.off(done, onLoaded);
        flat();
      };
      const onLoaded = () => {
        this.load.off('loaderror', failed);
        cb();
      };
      this.load.once(done, onLoaded);
      this.load.on('loaderror', failed);
      if (!this.loadingRealms.has(realm.id)) {
        this.loadingRealms.add(realm.id);
        queueRealmBackdrop(this, realm);
      }
      if (!this.load.isLoading()) this.load.start();
    };
    if (!animate) {
      ensureLoaded(apply);
      return;
    }
    this.tweens.add({
      targets: this.dimmer,
      alpha: 1,
      duration: 260,
      ease: 'Quad.easeIn',
      onComplete: () => {
        ensureLoaded(() => {
          if (token === this.realmToken) {
            apply();
            this.controller.audio.play('realm');
            const st = this.controller.sim.state;
            const tier = this.controller.mode === 'main' && !st.tower && !st.raid ? corruptionTier(st.stage) : 0;
            const blight = tier > 0 ? blightAt(st.stage) : null;
            this.ui.banner(realm.name, blight ? `Corruption ${romanTier(tier)} · ${blight.name}: ${blight.summary}` : realm.tagline, 'realm');
          }
          this.tweens.killTweensOf(this.dimmer);
          this.tweens.add({ targets: this.dimmer, alpha: 0, duration: 520, ease: 'Quad.easeOut' });
        });
      },
    });
  }

  /** Centre of the current monster in world units, for tests and tooling. */
  monsterWorldCenter(): { x: number; y: number } | null {
    const m = this.controller.sim.state.monster;
    if (!this.monster || !m || m.phase !== 'alive' || m.uid !== this.monster.uid) return null;
    return this.monster.center();
  }

  /** Where everything stands, in world units, for tests and tooling. */
  layoutReport(): { top: number; bottom: number; ground: number; hero: { x: number; y: number; height: number }; monster: { x: number; top: number; bottom: number; left: number; right: number } | null; party: { x: number; y: number }[] } {
    const m = this.monster;
    const bp = m?.blueprint;
    return {
      top: this.battleTop,
      bottom: this.battleBottom,
      ground: this.groundY,
      hero: { x: this.guardian.x, y: this.guardian.y, height: this.heroHeight() * 1.08 },
      monster: m && bp ? { x: m.x, bottom: m.y, top: m.y - (bp.height + bp.hover) * m.scale, left: m.x - (bp.width * m.scale) / 2, right: m.x + (bp.width * m.scale) / 2 } : null,
      party: this.partyWorldPoints(),
    };
  }

  /** On-screen box of the Guardian and of every companion (world units), for checking that nobody overlaps. */
  figureBoxes(): { id: string; left: number; right: number; top: number; bottom: number }[] {
    const g = this.guardian;
    const half = g.halfWidth();
    const out = [{ id: 'guardian', left: g.x - half, right: g.x + half, top: g.y - this.heroHeight() * 1.08, bottom: g.y }];
    for (const [id, a] of this.companionActors) {
      const bp = a.blueprint;
      const w = bp.width * a.scale;
      out.push({ id, left: a.x - w / 2, right: a.x + w / 2, top: a.y - (bp.height + bp.hover) * a.scale, bottom: a.y });
    }
    return out;
  }

  /** Feet of every companion on the battlefield, in world units. */
  partyWorldPoints(): { x: number; y: number }[] {
    return [...this.companionActors.values()].map((actor) => ({ x: actor.x, y: actor.y }));
  }

  /** Lowest the party can stand before the backdrop would have to zoom in and crop the sides. */
  private maxGroundY(width: number, height: number): number {
    if (!LAYERED_SCENES) return Number.POSITIVE_INFINITY;
    const groundAt = this.realm?.background.groundAt ?? 0.7;
    const cover = Math.max(width / SCENE_W, height / SCENE_H);
    return groundAt * SCENE_H * cover - 30;
  }

  /** Keeps a companion's feet inside the view when a perch sits on a cropped edge of the painting. */
  private onStageX(x: number): number {
    const margin = 64;
    return Phaser.Math.Clamp(x, margin, Math.max(margin, this.viewW - margin));
  }

  private layout(): void {
    this.renderScale = (this.registry.get('renderScale') as number) || this.renderScale;
    this.cameras.main.setZoom(this.renderScale);
    const w = this.scale.width / this.renderScale;
    const h = this.scale.height / this.renderScale;
    this.viewW = w;
    this.viewH = h;
    const ui = this.ui.getLayout();
    const k = ui.shellWidth > 0 ? w / ui.shellWidth : 1;
    this.battleTop = ui.battleTop * k;
    const battleBottom = Math.max(this.battleTop + 300, ui.battleBottom * k);
    this.battleBottom = battleBottom;
    const floor = battleBottom - FEET_CLEARANCE_PX * k - FRONT_ROW_DROP;
    // The painting only scales enough to cover the screen. Standing any lower would force a zoom
    // that crops the outer companions, which is what hiding the menu used to do.
    this.groundY = Math.min(floor, this.maxGroundY(w, h));
    this.dimmer.setSize(w, h);
    this.abilityFx.layout(w, h);
    this.battlefield.layout(w, h, this.groundY);
    this.guardian.setSize((this.heroHeight() * 1.08) / 240);
    this.guardian.setPosition(w * 0.5, this.groundY + FRONT_ROW_DROP);
    this.positionMonster(this.monster);
    this.layoutCompanions();
    this.coins.setTarget(ui.goldTarget.x * k, ui.goldTarget.y * k);
  }

  private positionMonster(actor: MonsterActor | null): void {
    if (!actor) return;
    actor.setPosition(this.monsterX(), this.monsterGround());
    const room = Math.max(200, this.monsterGround() - this.battleTop - (this.isRoomy() ? 36 : 28));
    const guardian = actor.def.id.startsWith('guardian:');
    actor.fit(guardian ? room * 1.12 : room, Math.max(300, this.viewW * (guardian ? 0.95 : 0.82)), this.isRoomy() ? MONSTER_ROOMY_GROWTH : 1);
  }

  private monsterX(): number {
    return this.viewW * 0.5;
  }

  /**
   * Feet line of the monster: set back from the foreground so the Guardian can stand in front of it. With companions on
   * the field it stands behind their heads (only a little tucked in), so the party never hides its feet and legs.
   */
  private monsterGround(): number {
    const span = this.groundY - this.battleTop;
    const back = this.groundY - (this.isRoomy() ? Math.max(40, Math.min(78, span * 0.2)) : Math.max(24, Math.min(60, span * 0.14)));
    if (this.visibleCompanions().length === 0) return back;
    const height = this.heroHeight();
    const partyHeads = this.groundY + FRONT_ROW_DROP - height * RING_SCALE[0] + height * MONSTER_TUCK;
    // Never so high that the monster has too little room to be drawn at a fair size.
    return Math.max(this.battleTop + MONSTER_MIN_ROOM, Math.min(back, partyHeads));
  }

  private spawnActor(monster: MonsterState, animate: boolean): void {
    if (this.monster && this.monster.uid === monster.uid) return;
    if (this.monster) {
      const old = this.monster;
      this.leaving.push(old);
      old.leave(() => this.retire(old));
    }
    const base = getMonsterDef(monster.defId);
    const special = monster.special ? getSpecialDef(monster.special) : undefined;
    const guardian = monster.isBoss && !special && !!monster.ascendant;
    const def = special
      ? specialArtDef(base, special)
      : guardian
        ? guardianArtDef(base, BALANCE.realmGuardian.scale)
        : monster.isBoss && !base.isBoss
          ? championArtDef(base)
          : base;
    const actor = new MonsterActor(this, def, monster.uid, this.monsterX(), this.monsterGround());
    if (spriteArtPending(def.id)) this.swapInMonsterArt(def.id, monster.uid);
    actor.setDepth(DEPTH.monster);
    this.positionMonster(actor);
    this.monster = actor;
    if (monster.tint !== undefined) actor.rig.setBaseTint(monster.tint);
    this.layoutCompanions();
    const seconds = monster.isBoss ? BALANCE.stage.bossSpawnSeconds : BALANCE.stage.spawnSeconds;
    actor.enter(animate ? monster.phaseTimer || seconds : 0.12, monster.isBoss);
    if (animate && !this.controller.settings.reducedEffects) {
      const c = actor.center();
      if (monster.isBoss) {
        this.fx.bossEntrance(c.x, this.monsterGround(), actor.accentColor);
        this.shake(monster.ascendant ? 520 : 360, monster.ascendant ? 0.012 : 0.007);
        this.softFlash(monster.ascendant ? 320 : 180, 255, 200, 140);
        this.controller.audio.play('discovery');
      } else {
        this.fx.ring(c.x, this.monsterGround() - 10, actor.accentColor, 0.2, 1.6, 0.45);
      }
    }
  }

  /** Calls back once the realm's monster art is in memory, or after a short wait so a slow fetch never stalls the realm change. */
  private whenMonsterArtReady(realmId: string, callback: () => void): void {
    if (realmMonsterSpritesReady(this, realmId)) {
      callback();
      return;
    }
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      this.load.off('complete', finish);
      timeout.remove(false);
      callback();
    };
    const timeout = this.time.delayedCall(4000, finish);
    this.load.on('complete', finish);
    queueRealmMonsterSprites(this, realmId);
    if (!this.load.isLoading()) this.load.start();
  }

  /** A monster whose painting had not arrived when it spawned is redrawn with the real art as soon as it loads. */
  private swapInMonsterArt(defId: string, uid: number): void {
    const apply = () => {
      const live = this.controller.sim.state.monster;
      // modeChanged may have cleared this.monster while the atlas was still downloading; still paint once ready.
      if (!live || live.uid !== uid) return;
      if (spriteArtPending(defId)) return;
      if (this.monster) {
        if (this.monster.uid !== uid) return;
        this.monster.destroy();
        this.monster = null;
      }
      this.spawnActor(live, false);
    };
    const key = queueMonsterSpriteFor(this, defId);
    if (!key) {
      // Atlas already cached (or unknown art). Rebuild immediately if painted art is ready.
      if (!spriteArtPending(defId)) this.time.delayedCall(0, apply);
      return;
    }
    this.load.once(`filecomplete-atlas-${key}`, apply);
    // Backup: colon-bearing atlas keys can miss the typed filecomplete event on some Phaser builds.
    this.load.once('complete', apply);
    if (!this.load.isLoading()) this.load.start();
  }

  private retire(actor: MonsterActor): void {
    this.leaving = this.leaving.filter((a) => a !== actor);
    this.time.delayedCall(0, () => actor.destroy());
  }

  /** Rebuilds the monster actor when the scene and the simulation disagree about which monster is on the field. */
  private ensureMonsterActor(): void {
    const live = this.controller.sim.state.monster;
    if (!live || live.phase === 'dying') return;
    if (this.monster && this.monster.uid === live.uid && this.monster.alive) return;
    if (this.monster && this.monster.uid === live.uid) {
      this.monster.destroy();
      this.monster = null;
    }
    this.spawnActor(live, false);
  }

  private handleTap(pointer: Phaser.Input.Pointer): void {
    this.controller.audio.unlock();
    this.ensureMonsterActor();
    const wx = pointer.worldX;
    const wy = pointer.worldY;
    if (wy < this.battleTop * 0.6) return;
    if (!this.strike(wx, wy)) {
      // Between monsters: swing right away so the tap feels heard, and replay it on the next target.
      this.guardian.attack(false);
      this.controller.audio.play('swing');
      if (this.bufferedTaps.length < MAX_BUFFERED_TAPS) this.bufferedTaps.push({ x: wx, y: wy, at: this.tapClock });
    }
  }

  /** Applies one tap to the live monster. Returns false when there is nothing to hit yet. */
  private strike(wx: number, wy: number): boolean {
    const actor = this.monster;
    const live = this.controller.sim.state.monster;
    if (!actor || !actor.alive || !live || live.phase !== 'alive' || live.uid !== actor.uid) return false;
    const weak = this.weakPointAt();
    const weakPoint = !!weak && Math.hypot(wx - weak.x, wy - weak.y) <= WEAK_POINT_REACH;
    const impact = weakPoint ? { x: weak.x, y: weak.y } : actor.contains(wx, wy) ? { x: wx, y: wy } : actor.randomImpactPoint();
    this.pendingImpact = impact;
    let result: ReturnType<GameController['tap']>;
    try {
      result = this.controller.tap({ weakPoint });
    } finally {
      this.pendingImpact = null;
    }
    if (!result) return true;
    this.guardian.attack(result.crit, impact);
    this.controller.audio.play('swing');
    haptic(result.crit ? 'medium' : 'light');
    return true;
  }

  private flushBufferedTaps(): void {
    while (this.bufferedTaps.length > 0 && this.tapClock - this.bufferedTaps[0].at > BUFFERED_TAP_TTL_SECONDS) this.bufferedTaps.shift();
    const next = this.bufferedTaps[0];
    if (!next) return;
    if (this.strike(next.x, next.y)) this.bufferedTaps.shift();
  }

  private onDamaged(monster: MonsterState, amountStr: string, crit: boolean, ally: boolean): void {
    const actor = this.monster;
    if (!actor || actor.uid !== monster.uid) return;
    const p = this.pendingImpact ?? actor.randomImpactPoint();
    const tint = hexToInt(this.realm?.palette.accent ?? '#ffffff');
    actor.hit(crit, ally ? 0.45 : 1);
    if (!ally) {
      const angle = -35 + Math.random() * 70 + (Math.random() < 0.5 ? 0 : 180);
      const slash = this.slashColor();
      this.fx.slash(p.x, p.y, angle, crit, slash, this.slashTextureKey());
      this.fx.impact(p.x, p.y, crit, tint);
      this.fx.weaponBurst(p.x, p.y, slash, weaponTier(this.controller.sim.state.guardianLevel));
    }
    if (this.controller.settings.damageNumbers) {
      this.numbers.spawn(p.x, p.y - 30, formatNumber(amountStr, { notation: this.controller.settings.notation }), crit);
    }
    if (ally) return;
    const now = performance.now();
    if (crit && now - this.lastCritFxAt > 140) {
      this.lastCritFxAt = now;
      this.controller.audio.play('crit');
      this.shake(110, 0.0045);
      this.freeze(0.055, 0.08);
      if (!this.controller.settings.reducedEffects) this.fx.critBurst(p.x, p.y);
    } else if (crit) {
      // Rapid crits: still sound like hits, without restarting shake, hit-stop and bursts each time.
      if (now - this.lastHitSoundAt > 80) {
        this.lastHitSoundAt = now;
        this.controller.audio.play('hit');
      }
    } else if (now - this.lastHitSoundAt > 80) {
      this.lastHitSoundAt = now;
      this.controller.audio.play('hit');
    }
  }

  private onKilled(monster: MonsterState): void {
    const actor = this.monster;
    if (!actor || actor.uid !== monster.uid) return;
    const c = actor.center();
    this.fx.death(c.x, c.y, actor.primaryColor, actor.accentColor, monster.isBoss);
    const coinCount = monster.isBoss ? 18 : this.controller.settings.reducedEffects ? 3 : 6;
    this.coins.burst(c.x, c.y, this.monsterGround() + 30, coinCount);
    if (monster.isBoss) this.guardian.victory();
    this.controller.audio.play('death');
    actor.die(BALANCE.stage.deathSeconds + (monster.isBoss ? 0.25 : 0), () => {
      if (this.monster === actor) this.monster = null;
      this.retire(actor);
    });
    if (monster.isBoss) {
      // The boss falls in slow motion for a beat, with a white-gold flash.
      this.freeze(0.35, 0.25);
      this.shake(380, 0.012);
      this.controller.audio.setBossMode(false);
      this.controller.audio.play('stageClear');
      this.softFlash(monster.raid || monster.tower?.finale || monster.ascendant ? 420 : 180, 255, 235, 180);
      if (monster.raid) {
        this.shake(900, 0.02);
        this.ui.banner(`${monster.name} staggered`, 'A perfect attempt: bonus points for every second left.', 'stage');
      } else if (monster.tower?.finale) {
        this.shake(900, 0.02);
        this.coins.burst(c.x, c.y, this.monsterGround() + 30, 30);
        this.ui.banner(`${monster.name} defeated`, `Floor ${monster.tower.floor} falls.`, 'stage');
      } else if (monster.ascendant) {
        this.shake(900, 0.02);
        this.coins.burst(c.x, c.y, this.monsterGround() + 30, 30);
        this.ui.banner('Realm Guardian defeated', 'The battlefield shifts. A new realm opens.', 'stage');
      }
    }
  }

  private onDespawned(monster: MonsterState): void {
    const actor = this.monster;
    if (!actor || actor.uid !== monster.uid) return;
    this.monster = null;
    this.leaving.push(actor);
    actor.leave(() => this.retire(actor));
  }

  private onBossPhase(monster: MonsterState, index: number): void {
    const actor = this.bossActor(monster);
    if (!actor || index === 0) return;
    const c = actor.center();
    this.fx.telegraph(c.x, c.y, actor.accentColor, true);
    this.fx.ring(c.x, c.y, actor.accentColor, 0.3, 3.6, 0.75);
    this.shake(index >= 2 ? 720 : 420, index >= 2 ? 0.014 : 0.009);
    this.softFlash(280, 255, 120, 90);
    this.controller.audio.play('ability');
    if (actor.hasAttackFrames || actor.bends) actor.strikeAs('melee', 1.2);
  }

  private onBossAbility(monster: MonsterState, ability: { kind: string; name: string }, phase: number): void {
    const actor = this.bossActor(monster);
    if (!actor) return;
    const c = actor.center();
    const tint = BOSS_ABILITY_TINT[ability.kind] ?? 0xff7a5c;
    this.fx.telegraph(c.x, c.y - 20, tint, phase >= 2);
    if (phase >= 2) this.shake(220, 0.005);
    this.controller.audio.play('hit');
    if (actor.bends || actor.hasAttackFrames) actor.strikeAs('magic', 0.9);
    this.ui.banner(ability.name, 'Boss ability', 'boss');
  }

  private onBossBlocked(monster: MonsterState, source: 'barrier' | 'shield', kind?: BarrierKind): void {
    const actor = this.bossActor(monster);
    if (!actor) return;
    if (source === 'barrier') {
      actor.hit(false, 0.35);
      const c = actor.center();
      this.fx.ring(c.x, c.y - 60, BARRIER_COLOR[kind ?? 'crystal'], 0.18, 1.2, 0.25);
      return;
    }
    const c = actor.center();
    if (this.textures.exists('fx-barrier-shield')) {
      const flash = (this.shieldFlash ??= this.add
        .image(0, 0, 'fx-barrier-shield')
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(DEPTH.monster + 2)
        .setVisible(false));
      const r = actor.blueprint.radius;
      const scale = (Math.max(r.x, r.y) * actor.scale * 2.4) / 256;
      flash.setTexture('fx-barrier-shield').setPosition(c.x, c.y).setScale(scale).setAlpha(0.95).setVisible(true);
      this.tweens.killTweensOf(flash);
      this.tweens.add({ targets: flash, alpha: 0, scale: scale * 1.25, duration: 320, ease: 'Quad.easeOut', onComplete: () => flash.setVisible(false) });
    } else {
      this.fx.ring(c.x, c.y, 0x9fe9ff, 0.25, 1.6, 0.35);
    }
  }

  private onBarrierBroken(monster: MonsterState, kind: BarrierKind): void {
    const actor = this.bossActor(monster);
    if (!actor) return;
    const c = actor.center();
    this.fx.ring(c.x, c.y - 60, BARRIER_COLOR[kind], 0.2, 2.8, 0.5);
    this.shake(160, 0.006);
  }

  private onBossRebirth(monster: MonsterState): void {
    const actor = this.bossActor(monster);
    if (!actor) return;
    const c = actor.center();
    this.fx.ring(c.x, c.y, 0xb07cff, 0.4, 4.2, 1.1);
    this.softFlash(420, 170, 120, 255);
    this.shake(600, 0.01);
  }

  private bossActor(monster: MonsterState): MonsterActor | null {
    const actor = this.monster;
    return actor && actor.uid === monster.uid ? actor : null;
  }

  /** The boss rears back: a hot telegraph and a short pose; the parry button appears in the HUD. */
  private onBossTell(monster: MonsterState): void {
    const actor = this.bossActor(monster);
    if (!actor) return;
    const c = actor.center();
    this.fx.telegraph(c.x, c.y - 20, 0xff7a3c, true);
    this.controller.audio.play('ability');
    if (actor.bends || actor.hasAttackFrames) actor.strikeAs('magic', 0.6);
  }

  /** Parried: a bright clash, a jolt, and the boss reels. */
  private onBossParried(monster: MonsterState): void {
    const actor = this.bossActor(monster);
    if (!actor) return;
    const c = actor.center();
    this.fx.ring(c.x, c.y - 30, 0xfff2b8, 0.2, 3.2, 0.45);
    this.fx.ring(c.x, c.y - 30, 0x8fe3ff, 0.15, 2.2, 0.35);
    this.fx.impact(c.x, c.y - 40, true, 0xfff2b8);
    this.shake(200, 0.006);
    actor.hit(true, 1.3);
    this.numbers.spawn(c.x, c.y - 110, 'PARRY!', true);
    this.controller.audio.play('hit');
  }

  /** Not parried: the boss lands its blow and mends a little. */
  private onBossTellMissed(monster: MonsterState, share: number): void {
    this.guardian.flinch();
    const actor = this.bossActor(monster);
    if (!actor) return;
    const c = actor.center();
    if (actor.bends || actor.hasAttackFrames) actor.strikeAs('melee', 1);
    this.shake(260, 0.008);
    this.fx.ring(c.x, c.y - 20, 0x7dffa8, 0.3, 2.4, 0.5);
    if (share > 0) this.numbers.spawn(c.x, c.y - 100, `+${Math.max(1, Math.round(share * 100))}% HP`, false);
    this.controller.audio.play('bossFail');
  }

  /** Where the weak point is on screen, in world units, or null when there is none. */
  weakPointAt(): { x: number; y: number } | null {
    const m = this.controller.sim.state.monster;
    const weak = this.controller.sim.flow?.weakPoint;
    const actor = m ? this.bossActor(m) : null;
    if (!weak || !actor || m?.phase !== 'alive') return null;
    const c = actor.center();
    const r = actor.blueprint.radius;
    return { x: c.x + weak.x * r.x * actor.scale, y: c.y + weak.y * r.y * actor.scale };
  }

  /** The weak point (a closing gold ring) and the realm boss's trick, drawn from the simulation's state each frame. */
  private syncFlowFx(): void {
    const g = (this.flowGfx ??= this.add.graphics().setDepth(DEPTH.monster + 3));
    g.clear();
    this.ringGfx?.clear();
    const m = this.controller.sim.state.monster;
    const flow = this.controller.sim.flow;
    const actor = m ? this.bossActor(m) : null;
    const glow = (this.eliteGlow ??= this.add
      .image(0, 0, FX.soft)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.monster - 1)
      .setVisible(false));
    glow.setVisible(false);
    if (!flow || !m || !actor || m.phase !== 'alive') return;
    const reduced = this.controller.settings.reducedEffects;
    const t = this.tapClock;
    if (m.trait) {
      // Elites glow in their trait's color with a ring at their feet: painted art hides a plain tint.
      const { tint } = ELITE_TRAIT_INFO[m.trait];
      const c = actor.center();
      const size = Math.max(actor.blueprint.radius.x, actor.blueprint.radius.y) * actor.scale;
      const beat = reduced ? 0 : Math.sin(t * 3) * 0.1;
      glow.setVisible(true).setTint(tint).setPosition(c.x, c.y).setScale(size / 32).setAlpha(0.75 + beat);
      this.ringGfx ??= this.add.graphics().setDepth(DEPTH.monster - 1);
      this.ringGfx.lineStyle(6, tint, 0.85 + beat);
      this.ringGfx.strokeEllipse(c.x, this.monsterGround(), size * 1.7, size * 0.4);
    }
    const trick = flow.trick;
    if (trick) {
      const c = actor.center();
      const r = actor.blueprint.radius;
      const base = Math.max(r.x, r.y) * actor.scale * 1.12;
      const { kind, color } = trick.def;
      const left = trick.tapsNeeded > 0 ? trick.tapsLeft / trick.tapsNeeded : 1;
      if (kind === 'shield') {
        g.fillStyle(color, 0.12 + 0.1 * left);
        g.fillCircle(c.x, c.y, base);
        g.lineStyle(4 + 8 * left, color, 0.9);
        g.strokeCircle(c.x, c.y, base);
      } else if (kind === 'helpers') {
        const count = Math.ceil(left * TRICK_HELPERS);
        for (let i = 0; i < count; i++) {
          const a = (reduced ? 0 : t * 1.2) + (i / TRICK_HELPERS) * Math.PI * 2;
          const x = c.x + Math.cos(a) * base;
          const y = c.y + Math.sin(a) * base * 0.55;
          g.lineStyle(3, color, 0.4);
          g.lineBetween(x, y, c.x, c.y);
          g.fillStyle(color, 0.35);
          g.fillCircle(x, y, 26);
          g.fillStyle(0xffffff, 0.95);
          g.fillCircle(x, y, 11);
        }
      } else {
        // Rage, mending and the veil: rings that rush out, draw in, or drift.
        for (let i = 0; i < 3; i++) {
          const p = reduced ? (i + 1) / 3 : (t * (kind === 'rage' ? 1.6 : 0.7) + i / 3) % 1;
          const k = kind === 'mend' ? 1.25 - p * 0.8 : 0.45 + p * 0.8;
          g.lineStyle(kind === 'veil' ? 14 : 6, color, 0.75 * (1 - p));
          g.strokeEllipse(c.x, c.y, base * 2 * k, base * 2 * k * (kind === 'veil' ? 0.6 : 1));
        }
      }
    }
    const spot = this.weakPointAt();
    const weak = flow.weakPoint;
    if (!spot || !weak) return;
    const left = Math.max(0, weak.timeLeft / weak.window);
    const pulse = reduced ? 1 : 1 + Math.sin(t * 10) * 0.12;
    g.fillStyle(0xff4d2e, 0.35);
    g.fillCircle(spot.x, spot.y, 34 * pulse);
    g.fillStyle(0xffe9a8, 0.95);
    g.fillCircle(spot.x, spot.y, 13 * pulse);
    g.lineStyle(5, 0xffd24a, 1);
    g.strokeCircle(spot.x, spot.y, 30 + 34 * left);
    g.lineStyle(3, 0x3a1406, 0.7);
    g.strokeCircle(spot.x, spot.y, 34 + 34 * left);
  }

  private onWeakPointHit(monster: MonsterState): void {
    const actor = this.bossActor(monster);
    const p = this.pendingImpact;
    if (!actor || !p) return;
    this.fx.ring(p.x, p.y, 0xffd24a, 0.15, 1.8, 0.35);
    this.numbers.spawn(p.x, p.y - 90, 'WEAK POINT!', true);
    this.controller.audio.play('weakPoint');
  }

  private onBossTrick(monster: MonsterState, color: number): void {
    const actor = this.bossActor(monster);
    if (!actor) return;
    const c = actor.center();
    this.fx.telegraph(c.x, c.y - 20, color, true);
    this.controller.audio.play('bossTrick');
    if (actor.bends || actor.hasAttackFrames) actor.strikeAs('magic', 0.6);
  }

  /** Beaten: the trick shatters and the boss reels. Otherwise it simply runs out. */
  private onBossTrickEnded(monster: MonsterState, color: number, beaten: boolean): void {
    const actor = this.bossActor(monster);
    if (!actor || !beaten) return;
    const c = actor.center();
    this.fx.ring(c.x, c.y - 30, color, 0.3, 3.6, 0.5);
    this.fx.ring(c.x, c.y - 30, 0xfff2b8, 0.15, 2.4, 0.4);
    this.fx.impact(c.x, c.y - 40, true, color);
    this.shake(320, 0.009);
    actor.hit(true, 1.6);
    this.numbers.spawn(c.x, c.y - 110, 'STAGGERED!', true);
    this.controller.audio.play('stagger');
  }

  private onFury(): void {
    const y = this.guardian.y - this.heroHeight() * 0.5;
    this.fx.ring(this.guardian.x, y, 0xff8a3c, 0.2, 3.6, 0.55);
    this.fx.ring(this.guardian.x, y, 0xffe2a0, 0.1, 2.2, 0.4);
    this.fx.impact(this.guardian.x, y, true, 0xffb347);
    this.numbers.spawn(this.guardian.x, this.guardian.y - this.heroHeight() - 20, 'FURY!', true);
    this.shake(220, 0.006);
    this.controller.audio.play('fury');
  }

  /** Draws the tell each frame from the simulation's state, so it can never drift from the real window. */
  private syncTellFx(): void {
    const tell = this.controller.sim.bossTell;
    const m = this.controller.sim.state.monster;
    const actor = m ? this.bossActor(m) : null;
    const g = (this.tellGfx ??= this.add.graphics().setDepth(DEPTH.monster + 2));
    const glow = (this.tellGlow ??= this.add
      .image(0, 0, FX.soft)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.monster - 1)
      .setVisible(false));
    g.clear();
    if (!tell || !actor || m?.phase !== 'alive' || (tell.windup <= 0 && tell.stagger <= 0)) {
      glow.setVisible(false);
      return;
    }
    const c = actor.center();
    const r = actor.blueprint.radius;
    const base = Math.max(r.x, r.y) * actor.scale * 1.15;
    const t = this.tapClock;
    const reduced = this.controller.settings.reducedEffects;
    if (tell.windup > 0) {
      const left = Math.max(0, Math.min(1, tell.windup / Math.max(0.01, tell.window)));
      // The ring closes in on the boss as time runs out, and its arc empties like the button's.
      const radius = base * (0.95 + 0.55 * left);
      const pulse = reduced ? 0 : Math.sin(t * 18) * 0.15;
      g.lineStyle(10, 0xff5a2c, 0.35 + pulse);
      g.strokeCircle(c.x, c.y, radius);
      g.lineStyle(5, 0xffd27a, 0.95);
      g.beginPath();
      g.arc(c.x, c.y, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left, false);
      g.strokePath();
      glow.setVisible(true).setTint(0xff5a2c).setPosition(c.x, c.y).setScale((base / 60) * (1.2 + 0.2 * (1 - left))).setAlpha(0.35 + 0.25 * (1 - left));
    } else {
      // Staggered: a cool, slowly turning ring of dashes.
      glow.setVisible(true).setTint(0x8fe3ff).setPosition(c.x, c.y).setScale(base / 70).setAlpha(0.22);
      g.lineStyle(4, 0x9fe9ff, 0.85);
      const dashes = 14;
      const spin = reduced ? 0 : t * 1.4;
      for (let i = 0; i < dashes; i++) {
        const a0 = spin + (i / dashes) * Math.PI * 2;
        g.beginPath();
        g.arc(c.x, c.y, base * 0.98, a0, a0 + (Math.PI * 2) / dashes / 2, false);
        g.strokePath();
      }
    }
  }

  /** Barriers orbit the boss in their own shape; the shield and glow are drawn on the battlefield. */
  private syncBossFx(dt: number): void {
    const m = this.controller.sim.state.monster;
    const fight = m?.fight;
    const actor = m ? this.bossActor(m) : null;
    if (!fight || !actor || m?.phase !== 'alive') {
      this.crystalGfx?.clear();
      this.bossGlow?.setVisible(false);
      for (const sprite of this.barrierSprites) sprite.setVisible(false);
      return;
    }
    const c = actor.center();
    const t = this.tapClock;

    const glow = (this.bossGlow ??= this.add.image(0, 0, FX.soft).setTint(0xff5a3c).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.monster - 1));
    glow.setVisible(fight.phase >= 2);
    if (fight.phase >= 2) {
      const pulse = Math.sin(t * 4);
      glow.setPosition(c.x, c.y).setScale(1.7 + 0.15 * pulse).setAlpha(0.42 + 0.18 * pulse);
    }

    const g = (this.crystalGfx ??= this.add.graphics().setDepth(DEPTH.monster + 1));
    g.clear();
    const barrier = fight.barrier;
    if (barrier) this.drawBarrier(g, barrier.kind, barrier.count, c.x, c.y, t);
    else for (const sprite of this.barrierSprites) sprite.setVisible(false);

    if (fight.phase >= 2) {
      this.unstableIn -= dt;
      if (this.unstableIn <= 0) {
        this.unstableIn = 2.2 + Math.random() * 2;
        this.shake(160, 0.003);
      }
    }
  }

  private drawBarrier(g: Phaser.GameObjects.Graphics, kind: BarrierKind, count: number, x0: number, y0: number, t: number): void {
    const color = BARRIER_COLOR[kind];
    const tex = `fx-barrier-${kind}`;
    if (this.textures.exists(tex)) {
      // One painted token per remaining barrier, on the same orbit as the drawn ones, so the count stays readable.
      for (let i = 0; i < Math.max(count, this.barrierSprites.length); i++) {
        const sprite = (this.barrierSprites[i] ??= this.add.image(0, 0, tex).setDepth(DEPTH.monster + 1).setVisible(false));
        if (i >= count) {
          sprite.setVisible(false);
          continue;
        }
        const angle = t * 0.9 + (i * Math.PI * 2) / count;
        const x = x0 + Math.cos(angle) * 105;
        const y = y0 - 70 + Math.sin(angle) * 34;
        const pulse = 1 + 0.06 * Math.sin(t * 3 + i * 1.3);
        if (kind === 'shadow') {
          // The smoke wisps are dark violet: a dark core behind them keeps the token readable on purple realms.
          g.fillStyle(0x07030f, 0.7);
          g.fillCircle(x, y, 24 * pulse);
          g.lineStyle(2, color, 0.7);
          g.strokeCircle(x, y, 26 * pulse);
        }
        sprite
          .setBlendMode(kind === 'shadow' ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL)
          .setTexture(tex)
          .setPosition(x, y)
          .setDisplaySize(64 * pulse, 64 * pulse)
          .setAngle(kind === 'seal' ? t * 40 + i * 30 : Math.sin(t * 1.5 + i) * 8)
          .setVisible(true);
      }
      return;
    }
    for (const sprite of this.barrierSprites) sprite.setVisible(false);
    for (let i = 0; i < count; i++) {
      const angle = t * 0.9 + (i * Math.PI * 2) / count;
      const x = x0 + Math.cos(angle) * 105;
      const y = y0 - 70 + Math.sin(angle) * 34;
      if (kind === 'crystal') {
        const pts = [
          { x, y: y - 16 },
          { x: x + 11, y },
          { x, y: y + 16 },
          { x: x - 11, y },
        ];
        g.fillStyle(color, 0.85);
        g.fillPoints(pts, true);
        g.lineStyle(2, 0xffffff, 0.9);
        g.strokePoints(pts, true);
      } else if (kind === 'seal') {
        const spin = t * 1.6 + i;
        g.lineStyle(3, color, 0.9);
        g.strokeCircle(x, y, 17);
        g.lineStyle(2, 0xffffff, 0.8);
        for (let k = 0; k < 4; k++) {
          const a = spin + (k * Math.PI) / 2;
          g.lineBetween(x + Math.cos(a) * 9, y + Math.sin(a) * 9, x + Math.cos(a) * 17, y + Math.sin(a) * 17);
        }
      } else {
        const wobble = Math.sin(t * 3 + i * 1.7) * 4;
        g.fillStyle(color, 0.45);
        g.fillEllipse(x, y + wobble, 30, 42);
        g.lineStyle(2, color, 0.8);
        g.strokeEllipse(x, y + wobble, 30, 42);
      }
    }
  }

  /** The exclusive aura is a soft ring with drifting motes around the Guardian's chest. */
  private syncGuardianAura(): void {
    const id = this.controller.sim.state.cosmetics.guardianAura;
    const def = id ? getExclusiveCosmetic(id) : undefined;
    if (!def) {
      this.auraGfx?.clear();
      this.auraSprite?.setVisible(false);
      return;
    }
    const t = this.tapClock;
    const cx = this.guardian.x;
    const cy = this.guardian.y - this.heroHeight() * 0.5;
    const r = this.heroHeight() * 0.42;
    const tex = `fx-cos-${def.id}`;
    requestPaintedFx(this, 'cosmetics', def.id);
    if (this.textures.exists(tex)) {
      this.auraGfx?.clear();
      const sprite = (this.auraSprite ??= this.add
        .image(0, 0, tex)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(DEPTH.guardian - 1)
        .setVisible(false));
      const pulse = 0.92 + 0.08 * Math.sin(t * 2);
      sprite
        .setTexture(tex)
        .setPosition(cx, cy)
        .setDisplaySize(r * 2.4 * pulse, r * 1.55 * pulse)
        .setAlpha(0.75 + 0.15 * Math.sin(t * 2))
        .setAngle(t * 12)
        .setVisible(true);
      return;
    }
    this.auraSprite?.setVisible(false);
    const g = (this.auraGfx ??= this.add.graphics().setDepth(DEPTH.guardian - 1));
    g.clear();
    g.lineStyle(3, def.color, 0.55 + 0.2 * Math.sin(t * 2));
    g.strokeEllipse(cx, cy, r * 2, r * 1.2);
    for (let i = 0; i < 6; i++) {
      const a = t * 0.7 + (i * Math.PI * 2) / 6;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r * 0.6;
      g.fillStyle(0xffffff, 0.5 + 0.4 * Math.sin(t * 5 + i));
      g.fillCircle(x, y, 2.5);
    }
  }

  private onBossStarted(monster: MonsterState): void {
    this.controller.audio.setBossMode(true);
    this.controller.audio.play('bossAppear');
    const guardian = !!monster.ascendant;
    const seconds = Math.round(this.controller.sim.state.boss.duration);
    this.ui.banner(
      monster.name,
      monster.raid
        ? `Raid Boss, tier ${monster.raid.tier}. Deal as much damage as you can in ${seconds}s`
        : monster.tower
        ? `${monster.tower.finale ? 'The summit' : 'Boss'} of floor ${monster.tower.floor} — defeat it in ${seconds}s`
        : guardian
          ? `Realm Guardian of Stage ${monster.stage} — defeat it in ${seconds}s`
          : `Boss of Stage ${monster.stage} — defeat it in ${seconds}s`,
      'boss',
    );
    this.shake(guardian ? 900 : 500, guardian ? 0.012 : 0.007);
    if (!this.controller.settings.reducedEffects) {
      this.tweens.add({ targets: this.dimmer, alpha: { from: 0.55, to: 0 }, duration: 900, ease: 'Quad.easeOut' });
    }
  }

  private onBossFailed(reason: 'timeout' | 'retreat'): void {
    if (reason === 'timeout') this.guardian.flinch();
    this.controller.audio.setBossMode(false);
    this.controller.audio.play('bossFail');
    const auto = this.controller.settings.autoBoss;
    const retry = auto ? `Auto-challenge returns after ${BALANCE.stage.autoBossRetryKills} more defeats` : 'Grow stronger, then press Fight Boss';
    this.ui.banner(reason === 'timeout' ? 'The boss escaped' : 'You retreated', retry, 'fail');
  }

  private onStageAdvanced(to: number, realmChanged: boolean): void {
    if (realmChanged) {
      this.realmTimer?.remove(false);
      this.realmTimer = this.time.delayedCall(isRealmGuardianStage(to - 1) ? 1700 : 320, () => this.setRealm(realmForStage(to), true));
    } else {
      this.ui.banner(`Stage ${to}`, realmForStage(to).name, 'stage');
    }
  }

  /** A tint over the battlefield for a big moment. Never opaque, and never twice in quick succession: strong bursts fell bosses back to back. */
  private softFlash(ms: number, red: number, green: number, blue: number): void {
    if (this.controller.settings.reducedEffects || this.time.now < this.nextFlashAt) return;
    this.nextFlashAt = this.time.now + 900;
    const cam = this.cameras.main;
    cam.flashEffect.reset();
    cam.flashEffect.alpha = 0.38;
    cam.flash(ms, red, green, blue);
  }

  private shake(ms: number, intensity: number): void {
    if (!this.controller.settings.screenShake) return;
    const k = this.controller.settings.reducedEffects ? 0.5 : 1;
    this.cameras.main.shake(ms, intensity * k);
  }

  update(time: number, delta: number): void {
    const real = Math.min(0.1, delta / 1000);
    // Hit-stop: for a moment after a big hit the figures and effects all but freeze, which sells the blow.
    // The simulation and tap handling keep running at full speed.
    const slow = this.hitStop > 0 ? this.hitStopScale : 1;
    this.hitStop = Math.max(0, this.hitStop - real);
    this.hitStopCooldown = Math.max(0, this.hitStopCooldown - real);
    const dt = real * slow;
    // Every stage runs on its own so a fault in one effect can never stop the simulation, the next
    // frame, or tap handling. An uncaught error here would end Phaser's frame loop for good.
    this.guarded('simulation', () => this.controller.update(delta / 1000));
    this.guarded('monster', () => this.ensureMonsterActor());
    this.guarded('actors', () => {
      this.battlefield.update(dt);
      this.battlefield.setSeasonWeather(this.controller.sim.seasonEvent?.event.weather ?? null);
      this.guardian.update(dt);
      this.monster?.update(dt, real);
      this.followPerches();
    });
    this.guarded('companions', () => {
      for (const a of this.companionActors.values()) a.update(dt);
      for (const a of this.leaving) a.update(dt);
    });
    this.guarded('numbers', () => {
      this.numbers.update(real);
      this.coins.update(dt);
      this.fx.update(dt);
    });
    this.guarded('abilities', () => {
      this.syncAbilityAuras();
      this.syncBossFx(dt);
      this.syncTellFx();
      this.syncFlowFx();
      this.syncGuardianAura();
      this.abilityFx.update(dt, { x: this.guardian.x, y: this.guardian.y, height: this.heroHeight() * 1.08 });
    });
    this.tapClock += dt;
    this.guarded('taps', () => this.flushBufferedTaps());
    this.guarded('pointers', () => this.pointerWatchdog.update(time));
  }

  /** Slows the battle's figures and effects to `scale` for `seconds` (real time). A stronger freeze wins. */
  private freeze(seconds: number, scale: number): void {
    if (this.controller.settings.reducedEffects) return;
    if (this.hitStop > 0 && this.hitStopScale <= scale && this.hitStop >= seconds) return;
    // Boss kills and other big moments (longer freezes) always land; routine crit freezes wait out the cooldown.
    if (seconds < 0.1 && this.hitStopCooldown > 0) return;
    this.hitStop = seconds;
    this.hitStopScale = scale;
    this.hitStopCooldown = seconds + 0.45;
  }

  private guarded(stage: string, fn: () => void): void {
    try {
      fn();
    } catch (error) {
      this.faults++;
      if (this.faults <= 5 || this.faults % 600 === 0) console.error(`Battle scene stage "${stage}" failed (${this.faults} so far)`, error);
    }
  }

  /** Count of errors absorbed by the frame guards; exposed to the browser tests. */
  get faultCount(): number {
    return this.faults;
  }

  get releasedPointers(): number {
    return this.pointerWatchdog.releases;
  }
}
