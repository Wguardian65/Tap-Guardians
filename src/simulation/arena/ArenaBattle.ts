import { ARENA, FRONT_ROLES, GUARDIAN_ATK, GUARDIAN_HP, fighterName, kitOf, seeded, starMultiplier, teamSynergies, type ArenaFighter, type ArenaKit, type ArenaTeam, type BotSkill } from '../../content/arena';
import { getCompanionDef } from '../../content/companions';
import { getCharacter } from '../../content/characters';
import { GUARDIAN_KIT_DEFS, type GuardianAllyWho, type GuardianKitDef, type GuardianUltStep, type GuardianWho } from '../../content/guardianKits';

/**
 * One Arena fight, 4 against 4. Deterministic for a given seed and the same taps/casts, stepped at a fixed rate
 * (`ARENA.stepSeconds`). Side 0 is the player; side 1 is a bot (`BotSkill`), and side 0 can be driven by a bot too
 * for simulations. Basic attacks run on timers; ultimates need a full energy bar, which attacks, hits and the
 * player's taps fill. The UI reads `units` and the events each `step` returns; it never changes the fight itself.
 */

export type Side = 0 | 1;
export type AttackKind = 'melee' | 'ranged' | 'magic';

interface Timed {
  mul: number;
  t: number;
}

export interface ArenaUnit {
  index: number;
  side: Side;
  slot: number;
  fighter: ArenaFighter;
  kit: ArenaKit;
  name: string;
  attackKind: AttackKind;
  maxHp: number;
  hp: number;
  atk: number;
  def: number;
  speed: number;
  crit: number;
  critDamage: number;
  pierce: number;
  energy: number;
  attackTimer: number;
  alive: boolean;
  shield: number;
  shieldT: number;
  stun: number;
  taunt: number;
  silence: number;
  atkBuffs: Timed[];
  takenBuffs: Timed[];
  burns: { dps: number; t: number; from: number }[];
  burnShown: number;
  attacks: number;
  /** Ultimate power from evolution. */
  ultPower: number;
  firstStrike: boolean;
  undying: boolean;
  healTimer: number;
  /** Bot: when a full bar may be spent. */
  readyAt: number;
  /** Battle time it fell (Infinity while standing), so a revive can pick the first to fall. */
  diedAt: number;
  /** A Guardian's own kit (null for companions). */
  gk: GuardianKitDef | null;
  firstStrikeMult: number;
  undyingShield: number;
}

export type ArenaEvent =
  | { type: 'hit'; from: number; to: number; amount: number; crit: boolean; source: 'attack' | 'ult' | 'burn' }
  | { type: 'attack'; from: number; to: number }
  | { type: 'ult'; from: number; name: string }
  | { type: 'heal'; to: number; amount: number }
  | { type: 'shield'; to: number; amount: number }
  | { type: 'stun'; to: number; seconds: number }
  | { type: 'taunt'; from: number; seconds: number }
  | { type: 'drain'; to: number; amount: number }
  | { type: 'survive'; who: number }
  | { type: 'revive'; who: number; by: number }
  | { type: 'death'; who: number }
  | { type: 'end'; winner: Side };

export interface ArenaBattleOptions {
  seed: number;
  /** Bot for side 1. */
  bot: BotSkill;
  /** Optional bot for side 0 (simulations and an auto mode); the player taps and casts otherwise. */
  auto?: BotSkill;
}

function attackKindOf(f: ArenaFighter, kit: ArenaKit): AttackKind {
  if (f.kind === 'companion') return getCompanionDef(f.id)?.attack ?? 'melee';
  const style = getCharacter(f.id)?.style;
  if (style === 'staff') return 'magic';
  if (style === 'bow') return 'ranged';
  return FRONT_ROLES.has(kit.role) || style === 'daggers' ? 'melee' : 'ranged';
}

export class ArenaBattle {
  readonly units: ArenaUnit[] = [];
  time = 0;
  over = false;
  winner: Side | null = null;
  private readonly rng: () => number;
  private readonly bots: [BotSkill | null, BotSkill];
  private readonly tapTimes: number[] = [];
  private tapsCounted = 0;
  /** Steps run so far. */
  steps = 0;
  /**
   * The player's inputs, for replays: [step, kind, unit] triples, kind 0 a counted tap and 1 a cast. Applying the
   * same inputs before the same steps of a battle with the same seed and teams plays the fight out again exactly.
   */
  readonly inputs: number[] = [];

