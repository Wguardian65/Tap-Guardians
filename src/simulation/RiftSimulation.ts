/**
 * Rift Runs: the roguelike mode. A RiftSimulation is the real game simulation (taps, companions, abilities, parries)
 * running on the Rift's own state and balance, with Rift rules plugged into its hooks: Boons and fusions, collapse
 * timers, Rift Bosses with hands-on mechanics (src/simulation/rift/mechanics.ts), a shop, doors and events between
 * sections, the Deep Rift past stage 100, and a run that ends on the first fail. Practice fights reuse it too.
 */
import { Decimal } from '../core/bignum';
import { createRng } from '../core/rng';
import { COMPANIONS } from '../content/companions';
import {
  BOONS,
  ESSENCE_UPGRADES,
  GUARDIAN_PERKS,
  GUARDIAN_SECOND_PERKS,
  RIFT,
  RIFT_BOSS_EVERY,
  RIFT_DOORS,
  RIFT_ENEMIES,
  RIFT_EVENTS,
  RIFT_JACKPOT,
  RIFT_SHOP,
  RIFT_STAGES,
  fusionsFor,
  getBoon,
  getRiftBoss,
  masteryLevel,
  riftBossForStage,
  riftBossKeyTier,
  riftConfig,
  dailyRift,
  heatOf,
  isoWeek,
  HEAT_REWARD,
  MUTATOR_ESSENCE,
  DAILY_ESSENCE,
  type BoonDef,
  type BoonRarity,
  type RiftDoorKind,
  type RiftGrade,
  type RiftShopItem,
} from '../content/rift';
import type { StatKey } from '../content/stats';
import { monsterGold, monsterHp } from '../economy/formulas';
import { companionRecruitCost } from '../systems/companions';
import { GameSimulation } from './GameSimulation';
import { blocksTaps, createMech, guardOf, inputMech, mistakesOf, tickMech, type MechCtx, type RiftInput, type RiftMech } from './rift/mechanics';
import { createInitialState, type GameState, type MonsterState, type RiftBoonSource, type RiftEndReason, type RiftProfile, type RiftQueued, type RiftRunMode, type RiftRunState } from './state';

/** How a new run is set up: Heat, the weekly mutator, the Daily Rift or a challenge. */
export interface RiftRunOptions {
  mode?: RiftRunMode;
  heat?: Record<string, number>;
  mutator?: string;
  challenge?: string;
}

export type { RiftMech, RiftInput } from './rift/mechanics';

const SHOCK_BOONS = ['static', 'overload', 'storm-lord'];

export class RiftSimulation extends GameSimulation {
  readonly profile: RiftProfile;
  private readonly baseCfg = riftConfig();
  private mech: RiftMech | null = null;
  private tapCount = 0;
  private critCount = 0;
  private hitCount = 0;
  private lordCount = 0;
  private allyCount = 0;
  private tapTimes: number[] = [];
  private allyTimes: number[] = [];
  private combo = 0;
  private comboTimer = 0;
  private avalanche = 0;
  private cuts = 0;
  private chrono = 0;
  private surge = 0;
  private surgeCd = 0;
  private markIn = 0;
  private perfectFor = 0;
  private frozenFor = 0;
  private abilityWasActive = false;
  private abilityEndedAt = -99;
  private chilled = new Set<number>();
  private shockedAt = new Map<number, number>();
  private meltdowns = new Set<number>();
  private burn: { uid: number; perSecond: Decimal; left: number; stacks: number } | null = null;
  /** Set while damage comes through a boss input (a twin, a glyph, a burst), so the guard does not apply to it. */
  private aimed = false;
  /** True while carried overkill or burn damage lands: it was multiplied when dealt and is not multiplied again. */
  private carrying = false;

  constructor(options: { state: GameState; profile: RiftProfile; now?: () => number }) {
    super({ state: options.state, cfg: riftConfig(), bossTells: true, now: options.now, rng: createRng(options.state.rift?.seed ?? 1) });
    if (!options.state.rift) throw new Error('A Rift simulation needs a Rift run');
    this.profile = options.profile;
    this.seasonalEvents = false;
    this.bestiaryEnabled = false;
    this.corruptionEnabled = false;
    this.rules = {
      beforeTick: (dt) => this.beforeTick(dt),
      bonuses: () => this.boonBonuses(),
      tapAllowed: () => !this.has('hands-off') && !this.chal('pacifist') && !blocksTaps(this.mech),
      abilitiesAllowed: () => !this.cursed('silence') && !this.run.practice,
      tapDamage: (damage, crit, m) => this.boonTap(damage, crit, m),
      critChance: (c) => this.critChanceFor(c),
      damage: (amount, m, ally) => this.riftDamage(amount, m, ally),
      onOverkill: (amount) => this.onOverkill(amount),
      onSpawn: (m) => this.dressMonster(m),
      bossSeconds: (m) => this.bossTimer(m),
      stageHasBoss: (stage) => !!riftBossForStage(stage) || this.isEliteStage(stage),
      // Rift Bosses use their own mechanics; only the Frost Colossus (and Elites) also wind up a parryable slam.
      tells: (m) => !m.riftBoss || this.activeKind() === 'frost',
      onKill: (m) => this.onRiftKill(m),
      onStageAdvanced: (from, to) => this.onStage(from, to),
      onParry: (early) => this.onRiftParry(early),
      onBossTimeout: (m) => {
        this.failure('boss', m.name);
        return true;
      },
      costMultiplier: (kind) => this.costMultiplier(kind),
      recruitAllowed: () => !this.cursed('two-for-one') && !this.has('lone-guardian') && !this.chal('lone-wolf'),
      abilityCost: () => this.abilityCost(),
      onAbilityUsed: (id) => this.onAbilityUsed(id),
      overflowMana: (amount) => {
        if (this.has('mana-engine')) this.count('bank', Math.floor(amount * 100));
      },
      noRetreat: true,
    };
    this.events.on('guardianUpgraded', ({ levels }) => this.count('levels', levels));
    this.events.on('companionChanged', ({ level }) => {
      if (level > 1 && this.has('investor')) this.count('investor', 1);
    });
    this.applyCfg();
  }

  /** A fresh run's state: the Rift's own save, carrying the main game's settings and the chosen Guardian. */
  static newRun(main: GameState, guardian: string, now = Date.now(), opts: RiftRunOptions = {}): GameState {
    const daily = opts.mode === 'daily' ? dailyRift(now) : null;
    if (daily) guardian = daily.guardian;
    const state = createInitialState(now);
    state.settings = { ...main.settings, autoBoss: true };
    state.cosmetics = structuredClone(main.cosmetics);
    state.cosmetics.character = guardian;
    const profile = main.riftProfile;
    // The Daily Rift is the same for everyone: no Essence upgrades or mastery.
    const up = daily ? {} : profile.upgrades;
    const mastery = daily ? 1 : masteryLevel(profile.mastery[guardian] ?? 0);
    const ascetic = opts.challenge === 'ascetic';
    const boons: Record<string, number> = {};
    const perk = GUARDIAN_PERKS[guardian];
    if (perk) boons[perk.boon] = 1;
    const second = GUARDIAN_SECOND_PERKS[guardian];
    if (second && mastery >= 2) boons[second.boon] = (boons[second.boon] ?? 0) + 1;
    state.rift = {
      seed: daily ? daily.seed : (now ^ 0x5f3759df) >>> 0,
      guardian,
      boons,
      cleansed: [],
      banished: [],
      rerolls: ascetic ? 0 : RIFT.startRerolls + ((up as Record<string, number>).reroll ?? 0) + (mastery >= 3 ? 1 : 0),
      banishes: ascetic ? 0 : RIFT.startBanishes + ((up as Record<string, number>).banish ?? 0),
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
      fusions: [],
      counters: mastery >= 4 ? { mastery: 1 } : {},
      carry: '0',
      jackpot: false,
      deep: false,
      built: false,
      route: [],
      splits: [0],
      mode: opts.mode ?? 'normal',
      heat: opts.mode === 'normal' || !opts.mode ? { ...(opts.heat ?? {}) } : {},
      challenge: opts.mode === 'challenge' ? opts.challenge : undefined,
      mutator: (opts.mode ?? 'normal') === 'normal' ? opts.mutator : undefined,
      day: daily?.day,
    };
    return state;
  }

