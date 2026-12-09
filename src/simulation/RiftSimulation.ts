/**
 * Rift Runs: the roguelike mode. A RiftSimulation is the real game simulation (taps, companions, abilities, parries)
 * running on the Rift's own state and balance, with Rift rules plugged into its hooks: Boons, collapse timers,
 * Rift Bosses with hands-on mechanics, a shop and doors between sections, and a run that ends on the first fail.
 */
import { Decimal } from '../core/bignum';
import { createRng } from '../core/rng';
import { COMPANIONS } from '../content/companions';
import {
  BOONS,
  ESSENCE_UPGRADES,
  GUARDIAN_PERKS,
  RIFT,
  RIFT_BOSS_EVERY,
  RIFT_DOORS,
  RIFT_ENEMIES,
  RIFT_SHOP,
  RIFT_STAGES,
  getBoon,
  riftBossForStage,
  riftConfig,
  type BoonDef,
  type BoonRarity,
  type RiftBossDef,
  type RiftDoorKind,
  type RiftGrade,
  type RiftShopItem,
} from '../content/rift';
import type { StatKey } from '../content/stats';
import { monsterGold, monsterHp } from '../economy/formulas';
import { companionRecruitCost } from '../systems/companions';
import { GameSimulation } from './GameSimulation';
import { createInitialState, type GameState, type MonsterState, type RiftEndReason, type RiftProfile, type RiftRunState } from './state';

/** Live state of a Rift Boss's mechanic, for the overlay. Not saved: a fight never survives a reload. */
export type RiftMech =
  | {
      kind: 'glyph';
      uid: number;
      /** Glyph spots, as shares of the battle area (0..1). */
      glyphs: { x: number; y: number }[];
      next: number;
      /** Seconds left to finish the sequence, or of the break between sequences. */
      timer: number;
      window: number;
      phase: 'show' | 'rest' | 'open' | 'shielded';
      mistakes: number;
    }
  | {
      kind: 'twins';
      uid: number;
      /** 0 = left, 1 = right. */
      real: 0 | 1;
      swapIn: number;
      swapEvery: number;
      /** Seconds the twins spend shuffling before the new real side settles. */
      shuffling: number;
      /** The fake's tell: it flickers for a moment every `flickerEvery` seconds. */
      flickerEvery: number;
      mistakes: number;
    }
  | {
      kind: 'storm';
      uid: number;
      /** Run seconds of the next beat, the beat length and the hit window either side of it. */
      nextBeat: number;
      period: number;
      window: number;
      /** Seconds of stun left after a perfect beat. */
      stun: number;
      beatHit: boolean;
      mistakes: number;
      perfects: number;
    };

/** Damage a Rift Boss takes while its guard is up, and while it is open (exposed, stunned, real twin). */
const GUARD_UP = 0.08;
const GUARD_DOWN = 2;

export class RiftSimulation extends GameSimulation {
  readonly profile: RiftProfile;
  private mech: RiftMech | null = null;
  private tapCount = 0;
  private critCount = 0;
  private hitCount = 0;
  private tapTimes: number[] = [];
  private combo = 0;
  private comboTimer = 0;
  private avalanche = 0;
  private chilled = new Set<number>();
  private burn: { uid: number; perSecond: Decimal; left: number } | null = null;
  /** Set while a tap comes through a boss input (a twin or a glyph), so the guard does not apply to it. */
  private aimed = false;

  constructor(options: { state: GameState; profile: RiftProfile; now?: () => number }) {
    super({ state: options.state, cfg: riftConfig(), bossTells: true, now: options.now, rng: createRng(options.state.rift?.seed ?? 1) });
    if (!options.state.rift) throw new Error('A Rift simulation needs a Rift run');
    this.profile = options.profile;
    this.rules = {
      beforeTick: (dt) => this.beforeTick(dt),
      bonuses: () => this.boonBonuses(),
      tapAllowed: () => !this.has('hands-off'),
      abilitiesAllowed: () => !this.cursed('silence'),
      tapDamage: (damage, crit) => this.boonTap(damage, crit),
      damage: (amount, m, ally) => this.riftDamage(amount, m, ally),
      onSpawn: (m) => this.dressMonster(m),
      bossSeconds: (m) => this.bossTimer(m),
      stageHasBoss: (stage) => !!riftBossForStage(stage) || this.isEliteStage(stage),
      tells: (m) => !m.riftBoss,
      onKill: (m) => this.onRiftKill(m),
      onStageAdvanced: (from, to) => this.onStage(from, to),
      onParry: () => this.onRiftParry(),
      onBossTimeout: (m) => {
        this.failure('boss', m.name);
        return true;
      },
      noRetreat: true,
    };
  }