  constructor(player: ArenaTeam, enemy: ArenaTeam, options: ArenaBattleOptions) {
    this.rng = seeded(options.seed);
    this.bots = [options.auto ?? null, options.bot];
    [player, enemy].forEach((team, side) => team.fighters.forEach((f, slot) => this.units.push(this.makeUnit(f, side as Side, slot))));
    this.synergies = [teamSynergies(player).map((x) => x.id), teamSynergies(enemy).map((x) => x.id)];
    this.units.forEach((u) => this.applySynergies(u, this.synergies[u.side]));
  }

  /** Active synergy ids for each side. */
  readonly synergies: [string[], string[]];

  private applySynergies(u: ArenaUnit, ids: string[]): void {
    for (const id of ids) {
      switch (id) {
        case 'shield-wall':
          u.takenBuffs.push({ mul: 0.88, t: Infinity });
          break;
        case 'arcane-circle':
          u.ultPower *= 1.25;
          break;
        case 'hunters-mark':
          u.crit += 0.1;
          break;
        case 'vanguard':
          u.maxHp *= 1.1;
          u.hp = u.maxHp;
          break;
        case 'balanced':
          u.energy = Math.min(ARENA.energyMax, u.energy + 10);
          break;
      }
    }
  }

  private makeUnit(f: ArenaFighter, side: Side, slot: number): ArenaUnit {
    const kit = kitOf(f);
    const m = starMultiplier(f.stars);
    const lead = f.kind === 'guardian';
    let maxHp = kit.hp * m * (lead ? GUARDIAN_HP : 1);
    let crit = kit.crit;
    let critDamage = kit.critDamage;
    let speed = kit.speed;
    let energy = 0;
    const id = kit.id;
    const gk = lead ? (GUARDIAN_KIT_DEFS[f.id] ?? GUARDIAN_KIT_DEFS[kit.id.slice(2)] ?? null) : null;
    const st = gk?.passive.stats ?? {};
    const fx = gk?.passive.effect;
    const atkMul = st.atk ?? 1;
    maxHp *= st.hp ?? 1;
    speed *= st.speed ?? 1;
    crit += st.crit ?? 0;
    critDamage += st.critDamage ?? 0;
    energy = st.energy ?? 0;
    if (id === 'vex-shadow-archer') crit += 0.15;
    if (id === 'ysolde-glassmaiden') critDamage += 0.3;
    const ultPower = ARENA.evolutionUlt[f.evolution] ?? 1;
    if (f.evolution >= 3) energy = Math.max(energy, ARENA.transcendentEnergy);
    return {
      index: this.units.length,
      side,
      slot,
      fighter: f,
      kit,
      name: fighterName(f),
      attackKind: attackKindOf(f, kit),
      maxHp,
      hp: maxHp,
      atk: kit.atk * m * (lead ? GUARDIAN_ATK : 1) * atkMul,
      def: kit.def + (st.def ?? 0),
      speed,
      crit,
      critDamage,
      pierce: st.pierce ?? 0,
      energy,
      // Stagger the opening swings a little so both lines don't strike on the same frame.
      attackTimer: speed * (0.35 + 0.1 * slot + 0.05 * side),
      alive: true,
      shield: 0,
      shieldT: 0,
      stun: 0,
      taunt: 0,
      silence: 0,
      atkBuffs: [],
      takenBuffs: id === 'thorne-iron-sentinel' ? [{ mul: 0.9, t: Infinity }] : [],
      burns: [],
      burnShown: 0,
      attacks: 0,
      ultPower,
      firstStrike: id === 'kael-bladeborn' || fx?.kind === 'firstStrike',
      undying: id === 'orin-the-unbroken' || fx?.kind === 'undying',
      healTimer: id === 'aurelion-sunforged' ? 1 : 4,
      readyAt: Infinity,
      diedAt: Infinity,
      gk,
      firstStrikeMult: fx?.kind === 'firstStrike' ? fx.mult : 3,
      undyingShield: fx?.kind === 'undying' ? fx.shield : 0.25,
    };
  }

  // ---------------------------------------------------------------- queries

  side(side: Side): ArenaUnit[] {
    return this.units.filter((u) => u.side === side);
  }

  alive(side: Side): ArenaUnit[] {
    return this.units.filter((u) => u.side === side && u.alive);
  }

  canCast(index: number): boolean {
    const u = this.units[index];
    return !!u && !this.over && u.alive && u.stun <= 0 && u.energy >= ARENA.energyMax;
  }