  /** A Practice fight against `bossId` (one the player has reached): no fail, no rewards, nothing recorded. */
  static newPractice(main: GameState, guardian: string, bossId: string, now = Date.now()): GameState | null {
    const boss = getRiftBoss(bossId);
    if (!boss) return null;
    const state = RiftSimulation.newRun(main, guardian, now);
    const r = state.rift!;
    r.practice = boss.id;
    r.boons = {};
    r.deep = boss.stage > RIFT_STAGES;
    state.stage = boss.stage;
    state.highestStage = boss.stage;
    state.killsThisStage = riftConfig().stage.monstersPerStage;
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

  /** Run seconds, for overlays that animate with the fight. */
  get runSeconds(): number {
    return this.run.seconds;
  }

  /** Current combo (kills in quick succession), for the HUD. */
  get comboCount(): number {
    return this.combo;
  }

  /** Starts (or resumes) the run: sets the stage's timer and, on a fresh run, any starting choice. */
  override start(): void {
    const r = this.run;
    if (r.timerMax <= 0) {
      r.timerMax = this.stageSeconds();
      r.timer = r.timerMax;
      if ((this.profile.upgrades['head-start'] ?? 0) > 0 && r.seconds === 0 && !r.practice && r.mode !== 'daily') this.openBoon('start');
    }
    super.start();
  }

  // ---------------------------------------------------------------- Boons

  level(id: string): number {
    return this.run.boons[id] ?? 0;
  }

  private has(id: string): boolean {
    return this.level(id) > 0 || this.run.fusions.includes(id);
  }

  /** A Cursed Boon whose curse still applies. */
  private cursed(id: string): boolean {
    return this.level(id) > 0 && !this.run.cleansed.includes(id);
  }

  /** Level of a Heat modifier in this run. */
  private heatLv(id: string): number {
    return Math.max(0, Math.floor(this.run.heat?.[id] ?? 0));
  }

  private mut(id: string): boolean {
    return this.run.mutator === id;
  }

  private chal(id: string): boolean {
    return this.run.challenge === id;
  }

  /** Heat of this run. */
  get heat(): number {
    return heatOf(this.run.heat);
  }

  /**
   * Randomness for what the run offers (Boons, doors, events, Jackpots), drawn from the run's seed and a draw count,
   * so the Daily Rift offers everyone the same things in the same order.
   */
  private pickRand(): number {
    const n = this.counter('draws') + 1;
    this.run.counters.draws = n;
    let x = (this.run.seed ^ Math.imul(n, 0x9e3779b9)) >>> 0;
    x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0;
    x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
  }

  private counter(key: string): number {
    return this.run.counters[key] ?? 0;
  }

  private count(key: string, by: number): void {
    this.run.counters[key] = Math.max(0, this.counter(key) + by);
  }

  /** Config the Boons change: parry windows, missed-parry heals, spawn speed. */
  private applyCfg(): void {
    const b = this.baseCfg.bossTells;
    const t = this.cfg.bossTells;
    const guard = [1, 1.4, 1.7, 2][this.level('steady-guard')] ?? 1;
    const blind = this.cursed('blindfold') ? 0.6 : 1;
    t.windowSeconds = b.windowSeconds * guard * blind;
    t.guardianWindowSeconds = b.guardianWindowSeconds * guard * blind;
    t.missHealShare = this.has('iron-will') ? 0 : b.missHealShare * (this.heatLv('no-parry') ? 2 : 1);
    this.cfg.stage.monstersPerStage = this.baseCfg.stage.monstersPerStage * (this.mut('swarm') ? 2 : 1);
    this.cfg.stage.spawnSeconds = this.baseCfg.stage.spawnSeconds * (this.has('haste') ? 0.7 : 1);
    this.cfg.stage.deathSeconds = this.baseCfg.stage.deathSeconds * (this.has('haste') ? 0.7 : 1);
  }

  private boonBonuses(): Partial<Record<StatKey, number>> {
    const out: Partial<Record<StatKey, number>> = {};
    const add = (k: StatKey, v: number) => (out[k] = (out[k] ?? 0) + v);
    const r = this.run;
    for (const [id, level] of Object.entries(r.boons)) {
      const def = getBoon(id);
      if (def?.stat && level > 0) add(def.stat.key, def.stat.values[Math.min(level, def.stat.values.length) - 1]);
    }
    const companions = Object.values(this.state.companions);
    const levels = companions.reduce((a, b) => a + b, 0);
    if (this.has('blood-pact')) add('allDamage', 1);
    if (this.has('glass-edge')) add('critDamage', 3);
    if (this.has('always-crit')) add('critChance', 1);
    if (this.has('silence')) add('tapDamage', 2);
    if (this.has('greed')) add('goldGain', 2);
    if (this.has('hollow-crown')) add('goldGain', 3);
    if (this.has('formation')) add('companionDamage', 0.1 * companions.length);
    if (this.has('collector')) add('allDamage', 0.02 * Object.values(r.boons).reduce((a, b) => a + b, 0));
    if (this.has('soul-harvest')) add('allDamage', 0.002 * r.kills);
    if (this.has('guardians-fury')) add('tapDamage', Math.min(1, 0.01 * this.counter('levels')));
    if (this.has('commander')) add('tapDamage', Math.min(2, 0.002 * levels));
    if (this.has('veteran') && levels > 0) add('companionDamage', (2 * Math.max(...companions)) / levels);
    if (this.has('investor')) add('allDamage', Math.min(0.5, 0.01 * this.counter('investor')));
    if (this.has('clean-sweep')) add('allDamage', 0.1 * Math.min(10, this.counter('sweep')));
    if (this.has('hot-streak')) add('allDamage', 0.04 * this.counter('hot'));
    if (this.has('overtime')) add('allDamage', 0.01 * this.counter('overtime'));
    if (this.has('undying')) add('allDamage', 0.5 * this.counter('undying'));
    return out;
  }

  private critChanceFor(chance: number): number {
    if (this.has('thousand-cuts')) return 0;
    if (this.surge > 0) {
      this.surge--;
      return 1;
    }
    const m = this.state.monster;
    if (this.has('hunters-mark') && m?.isBoss && this.markIn <= 0) return 1;
    return chance;
  }

  private boonTap(damage: Decimal, crit: boolean, m: MonsterState): Decimal {
    let d = damage;
    this.tapCount++;
    const now = this.run.seconds;
    this.tapTimes.push(now);
    while (this.tapTimes.length && this.tapTimes[0] < now - 1) this.tapTimes.shift();
    if (this.has('tenth-strike') && this.tapCount % 10 === 0) d = d.mul(25);
    if (this.has('double-tap') && this.rng() < 0.15) d = d.mul(2);
    if (this.has('momentum')) d = d.mul(1 + Math.min(0.6, 0.03 * this.tapTimes.length));
    if (this.has('thousand-cuts')) d = d.mul(1 + 0.001 * ++this.cuts);
    if (this.has('chrono-blade')) d = d.mul(1 + 0.01 * this.chrono);
    if (this.has('lone-guardian')) d = d.mul(8);
    if (this.chal('lone-wolf')) d = d.mul(6);
    if (this.mut('tap-time') && !this.state.boss.active) this.run.timer += 0.03;
    if (this.has('spellblade') && Object.values(this.state.abilities).some((a) => a.active > 0)) d = d.mul(1.5);
    if (this.has('golden-fist')) d = d.add(this.state.gold.mul(0.001).floor());
    if (this.has('mana-tap') && this.tapCount % 20 === 0) this.state.mana = Math.min(this.maxMana, this.state.mana + 2);
    if (this.has('shockwave') && this.tapCount % 25 === 0) d = d.add(this.companionsDps().mul(5));
    if (crit) {
      this.critCount++;
      if (this.has('lucky-seven') && this.critCount % 7 === 0) d = d.mul(7);
      if (this.has('thunderclap')) d = d.mul(2);
      else if (this.has('echo-strike')) d = d.mul(1.5);
      if (this.has('mana-spark')) this.state.mana = Math.min(this.maxMana, this.state.mana + 1);
      if (this.has('always-crit')) {
        const k = this.guardianStats.critMultiplier;
        d = d.mul((1 + (k - 1) / 2) / k);
      }
      if (this.has('overflow')) {
        const raw = this.cfg.guardian.baseCritChance + this.derive().mods.critChanceBonus;
        if (raw > 1) d = d.mul(1 + 3 * (raw - 1));
      }
      if (this.has('shatter') && this.chilled.has(m.uid)) d = d.mul(3);
      if (this.has('crit-surge') && this.surge === 0 && this.surgeCd <= 0) {
        this.surge = 3;
        this.surgeCd = 5;
      }
      if (this.has('executioners-crit') && !m.riftBoss && m.hp.lt(m.maxHp.mul(0.25))) d = Decimal.max(d, m.hp);
    }
    if (this.has('chain-tap')) this.addCarry(d.mul(0.3));
    return d;
  }

  private companionsDps(): Decimal {
    let total = new Decimal(0);
    for (const id of Object.keys(this.state.companions)) total = total.add(this.companionDps(id));
    return total;
  }

  private riftDamage(amount: Decimal, m: MonsterState, ally: boolean): Decimal {
    if (this.carrying) return amount;
    const r = this.run;
    const now = r.seconds;
    // Practice: a fixed par build, so every fight feels the same however strong the account is.
    if (r.practice && !this.aimed) amount = m.maxHp.mul(ally ? 0 : 0.0028);
    let mult = 1;
    if (this.mut('glass')) mult *= 3;
    if (this.chal('glass-cannon')) mult *= 5;
    if (ally && this.chal('pacifist')) mult *= 6;
    if (ally) {
      this.allyCount++;
      if (this.has('hands-off')) mult *= 10;
      if (this.has('echoing-strikes')) mult *= 1.5;
      this.allyTimes.push(now);
      while (this.allyTimes.length && this.allyTimes[0] < now - 1) this.allyTimes.shift();
      if (this.has('war-band') ? this.allyCount % 3 === 0 : this.has('pack-hunt') && this.allyTimes.length >= 3) {
        mult *= 5;
        if (!this.has('war-band')) this.allyTimes = [];
      }
    }
    const frost = [0, 0.15, 0.25, 0.4][this.level('frostbite')] ?? 0;
    if (frost && this.chilled.has(m.uid)) mult *= 1 + frost;
    if (frost) this.chilled.add(m.uid);
    this.hitCount++;
    if (this.has('glacier') && this.hitCount % 10 === 0) this.frozenFor = 2;
    if (this.frozenFor > 0) mult *= 4;
    // Shocks.
    let shock = false;
    const st = this.level('static');
    if (st && this.hitCount % [8, 6, 4][st - 1] === 0) {
      shock = true;
      mult *= st >= 3 ? 4 : 3;
    }
    if (this.has('storm-lord') && ++this.lordCount % 4 === 0) {
      shock = true;
      mult *= 6;
    }
    if (shock) {
      if (this.has('overload')) mult *= 1 + SHOCK_BOONS.filter((id) => this.has(id)).length;
      this.shockedAt.set(m.uid, now);
      if (this.has('elemental-storm')) this.chilled.add(m.uid);
    }
    const burning = !!this.burn && this.burn.uid === m.uid && this.burn.left > 0;
    const shocked = now - (this.shockedAt.get(m.uid) ?? -99) < 3;
    if (this.has('elemental-mastery')) mult *= 1 + 0.2 * [burning, this.chilled.has(m.uid), shocked].filter(Boolean).length;
    if (this.has('finisher') && m.hp.lt(m.maxHp.mul(0.3))) mult *= 1.5;
    if (this.has('combo')) mult *= 1 + 0.05 * this.combo;
    if (this.has('avalanche')) mult *= 1 + 0.1 * this.avalanche;
    if (this.perfectFor > 0) mult *= 3;
    if (this.has('last-stand')) {
      const t = this.state.boss.active ? this.state.boss.timeLeft : r.timer;
      if (t < 10) mult *= 1 + 0.1 * (10 - Math.max(0, t));
    }
    if (this.has('blindfold') && m.riftBoss) mult *= 2;
    if (this.has('midas')) {
      const stageGold = monsterGold(this.state.stage, 1, this.cfg).mul(this.cfg.stage.monstersPerStage);
      mult *= 1 + Math.min(2, 0.1 * Math.floor(this.state.gold.div(stageGold).toNumber()));
    }
    if (this.has('mana-engine')) mult *= 1 + Math.min(2, 0.1 * Math.floor(this.counter('bank') / 10_000));
    if (this.mech && m.riftBoss && this.mech.uid === m.uid) mult *= guardOf(this.mech, ally, this.aimed, this.mechCtx(m));
    let out = amount.mul(mult);
    // Burns grow from the hit itself, not from the health-share extras below: a share of health feeding a burn
    // that wildfire carries on would kill any monster, however deep, in seconds.
    const hit = out;
    // Deathmark: every 5 seconds a boss's next hit also takes 3% of its health.
    if (this.has('deathmark') && m.isBoss && this.markIn <= 0) {
      this.markIn = 5;
      out = out.mul(this.has('hunters-mark') ? 7 : 1).add(m.maxHp.mul(0.03));
    }
    // Meltdown: burning, chilled and shocked at once.
    if (this.has('meltdown') && burning && this.chilled.has(m.uid) && shocked && !this.meltdowns.has(m.uid)) {
      this.meltdowns.add(m.uid);
      out = out.add(m.maxHp.mul(m.riftBoss ? 0.02 : 0.1));
      this.events.emit('riftNotice', { message: 'Meltdown!', tone: 'good' });
    }
    // Burn (Kindling, Inferno): a share of hits burns over time.
    const burn = [0, 0.05, 0.1, 0.15][this.level('kindling')] ?? 0;
    if ((burn || (shock && this.has('elemental-storm'))) && hit.gt(0)) {
      const share = burn || 0.05;
      const inferno = this.has('inferno');
      const stacks = inferno && this.burn?.uid === m.uid ? Math.min(5, this.burn.stacks + 1) : 1;
      const perSecond = hit.mul(share);
      this.burn = { uid: m.uid, perSecond: inferno && this.burn?.uid === m.uid ? Decimal.max(this.burn.perSecond, perSecond) : perSecond, left: inferno ? 1e9 : 4, stacks };
    }
    const line = this.has('executioner') ? 0.2 : 0.1;
    if (this.has('reaper') && !m.riftBoss && !m.elite && m.hp.sub(out).lt(m.maxHp.mul(line))) out = Decimal.max(out, m.hp);
    return out;
  }

  private onOverkill(extra: Decimal): void {
    if (this.has('overkill')) this.addCarry(extra);
    else if (this.has('cleave')) this.addCarry(extra.mul(0.2));
  }

  private addCarry(amount: Decimal): void {
    this.run.carry = new Decimal(this.run.carry).add(amount).toString();
  }

  // ---------------------------------------------------------------- The run's clock

  private stageSeconds(): number {
    const r = this.run;
    let t = RIFT.stageSeconds;
    t *= 1 + ([0, 0.15, 0.25, 0.4][this.level('extra-breath')] ?? 0);
    t *= 1 + 0.05 * (this.profile.upgrades.patience ?? 0) + 0.05 * this.counter('mastery');
    t *= 1 + this.counter('section') / 100;
    if (this.cursed('glass-edge')) t *= 0.75;
    if (this.cursed('greed')) t *= 0.85;
    if (this.cursed('last-stand')) t *= 0.8;
    if (r.door === 'shrine') t *= 0.9;
    if (this.has('living-clock')) t *= 4;
    t *= 1 - 0.12 * this.heatLv('short');
    if (this.mut('glass')) t *= 0.7;
    if (this.mut('swarm')) t *= 1.2;
    if (this.chal('glass-cannon')) t *= 0.5;
    if (this.chal('blitz')) t *= 0.6;
    return t;
  }

  private bossTimer(m: MonsterState): number {
    if (this.run.practice) return 90;
    const clock = (this.has('boss-clock') ? 1.2 : 1) * (this.has('living-clock') ? 0.5 : 1) * (this.chal('glass-cannon') ? 0.5 : 1);
    return (m.elite ? RIFT.eliteSeconds : RIFT.bossSeconds) * clock;
  }

  private beforeTick(dt: number): boolean {
    const r = this.run;
    if (r.over || r.choice) return true;
    r.seconds += dt;
    this.comboTimer = Math.max(0, this.comboTimer - dt);
    if (this.comboTimer <= 0) this.combo = 0;
    this.surgeCd = Math.max(0, this.surgeCd - dt);
    this.markIn = Math.max(0, this.markIn - dt);
    this.perfectFor = Math.max(0, this.perfectFor - dt);
    this.frozenFor = Math.max(0, this.frozenFor - dt);
    const active = Object.values(this.state.abilities).some((a) => a.active > 0);
    if (this.abilityWasActive && !active) this.abilityEndedAt = r.seconds;
    this.abilityWasActive = active;
    const m = this.state.monster;
    if (m && m.phase === 'alive') {
      const carry = new Decimal(r.carry);
      if (carry.gt(0)) {
        r.carry = '0';
        // Carried damage was already multiplied when it was dealt: it lands as it is, or it would snowball
        // (every carry multiplied again, without end, on a long Deep Rift run).
        this.carrying = true;
        this.applyDamage(carry, false, true);
        this.carrying = false;
      }
      const live = this.state.monster;
      if (live === m && m.phase === 'alive') {
        if (this.mech && this.mech.uid === m.uid) tickMech(this.mech, dt, m.hp.div(m.maxHp).toNumber(), this.mechCtx(m));
        if (this.burn && this.burn.uid === m.uid && this.burn.left > 0) {
          this.burn.left -= dt;
          // Burn damage, like carried damage, was multiplied when the burn was set: it is not multiplied again and
          // does not feed the burn (that loop grew without end).
          this.carrying = true;
          this.applyDamage(this.burn.perSecond.mul(this.burn.stacks * dt), false, true);
          this.carrying = false;
        }
        if (this.cursed('blood-pact') && this.state.monster === m && m.hp.gt(0)) m.hp = Decimal.min(m.maxHp, m.hp.add(m.maxHp.mul(0.02 * dt)));
      }
    }
    if (r.over) return true;
    // The collapse timer runs on ordinary stages; bosses and Elites have their own.
    if (!this.state.boss.active && m && !r.practice) {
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
    const m = s.monster;
    if (r.practice) {
      this.endRun(kind, cause);
      return;
    }
    if (kind === 'boss' && m?.riftBoss) {
      const base = m.riftBoss.replace(/-deep$/, '');
      if (!this.profile.hints.includes(base)) {
        this.profile.hints.push(base);
        this.events.emit('riftNotice', { message: `Bestiary: a hint for ${m.name} is now unlocked.`, tone: 'info' });
      }
    }
    if (this.has('undying') && this.counter('undying') < 2) {
      this.count('undying', 1);
      this.invalidate();
      this.restartStage();
      this.events.emit('riftNotice', { message: 'Undying: the stage starts over, and you hit 50% harder.', tone: 'good' });
      return;
    }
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

  /** Ends the run: works out the Essence, crystals and keys, records the profile, and stops the battle. */
  private endRun(reason: RiftEndReason, cause: string): void {
    const r = this.run;
    const s = this.state;
    if (r.over) return;
    if (s.monster) this.events.emit('monsterDespawned', { monster: s.monster, reason: 'replaced' });
    s.monster = null;
    s.boss = { active: false, timeLeft: 0, duration: 0 };
    this.mech = null;
    if (r.practice) {
      r.over = { reason, stage: s.stage, cause, essence: 0, crystals: 0, bossesBeaten: reason === 'won' ? 1 : 0, practice: true };
      this.events.emit('riftEnded', { end: r.over });
      return;
    }
    const reached = r.deep ? s.stage : Math.min(RIFT_STAGES, s.stage);
    const cleared = Math.max(0, Math.min(RIFT_STAGES, s.stage - 1));
    const heat = this.heat;
    const crystals = Math.floor((Math.floor(cleared / 10) * RIFT.crystalsPer10Stages + r.firstKills * RIFT.firstBossCrystals) * (1 + HEAT_REWARD.crystalsPerHeat * heat));
    const keys = [0, 1, 2, 3, 4].map((t) => this.counter(`key${t}`));
    const won = reason === 'won' || r.deep;
    // Essence bonuses: Heat, the weekly mutator, the Daily Rift.
    const bonus = 1 + HEAT_REWARD.essencePerHeat * heat + (r.mutator ? MUTATOR_ESSENCE : 0) + (r.mode === 'daily' ? DAILY_ESSENCE : 0);
    const essence = Math.floor(r.essence * bonus);
    r.over = { reason, stage: reached, cause, essence, crystals, bossesBeaten: r.bossesBeaten, keys, won, heat };
    // The Rift record: mastery, history, the ghost, and the records for Heat, challenges, the week and the day.
    const p = this.profile;
    if (r.mode !== 'daily') p.mastery[r.guardian] = (p.mastery[r.guardian] ?? 0) + Math.max(0, s.stage - 1);
    if (r.mode !== 'challenge' && (reached > p.bestStage || (reached === p.bestStage && p.bestSplits.length === 0))) p.bestSplits = [...r.splits];
    if (won && heat > p.heatBest) p.heatBest = heat;
    if (r.challenge) p.challenges[r.challenge] = Math.max(p.challenges[r.challenge] ?? 0, reached);
    if (r.mutator) {
      const week = isoWeek(r.startedAt);
      p.weekly = { week, stage: p.weekly.week === week ? Math.max(p.weekly.stage, reached) : reached };
    }
    if (r.mode === 'daily' && r.day) p.daily = { day: r.day, stage: reached, done: true };
    p.history.push({
      stage: reached,
      guardian: r.guardian,
      boons: { ...r.boons },
      fusions: [...r.fusions],
      grades: { ...r.grades },
      route: [...r.route],
      reason,
      cause,
      seconds: Math.round(r.seconds),
      at: r.startedAt,
      mode: r.mode,
      heat,
      challenge: r.challenge,
    });
    p.history.sort((a, b) => b.stage - a.stage || a.seconds - b.seconds);
    p.history = p.history.slice(0, 10);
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
    const r = this.run;
    return ((r.door === 'elite' || this.mut('elite-hunt')) && stage === r.sectionStart + 4 && !riftBossForStage(stage)) || this.counter('mimic') === stage;
  }

  private dressMonster(m: MonsterState): void {
    const r = this.run;
    const boss = m.isBoss ? (r.practice ? getRiftBoss(r.practice) : riftBossForStage(m.stage)) : undefined;
    let goldMul = r.door === 'treasure' ? 2 : 1;
    if (r.jackpot) goldMul *= RIFT_JACKPOT.goldMultiplier;
    goldMul *= (1 - 0.2 * this.heatLv('lean')) * (this.mut('gold-rush') ? 3 : 1);
    if (boss) {
      m.riftBoss = boss.id;
      m.defId = boss.art;
      m.name = boss.name;
      m.tint = boss.tint;
      if (this.has('bounty-hunter')) goldMul *= 5;
      if (!r.practice && !(boss.id in this.profile.bosses)) this.profile.bosses[boss.id] = '';
      this.mech = createMech(this.mut('twin-week') ? 'twins' : boss.mechanic, boss.tier, m.uid, this.mechCtx(m));
    } else if (m.isBoss) {
      const e = RIFT_ENEMIES[Math.floor(this.rng() * RIFT_ENEMIES.length) % RIFT_ENEMIES.length];
      m.elite = true;
      m.defId = e.art;
      m.name = this.counter('mimic') === m.stage ? 'Mimic' : `Elite ${e.name}`;
      m.tint = 0xffd27a;
      m.maxHp = monsterHp(m.stage, this.cfg).mul(RIFT.eliteHpMultiplier).ceil();
      m.hp = m.maxHp;
      if (this.has('bounty-hunter')) goldMul *= 5;
    } else {
      const e = RIFT_ENEMIES[Math.floor(this.rng() * RIFT_ENEMIES.length) % RIFT_ENEMIES.length];
      m.defId = e.art;
      m.name = e.name;
      m.tint = r.jackpot ? 0xffe27a : e.tint;
    }
    if (goldMul !== 1) m.goldReward = m.goldReward.mul(goldMul).ceil();
    // The late ramp: health climbs faster than gold from stage 30 on.
    const late = Math.max(0, m.stage - RIFT.lateFrom);
    let hpMul = late > 0 ? Decimal.pow(RIFT.lateRamp, late) : new Decimal(1);
    const deep = Math.max(0, m.stage - RIFT_STAGES);
    if (deep > 0) hpMul = hpMul.mul(Decimal.pow(RIFT.deepRamp, deep)).mul(Decimal.pow(RIFT.deepCurve, deep * deep));
    // Heat and the weekly mutator.
    if (this.heatLv('steep')) hpMul = hpMul.mul(Decimal.pow(1 + 0.015 * this.heatLv('steep'), m.stage));
    if (m.isBoss && this.heatLv('armour')) hpMul = hpMul.mul(1 + 0.4 * this.heatLv('armour'));
    if (!m.isBoss && this.mut('swarm')) hpMul = hpMul.mul(0.5);
    if (!hpMul.eq(1)) {
      m.maxHp = m.maxHp.mul(hpMul).ceil().max(1);
      m.hp = m.maxHp;
    }
    // Wildfire: a burn that was on the last monster catches on this one.
    if (this.burn && this.burn.uid !== m.uid && (this.has('wildfire') || this.has('inferno')) && this.burn.left > 0) this.burn.uid = m.uid;
  }

  private onRiftKill(m: MonsterState): void {
    const r = this.run;
    const s = this.state;
    r.kills++;
    const cap = this.has('rampage') ? 1e9 : 20;
    if (this.comboTimer > 0 || this.combo === 0) this.combo = Math.min(cap, this.combo + 1);
    this.comboTimer = 2;
    if (this.has('no-mercy') && this.combo > 10) s.gold = s.gold.add(m.goldReward);
    if (this.has('hourglass') && !s.boss.active) r.timer += 0.5;
    if (this.chal('blitz') && !s.boss.active) r.timer += 0.4;
    if (this.has('chrono-blade')) {
      this.chrono++;
      if (!s.boss.active) r.timer += 0.5;
    }
    this.avalanche++;
    this.meltdowns.delete(m.uid);
    this.chilled.delete(m.uid);
    if (this.has('soul-harvest')) this.invalidate();
    if (r.practice) {
      if (m.riftBoss) this.endRun('won', 'practice');
      return;
    }
    if (m.riftBoss) {
      const grade = this.gradeFor();
      r.grades[m.riftBoss] = grade;
      r.bossesBeaten++;
      r.essence += RIFT.essencePerBoss + (grade === 'S' ? RIFT.essenceForS : 0);
      this.count(`key${riftBossKeyTier(m.stage)}`, 1);
      const best = this.profile.bosses[m.riftBoss];
      if (!best) r.firstKills++;
      if (!best || 'SABC'.indexOf(grade) < 'SABC'.indexOf(best)) this.profile.bosses[m.riftBoss] = grade;
      const clutch = s.boss.timeLeft <= RIFT.clutchSeconds;
      this.mech = null;
      this.events.emit('riftBossBeaten', { name: m.name, grade });
      if (clutch) {
        r.essence += 3;
        r.rerolls++;
        this.events.emit('riftStamp', { kind: 'clutch', title: 'LAST SECOND!', text: '+3 Essence and a reroll' });
      }
      if (this.has('treasure-king')) r.rerolls = Math.max(r.rerolls, RIFT.startRerolls + (this.profile.upgrades.reroll ?? 0) + 2);
      if (m.stage === RIFT_STAGES && !r.deep) {
        r.queue.push('deep');
        return;
      }
      r.queue.push('boon-boss');
      if (grade === 'S' && this.has('flawless')) r.queue.push('boon-flawless');
      if (!this.chal('ascetic')) r.queue.push('shop');
      r.queue.push('doors');
    } else if (m.elite) {
      r.queue.push('boon-elite');
    }
  }

  private gradeFor(): RiftGrade {
    const s = this.state;
    const left = s.boss.duration > 0 ? s.boss.timeLeft / s.boss.duration : 0;
    const mistakes = this.mech ? mistakesOf(this.mech) : 0;
    if (left >= 0.45 && mistakes <= 1) return 'S';
    if (left >= 0.25 && mistakes <= 3) return 'A';
    if (left >= 0.1) return 'B';
    return 'C';
  }

  private onStage(from: number, to: number): void {
    const r = this.run;
    if (r.practice) return;
    r.essence += RIFT.essencePerStage;
    r.splits[to - 1] = Math.round(r.seconds * 10) / 10;
    // Stage 100 cleared: the seal-or-go-deeper choice is waiting; the next stage starts once it is answered.
    if (from === RIFT_STAGES && !r.deep) {
      r.jackpot = false;
      this.openNext();
      return;
    }
    this.beginStage(from, to);
  }

  private beginStage(from: number, to: number): void {
    const r = this.run;
    const s = this.state;
    const wasBoss = !!riftBossForStage(from);
    // Streaks look at how the last stage went.
    if (!wasBoss && r.timerMax > 0) {
      if (this.has('clean-sweep')) this.run.counters.sweep = r.timer > r.timerMax / 2 ? this.counter('sweep') + 1 : 0;
      if (this.has('overtime')) this.run.counters.overtime = Math.floor(Math.max(0, r.timer));
    }
    if (this.has('hot-streak')) this.run.counters.hot = this.counter('used') ? 0 : this.counter('hot') + 1;
    this.run.counters.used = 0;
    // A Jackpot stage pays a free Boon from the slots.
    if (r.jackpot) this.jackpotSpin();
    r.jackpot = false;
    this.avalanche = 0;
    this.cuts = 0;
    this.chrono = 0;
    this.chilled.clear();
    this.shockedAt.clear();
    if (!this.has('inferno')) this.burn = null;
    if (this.has('avalanche-combo')) this.comboTimer += 4;
    r.used = r.used.filter((u) => u !== 'rewind');
    if (this.has('interest')) s.gold = s.gold.add(s.gold.mul(this.has('treasure-king') ? 0.12 : 0.05).floor());
    if (from % RIFT_BOSS_EVERY === 0) {
      r.door = null;
      r.sectionStart = to;
      delete r.counters.section;
      if (this.has('lone-guardian')) {
        s.guardianLevel += 10;
        this.invalidate();
      }
    }
    r.timerMax = this.stageSeconds() * (1 - this.counter('nextPct') / 100);
    r.timer = r.timerMax + r.potion - this.counter('nextLess');
    r.potion = 0;
    delete r.counters.nextPct;
    delete r.counters.nextLess;
    const bossStage = !!riftBossForStage(to);
    // A Rift Boss stage is the boss alone; Haunted adds a monster to every other stage.
    if (bossStage) s.killsThisStage = this.cfg.stage.monstersPerStage;
    else if (this.cursed('haunted')) s.killsThisStage = -1;
    if (!bossStage && !this.isEliteStage(to)) {
      const chance = RIFT_JACKPOT.chance * (this.has('treasure-sense') ? 2 : 1);
      r.jackpot = this.pickRand() < chance;
      if (r.jackpot) this.events.emit('riftStamp', { kind: 'jackpot', title: 'JACKPOT STAGE', text: 'Double gold, and the slots spin a free Boon at the end.' });
    }
    if (from % RIFT.pickEvery === 0 && from % RIFT_BOSS_EVERY !== 0) r.queue.unshift('boon-stage');
    this.openNext();
  }

  private jackpotSpin(): void {
    const pool = this.boonPool().filter((b) => b.rarity === 'rare' || b.rarity === 'legendary');
    const pick = pool[Math.floor(this.pickRand() * pool.length) % Math.max(1, pool.length)];
    if (!pick) return;
    this.gainBoon(pick.id);
    this.events.emit('riftStamp', { kind: 'jackpot', title: 'JACKPOT!', text: `The slots land on ${pick.name}.` });
  }

  private onRiftParry(early: number): void {
    if (this.heatLv('no-parry')) {
      if (this.tell) this.tell.stagger = 0;
      return;
    }
    if (this.has('counter-mana')) this.state.mana = Math.min(this.maxMana, this.state.mana + 15);
    if (this.has('stunning-parry') && this.tell) this.tell.stagger *= 2;
    if (this.has('perfect-form') && early >= 2 / 3) {
      this.perfectFor = 5;
      this.events.emit('riftNotice', { message: 'Perfect parry: ×3 damage for 5 seconds.', tone: 'good' });
    }
    if (this.has('riposte')) this.applyDamage(this.companionsDps().mul(10), false, true);
    if (this.has('iron-riposte')) for (const a of Object.values(this.state.abilities)) a.cooldown = 0;
  }

  private costMultiplier(kind: 'guardian' | 'companion'): number {
    if (kind === 'guardian') return (this.has('discount') ? 0.75 : 1) * (this.cursed('hollow-crown') ? 2 : 1);
    return this.has('bargain-hire') ? 0.7 : 1;
  }

  private abilityCost(): { mana: number; cooldown: number } {
    const free = this.has('free-opening') && this.run.seconds - this.abilityEndedAt <= 5;
    let mana = free ? 0 : 1;
    if (this.has('battle-mage') && this.tapTimes.length >= 4) mana *= 0.5;
    if (this.has('archmage')) return { mana: mana * 2, cooldown: 0.25 };
    return { mana, cooldown: 1 };
  }

  private onAbilityUsed(id: string): void {
    this.run.counters.used = 1;
    if (this.has('hot-streak')) this.run.counters.hot = 0;
    if (this.has('cascade')) {
      for (const [other, a] of Object.entries(this.state.abilities)) if (other !== id) a.cooldown = Math.max(0, a.cooldown - 3);
    }
  }

  // ---------------------------------------------------------------- Boss mechanics

  private activeKind(): string | null {
    const m = this.mech;
    if (!m) return null;
    return m.kind === 'sovereign' ? m.sub.kind : m.kind;
  }

  private mechCtx(m: MonsterState): MechCtx {
    const wide = (this.has('steady-hand') ? 1.5 : 1) * (this.cursed('blindfold') ? 0.6 : 1) * (1 - 0.15 * this.heatLv('narrow'));
    return {
      rng: this.rng,
      now: this.run.seconds,
      has: (id) => this.has(id),
      heal: (share) => {
        m.hp = Decimal.min(m.maxHp, m.hp.add(m.maxHp.mul(share)));
      },
      burst: (share) => {
        this.aimed = true;
        this.applyDamage(m.maxHp.mul(share), false, false);
        this.aimed = false;
      },
      tap: () => {
        this.aimed = true;
        const hit = this.tap();
        this.aimed = false;
        return !!hit;
      },
      emit: (result) => {
        if (result === 'miss' && this.has('rampage')) this.combo = 0;
        this.events.emit('riftMech', { result });
      },
      fail: () => this.failure('boss', m.name),
      notice: (message) => this.events.emit('riftNotice', { message, tone: 'warn' }),
      wide,
    };
  }

  /** Player command: an input for the Rift Boss's mechanic. True when it was right. */
  riftInput(input: RiftInput): boolean {
    const m = this.state.monster;
    const mech = this.mech;
    if (!m || !mech || mech.uid !== m.uid || m.phase !== 'alive' || this.run.choice || this.run.over) return false;
    return inputMech(mech, input, this.mechCtx(m));
  }

  /** Glyph Warden (and the glyphs in later fights): tap glyph `index`. */
  riftGlyph(index: number): boolean {
    return this.riftInput({ kind: 'glyph', index });
  }

  /** Mirror Twins: tap the twin on `side` (0 left, 1 right). */
  riftTwin(side: number): boolean {
    return this.riftInput({ kind: 'twin', side });
  }

  /** Storm Herald: tap on the beat. */
  riftBeat(): boolean {
    return this.riftInput({ kind: 'beat' });
  }

  /** Seconds until the Storm Herald's next beat lands, for the shrinking ring. */
  get beatIn(): number {
    const mech = this.mech && this.mech.kind === 'sovereign' ? this.mech.sub : this.mech;
    return mech && mech.kind === 'storm' ? Math.max(0, mech.nextBeat - this.run.seconds) : 0;
  }

  // ---------------------------------------------------------------- Choices

  private openNext(): void {
    const r = this.run;
    if (r.choice || r.over) return;
    const next = r.queue.shift();
    if (!next) return;
    const boonFrom: Partial<Record<RiftQueued, RiftBoonSource>> = {
      'boon-stage': 'stage',
      'boon-boss': 'boss',
      'boon-elite': 'elite',
      'boon-jackpot': 'jackpot',
      'boon-flawless': 'flawless',
      'boon-two': 'two',
      'boon-legendary': 'legendary',
    };
    const source = boonFrom[next];
    if (source) this.openBoon(source);
    else if (next === 'shop') this.openShop();
    else if (next === 'doors') this.openDoors();
    else if (next === 'event') this.openEvent();
    else if (next === 'deep') {
      if (this.has('living-clock')) {
        this.endRun('won', 'victory');
        return;
      }
      r.choice = { kind: 'deep' };
    }
    this.events.emit('riftChoice', {});
  }

  private openBoon(source: RiftBoonSource): void {
    const penalty = this.counter('penalty') > 0 && source === 'stage' ? 1 : 0;
    if (penalty) delete this.run.counters.penalty;
    const count = Math.max(1, RIFT.choices + (this.has('fourth-option') ? 1 : 0) - penalty - this.heatLv('scarce'));
    const options = this.rollBoons(count, source);
    // Every Boon can be maxed or banished on a long Deep Rift run: with nothing left to offer, the pick is skipped
    // (an empty choice would leave the run waiting forever).
    if (options.length === 0) {
      this.openNext();
      return;
    }
    this.run.choice = { kind: 'boon', options, source };
    this.events.emit('riftChoice', {});
  }

  /** Boons that can still be offered: not banished, not maxed, and their requirement held. */
  private boonPool(): BoonDef[] {
    const r = this.run;
    return BOONS.filter((b) => !r.banished.includes(b.id) && this.level(b.id) < b.maxLevel && (!b.requires || this.level(b.requires) > 0));
  }

  private rollRarity(source: string, first: boolean): BoonRarity {
    const s = this.state;
    if (source === 'elite' || source === 'legendary') return 'legendary';
    if (this.chal('cursed-path')) return this.pickRand() < 0.5 ? 'cursed' : 'legendary';
    if (first && this.has('fortunes-favour')) return 'legendary';
    const fortune = 0.06 * (this.profile.upgrades.fortune ?? 0) + (this.has('four-leaf') ? 0.08 : 0);
    const legendary = (RIFT.legendaryChance + RIFT.legendaryPerStage * s.stage + (source === 'boss' || source === 'jackpot' ? 0.08 : 0)) * (this.mut('legends') ? 3 : 1);
    const roll = this.pickRand();
    if (roll < legendary) return 'legendary';
    if (roll < legendary + 0.07) return 'cursed';
    if (this.cursed('haunted') || ['boss', 'shrine', 'flawless'].includes(source) || roll < legendary + 0.07 + RIFT.rareChance + fortune) return 'rare';
    return 'common';
  }

  private rollBoons(count: number, source: string, exclude: string[] = []): string[] {
    const pool = this.boonPool().filter((b) => !exclude.includes(b.id));
    const picked: string[] = [];
    for (let i = 0; i < count && pool.length; i++) {
      const forceCurse = this.mut('cursed-week') && i === count - 1 && !picked.some((id) => getBoon(id)?.rarity === 'cursed');
      const rarity = forceCurse ? 'cursed' : this.rollRarity(source, i === 0);
      let options = pool.filter((b) => b.rarity === rarity && !picked.includes(b.id));
      if (options.length === 0) options = pool.filter((b) => !picked.includes(b.id) && (b.rarity === 'rare' || b.rarity === 'common'));
      if (options.length === 0) options = pool.filter((b) => !picked.includes(b.id));
      if (options.length === 0) break;
      picked.push(options[Math.floor(this.pickRand() * options.length) % options.length].id);
    }
    return picked;
  }

  /** Player command: take one of the offered Boons. */
  chooseBoon(id: string): boolean {
    const r = this.run;
    const c = r.choice;
    if (!c || c.kind !== 'boon' || !c.options.includes(id)) return false;
    r.choice = null;
    this.gainBoon(id);
    this.openNext();
    this.events.emit('riftChoice', {});
    this.events.emit('checkpoint', { reason: 'riftBoon' });
    return true;
  }

  private gainBoon(id: string): void {
    const def = getBoon(id);
    if (!def) return;
    const r = this.run;
    const s = this.state;
    const times = this.has('mirror-soul') && id !== 'mirror-soul' ? 2 : 1;
    r.boons[id] = Math.min(def.maxLevel, this.level(id) + times);
    if (!this.profile.boonsSeen.includes(id)) this.profile.boonsSeen.push(id);
    if (id === 'second-look') r.rerolls += times;
    if (id === 'fortunes-favour') r.rerolls = 0;
    if (id === 'two-for-one') r.queue.unshift('boon-two', 'boon-two');
    if (id === 'lone-guardian') {
      s.companions = {};
      s.cosmetics.shownCompanions = [];
      this.events.emit('loadoutChanged', {});
    }
    if (id === 'free-recruit' && this.rules.recruitAllowed?.() !== false) this.freeRecruit();
    this.applyCfg();
    this.invalidate();
    this.checkFusions();
    this.checkBuild();
  }

  private freeRecruit(): void {
    const next = COMPANIONS.find((c) => !this.state.companions[c.id]);
    if (!next) return;
    const cost = companionRecruitCost(next, this.cfg).mul(this.costMultiplier('companion')).ceil();
    this.state.gold = this.state.gold.add(cost);
    this.recruitCompanion(next.id);
  }

  private checkFusions(): void {
    const r = this.run;
    for (const f of fusionsFor(r.boons)) {
      if (r.fusions.includes(f.id)) continue;
      r.fusions.push(f.id);
      const first = !this.profile.fusions.includes(f.id);
      if (first) this.profile.fusions.push(f.id);
      this.events.emit('riftStamp', { kind: 'fusion', title: first ? `NEW FUSION: ${f.name.toUpperCase()}` : `FUSION: ${f.name.toUpperCase()}`, text: f.text });
    }
    this.applyCfg();
  }

  /** Rough damage multiplier from Boons alone, for the BUILD COMPLETE stamp. */
  boonPower(): number {
    const b = this.boonBonuses();
    let k = (1 + (b.allDamage ?? 0)) * (1 + Math.max(b.tapDamage ?? 0, b.companionDamage ?? 0));
    k *= 1 + Math.min(1, b.critChance ?? 0) * (b.critDamage ?? 0);
    if (this.has('hands-off')) k *= 10;
    if (this.has('lone-guardian')) k *= 8;
    if (this.has('avalanche')) k *= 2;
    if (this.has('mirror-soul')) k *= 1.5;
    return k;
  }

  private checkBuild(): void {
    const r = this.run;
    if (r.built || this.boonPower() < RIFT.buildComplete) return;
    r.built = true;
    this.events.emit('riftStamp', { kind: 'build', title: 'BUILD COMPLETE', text: `Your Boons now multiply your damage over ×${RIFT.buildComplete}.` });
  }

  /** Player command: spend a reroll on the open Boon choice. */
  reroll(): boolean {
    const r = this.run;
    const c = r.choice;
    if (!c || c.kind !== 'boon' || r.rerolls <= 0 || this.has('fortunes-favour') || this.chal('ascetic')) return false;
    r.rerolls--;
    c.options = this.rollBoons(c.options.length, c.source, c.options);
    this.events.emit('riftChoice', {});
    return true;
  }

  /** Player command: remove an offered Boon from this run's pool and replace it. */
  banish(id: string): boolean {
    const r = this.run;
    const c = r.choice;
    if (!c || c.kind !== 'boon' || r.banishes <= 0 || !c.options.includes(id) || this.chal('ascetic')) return false;
    r.banishes--;
    r.banished.push(id);
    const [replacement] = this.rollBoons(1, c.source, c.options);
    c.options = c.options.map((o) => (o === id ? replacement : o)).filter((o): o is string => !!o);
    this.events.emit('riftChoice', {});
    return true;
  }

  /** Price of a shop item at the current stage, before any discount. */
  shopPrice(item: RiftShopItem): Decimal {
    return monsterGold(this.state.stage, 1, this.cfg).mul(RIFT.shopKills[item]).ceil();
  }

  private killsOfGold(n: number): Decimal {
    return monsterGold(this.state.stage, 1, this.cfg).mul(n).ceil();
  }

  private openShop(discount = 1): void {
    const items: RiftShopItem[] = ['reroll', 'potion', 'boon', 'banish'];
    const r = this.run;
    if (Object.keys(r.boons).some((id) => getBoon(id)?.rarity === 'cursed' && !r.cleansed.includes(id))) items.push('cleanse');
    if (this.pickRand() < RIFT.relicChance && this.boonPool().some((b) => b.rarity === 'cursed')) items.push('relic');
    const k = discount * (this.has('tithe') ? 0.7 : 1) * (this.mut('gold-rush') ? 2 : 1);
    r.choice = { kind: 'shop', offers: items.map((item) => ({ item, price: this.shopPrice(item).mul(k).ceil().toString(), sold: false })), discount: k };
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
    else if (item === 'cleanse') this.cleanseOne();
    else if (item === 'boon' || item === 'relic') {
      const pick = this.randomBoon(item === 'relic' ? 'cursed' : 'rare');
      if (pick) this.events.emit('riftNotice', { message: `${item === 'relic' ? 'Cursed Relic' : 'Sealed Boon'}: ${pick.name}.`, tone: 'good' });
    }
    this.events.emit('riftChoice', {});
    this.events.emit('checkpoint', { reason: 'riftShop' });
    return true;
  }

  private cleanseOne(): boolean {
    const r = this.run;
    const id = Object.keys(r.boons).find((b) => getBoon(b)?.rarity === 'cursed' && !r.cleansed.includes(b));
    if (!id) return false;
    r.cleansed.push(id);
    this.applyCfg();
    this.invalidate();
    return true;
  }

  /** Gains a random Boon of `rarity` from the pool. */
  private randomBoon(rarity: BoonRarity): BoonDef | null {
    const pool = this.boonPool().filter((b) => b.rarity === rarity);
    const pick = pool[Math.floor(this.pickRand() * pool.length) % Math.max(1, pool.length)];
    if (!pick) return null;
    this.gainBoon(pick.id);
    return pick;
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
    const kinds = (Object.keys(RIFT_DOORS) as RiftDoorKind[]).filter((k) => !(k === 'shop' && this.chal('ascetic')));
    const doors: string[] = [];
    while (doors.length < 3) {
      const k = kinds[Math.floor(this.pickRand() * kinds.length) % kinds.length];
      if (!doors.includes(k)) doors.push(k);
    }
    this.run.choice = { kind: 'doors', doors };
  }

  /** Player command: pick the route for the next nine stages. */
  chooseDoor(kind: string): boolean {
    const r = this.run;
    if (r.choice?.kind !== 'doors' || !r.choice.doors.includes(kind)) return false;
    r.door = kind;
    r.route.push(kind);
    r.choice = null;
    if (kind === 'treasure') r.rerolls++;
    r.timerMax = this.stageSeconds();
    r.timer = Math.min(r.timer, r.timerMax + r.potion);
    if (kind === 'shrine') this.openBoon('shrine');
    else if (kind === 'mystery') this.openEvent();
    else if (kind === 'shop') this.openShop(0.7);
    else this.openNext();
    this.events.emit('riftChoice', {});
    this.events.emit('checkpoint', { reason: 'riftDoor' });
    return true;
  }

  private openEvent(): void {
    const r = this.run;
    const seen = Object.keys(r.counters).filter((k) => k.startsWith('ev:')).map((k) => k.slice(3));
    const fresh = RIFT_EVENTS.filter((e) => !seen.includes(e.id));
    const pool = fresh.length ? fresh : RIFT_EVENTS;
    const e = pool[Math.floor(this.pickRand() * pool.length) % pool.length];
    r.counters[`ev:${e.id}`] = 1;
    r.choice = { kind: 'event', event: e.id };
  }

  /** Player command: answer a Mystery event. */
  chooseEvent(option: string): boolean {
    const r = this.run;
    const s = this.state;
    const c = r.choice;
    if (!c || c.kind !== 'event') return false;
    const def = RIFT_EVENTS.find((e) => e.id === c.event);
    if (!def || !def.options.some((o) => o.id === option)) return false;
    r.choice = null;
    const say = (message: string, tone: 'good' | 'info' | 'warn' = 'good') => this.events.emit('riftNotice', { message, tone });
    const key = `${def.id}:${option}`;
    switch (key) {
      case 'altar:pay':
        s.gold = s.gold.div(2).floor();
        r.queue.unshift('boon-legendary');
        break;
      case 'wounded:recruit':
        if (this.rules.recruitAllowed?.() !== false) this.freeRecruit();
        else say('They limp away: you cannot take companions this run.', 'info');
        break;
      case 'wounded:rob':
        s.gold = s.gold.add(this.killsOfGold(25));
        this.count('penalty', 1);
        break;
      case 'gambler:bet': {
        const stake = s.gold.div(3).floor();
        if (this.rng() < 0.5) {
          s.gold = s.gold.add(stake);
          say('The Gambler pays out: your stake doubled.');
        } else {
          s.gold = s.gold.sub(stake);
          say('The Gambler wins. Your stake is gone.', 'warn');
        }
        break;
      }
      case 'well:wish': {
        const price = this.killsOfGold(10);
        if (s.gold.gte(price)) {
          s.gold = s.gold.sub(price);
          const b = this.randomBoon('rare');
          if (b) say(`The well grants ${b.name}.`);
        } else say('Not enough gold for the well.', 'info');
        break;
      }
      case 'well:drink':
        r.potion += 20;
        break;
      case 'mirror:swap': {
        const perks = [GUARDIAN_PERKS[r.guardian]?.boon, GUARDIAN_SECOND_PERKS[r.guardian]?.boon];
        const held = Object.keys(r.boons).filter((id) => !perks.includes(id));
        const lose = held[Math.floor(this.rng() * held.length) % Math.max(1, held.length)];
        if (lose) delete r.boons[lose];
        const a = this.randomBoon(this.rng() < 0.4 ? 'rare' : 'common');
        const b = this.randomBoon(this.rng() < 0.4 ? 'rare' : 'common');
        say(`The mirror took ${getBoon(lose ?? '')?.name ?? 'nothing'} and gave ${[a?.name, b?.name].filter(Boolean).join(' and ') || 'nothing'}.`, 'info');
        this.invalidate();
        break;
      }
      case 'mirror:smash':
        r.rerolls += 2;
        break;
      case 'forge:temper': {
        const up = Object.keys(r.boons).filter((id) => (getBoon(id)?.maxLevel ?? 1) > this.level(id));
        const id = up[Math.floor(this.rng() * up.length) % Math.max(1, up.length)];
        if (id) {
          r.boons[id]++;
          this.invalidate();
          say(`${getBoon(id)?.name} is tempered to level ${r.boons[id]}.`);
        } else say('Nothing to temper.', 'info');
        break;
      }
      case 'forge:melt':
        s.gold = new Decimal(0);
        r.banishes++;
        r.rerolls++;
        break;
      case 'hourglass:take':
        r.counters.section = 15;
        break;
      case 'hourglass:break':
        r.counters.nextLess = 10;
        r.queue.unshift('boon-legendary');
        break;
      case 'curse:accept': {
        const b = this.randomBoon('cursed');
        r.rerolls += 3;
        if (b) say(`The skull gives you ${b.name}.`, 'warn');
        break;
      }
      case 'cache:open':
        if (this.rng() < 0.7) {
          s.gold = s.gold.add(this.killsOfGold(40));
          say('The cache is full of gold.');
        } else {
          r.counters.mimic = s.stage;
          say('It was a Mimic! It waits at the end of this stage.', 'warn');
        }
        break;
      case 'shrine:pray':
        if (!this.cleanseOne()) {
          r.rerolls++;
          say('No curse to lift; the shrine gives a reroll instead.', 'info');
        }
        break;
      case 'shrine:loot':
        s.gold = s.gold.add(this.killsOfGold(30));
        r.counters.nextPct = 15;
        break;
      case 'echo:accept': {
        const past = this.profile.history[0];
        const id = past ? Object.keys(past.boons).find((b) => this.level(b) === 0 && getBoon(b) && getBoon(b)?.rarity !== 'cursed') : undefined;
        if (id) {
          this.gainBoon(id);
          say(`Your echo gives you ${getBoon(id)?.name}.`);
        } else this.randomBoon('rare');
        break;
      }
      case 'echo:refuse':
        r.essence += 15;
        break;
      case 'trainer:train':
        s.guardianLevel += 10;
        this.invalidate();
        break;
      case 'trainer:spar':
        for (const id of Object.keys(s.companions)) s.companions[id] += 5;
        this.invalidate();
        this.events.emit('loadoutChanged', {});
        break;
    }
    this.openNext();
    this.events.emit('riftChoice', {});
    this.events.emit('checkpoint', { reason: 'riftEvent' });
    return true;
  }

  /** Player command at stage 100: seal the Rift (the run ends as a win) or go on into the Deep Rift. */
  chooseDeep(deeper: boolean): boolean {
    const r = this.run;
    if (r.choice?.kind !== 'deep') return false;
    r.choice = null;
    if (!deeper) {
      this.endRun('won', 'victory');
      return true;
    }
    r.deep = true;
    this.events.emit('riftStamp', { kind: 'deep', title: 'THE DEEP RIFT', text: 'No end now: how deep can you go?' });
    // Stage 101 starts here, with the rewards a Rift Boss normally gives.
    r.queue.push('boon-boss', 'shop', 'doors');
    this.beginStage(RIFT_STAGES, RIFT_STAGES + 1);
    this.events.emit('riftChoice', {});
    return true;
  }
}

export { ESSENCE_UPGRADES, RIFT_SHOP, RIFT_DOORS };