  /** A fresh run's state: the Rift's own save, carrying the main game's settings and the chosen Guardian. */
  static newRun(main: GameState, guardian: string, now = Date.now()): GameState {
    const state = createInitialState(now);
    state.settings = { ...main.settings, autoBoss: true };
    state.cosmetics = structuredClone(main.cosmetics);
    state.cosmetics.character = guardian;
    const up = main.riftProfile.upgrades;
    const perk = GUARDIAN_PERKS[guardian];
    state.rift = {
      seed: (now ^ 0x5f3759df) >>> 0,
      guardian,
      boons: perk ? { [perk.boon]: 1 } : {},
      cleansed: [],
      banished: [],
      rerolls: RIFT.startRerolls + (up.reroll ?? 0),
      banishes: RIFT.startBanishes + (up.banish ?? 0),
      timer: 0,
      timerMax: 0,
      potion: 0,
      choice: null,
      queue: [],
      door: null,
      sectionStart: 1,
      used: [],
      kills: 0,
      bossesBeaten: 0,
      firstKills: 0,
      grades: {},
      essence: 0,
      over: null,
      startedAt: now,
      seconds: 0,
    };
    return state;
  }

  get run(): RiftRunState {
    return this.state.rift!;
  }

  /** The live boss mechanic, for the overlay. */
  get riftMech(): Readonly<RiftMech> | null {
    const m = this.state.monster;
    return this.mech && m && m.uid === this.mech.uid && m.phase === 'alive' ? this.mech : null;
  }

  /** Starts (or resumes) the run: sets the stage's timer and, on a fresh run, any starting choice. */
  override start(): void {
    const r = this.run;
    if (r.timerMax <= 0) {
      r.timerMax = this.stageSeconds();
      r.timer = r.timerMax;
      if ((this.profile.upgrades['head-start'] ?? 0) > 0 && r.seconds === 0) this.openBoon('start');
    }
    super.start();
  }

  // ---------------------------------------------------------------- Boons

  level(id: string): number {
    return this.run.boons[id] ?? 0;
  }

  private has(id: string): boolean {
    return this.level(id) > 0;
  }

  /** A Cursed Boon whose curse still applies. */
  private cursed(id: string): boolean {
    return this.has(id) && !this.run.cleansed.includes(id);
  }

  private boonBonuses(): Partial<Record<StatKey, number>> {
    const out: Partial<Record<StatKey, number>> = {};
    const add = (k: StatKey, v: number) => (out[k] = (out[k] ?? 0) + v);
    for (const [id, level] of Object.entries(this.run.boons)) {
      const def = getBoon(id);
      if (def?.stat && level > 0) add(def.stat.key, def.stat.values[Math.min(level, def.stat.values.length) - 1]);
    }
    if (this.has('blood-pact')) add('allDamage', 1);
    if (this.has('glass-edge')) add('critDamage', 3);
    if (this.has('always-crit')) add('critChance', 1);
    if (this.has('silence')) add('tapDamage', 2);
    if (this.has('greed')) add('goldGain', 2);
    if (this.has('formation')) add('companionDamage', 0.1 * Object.keys(this.state.companions).length);
    if (this.has('collector')) add('allDamage', 0.02 * Object.values(this.run.boons).reduce((a, b) => a + b, 0));
    if (this.has('soul-harvest')) add('allDamage', 0.002 * this.run.kills);
    return out;
  }

  private boonTap(damage: Decimal, crit: boolean): Decimal {
    let d = damage;
    this.tapCount++;
    if (this.has('tenth-strike') && this.tapCount % 10 === 0) d = d.mul(25);
    if (this.has('double-tap') && this.rng() < 0.15) d = d.mul(2);
    if (this.has('momentum')) {
      const now = this.run.seconds;
      this.tapTimes.push(now);
      while (this.tapTimes.length && this.tapTimes[0] < now - 1) this.tapTimes.shift();
      d = d.mul(1 + Math.min(0.6, 0.03 * this.tapTimes.length));
    }
    if (crit) {
      this.critCount++;
      if (this.has('lucky-seven') && this.critCount % 7 === 0) d = d.mul(7);
      if (this.has('echo-strike')) d = d.mul(1.5);
      if (this.has('mana-spark')) this.state.mana = Math.min(this.maxMana, this.state.mana + 1);
      if (this.has('always-crit')) {
        const m = this.guardianStats.critMultiplier;
        d = d.mul((1 + (m - 1) / 2) / m);
      }
    }
    return d;
  }