  /** Share of a side's total health left (0–1). */
  health(side: Side): number {
    const all = this.side(side);
    return all.reduce((a, u) => a + Math.max(0, u.hp), 0) / all.reduce((a, u) => a + u.maxHp, 0);
  }

  // ---------------------------------------------------------------- player input

  /** A tap from the player: charges every living ally's ultimate, up to `maxTapsPerSecond` taps a second. */
  tap(): boolean {
    if (this.over) return false;
    while (this.tapTimes.length && this.tapTimes[0]! <= this.time - 1) this.tapTimes.shift();
    if (this.tapTimes.length >= ARENA.maxTapsPerSecond) return false;
    this.tapTimes.push(this.time);
    this.tapsCounted++;
    this.inputs.push(this.steps, 0, 0);
    this.charge(0, ARENA.energyPerTap);
    return true;
  }

  get taps(): number {
    return this.tapsCounted;
  }

  /** Fires a ready ultimate; returns its events (empty when it cannot fire). */
  cast(index: number): ArenaEvent[] {
    if (!this.canCast(index)) return [];
    this.inputs.push(this.steps, 1, index);
    const out: ArenaEvent[] = [];
    this.fireUlt(this.units[index]!, out);
    this.checkEnd(out);
    return out;
  }

  // ---------------------------------------------------------------- stepping

  step(): ArenaEvent[] {
    const out: ArenaEvent[] = [];
    if (this.over) return out;
    const dt = ARENA.stepSeconds;
    this.steps++;
    this.time = this.steps * dt;
    for (const side of [0, 1] as const) {
      const bot = this.bots[side];
      this.charge(side, (ARENA.energyPerSecond + (bot ? bot.tapsPerSecond * ARENA.energyPerTap : 0)) * dt);
    }
    for (const u of this.units) {
      if (!u.alive) continue;
      this.tickTimers(u, dt, out);
      if (!u.alive) continue;
      if (u.stun > 0) continue;
      u.attackTimer -= dt;
      if (u.attackTimer <= 0) {
        u.attackTimer += u.speed;
        this.basicAttack(u, out);
        if (this.over) return out;
      }
    }
    for (const side of [0, 1] as const) if (this.bots[side]) this.botCasts(side, out);
    this.checkEnd(out);
    if (!this.over && this.time >= ARENA.fightSeconds) {
      // Time: the side with more health left wins; a tie goes to the defender.
      this.finish(this.health(0) > this.health(1) ? 0 : 1, out);
    }
    return out;
  }

  private tickTimers(u: ArenaUnit, dt: number, out: ArenaEvent[]): void {
    u.stun = Math.max(0, u.stun - dt);
    u.taunt = Math.max(0, u.taunt - dt);
    u.silence = Math.max(0, u.silence - dt);
    if (u.shieldT > 0) {
      u.shieldT -= dt;
      if (u.shieldT <= 0) u.shield = 0;
    }
    u.atkBuffs = u.atkBuffs.filter((b) => (b.t -= dt) > 0);
    u.takenBuffs = u.takenBuffs.filter((b) => (b.t -= dt) > 0);
    if (u.burns.length) {
      let burn = 0;
      let from = -1;
      for (const b of u.burns) {
        burn += b.dps * dt;
        b.t -= dt;
        from = b.from;
      }
      u.burns = u.burns.filter((b) => b.t > 0);
      u.burnShown += this.applyDamage(u, burn * (1 - u.def * 0.5), out);
      if (u.burnShown >= u.maxHp * 0.02 || !u.burns.length) {
        if (u.burnShown > 0) out.push({ type: 'hit', from, to: u.index, amount: Math.round(u.burnShown), crit: false, source: 'burn' });
        u.burnShown = 0;
      }
    }
    if (u.kit.id === 'aurelion-sunforged' && u.alive && u.hp < u.maxHp / 2) {
      u.healTimer -= dt;
      if (u.healTimer <= 0) {
        u.healTimer += 1;
        this.heal(u, u.maxHp * 0.03, out);
      }
    }
    const fx = u.gk?.passive.effect;
    if (fx && u.alive && (fx.kind === 'regen' || fx.kind === 'allyRegen')) {
      if (fx.kind === 'allyRegen' || !fx.below || u.hp < u.maxHp * fx.below) {
        u.healTimer -= dt;
        if (u.healTimer <= 0) {
          u.healTimer += fx.interval;
          if (fx.kind === 'regen') this.heal(u, u.maxHp * fx.pct, out);
          else {
            const hurt = this.alive(u.side).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
            if (hurt && hurt.hp < hurt.maxHp) this.heal(hurt, hurt.maxHp * fx.pct, out);
          }
        }
      }
    }
    if (u.kit.id === 'sylvara-thornwarden' && u.alive) {
      u.healTimer -= dt;
      if (u.healTimer <= 0) {
        u.healTimer += 4;
        const hurt = this.alive(u.side).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
        if (hurt && hurt.hp < hurt.maxHp) this.heal(hurt, hurt.maxHp * 0.05, out);
      }
    }
  }

