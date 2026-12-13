import { describe, expect, it } from 'vitest';
import { Decimal } from '../../src/core/bignum';
import { BOONS, FUSIONS, GUARDIAN_PERKS, GUARDIAN_SECOND_PERKS, MASTERY_LEVELS, RIFT, RIFT_BOSSES, RIFT_EVENTS, riftBossForStage } from '../../src/content/rift';
import { COMPANIONS } from '../../src/content/companions';
import { RiftSimulation } from '../../src/simulation/RiftSimulation';
import { activeMech, type RiftMech } from '../../src/simulation/rift/mechanics';
import { SAVE_VERSION, decodeSave, encodeSave } from '../../src/persistence/saveFormat';
import { createInitialState, type GameState, type RiftChoice } from '../../src/simulation/state';

function makeRift(guardian = 'ironheart-vanguard', tweak?: (main: GameState) => void): { sim: RiftSimulation; main: GameState } {
  const main = createInitialState(1);
  main.rebirths = 1;
  tweak?.(main);
  const sim = new RiftSimulation({ state: RiftSimulation.newRun(main, guardian, 1000), profile: main.riftProfile, now: () => 1000 });
  sim.start();
  return { sim, main };
}

function run(sim: RiftSimulation, seconds: number): void {
  for (let t = 0; t < seconds; t += 0.1) sim.tick(0.1);
}

function kill(sim: RiftSimulation): void {
  const m = sim.state.monster;
  if (!m) return;
  if (m.phase === 'spawning') run(sim, 1.5);
  const alive = sim.state.monster;
  if (alive && alive.phase === 'alive') sim.applyDamage(alive.maxHp.mul(1e6), false, true);
  run(sim, 0.6);
}

/** Puts the run at `stage` with its Rift Boss alive and every choice cleared. */
function reachBoss(sim: RiftSimulation, stage: number): void {
  sim.state.stage = stage - 1;
  sim.run.timer = 1e6;
  for (let i = 0; i < RIFT.monstersPerStage + 1 && sim.state.stage < stage; i++) {
    sim.run.choice = null;
    sim.run.queue = [];
    kill(sim);
  }
  sim.run.choice = null;
  sim.run.queue = [];
  run(sim, 1.5);
}

const mech = (sim: RiftSimulation): RiftMech => sim.riftMech as RiftMech;
const choice = (sim: RiftSimulation): RiftChoice | null => sim.run.choice;

describe('the full catalogue', () => {
  it('has about 105 Boons, 15 fusions whose parts exist, and every second perk is a Boon', () => {
    expect(BOONS.length).toBeGreaterThanOrEqual(100);
    expect(new Set(BOONS.map((b) => b.id)).size).toBe(BOONS.length);
    expect(FUSIONS).toHaveLength(15);
    for (const f of FUSIONS) for (const part of f.parts) expect(BOONS.some((b) => b.id === part)).toBe(true);
    for (const perk of Object.values(GUARDIAN_SECOND_PERKS)) expect(BOONS.some((b) => b.id === perk.boon)).toBe(true);
    expect(Object.keys(GUARDIAN_SECOND_PERKS).sort()).toEqual(Object.keys(GUARDIAN_PERKS).sort());
    expect(RIFT_EVENTS.length).toBeGreaterThanOrEqual(12);
  });

  it('there are ten distinct Rift Bosses, and the Deep Rift remixes them', () => {
    expect(new Set(RIFT_BOSSES.map((b) => b.mechanic)).size).toBe(10);
    expect(riftBossForStage(110)?.id).toBe('glyph-warden-deep');
    expect(riftBossForStage(190)?.id).toBe('eclipse-serpent-deep');
    expect(riftBossForStage(200)?.id).toBe('glyph-warden-deep');
    expect(riftBossForStage(200)!.tier).toBeGreaterThan(riftBossForStage(110)!.tier);
  });

  it('a fusion is found when both parts are held', () => {
    const { sim, main } = makeRift();
    const stamps: string[] = [];
    sim.events.on('riftStamp', ({ title }) => stamps.push(title));
    sim.run.choice = { kind: 'boon', options: ['crit-surge'], source: 'stage' };
    sim.chooseBoon('crit-surge');
    sim.run.choice = { kind: 'boon', options: ['echo-strike'], source: 'stage' };
    sim.chooseBoon('echo-strike');
    expect(sim.run.fusions).toContain('thunderclap');
    expect(main.riftProfile.fusions).toContain('thunderclap');
    expect(stamps.some((t) => t.includes('THUNDERCLAP'))).toBe(true);
  });

  it('Discount and Hollow Crown change what Guardian levels cost', () => {
    const { sim } = makeRift();
    sim.state.gold = new Decimal('1e12');
    const base = sim.quoteGuardian(1).cost;
    sim.run.boons.discount = 1;
    expect(sim.quoteGuardian(1).cost.lt(base)).toBe(true);
    sim.run.boons['hollow-crown'] = 1;
    expect(sim.quoteGuardian(1).cost.gt(base)).toBe(true);
  });

  it('Two for One gives two more picks and then blocks recruiting', () => {
    const { sim } = makeRift();
    sim.state.gold = new Decimal('1e12');
    sim.run.choice = { kind: 'boon', options: ['two-for-one'], source: 'stage' };
    sim.chooseBoon('two-for-one');
    expect(choice(sim)?.kind).toBe('boon');
    expect(sim.run.queue).toContain('boon-two');
    expect(sim.recruitCompanion(COMPANIONS[0].id)).toBe(false);
  });

  it('Living Clock makes stage timers four times longer', () => {
    const { sim } = makeRift();
    sim.run.boons['living-clock'] = 1;
    for (let i = 0; i < RIFT.monstersPerStage; i++) kill(sim);
    expect(sim.state.stage).toBe(2);
    expect(sim.run.timerMax).toBeGreaterThan(RIFT.stageSeconds * 3.5);
  });
});