  private riftDamage(amount: Decimal, m: MonsterState, ally: boolean): Decimal {
    let mult = 1;
    if (ally && this.has('hands-off')) mult *= 10;
    const frost = [0, 0.15, 0.25, 0.4][this.level('frostbite')] ?? 0;
    if (frost && this.chilled.has(m.uid)) mult *= 1 + frost;
    if (frost) this.chilled.add(m.uid);
    if (this.has('finisher') && m.hp.lt(m.maxHp.mul(0.3))) mult *= 1.5;
    if (this.has('combo')) mult *= 1 + 0.05 * this.combo;
    if (this.has('avalanche')) mult *= 1 + 0.1 * this.avalanche;
    const st = this.level('static');
    if (st) {
      this.hitCount++;
      const every = [8, 6, 4][st - 1];
      if (this.hitCount % every === 0) mult *= st >= 3 ? 4 : 3;
    }
    mult *= this.guardFactor(m, ally);
    let out = amount.mul(mult);
    const burn = [0, 0.05, 0.1, 0.15][this.level('kindling')] ?? 0;
    if (burn && out.gt(0)) this.burn = { uid: m.uid, perSecond: out.mul(burn), left: 4 };
    if (this.has('reaper') && !m.isBoss && m.hp.sub(out).lt(m.maxHp.mul(0.1))) out = m.hp;
    return out;
  }

  /** How much of a hit gets through a Rift Boss's guard. */
  private guardFactor(m: MonsterState, ally: boolean): number {
    const mech = this.mech;
    if (!m.riftBoss || !mech || mech.uid !== m.uid) return 1;
    const open = GUARD_DOWN * (this.has('exposed') ? 1.4 : 1);
    if (this.aimed) return open;
    if (mech.kind === 'glyph') return mech.phase === 'open' ? open : GUARD_UP;
    if (mech.kind === 'storm') return mech.stun > 0 ? open : GUARD_UP * 4;
    // Twins: companions strike both, so half lands; a tap that did not pick a twin glances off.
    return ally ? 0.4 : 0.12;
  }

  // ---------------------------------------------------------------- The run's clock

  private stageSeconds(): number {
    const r = this.run;
    let t = RIFT.stageSeconds;
    t *= 1 + ([0, 0.15, 0.25, 0.4][this.level('extra-breath')] ?? 0);
    t *= 1 + 0.05 * (this.profile.upgrades.patience ?? 0);
    if (this.cursed('glass-edge')) t *= 0.75;
    if (this.cursed('greed')) t *= 0.85;
    if (r.door === 'shrine') t *= 0.9;
    return t;
  }

  private bossTimer(m: MonsterState): number {
    const clock = this.has('boss-clock') ? 1.2 : 1;
    return (m.elite ? RIFT.eliteSeconds : RIFT.bossSeconds) * clock;
  }

  private beforeTick(dt: number): boolean {
    const r = this.run;
    if (r.over || r.choice) return true;
    r.seconds += dt;
    this.comboTimer = Math.max(0, this.comboTimer - dt);
    if (this.comboTimer <= 0) this.combo = 0;
    const m = this.state.monster;
    if (m && m.phase === 'alive') {
      this.tickMech(m, dt);
      if (this.burn && this.burn.uid === m.uid && this.burn.left > 0) {
        this.burn.left -= dt;
        this.applyDamage(this.burn.perSecond.mul(dt), false, true);
      }
      if (this.cursed('blood-pact') && this.state.monster === m && m.hp.gt(0)) m.hp = Decimal.min(m.maxHp, m.hp.add(m.maxHp.mul(0.02 * dt)));
    }
    // The collapse timer runs on ordinary stages; bosses and Elites have their own.
    if (!this.state.boss.active && m) {
      r.timer -= dt;
      if (this.has('rewind') && r.timer <= 5 && !r.used.includes('rewind')) {
        r.used.push('rewind');
        r.timer = 15;
      }
      if (r.timer <= 0) {
        this.failure('timer', 'the collapse');
        return true;
      }
    }
    return false;
  }