  private charge(side: Side, amount: number): void {
    for (const u of this.units) if (u.side === side && u.alive && u.silence <= 0) u.energy = Math.min(ARENA.energyMax, u.energy + amount);
  }

  private gain(u: ArenaUnit, amount: number): void {
    if (u.alive && u.silence <= 0) u.energy = Math.min(ARENA.energyMax, u.energy + amount);
  }

  private botCasts(side: Side, out: ArenaEvent[]): void {
    const bot = this.bots[side]!;
    for (const u of this.units) {
      if (u.side !== side || !u.alive) continue;
      if (u.energy < ARENA.energyMax || u.stun > 0) {
        u.readyAt = Infinity;
        continue;
      }
      if (u.readyAt === Infinity) u.readyAt = this.time + bot.reaction * (0.6 + this.rng() * 0.8);
      if (this.time < u.readyAt) continue;
      // Healers hold their heal until someone needs it (or a few seconds pass).
      const healer = u.kit.id === 'sylvara-thornwarden' || !!u.gk?.ult.steps.every((st) => st.do === 'heal' || st.do === 'shield' || st.do === 'energy');
      if (healer && this.time < u.readyAt + 4 && this.alive(side).every((a) => a.hp / a.maxHp > 0.7)) continue;
      this.fireUlt(u, out);
      if (this.over) return;
    }
  }

  // ---------------------------------------------------------------- combat

  private enemiesOf(u: ArenaUnit): ArenaUnit[] {
    return this.alive(u.side === 0 ? 1 : 0);
  }

  private pickTarget(u: ArenaUnit): ArenaUnit | undefined {
    const enemies = this.enemiesOf(u);
    if (!enemies.length) return undefined;
    const taunting = enemies.filter((e) => e.taunt > 0);
    if (taunting.length) return taunting[0];
    switch (u.kit.targeting) {
      case 'lowest':
        return enemies.reduce((a, b) => (b.hp / b.maxHp < a.hp / a.maxHp ? b : a));
      case 'carry':
        return enemies.reduce((a, b) => (this.attackOf(b) > this.attackOf(a) ? b : a));
      case 'random':
        return enemies[Math.floor(this.rng() * enemies.length) % enemies.length];
      default: {
        const front = enemies.filter((e) => FRONT_ROLES.has(e.kit.role));
        return (front.length ? front : enemies)[0];
      }
    }
  }

  /** Damage multiplier in Overtime (1 before it). */
  get overtime(): number {
    const from = ARENA.overtimeFrom;
    if (this.time <= from) return 1;
    return 1 + ((ARENA.overtimeMax - 1) * (this.time - from)) / (ARENA.fightSeconds - from);
  }

  private attackOf(u: ArenaUnit): number {
    let atk = u.atkBuffs.reduce((a, b) => a * b.mul, u.atk);
    const fx = u.gk?.passive.effect;
    if (fx?.kind === 'rage') atk *= 1 + fx.per * Math.floor((10 * (u.maxHp - u.hp)) / u.maxHp);
    return atk;
  }

  private takenOf(u: ArenaUnit): number {
    let mul = u.takenBuffs.reduce((a, b) => a * b.mul, 1);
    // Malachar's Bone Ward: allies near death take less.
    if (u.hp < u.maxHp * 0.3 && this.units.some((a) => a.side === u.side && a.alive && a.kit.id === 'malachar-bonewarden')) mul *= 0.8;
    for (const a of this.units) {
      const fx = a.gk?.passive.effect;
      if (fx?.kind === 'auraTaken' && a.side === u.side && a.alive) mul *= fx.mul;
    }
    return mul;
  }

  private critChance(u: ArenaUnit): number {
    const lyra = this.units.some((a) => a.side === u.side && a.alive && a.kit.id === 'lyra-moonweaver');
    let aura = 0;
    for (const a of this.units) {
      const fx = a.gk?.passive.effect;
      if (fx?.kind === 'auraCrit' && a.side === u.side && a.alive) aura += fx.crit;
    }
    return u.crit + (lyra ? 0.12 : 0) + aura;
  }

