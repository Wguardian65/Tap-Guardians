import { describe, expect, it } from 'vitest';
import { Decimal } from '../../src/core/bignum';
import { BOONS, GUARDIAN_PERKS, RIFT, RIFT_BOSSES, riftBossForStage } from '../../src/content/rift';
import { ALL_GUARDIANS } from '../../src/content/characters';
import { RiftSimulation } from '../../src/simulation/RiftSimulation';
import { decodeRiftRun, decodeSave, encodeSave } from '../../src/persistence/saveFormat';
import { createInitialState, type GameState, type RiftChoice } from '../../src/simulation/state';

function makeRift(guardian = 'ironheart-vanguard', tweak?: (main: GameState) => void): { sim: RiftSimulation; main: GameState; clock: { t: number } } {
  const main = createInitialState(1);
  main.rebirths = 1;
  tweak?.(main);
  const clock = { t: 1000 };
  const sim = new RiftSimulation({ state: RiftSimulation.newRun(main, guardian, 1000), profile: main.riftProfile, now: () => clock.t });
  sim.start();
  return { sim, main, clock };
}

function run(sim: RiftSimulation, seconds: number, taps = 0): void {
  for (let t = 0; t < seconds; t += 0.1) {
    sim.tick(0.1);
    for (let i = 0; i < taps / 10; i++) sim.tap();
  }
}

/** Kills whatever is alive by brute force, through the normal damage path. */
function kill(sim: RiftSimulation): void {
  const m = sim.state.monster;
  if (!m) return;
  if (m.phase === 'spawning') run(sim, 1.5);
  const alive = sim.state.monster;
  if (alive && alive.phase === 'alive') sim.applyDamage(alive.maxHp.mul(1e6), false, true);
  run(sim, 0.6);
}

describe('Rift run basics', () => {
  it('a new run starts at stage 1 with the Guardian perk Boon and a running collapse timer', () => {
    const { sim } = makeRift('dawnforged-knight');
    expect(sim.state.stage).toBe(1);
    expect(sim.level(GUARDIAN_PERKS['dawnforged-knight'].boon)).toBe(1);
    expect(sim.run.timer).toBeGreaterThan(0);
    const before = sim.run.timer;
    run(sim, 2);
    expect(sim.run.timer).toBeLessThan(before);
  });

  it('every Guardian has a perk, and every perk is a real Boon', () => {
    for (const perk of Object.values(GUARDIAN_PERKS)) expect(BOONS.some((b) => b.id === perk.boon)).toBe(true);
    expect(Object.keys(GUARDIAN_PERKS).sort()).toEqual(ALL_GUARDIANS.map((c) => c.id).sort());
  });

  it('the run ends when the collapse timer runs out, and pays Essence for stages cleared', () => {
    const { sim } = makeRift();
    kill(sim);
    run(sim, RIFT.stageSeconds * 3);
    expect(sim.run.over?.reason).toBe('timer');
    expect(sim.state.monster).toBeNull();
    const ended = sim.run.over!;
    run(sim, 5);
    expect(sim.run.over).toEqual(ended);
  });

  it('ordinary stages advance after their monsters, with no stage boss', () => {
    const { sim } = makeRift();
    for (let i = 0; i < RIFT.monstersPerStage; i++) kill(sim);
    expect(sim.state.stage).toBe(2);
    expect(sim.state.boss.active).toBe(false);
  });
});

describe('Boon picks', () => {
  it('a pick opens after every third stage and pauses the run until chosen', () => {
    const { sim } = makeRift();
    for (let stage = 1; stage <= RIFT.pickEvery; stage++) for (let i = 0; i < RIFT.monstersPerStage; i++) kill(sim);
    const c = sim.run.choice;
    expect(c?.kind).toBe('boon');
    const timer = sim.run.timer;
    run(sim, 3);
    expect(sim.run.timer).toBe(timer);
    if (c?.kind !== 'boon') return;
    expect(sim.chooseBoon(c.options[0])).toBe(true);
    expect(sim.level(c.options[0])).toBeGreaterThanOrEqual(1);
    expect(sim.run.choice).toBeNull();
  });

  it('rerolls replace the options; banish removes one from the pool', () => {
    const { sim } = makeRift();
    sim.run.banishes = 1;
    for (let stage = 1; stage <= RIFT.pickEvery; stage++) for (let i = 0; i < RIFT.monstersPerStage; i++) kill(sim);
    const c = sim.run.choice;
    if (c?.kind !== 'boon') throw new Error('expected a pick');
    const first = [...c.options];
    expect(sim.reroll()).toBe(true);
    expect(sim.run.rerolls).toBe(RIFT.startRerolls - 1);
    expect(c.options.some((o) => !first.includes(o))).toBe(true);
    const gone = c.options[0];
    expect(sim.banish(gone)).toBe(true);
    expect(sim.run.banished).toContain(gone);
    expect(c.options).not.toContain(gone);
  });

  it('stat Boons evolve and raise the stat; picking one again goes up a level', () => {
    const { sim } = makeRift('ancient-champion');
    sim.state.guardianLevel = 50;
    sim.invalidate();
    const before = sim.guardianStats.tapDamage;
    sim.run.boons['heavy-hand'] = 1;
    sim.invalidate();
    const one = sim.guardianStats.tapDamage;
    sim.run.boons['heavy-hand'] = 3;
    sim.invalidate();
    expect(one.gt(before)).toBe(true);
    expect(sim.guardianStats.tapDamage.gt(one)).toBe(true);
  });
});