  /** Something would end the run: spend a one-use save if there is one, otherwise end it. */
  private failure(kind: 'timer' | 'boss', cause: string): void {
    const r = this.run;
    const s = this.state;
    if (this.has('borrowed-time') && !r.used.includes('borrowed-time')) {
      r.used.push('borrowed-time');
      if (kind === 'timer') r.timer += 30;
      else s.boss.timeLeft += 30;
      this.events.emit('riftNotice', { message: 'Borrowed Time: 30 more seconds.', tone: 'good' });
      return;
    }
    if (this.has('second-wind') && !r.used.includes('second-wind')) {
      r.used.push('second-wind');
      this.restartStage();
      this.events.emit('riftNotice', { message: 'Second Wind: the stage starts over.', tone: 'good' });
      return;
    }
    if (this.has('phoenix') && !r.used.includes('phoenix')) {
      r.used.push('phoenix');
      s.stage = r.sectionStart;
      this.restartStage();
      this.events.emit('riftNotice', { message: 'Phoenix: back to the start of this section, Boons intact.', tone: 'good' });
      return;
    }
    this.endRun(kind, cause);
  }

  private restartStage(): void {
    const s = this.state;
    const r = this.run;
    if (s.monster) this.events.emit('monsterDespawned', { monster: s.monster, reason: 'replaced' });
    s.monster = null;
    s.boss = { active: false, timeLeft: 0, duration: 0 };
    s.killsThisStage = riftBossForStage(s.stage) ? this.cfg.stage.monstersPerStage : 0;
    r.timerMax = this.stageSeconds();
    r.timer = r.timerMax;
    this.mech = null;
  }

  /** Ends the run: works out the Essence and crystals, records the profile, and stops the battle. */
  private endRun(reason: RiftEndReason, cause: string): void {
    const r = this.run;
    const s = this.state;
    if (r.over) return;
    const cleared = Math.max(0, Math.min(RIFT_STAGES, s.stage - 1));
    const crystals = Math.floor(cleared / 10) * RIFT.crystalsPer10Stages + r.firstKills * RIFT.firstBossCrystals;
    r.over = { reason, stage: s.stage, cause, essence: r.essence, crystals, bossesBeaten: r.bossesBeaten };
    if (s.monster) this.events.emit('monsterDespawned', { monster: s.monster, reason: 'replaced' });
    s.monster = null;
    s.boss = { active: false, timeLeft: 0, duration: 0 };
    this.mech = null;
    this.events.emit('riftEnded', { end: r.over });
    this.events.emit('checkpoint', { reason: 'riftEnded' });
  }

  /** Player command: give up this run (Essence is kept, as for a fail on this stage). */
  abandon(): boolean {
    if (this.run.over) return false;
    this.endRun('abandoned', 'abandoned');
    return true;
  }

  // ---------------------------------------------------------------- Monsters

  private isEliteStage(stage: number): boolean {
    return this.run.door === 'elite' && stage === this.run.sectionStart + 4;
  }

  private dressMonster(m: MonsterState): void {
    const r = this.run;
    const boss = m.isBoss ? riftBossForStage(m.stage) : undefined;
    let goldMul = r.door === 'treasure' ? 2 : 1;
    if (boss) {
      m.riftBoss = boss.id;
      m.defId = boss.art;
      m.name = boss.name;
      m.tint = boss.tint;
      m.ascendant = boss.tier >= 2;
      if (this.has('bounty-hunter')) goldMul *= 5;
      if (!(boss.id in this.profile.bosses)) this.profile.bosses[boss.id] = '';
      this.mech = this.newMech(boss, m.uid);
    } else if (m.isBoss) {
      const e = RIFT_ENEMIES[Math.floor(this.rng() * RIFT_ENEMIES.length) % RIFT_ENEMIES.length];
      m.elite = true;
      m.defId = e.art;
      m.name = `Elite ${e.name}`;
      m.tint = 0xffd27a;
      m.maxHp = monsterHp(m.stage, this.cfg).mul(RIFT.eliteHpMultiplier).ceil();
      m.hp = m.maxHp;
      if (this.has('bounty-hunter')) goldMul *= 5;
    } else {
      const e = RIFT_ENEMIES[Math.floor(this.rng() * RIFT_ENEMIES.length) % RIFT_ENEMIES.length];
      m.defId = e.art;
      m.name = e.name;
      m.tint = e.tint;
    }
    if (goldMul !== 1) m.goldReward = m.goldReward.mul(goldMul).ceil();
    // The late ramp: health climbs faster than gold from stage 30 on.
    const late = Math.max(0, m.stage - RIFT.lateFrom);
    if (late > 0) {
      const ramp = Decimal.pow(RIFT.lateRamp, late);
      m.maxHp = m.maxHp.mul(ramp).ceil();
      m.hp = m.maxHp;
    }
  }