  /** Deals a hit of `mult` × attack. Returns the damage done to health. */
  private strike(src: ArenaUnit, tgt: ArenaUnit, mult: number, source: 'attack' | 'ult', out: ArenaEvent[], forceCrit = false): number {
    const fx = src.gk?.passive.effect;
    if (fx?.kind === 'execute' && tgt.hp < tgt.maxHp * fx.below) mult *= fx.mult;
    const crit = forceCrit || this.rng() < this.critChance(src);
    const variance = 0.92 + this.rng() * 0.16;
    const raw = this.attackOf(src) * mult * (crit ? src.critDamage : 1) * variance * this.overtime;
    const def = Math.min(0.6, tgt.def * (1 - src.pierce));
    const dealt = this.applyDamage(tgt, raw * (1 - def), out);
    out.push({ type: 'hit', from: src.index, to: tgt.index, amount: Math.round(dealt), crit, source });
    if (src.kit.id === 'darius-soul-knight' && source === 'attack' && dealt > 0) this.heal(src, dealt * 0.3, out);
    if (fx?.kind === 'lifesteal' && source === 'attack' && dealt > 0) this.heal(src, dealt * fx.share, out);
    const thorns = tgt.gk?.passive.effect;
    if (thorns?.kind === 'thorns' && source === 'attack' && dealt > 0 && src.alive) {
      const back = this.applyDamage(src, dealt * thorns.share, out);
      if (back > 0) out.push({ type: 'hit', from: tgt.index, to: src.index, amount: Math.round(back), crit: false, source: 'attack' });
    }
    if (tgt.alive) this.gain(tgt, ARENA.energyWhenHit);
    return dealt;
  }

  /** Shields soak first. Handles Orin's Unbroken and deaths. */
  private applyDamage(tgt: ArenaUnit, amount: number, out: ArenaEvent[]): number {
    if (!tgt.alive || amount <= 0) return 0;
    let dmg = amount * this.takenOf(tgt);
    if (tgt.shield > 0) {
      const soak = Math.min(tgt.shield, dmg);
      tgt.shield -= soak;
      dmg -= soak;
    }
    const before = tgt.hp;
    tgt.hp -= dmg;
    if (tgt.hp <= 0) {
      if (tgt.undying) {
        tgt.undying = false;
        tgt.hp = 1;
        this.addShield(tgt, tgt.maxHp * tgt.undyingShield, 6, out);
        out.push({ type: 'survive', who: tgt.index });
      } else {
        tgt.hp = 0;
        tgt.alive = false;
        tgt.diedAt = this.time;
        tgt.energy = 0;
        tgt.burns = [];
        out.push({ type: 'death', who: tgt.index });
        for (const m of this.units) {
          if (!m.alive || m.side === tgt.side) continue;
          if (m.kit.id === 'morrigan-void-regent') this.gain(m, 40);
          const fx = m.gk?.passive.effect;
          if (fx?.kind === 'onKill') {
            this.gain(m, fx.energy);
            if (fx.heal) this.heal(m, m.maxHp * fx.heal, out);
          }
        }
      }
    }
    return Math.max(0, before - Math.max(0, tgt.hp));
  }

  private heal(u: ArenaUnit, amount: number, out: ArenaEvent[]): void {
    if (!u.alive || amount <= 0) return;
    const before = u.hp;
    u.hp = Math.min(u.maxHp, u.hp + amount);
    if (u.hp > before) out.push({ type: 'heal', to: u.index, amount: Math.round(u.hp - before) });
  }

  private addShield(u: ArenaUnit, amount: number, seconds: number, out: ArenaEvent[]): void {
    u.shield = Math.max(u.shield, amount);
    u.shieldT = Math.max(u.shieldT, seconds);
    out.push({ type: 'shield', to: u.index, amount: Math.round(amount) });
  }

  private stunUnit(u: ArenaUnit, seconds: number, out: ArenaEvent[]): void {
    if (!u.alive) return;
    u.stun = Math.max(u.stun, seconds);
    out.push({ type: 'stun', to: u.index, seconds });
  }

  private burn(src: ArenaUnit, tgt: ArenaUnit, total: number, seconds: number): void {
    if (tgt.alive) tgt.burns.push({ dps: total / seconds, t: seconds, from: src.index });
  }