describe('Rift Bosses', () => {
  it('stage 10 is the Glyph Warden alone; its guard blocks most damage until the glyphs are tapped in order', () => {
    const { sim } = makeRift();
    sim.state.stage = 9;
    sim.run.timer = 1000;
    for (let i = 0; i < RIFT.monstersPerStage; i++) kill(sim);
    if (sim.run.choice?.kind === 'boon') sim.chooseBoon(sim.run.choice.options[0]);
    run(sim, 2);
    const m = sim.state.monster!;
    expect(sim.state.stage).toBe(10);
    expect(m.riftBoss).toBe('glyph-warden');
    expect(sim.state.boss.active).toBe(true);
    const hp = m.hp;
    sim.applyDamage(new Decimal(1000), false, false);
    const guarded = hp.sub(m.hp);
    run(sim, 2);
    const mech = sim.riftMech!;
    expect(mech.kind).toBe('glyph');
    if (mech.kind !== 'glyph') return;
    expect(mech.phase).toBe('show');
    expect(sim.riftGlyph(mech.glyphs.length - 1)).toBe(false);
    expect(mech.mistakes).toBe(1);
    run(sim, 3.5);
    for (let i = 0; i < mech.glyphs.length; i++) expect(sim.riftGlyph(i)).toBe(true);
    expect(mech.phase).toBe('open');
    const before = m.hp;
    sim.applyDamage(new Decimal(1000), false, false);
    expect(before.sub(m.hp).gt(guarded.mul(10))).toBe(true);
  });

  it('Mirror Twins: the fake heals, the real one takes taps', () => {
    const { sim } = makeRift();
    sim.state.stage = 19;
    sim.run.timer = 1000;
    for (let i = 0; i < RIFT.monstersPerStage; i++) kill(sim);
    sim.run.choice = null;
    sim.run.queue = [];
    run(sim, 2);
    const m = sim.state.monster!;
    expect(m.riftBoss).toBe('mirror-twins');
    const mech = sim.riftMech!;
    if (mech.kind !== 'twins') throw new Error('expected twins');
    m.hp = m.maxHp.mul(0.5);
    expect(sim.riftTwin(1 - mech.real)).toBe(false);
    expect(m.hp.gt(m.maxHp.mul(0.5))).toBe(true);
    const hp = m.hp;
    sim.riftTwin(mech.real);
    expect(m.hp.lt(hp)).toBe(true);
  });

  it('Storm Herald: a tap on the beat stuns it, an off-beat tap heals it', () => {
    const { sim } = makeRift();
    sim.state.stage = 29;
    sim.run.timer = 1000;
    for (let i = 0; i < RIFT.monstersPerStage; i++) kill(sim);
    sim.run.choice = null;
    sim.run.queue = [];
    run(sim, 1.2);
    const m = sim.state.monster!;
    expect(m.riftBoss).toBe('storm-herald');
    const mech = sim.riftMech!;
    if (mech.kind !== 'storm') throw new Error('expected storm');
    m.hp = m.maxHp.mul(0.5);
    run(sim, Math.max(0, sim.beatIn - 0.05));
    expect(sim.riftBeat()).toBe(true);
    expect(mech.stun).toBeGreaterThan(0);
    run(sim, mech.period / 2);
    const hp = m.hp;
    expect(sim.riftBeat()).toBe(false);
    expect(m.hp.gt(hp)).toBe(true);
  });

  it('a boss timeout ends the run, unless Borrowed Time saves it once', () => {
    const { sim } = makeRift();
    sim.run.boons['borrowed-time'] = 1;
    sim.state.stage = 9;
    sim.run.timer = 1000;
    for (let i = 0; i < RIFT.monstersPerStage; i++) kill(sim);
    sim.run.choice = null;
    sim.run.queue = [];
    run(sim, RIFT.bossSeconds + 3);
    expect(sim.run.over).toBeNull();
    expect(sim.run.used).toContain('borrowed-time');
    run(sim, 40);
    expect(sim.run.over?.reason).toBe('boss');
    expect(sim.run.over?.cause).toBe('Glyph Warden');
  });

  it('beating a Rift Boss grades it, records it, and queues a Boon, the shop and the doors', () => {
    const { sim, main } = makeRift();
    sim.state.stage = 9;
    sim.run.timer = 1000;
    for (let i = 0; i < RIFT.monstersPerStage; i++) kill(sim);
    sim.run.choice = null;
    sim.run.queue = [];
    run(sim, 2);
    kill(sim);
    expect(sim.run.bossesBeaten).toBe(1);
    expect('SABC').toContain(main.riftProfile.bosses['glyph-warden']);
    const choice = (): RiftChoice | null => sim.run.choice;
    expect(choice()?.kind).toBe('boon');
    const pick = choice();
    if (pick?.kind === 'boon') sim.chooseBoon(pick.options[0]);
    expect(choice()?.kind).toBe('shop');
    sim.state.gold = new Decimal('1e30');
    expect(sim.buy(0)).toBe(true);
    sim.leaveShop();
    expect(choice()?.kind).toBe('doors');
    const doors = choice();
    if (doors?.kind !== 'doors') throw new Error('expected doors');
    expect(doors.doors).toHaveLength(3);
    const door = doors.doors.find((d) => d !== 'mystery' && d !== 'shop' && d !== 'shrine') ?? doors.doors[0];
    expect(sim.chooseDoor(door)).toBe(true);
    expect(sim.run.door).toBe(door);
  });

  it('there is a Rift Boss every tenth stage up to 100', () => {
    for (let stage = 10; stage <= 100; stage += 10) expect(riftBossForStage(stage)).toBeDefined();
    expect(RIFT_BOSSES).toHaveLength(10);
  });
});