  private onRiftKill(m: MonsterState): void {
    const r = this.run;
    r.kills++;
    if (this.comboTimer > 0 || this.combo === 0) this.combo = Math.min(20, this.combo + 1);
    this.comboTimer = 2;
    if (this.has('hourglass') && !this.state.boss.active) r.timer += 0.5;
    this.avalanche++;
    if (this.has('soul-harvest')) this.invalidate();
    if (m.riftBoss) {
      const grade = this.gradeFor();
      r.grades[m.riftBoss] = grade;
      r.bossesBeaten++;
      r.essence += RIFT.essencePerBoss + (grade === 'S' ? RIFT.essenceForS : 0);
      const best = this.profile.bosses[m.riftBoss];
      if (!best) r.firstKills++;
      if (!best || 'SABC'.indexOf(grade) < 'SABC'.indexOf(best)) this.profile.bosses[m.riftBoss] = grade;
      this.mech = null;
      this.events.emit('riftBossBeaten', { name: m.name, grade });
      if (m.stage < RIFT_STAGES) r.queue.push('boon-boss', 'shop', 'doors');
    } else if (m.elite) {
      r.queue.push('boon-elite');
    }
  }

  private gradeFor(): RiftGrade {
    const s = this.state;
    const left = s.boss.duration > 0 ? s.boss.timeLeft / s.boss.duration : 0;
    const mistakes = this.mech?.mistakes ?? 0;
    if (left >= 0.45 && mistakes <= 1) return 'S';
    if (left >= 0.25 && mistakes <= 3) return 'A';
    if (left >= 0.1) return 'B';
    return 'C';
  }

  private onStage(from: number, to: number): void {
    const r = this.run;
    const s = this.state;
    r.essence += RIFT.essencePerStage;
    if (to > RIFT_STAGES) {
      this.endRun('won', 'victory');
      return;
    }
    this.avalanche = 0;
    this.chilled.clear();
    this.burn = null;
    r.used = r.used.filter((u) => u !== 'rewind');
    if (this.has('interest')) s.gold = s.gold.add(s.gold.mul(0.05).floor());
    if (from % RIFT_BOSS_EVERY === 0) {
      r.door = null;
      r.sectionStart = to;
    }
    r.timerMax = this.stageSeconds();
    r.timer = r.timerMax + r.potion;
    r.potion = 0;
    // A Rift Boss stage is the boss alone.
    if (riftBossForStage(to)) s.killsThisStage = this.cfg.stage.monstersPerStage;
    if (from % RIFT.pickEvery === 0 && from % RIFT_BOSS_EVERY !== 0) r.queue.unshift('boon-stage');
    this.openNext();
  }

  private onRiftParry(): void {
    if (this.has('counter-mana')) this.state.mana = Math.min(this.maxMana, this.state.mana + 15);
    if (this.has('stunning-parry') && this.tell) this.tell.stagger *= 2;
  }

  // ---------------------------------------------------------------- Choices

  private openNext(): void {
    const r = this.run;
    if (r.choice || r.over) return;
    const next = r.queue.shift();
    if (!next) return;
    if (next === 'boon-stage') this.openBoon('stage');
    else if (next === 'boon-boss') this.openBoon('boss');
    else if (next === 'boon-elite') this.openBoon('elite');
    else if (next === 'shop') this.openShop();
    else if (next === 'doors') this.openDoors();
    this.events.emit('riftChoice', {});
  }

  private openBoon(source: 'stage' | 'boss' | 'elite' | 'shrine' | 'start' | 'shop'): void {
    const count = RIFT.choices + (this.has('fourth-option') ? 1 : 0);
    this.run.choice = { kind: 'boon', options: this.rollBoons(count, source), source };
    this.events.emit('riftChoice', {});
  }