describe('the new Rift Bosses', () => {
  it('each boss stage brings its own mechanic', () => {
    const kinds: Record<number, string> = { 40: 'hive', 50: 'sequence', 60: 'rune', 70: 'frost', 80: 'sequence', 90: 'serpent', 100: 'sovereign' };
    for (const [stage, kind] of Object.entries(kinds)) {
      const { sim } = makeRift();
      reachBoss(sim, Number(stage));
      expect(sim.state.monster?.riftBoss).toBe(riftBossForStage(Number(stage))!.id);
      expect(mech(sim)?.kind).toBe(kind);
    }
  });

  it('Hive Mother: popping every egg opens her; a hatch heals her', () => {
    const { sim } = makeRift();
    reachBoss(sim, 40);
    const m = sim.state.monster!;
    m.hp = m.maxHp.mul(0.5);
    run(sim, 1.2);
    const hive = mech(sim);
    if (hive.kind !== 'hive') throw new Error('hive');
    expect(hive.eggs.length).toBeGreaterThan(0);
    for (const egg of [...hive.eggs]) for (let i = 0; i < hive.need; i++) sim.riftInput({ kind: 'egg', id: egg.id });
    expect(hive.eggs).toHaveLength(0);
    run(sim, hive.spawnEvery + 0.2);
    const before = m.hp;
    run(sim, hive.hatch + 0.5);
    expect(hive.mistakes).toBeGreaterThan(0);
    expect(m.hp.gt(before.mul(0.98))).toBe(true);
  });

  it('Clockwork Titan: repeating the pattern opens the core; a wrong gear closes it', () => {
    const { sim } = makeRift();
    reachBoss(sim, 50);
    const seq = mech(sim);
    if (seq.kind !== 'sequence') throw new Error('sequence');
    expect(seq.phase).toBe('show');
    run(sim, seq.pattern.length * seq.step * seq.plays + 1.2);
    expect(seq.phase).toBe('input');
    for (const g of seq.pattern) expect(sim.riftInput({ kind: 'gear', index: g })).toBe(true);
    expect(seq.phase).toBe('open');
    run(sim, 5.2);
    run(sim, seq.pattern.length * seq.step + 1.2);
    expect(seq.phase).toBe('input');
    sim.riftInput({ kind: 'gear', index: (seq.pattern[0] + 1) % 4 });
    expect(seq.phase).toBe('closed');
    expect(seq.mistakes).toBe(1);
  });

  it('Void Weaver: the right rune breaks her shield, a wrong one keeps it', () => {
    const { sim } = makeRift();
    reachBoss(sim, 60);
    const rune = mech(sim);
    if (rune.kind !== 'rune') throw new Error('rune');
    run(sim, 3.5);
    expect(rune.phase).toBe('input');
    expect(sim.riftInput({ kind: 'rune', dirs: rune.rune === 'UL' ? 'UR' : 'UL' })).toBe(false);
    expect(rune.phase).toBe('shielded');
    run(sim, 1.6);
    run(sim, 3.5);
    expect(sim.riftInput({ kind: 'rune', dirs: rune.rune })).toBe(true);
    expect(rune.phase).toBe('open');
  });

  it('Frost Colossus: frozen taps do nothing until you mash free; orbs strip its armour', () => {
    const { sim } = makeRift();
    reachBoss(sim, 70);
    const frost = mech(sim);
    if (frost.kind !== 'frost') throw new Error('frost');
    run(sim, 2.2);
    expect(frost.orb).not.toBeNull();
    expect(sim.riftInput({ kind: 'orb' })).toBe(true);
    expect(frost.armour).toBe(2);
    frost.freezeIn = 0.05;
    run(sim, 0.2);
    expect(frost.frozen).toBeGreaterThan(0);
    expect(sim.tap()).toBeNull();
    const need = frost.mash;
    for (let i = 0; i < need; i++) sim.riftInput({ kind: 'mash' });
    expect(frost.frozen).toBe(0);
    run(sim, 0.4);
    expect(sim.tap()).not.toBeNull();
  });

  it('Bone Choir: three misses end the run', () => {
    const { sim } = makeRift();
    reachBoss(sim, 80);
    const seq = mech(sim);
    if (seq.kind !== 'sequence') throw new Error('sequence');
    for (let miss = 0; miss < 3 && !sim.run.over; miss++) {
      for (let i = 0; i < 100 && seq.phase !== 'input'; i++) run(sim, 0.1);
      sim.riftInput({ kind: 'gear', index: (seq.pattern[0] + 1) % 4 });
    }
    expect(sim.run.over?.reason).toBe('boss');
    expect(sim.run.over?.cause).toBe('Bone Choir');
    expect(sim.profile.hints).toContain('bone-choir');
  });

  it('Eclipse Serpent: tapping the safe side opens it for a counter', () => {
    const { sim } = makeRift();
    reachBoss(sim, 90);
    const snake = mech(sim);
    if (snake.kind !== 'serpent') throw new Error('serpent');
    run(sim, 2.2);
    expect(snake.side).not.toBeNull();
    expect(sim.riftInput({ kind: 'side', side: 1 - snake.side! })).toBe(true);
    run(sim, snake.warnFor + 0.2);
    expect(snake.counter).toBeGreaterThan(0);
  });

  it('Rift Sovereign: its phase follows its health', () => {
    const { sim } = makeRift();
    reachBoss(sim, 100);
    const sov = mech(sim);
    if (sov.kind !== 'sovereign') throw new Error('sovereign');
    expect(activeMech(sov).kind).toBe('glyph');
    const m = sim.state.monster!;
    m.hp = m.maxHp.mul(0.5);
    run(sim, 0.2);
    expect(sov.phase).toBe(2);
    expect(activeMech(sov).kind).toBe('storm');
    m.hp = m.maxHp.mul(0.1);
    run(sim, 0.2);
    expect(activeMech(sov).kind).toBe('sequence');
  });
});