describe('Rift saves', () => {
  it('a run round-trips through the save format', () => {
    const { sim } = makeRift();
    for (let i = 0; i < 3; i++) kill(sim);
    sim.run.boons['rally'] = 2;
    const back = decodeSave(encodeSave(sim.state), 1_000_000, 10);
    expect(back.rift?.boons.rally).toBe(2);
    expect(back.rift?.guardian).toBe('ironheart-vanguard');
    expect(back.rift?.timer).toBeCloseTo(sim.run.timer);
  });

  it('a broken run is dropped, not fatal', () => {
    expect(decodeRiftRun({ guardian: 5 })).toBeNull();
    expect(decodeRiftRun('nope')).toBeNull();
  });

  it('the main save keeps the Rift record', () => {
    const main = createInitialState(1);
    main.riftProfile.essence = 42;
    main.riftProfile.bosses['glyph-warden'] = 'A';
    const back = decodeSave(encodeSave(main), 1_000_000, 10);
    expect(back.riftProfile.essence).toBe(42);
    expect(back.riftProfile.bosses['glyph-warden']).toBe('A');
    expect(back.rift).toBeNull();
  });
});

describe('Rift balance fixes (December 2026)', () => {
  it('skips a Boon pick when nothing is left to offer, instead of waiting forever', () => {
    const { sim } = makeRift();
    sim.run.banished.push(...BOONS.map((b) => b.id));
    sim.run.timer = 1000;
    for (let i = 0; i < RIFT.monstersPerStage * 4; i++) {
      kill(sim);
      expect(sim.run.choice?.kind).not.toBe('boon');
    }
    expect(sim.state.stage).toBeGreaterThanOrEqual(4);
  });

  it('a burn does not feed itself: its ticks are not multiplied again', () => {
    const { sim } = makeRift();
    sim.run.boons.kindling = 3;
    sim.run.boons.inferno = 1;
    sim.run.boons['hands-off'] = 1;
    const m = sim.state.monster!;
    run(sim, 1.6);
    m.maxHp = new Decimal('1e60');
    m.hp = m.maxHp;
    sim.applyDamage(new Decimal(1000), false, true);
    const burn = (sim as unknown as { burn: { perSecond: Decimal } }).burn;
    const first = burn.perSecond;
    run(sim, 3);
    expect(burn.perSecond.lte(first.mul(1.0001))).toBe(true);
  });

  it('Deep Rift health climbs faster the deeper the run goes', () => {
    expect(RIFT.deepRamp).toBeGreaterThan(1);
    expect(RIFT.deepCurve).toBeGreaterThan(1);
  });
});