  /** Boons that can still be offered: not banished, not maxed. */
  private boonPool(): BoonDef[] {
    const r = this.run;
    return BOONS.filter((b) => !r.banished.includes(b.id) && this.level(b.id) < b.maxLevel);
  }

  private rollRarity(source: string): BoonRarity {
    const s = this.state;
    const fortune = 0.06 * (this.profile.upgrades.fortune ?? 0);
    const legendary = RIFT.legendaryChance + RIFT.legendaryPerStage * s.stage + (source === 'boss' ? 0.08 : 0);
    if (source === 'elite') return 'legendary';
    const roll = this.rng();
    if (roll < legendary) return 'legendary';
    if (roll < legendary + 0.07) return 'cursed';
    if (source === 'boss' || source === 'shrine' || roll < legendary + 0.07 + RIFT.rareChance + fortune) return 'rare';
    return 'common';
  }

  private rollBoons(count: number, source: string, exclude: string[] = []): string[] {
    const pool = this.boonPool().filter((b) => !exclude.includes(b.id));
    const picked: string[] = [];
    for (let i = 0; i < count && pool.length; i++) {
      const rarity = this.rollRarity(source);
      let options = pool.filter((b) => b.rarity === rarity && !picked.includes(b.id));
      // A Boon you hold that can evolve is a likely offer.
      if (options.length === 0) options = pool.filter((b) => !picked.includes(b.id) && (b.rarity === 'rare' || b.rarity === 'common'));
      if (options.length === 0) options = pool.filter((b) => !picked.includes(b.id));
      if (options.length === 0) break;
      picked.push(options[Math.floor(this.rng() * options.length) % options.length].id);
    }
    return picked;
  }

  /** Player command: take one of the offered Boons. */
  chooseBoon(id: string): boolean {
    const r = this.run;
    const c = r.choice;
    if (!c || c.kind !== 'boon' || !c.options.includes(id)) return false;
    this.gainBoon(id);
    r.choice = null;
    this.openNext();
    this.events.emit('riftChoice', {});
    this.events.emit('checkpoint', { reason: 'riftBoon' });
    return true;
  }

  private gainBoon(id: string): void {
    const def = getBoon(id);
    if (!def) return;
    const r = this.run;
    const times = this.has('mirror-soul') && id !== 'mirror-soul' ? 2 : 1;
    r.boons[id] = Math.min(def.maxLevel, this.level(id) + times);
    if (!this.profile.boonsSeen.includes(id)) this.profile.boonsSeen.push(id);
    if (id === 'second-look') r.rerolls += times;
    if (id === 'free-recruit') {
      const next = COMPANIONS.find((c) => !this.state.companions[c.id]);
      if (next) {
        this.state.gold = this.state.gold.add(companionRecruitCost(next, this.cfg));
        this.recruitCompanion(next.id);
      }
    }
    this.invalidate();
  }

  /** Player command: spend a reroll on the open Boon choice. */
  reroll(): boolean {
    const r = this.run;
    const c = r.choice;
    if (!c || c.kind !== 'boon' || r.rerolls <= 0) return false;
    r.rerolls--;
    c.options = this.rollBoons(c.options.length, c.source, c.options);
    this.events.emit('riftChoice', {});
    return true;
  }

  /** Player command: remove an offered Boon from this run's pool and replace it. */
  banish(id: string): boolean {
    const r = this.run;
    const c = r.choice;
    if (!c || c.kind !== 'boon' || r.banishes <= 0 || !c.options.includes(id)) return false;
    r.banishes--;
    r.banished.push(id);
    const [replacement] = this.rollBoons(1, c.source, c.options);
    c.options = c.options.map((o) => (o === id ? replacement : o)).filter((o): o is string => !!o);
    this.events.emit('riftChoice', {});
    return true;
  }

  /** Price of a shop item at the current stage. */
  shopPrice(item: RiftShopItem): Decimal {
    return monsterGold(this.state.stage, 1, this.cfg).mul(RIFT.shopKills[item]).ceil();
  }

  private openShop(): void {
    const items: RiftShopItem[] = ['reroll', 'potion', 'boon', 'banish'];
    if (Object.keys(this.run.boons).some((id) => getBoon(id)?.rarity === 'cursed' && !this.run.cleansed.includes(id))) items.push('cleanse');
    this.run.choice = { kind: 'shop', offers: items.map((item) => ({ item, price: this.shopPrice(item).toString(), sold: false })) };
  }