  private basicAttack(u: ArenaUnit, out: ArenaEvent[]): void {
    const tgt = this.pickTarget(u);
    if (!tgt) return;
    u.attacks++;
    out.push({ type: 'attack', from: u.index, to: tgt.index });
    let mult = 1;
    if (u.firstStrike) {
      u.firstStrike = false;
      mult = u.firstStrikeMult;
    }
    this.strike(u, tgt, mult, 'attack', out);
    this.gain(u, ARENA.energyPerAttack);
    const fx = u.gk?.passive.effect;
    if (fx?.kind === 'everyN' && u.attacks % fx.n === 0) {
      if (fx.burn) this.burn(u, tgt, this.attackOf(u) * fx.burn, 3);
      if (fx.stun) this.stunUnit(tgt, fx.stun, out);
      if (fx.weaken && tgt.alive) tgt.atkBuffs.push({ mul: fx.weaken, t: 3 });
      if (fx.bounce) {
        const others = this.enemiesOf(u).filter((e) => e !== tgt);
        if (others.length) this.strike(u, others[Math.floor(this.rng() * others.length) % others.length]!, fx.bounce, 'attack', out);
      }
      if (fx.allyEnergy) {
        const allies = this.alive(u.side).filter((a) => a !== u);
        if (allies.length) this.gain(allies[Math.floor(this.rng() * allies.length) % allies.length]!, fx.allyEnergy);
      }
    }
    switch (u.kit.id) {
      case 'seraphina-flamecaller':
        this.burn(u, tgt, this.attackOf(u) * 0.45, 3);
        break;
      case 'brannoc-stormhound':
        if (u.attacks % 6 === 0) this.stunUnit(tgt, 0.7, out);
        break;
      case 'veyra-stormcaller':
        if (u.attacks % 2 === 0) {
          const others = this.enemiesOf(u).filter((e) => e !== tgt);
          if (others.length) this.strike(u, others[Math.floor(this.rng() * others.length) % others.length]!, 0.7, 'attack', out);
        }
        break;
      case 'nerith-tidecaller': {
        const allies = this.alive(u.side).filter((a) => a !== u);
        if (allies.length) this.gain(allies[Math.floor(this.rng() * allies.length) % allies.length]!, 6);
        break;
      }
    }
  }

  private randomEnemies(u: ArenaUnit, count: number, distinct: boolean): ArenaUnit[] {
    const out: ArenaUnit[] = [];
    const pool = this.enemiesOf(u);
    for (let i = 0; i < count && pool.length; i++) {
      const pick = pool[Math.floor(this.rng() * pool.length) % pool.length]!;
      out.push(pick);
      if (distinct) pool.splice(pool.indexOf(pick), 1);
    }
    return out;
  }