describe('between stages and beyond 100', () => {
  it('Mystery doors open events, and events do what they say', () => {
    const { sim } = makeRift();
    sim.state.gold = new Decimal(1000);
    sim.run.choice = { kind: 'doors', doors: ['mystery', 'treasure', 'elite'] };
    sim.chooseDoor('mystery');
    expect(choice(sim)?.kind).toBe('event');
    sim.run.choice = { kind: 'event', event: 'altar' };
    expect(sim.chooseEvent('pay')).toBe(true);
    expect(sim.state.gold.toNumber()).toBe(500);
    const pick = choice(sim);
    expect(pick?.kind).toBe('boon');
    if (pick?.kind === 'boon') for (const id of pick.options) expect(BOONS.find((b) => b.id === id)?.rarity).toBe('legendary');
    sim.run.choice = { kind: 'event', event: 'trainer' };
    const level = sim.state.guardianLevel;
    sim.chooseEvent('train');
    expect(sim.state.guardianLevel).toBe(level + 10);
  });

  it('the Bazaar door opens the shop at a discount', () => {
    const { sim } = makeRift();
    sim.run.choice = { kind: 'doors', doors: ['shop', 'treasure', 'elite'] };
    sim.chooseDoor('shop');
    const shop = choice(sim);
    if (shop?.kind !== 'shop') throw new Error('shop');
    expect(new Decimal(shop.offers[0].price).lt(sim.shopPrice('reroll'))).toBe(true);
  });

  it('after stage 100 you can seal the Rift or go deeper', () => {
    const { sim, main } = makeRift();
    reachBoss(sim, 100);
    kill(sim);
    expect(choice(sim)?.kind).toBe('deep');
    expect(sim.chooseDeep(true)).toBe(true);
    expect(sim.run.deep).toBe(true);
    expect(sim.state.stage).toBe(101);
    expect(sim.run.over).toBeNull();
    expect(choice(sim)?.kind).toBe('boon');
    sim.abandon();
    expect(sim.run.over?.won).toBe(true);
    expect(main.riftProfile.history[0].stage).toBe(101);
  });

  it('sealing the Rift ends the run as a win with keys for the main game', () => {
    const { sim } = makeRift();
    reachBoss(sim, 100);
    kill(sim);
    sim.chooseDeep(false);
    expect(sim.run.over?.reason).toBe('won');
    expect(sim.run.over?.stage).toBe(100);
    expect(sim.run.over?.keys?.[4]).toBe(1);
  });
});