  /** Player command: buy a shop item with run gold. */
  buy(index: number): boolean {
    const r = this.run;
    const c = r.choice;
    if (!c || c.kind !== 'shop') return false;
    const offer = c.offers[index];
    if (!offer || offer.sold) return false;
    const price = new Decimal(offer.price);
    if (this.state.gold.lt(price)) return false;
    this.state.gold = this.state.gold.sub(price);
    offer.sold = true;
    const item = offer.item as RiftShopItem;
    if (item === 'reroll') r.rerolls++;
    else if (item === 'banish') r.banishes++;
    else if (item === 'potion') r.potion += RIFT.potionSeconds;
    else if (item === 'cleanse') {
      const id = Object.keys(r.boons).find((b) => getBoon(b)?.rarity === 'cursed' && !r.cleansed.includes(b));
      if (id) r.cleansed.push(id);
      this.invalidate();
    } else if (item === 'boon') {
      const rare = this.boonPool().filter((b) => b.rarity === 'rare');
      const pick = rare[Math.floor(this.rng() * rare.length) % Math.max(1, rare.length)];
      if (pick) {
        this.gainBoon(pick.id);
        this.events.emit('riftNotice', { message: `Sealed Boon: ${pick.name}.`, tone: 'good' });
      }
    }
    this.events.emit('riftChoice', {});
    this.events.emit('checkpoint', { reason: 'riftShop' });
    return true;
  }

  /** Player command: leave the shop. */
  leaveShop(): boolean {
    const r = this.run;
    if (r.choice?.kind !== 'shop') return false;
    r.choice = null;
    this.openNext();
    this.events.emit('riftChoice', {});
    return true;
  }

  private openDoors(): void {
    const kinds = Object.keys(RIFT_DOORS) as RiftDoorKind[];
    this.run.choice = { kind: 'doors', doors: kinds };
  }

  /** Player command: pick the route for the next nine stages. */
  chooseDoor(kind: string): boolean {
    const r = this.run;
    if (r.choice?.kind !== 'doors' || !r.choice.doors.includes(kind)) return false;
    r.door = kind;
    r.choice = null;
    if (kind === 'treasure') r.rerolls++;
    r.timerMax = this.stageSeconds();
    r.timer = Math.min(r.timer, r.timerMax + r.potion);
    if (kind === 'shrine') this.openBoon('shrine');
    else this.openNext();
    this.events.emit('riftChoice', {});
    this.events.emit('checkpoint', { reason: 'riftDoor' });
    return true;
  }

  // ---------------------------------------------------------------- Rift Boss mechanics

  private newMech(boss: RiftBossDef, uid: number): RiftMech {
    const t = boss.tier;
    const wide = this.has('steady-hand') ? 1.5 : 1;
    if (boss.mechanic === 'glyph') {
      const window = Math.max(2.6, 6.5 - 0.9 * (t - 1)) * wide;
      return { kind: 'glyph', uid, glyphs: this.placeGlyphs(3 + t), next: 0, timer: 1.4, window, phase: 'rest', mistakes: 0 };
    }
    if (boss.mechanic === 'twins') {
      const every = Math.max(3, 7 - 1.4 * (t - 1));
      return { kind: 'twins', uid, real: this.rng() < 0.5 ? 0 : 1, swapIn: every, swapEvery: every, shuffling: 0, flickerEvery: Math.max(0.9, 1.4 + 0.3 * (t - 1)) / (this.has('true-sight') ? 2 : 1), mistakes: 0 };
    }
    const period = Math.max(0.75, 1.3 - 0.18 * (t - 1));
    return { kind: 'storm', uid, nextBeat: this.run.seconds + 1.5, period, window: Math.max(0.12, 0.24 - 0.035 * (t - 1)) * wide, stun: 0, beatHit: false, mistakes: 0, perfects: 0 };
  }

  private placeGlyphs(n: number): { x: number; y: number }[] {
    const out: { x: number; y: number }[] = [];
    for (let i = 0; i < n; i++) {
      for (let tries = 0; tries < 30; tries++) {
        const p = { x: 0.18 + this.rng() * 0.64, y: 0.18 + this.rng() * 0.52 };
        if (out.every((q) => Math.hypot(q.x - p.x, q.y - p.y) > 0.17)) {
          out.push(p);
          break;
        }
      }
    }
    return out;
  }