  private fireUlt(u: ArenaUnit, out: ArenaEvent[]): void {
    u.energy = 0;
    u.readyAt = Infinity;
    out.push({ type: 'ult', from: u.index, name: u.kit.ult.name });
    const k = u.ultPower;
    const target = () => this.pickTarget(u);
    const allies = () => this.alive(u.side);
    const enemies = () => this.enemiesOf(u);
    switch (u.kit.id) {
      case 'kael-bladeborn': {
        const t = target();
        if (t) this.strike(u, t, 3.6 * k, 'ult', out);
        u.atkBuffs.push({ mul: 1.3, t: 6 });
        break;
      }
      case 'lyra-moonweaver':
        for (const a of allies()) this.addShield(a, a.maxHp * 0.3 * k, 8, out);
        break;
      case 'thorne-iron-sentinel':
        u.taunt = 5;
        out.push({ type: 'taunt', from: u.index, seconds: 5 });
        this.addShield(u, u.maxHp * 0.24 * k, 6, out);
        break;
      case 'seraphina-flamecaller':
        for (const e of enemies()) {
          this.strike(u, e, 1.9 * k, 'ult', out);
          this.burn(u, e, this.attackOf(u) * 1.6 * k, 4);
        }
        break;
      case 'vex-shadow-archer':
        for (const e of this.randomEnemies(u, 5, false)) if (e.alive) this.strike(u, e, 1.15 * k, 'ult', out);
        break;
      case 'darius-soul-knight': {
        const t = target();
        if (t) this.heal(u, this.strike(u, t, 3.4 * k, 'ult', out) * 0.8, out);
        break;
      }
      case 'brannoc-stormhound':
        for (const e of this.randomEnemies(u, 3, true)) {
          this.strike(u, e, 1.5 * k, 'ult', out);
          this.stunUnit(e, 1.2, out);
        }
        break;
      case 'sylvara-thornwarden':
        for (const a of allies()) this.heal(a, a.maxHp * 0.15 * k, out);
        for (const e of this.randomEnemies(u, 2, true)) this.stunUnit(e, 1.2, out);
        break;
      case 'nerith-tidecaller':
        for (const e of enemies()) {
          this.strike(u, e, 1.25 * k, 'ult', out);
          e.atkBuffs.push({ mul: 0.75, t: 5 });
          const drained = Math.min(e.energy, 20);
          e.energy -= drained;
          if (drained > 0) out.push({ type: 'drain', to: e.index, amount: drained });
        }
        break;
      case 'ysolde-glassmaiden': {
        const list = enemies();
        const t = list.length ? list.reduce((a, b) => (this.attackOf(b) > this.attackOf(a) ? b : a)) : undefined;
        if (t) this.strike(u, t, 2.6 * k, 'ult', out, true);
        break;
      }
      case 'orin-the-unbroken':
        u.taunt = 3;
        out.push({ type: 'taunt', from: u.index, seconds: 3 });
        u.takenBuffs.push({ mul: 0.7, t: 6 });
        this.heal(u, u.maxHp * 0.1 * k, out);
        break;
      case 'morrigan-void-regent': {
        const t = target();
        if (t) this.strike(u, t, 3.3 * k, 'ult', out);
        const list = enemies();
        if (list.length) {
          const loud = list.reduce((a, b) => (b.energy > a.energy ? b : a));
          if (loud.energy > 0) out.push({ type: 'drain', to: loud.index, amount: Math.round(loud.energy) });
          loud.energy = 0;
          loud.silence = 3;
        }
        break;
      }
      case 'aurelion-sunforged': {
        const t = target();
        if (t) this.strike(u, t, 2.4 * k, 'ult', out);
        for (const a of allies()) a.atkBuffs.push({ mul: 1.25, t: 5 });
        break;
      }
      case 'veyra-stormcaller':
        for (const e of this.randomEnemies(u, 6, false)) {
          if (!e.alive) continue;
          this.strike(u, e, 1.1 * k, 'ult', out);
          if (this.rng() < 0.3) this.stunUnit(e, 0.6, out);
        }
        break;
      case 'malachar-bonewarden': {
        const fallen = this.units.filter((a) => a.side === u.side && !a.alive).sort((a, b) => a.diedAt - b.diedAt)[0];
        if (fallen) {
          fallen.alive = true;
          fallen.hp = fallen.maxHp * 0.4 * Math.min(1.5, k);
          fallen.diedAt = Infinity;
          fallen.energy = 0;
          fallen.stun = 0;
          fallen.attackTimer = fallen.speed;
          out.push({ type: 'revive', who: fallen.index, by: u.index });
        } else for (const a of allies()) this.addShield(a, a.maxHp * 0.2 * k, 8, out);
        break;
      }
      default:
        if (u.gk) this.guardianUlt(u, u.gk, out);
        break;
    }
  }