describe('Guardians, Practice and the record', () => {
  it('mastery grows from stages cleared, and level 2 adds the second perk', () => {
    const { sim, main } = makeRift('emberlord');
    for (let i = 0; i < RIFT.monstersPerStage * 2; i++) {
      sim.run.choice = null;
      kill(sim);
    }
    sim.abandon();
    expect(main.riftProfile.mastery.emberlord).toBe(2);
    main.riftProfile.mastery.emberlord = MASTERY_LEVELS[1];
    const next = RiftSimulation.newRun(main, 'emberlord', 5);
    expect(next.rift!.boons[GUARDIAN_SECOND_PERKS.emberlord.boon]).toBe(1);
  });

  it('Practice never fails the run, pays nothing and records nothing', () => {
    const main = createInitialState(1);
    main.rebirths = 1;
    const state = RiftSimulation.newPractice(main, 'ironheart-vanguard', 'storm-herald', 1000)!;
    const sim = new RiftSimulation({ state, profile: main.riftProfile, now: () => 1000 });
    sim.start();
    run(sim, 2);
    expect(sim.state.monster?.riftBoss).toBe('storm-herald');
    run(sim, 100);
    expect(sim.run.over?.practice).toBe(true);
    expect(sim.run.over?.essence).toBe(0);
    expect(main.riftProfile.history).toHaveLength(0);
    expect(main.riftProfile.bosses['storm-herald']).toBeUndefined();
  });

  it('the Rift record round-trips through the save, and older saves gain the new fields', () => {
    const main = createInitialState(1);
    main.riftProfile.fusions = ['inferno'];
    main.riftProfile.hints = ['hive-mother'];
    main.riftProfile.mastery = { emberlord: 55 };
    main.riftProfile.history = [{ stage: 42, guardian: 'emberlord', boons: { kindling: 2 }, fusions: [], grades: { 'glyph-warden': 'A' }, route: ['treasure'], reason: 'timer', cause: 'the collapse', seconds: 900, at: 1 }];
    main.riftProfile.bestSplits = [0, 30, 61];
    const back = decodeSave(encodeSave(main), 1_000_000, 10);
    expect(back.riftProfile.fusions).toEqual(['inferno']);
    expect(back.riftProfile.mastery.emberlord).toBe(55);
    expect(back.riftProfile.history[0].stage).toBe(42);
    expect(back.riftProfile.bestSplits).toEqual([0, 30, 61]);
    expect(SAVE_VERSION).toBe(31);
    // A record saved before stage 2 lacks the new fields; loading fills them in.
    (main as unknown as { riftProfile: unknown }).riftProfile = { essence: 7, essenceEarned: 7, runs: 1, wins: 0, bestStage: 12, upgrades: {}, bosses: {}, boonsSeen: [] };
    const migrated = decodeSave(encodeSave(main), 1_000_000, 10);
    expect(migrated.riftProfile.essence).toBe(7);
    expect(migrated.riftProfile.history).toEqual([]);
  });

  it('a run in progress keeps its new fields through the save', () => {
    const { sim } = makeRift();
    sim.run.fusions = ['glacier'];
    sim.run.counters = { sweep: 3 };
    sim.run.route = ['mystery'];
    sim.run.deep = true;
    const back = decodeSave(encodeSave(sim.state), 1_000_000, 10);
    expect(back.rift?.fusions).toEqual(['glacier']);
    expect(back.rift?.counters.sweep).toBe(3);
    expect(back.rift?.route).toEqual(['mystery']);
    expect(back.rift?.deep).toBe(true);
  });
});