  private tickMech(m: MonsterState, dt: number): void {
    const mech = this.mech;
    if (!mech || mech.uid !== m.uid) return;
    if (mech.kind === 'glyph') {
      mech.timer -= dt;
      if (mech.timer > 0) return;
      if (mech.phase === 'show') {
        // Too slow: the glyphs fade and come back elsewhere.
        mech.phase = 'rest';
        mech.timer = 1;
      } else {
        mech.phase = 'show';
        mech.glyphs = this.placeGlyphs(mech.glyphs.length);
        mech.next = 0;
        mech.timer = mech.window;
      }
    } else if (mech.kind === 'twins') {
      if (mech.shuffling > 0) {
        mech.shuffling = Math.max(0, mech.shuffling - dt);
        if (mech.shuffling === 0) mech.real = this.rng() < 0.5 ? 0 : 1;
        return;
      }
      mech.swapIn -= dt;
      if (mech.swapIn <= 0) {
        mech.shuffling = 0.9;
        mech.swapIn = mech.swapEvery;
      }
    } else {
      mech.stun = Math.max(0, mech.stun - dt);
      const now = this.run.seconds;
      if (now > mech.nextBeat + mech.window) {
        if (!mech.beatHit) this.heal(m, 0.01);
        mech.nextBeat += mech.period;
        mech.beatHit = false;
      }
    }
  }

  private heal(m: MonsterState, share: number): void {
    m.hp = Decimal.min(m.maxHp, m.hp.add(m.maxHp.mul(share)));
  }

  /** Player command (Glyph Warden): tap glyph `index`. True when it was the next one. */
  riftGlyph(index: number): boolean {
    const m = this.state.monster;
    const mech = this.mech;
    if (!m || !mech || mech.kind !== 'glyph' || mech.uid !== m.uid || mech.phase !== 'show') return false;
    if (index !== mech.next) {
      mech.mistakes++;
      mech.phase = 'shielded';
      mech.timer = 2;
      this.events.emit('riftMech', { result: 'miss' });
      return false;
    }
    mech.next++;
    const burst = m.maxHp.mul(0.006 * (this.has('glyph-breaker') ? 10 : 1));
    this.aimed = true;
    this.applyDamage(burst, false, false);
    this.aimed = false;
    if (mech.next >= mech.glyphs.length) {
      mech.phase = 'open';
      mech.timer = 5;
      this.events.emit('riftMech', { result: 'open' });
    } else this.events.emit('riftMech', { result: 'hit' });
    return true;
  }

  /** Player command (Mirror Twins): tap the twin on `side` (0 left, 1 right). */
  riftTwin(side: number): boolean {
    const m = this.state.monster;
    const mech = this.mech;
    if (!m || !mech || mech.kind !== 'twins' || mech.uid !== m.uid || mech.shuffling > 0) return false;
    if (side !== mech.real) {
      mech.mistakes++;
      if (!this.has('true-sight')) this.heal(m, 0.03);
      this.events.emit('riftMech', { result: 'miss' });
      return false;
    }
    this.aimed = true;
    const hit = this.tap();
    this.aimed = false;
    if (hit) this.events.emit('riftMech', { result: 'hit' });
    return !!hit;
  }

  /** Player command (Storm Herald): tap on the beat. */
  riftBeat(): boolean {
    const m = this.state.monster;
    const mech = this.mech;
    if (!m || !mech || mech.kind !== 'storm' || mech.uid !== m.uid) return false;
    const now = this.run.seconds;
    const prev = mech.nextBeat - mech.period;
    const off = Math.min(Math.abs(now - mech.nextBeat), Math.abs(now - prev));
    if (off <= mech.window && !mech.beatHit) {
      mech.beatHit = true;
      mech.perfects++;
      mech.stun = 1.6;
      this.events.emit('riftMech', { result: 'open' });
      return true;
    }
    mech.mistakes++;
    this.heal(m, 0.02);
    this.events.emit('riftMech', { result: 'miss' });
    return false;
  }

  /** Seconds until the Storm Herald's next beat lands, for the shrinking ring. */
  get beatIn(): number {
    const mech = this.mech;
    return mech && mech.kind === 'storm' ? Math.max(0, mech.nextBeat - this.run.seconds) : 0;
  }

}

export { ESSENCE_UPGRADES, RIFT_SHOP, RIFT_DOORS };