  /** Runs a Guardian's ultimate from its kit data. */
  private guardianUlt(u: ArenaUnit, gk: GuardianKitDef, out: ArenaEvent[]): void {
    const k = u.ultPower * gk.power;
    const main = this.pickTarget(u);
    const enemiesWho = (who: GuardianWho): ArenaUnit[] => {
      const list = this.enemiesOf(u);
      if (!list.length) return [];
      switch (who) {
        case 'target':
          return main && main.alive ? [main] : [this.pickTarget(u)!].filter(Boolean);
        case 'all':
          return list;
        case 'front': {
          const front = list.filter((e) => FRONT_ROLES.has(e.kit.role));
          return front.length ? front : list;
        }
        case 'lowest':
          return [list.reduce((a, b) => (b.hp / b.maxHp < a.hp / a.maxHp ? b : a))];
        case 'carry':
          return [list.reduce((a, b) => (this.attackOf(b) > this.attackOf(a) ? b : a))];
        case 'random':
          return [list[Math.floor(this.rng() * list.length) % list.length]!];
      }
    };
    const alliesWho = (who: GuardianAllyWho): ArenaUnit[] => {
      if (who === 'self') return u.alive ? [u] : [];
      const list = this.alive(u.side);
      if (who === 'allies') return list;
      return list.length ? [list.reduce((a, b) => (b.hp / b.maxHp < a.hp / a.maxHp ? b : a))] : [];
    };
    for (const st of gk.ult.steps as GuardianUltStep[]) {
      switch (st.do) {
        case 'hit':
          for (let i = 0; i < (st.times ?? 1); i++) {
            for (const e of enemiesWho(st.who)) {
              if (!e.alive) continue;
              const mult = st.mult * k * (st.execute && e.hp < e.maxHp * 0.35 ? 1 + st.execute : 1);
              const dealt = this.strike(u, e, mult, 'ult', out, !!st.crit);
              if (st.lifesteal && dealt > 0) this.heal(u, dealt * st.lifesteal, out);
              if (!e.alive) continue;
              if (st.burn) this.burn(u, e, this.attackOf(u) * st.burn * k, 3);
              if (st.stun && this.rng() < (st.stunChance ?? 1)) this.stunUnit(e, st.stun, out);
              if (st.weaken) e.atkBuffs.push({ mul: st.weaken, t: 5 });
            }
          }
          break;
        case 'shield':
          for (const a of alliesWho(st.who)) this.addShield(a, a.maxHp * st.pct * k, st.sec, out);
          break;
        case 'heal':
          for (const a of alliesWho(st.who)) this.heal(a, a.maxHp * st.pct * k, out);
          break;
        case 'buff':
          for (const a of alliesWho(st.who)) {
            if (st.atk) a.atkBuffs.push({ mul: st.atk, t: st.sec });
            if (st.taken) a.takenBuffs.push({ mul: st.taken, t: st.sec });
          }
          break;
        case 'taunt':
          u.taunt = Math.max(u.taunt, st.sec);
          out.push({ type: 'taunt', from: u.index, seconds: st.sec });
          break;
        case 'drain': {
          const list = this.enemiesOf(u);
          const hit = st.who === 'all' ? list : list.length ? [list.reduce((a, b) => (b.energy > a.energy ? b : a))] : [];
          for (const e of hit) {
            const drained = Math.min(e.energy, st.energy);
            e.energy -= drained;
            if (drained > 0) out.push({ type: 'drain', to: e.index, amount: Math.round(drained) });
            if (st.silence) e.silence = Math.max(e.silence, st.silence);
          }
          break;
        }
        case 'energy':
          for (const a of this.alive(u.side)) if (a !== u) this.gain(a, st.amount);
          break;
        case 'revive': {
          const fallen = this.units.filter((a) => a.side === u.side && !a.alive).sort((a, b) => a.diedAt - b.diedAt)[0];
          if (fallen) {
            fallen.alive = true;
            fallen.hp = fallen.maxHp * st.pct * Math.min(1.5, k);
            fallen.diedAt = Infinity;
            fallen.energy = 0;
            fallen.stun = 0;
            fallen.attackTimer = fallen.speed;
            out.push({ type: 'revive', who: fallen.index, by: u.index });
          } else for (const a of this.alive(u.side)) this.addShield(a, a.maxHp * 0.2 * k, 8, out);
          break;
        }
      }
    }
  }

  private checkEnd(out: ArenaEvent[]): void {
    if (this.over) return;
    const a = this.alive(0).length;
    const b = this.alive(1).length;
    if (a && b) return;
    this.finish(a ? 0 : 1, out);
  }

  private finish(winner: Side, out: ArenaEvent[]): void {
    this.over = true;
    this.winner = winner;
    out.push({ type: 'end', winner });
  }

  /** Runs to the end with no player input (side 0 needs `auto`). For tests and balance runs. */
  runToEnd(): Side {
    let guard = 0;
    while (!this.over && guard++ < 10000) this.step();
    return this.winner ?? 1;
  }
}

/**
 * Plays a recorded fight back: a fresh battle with the same teams and seed, fed the recorded inputs before the
 * steps they came before.
 */
export class ArenaReplay {
  readonly battle: ArenaBattle;
  private readonly inputs: readonly number[];
  private next = 0;

  constructor(player: ArenaTeam, enemy: ArenaTeam, seed: number, bot: BotSkill, inputs: readonly number[]) {
    this.battle = new ArenaBattle(player, enemy, { seed, bot });
    this.inputs = inputs;
  }

  /** One step, with any inputs that came before it. */
  step(): ArenaEvent[] {
    const out: ArenaEvent[] = [];
    const b = this.battle;
    while (this.next + 2 < this.inputs.length && this.inputs[this.next]! <= b.steps) {
      const kind = this.inputs[this.next + 1];
      const unit = this.inputs[this.next + 2]!;
      if (kind === 0) b.tap();
      else out.push(...b.cast(unit));
      this.next += 3;
    }
    if (!b.over) out.push(...b.step());
    return out;
  }
}
