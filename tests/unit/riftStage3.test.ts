import { describe, expect, it } from 'vitest';
import { COMPANIONS } from '../../src/content/companions';
import { getBoon, CHALLENGES, HEAT_MAX, HEAT_MODS, MUTATORS, RIFT, codexSets, dailyRift, heatOf, isoWeek, weeklyMutator } from '../../src/content/rift';
import { getTitleDef } from '../../src/content/titles';
import { RiftSimulation, type RiftRunOptions } from '../../src/simulation/RiftSimulation';
import { SAVE_VERSION, decodeSave, encodeSave } from '../../src/persistence/saveFormat';
import { createInitialState, type GameState } from '../../src/simulation/state';

function makeRift(opts: RiftRunOptions = {}, guardian = 'ironheart-vanguard', now = 1000): { sim: RiftSimulation; main: GameState } {
  const main = createInitialState(1);
  main.rebirths = 1;
  const sim = new RiftSimulation({ state: RiftSimulation.newRun(main, guardian, now, opts), profile: main.riftProfile, now: () => now });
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

describe('Heat', () => {
  it('counts levels, capped per modifier', () => {
    expect(heatOf({ short: 2, armour: 9, nope: 4 })).toBe(2 + HEAT_MODS.find((m) => m.id === 'armour')!.max);
    expect(HEAT_MAX).toBeGreaterThanOrEqual(10);
  });

  it('Short Fuse shortens stage timers and Heat pays more Essence', () => {
    const cold = makeRift().sim;
    const hot = makeRift({ heat: { short: 3, lean: 2 } }).sim;
    expect(hot.run.timerMax).toBeLessThan(cold.run.timerMax * 0.7);
    expect(hot.heat).toBe(5);
    for (const sim of [cold, hot]) {
      for (let i = 0; i < RIFT.monstersPerStage * 3; i++) {
        sim.run.choice = null;
        kill(sim);
      }
      sim.abandon();
    }
    expect(hot.run.over!.essence).toBeGreaterThan(cold.run.over!.essence);
    expect(hot.run.over!.heat).toBe(5);
  });
});

describe('the Daily Rift', () => {
  it('is the same for everyone on a day: seed, Guardian and the first Boon offers', () => {
    const day = Date.UTC(2026, 11, 10, 9);
    const a = makeRift({ mode: 'daily' }, 'emberlord', day).sim;
    const b = makeRift({ mode: 'daily' }, 'stormcaller', day + 3_600_000).sim;
    expect(a.run.seed).toBe(b.run.seed);
    expect(a.run.guardian).toBe(dailyRift(day).guardian);
    expect(b.run.guardian).toBe(a.run.guardian);
    expect(a.run.day).toBe('2026-12-10');
    for (const sim of [a, b]) for (let i = 0; i < RIFT.monstersPerStage * RIFT.pickEvery; i++) kill(sim);
    const ca = a.run.choice;
    const cb = b.run.choice;
    expect(ca?.kind).toBe('boon');
    expect(ca).toEqual(cb);
    expect(dailyRift(day + 86_400_000).seed).not.toBe(dailyRift(day).seed);
  });

  it('records the attempt when it ends', () => {
    const day = Date.UTC(2026, 11, 10, 9);
    const { sim, main } = makeRift({ mode: 'daily' }, 'emberlord', day);
    sim.abandon();
    expect(main.riftProfile.daily).toEqual({ day: '2026-12-10', stage: 1, done: true });
    expect(main.riftProfile.mastery[sim.run.guardian]).toBeUndefined();
  });
});

describe('the weekly mutator', () => {
  it('changes with the ISO week and is one of the list', () => {
    expect(isoWeek(Date.UTC(2026, 11, 10))).toBe('2026-W50');
    expect(MUTATORS).toContain(weeklyMutator(Date.UTC(2026, 11, 10)));
  });

  it('Mirror Week makes every Rift Boss a pair of twins; the Swarm doubles the monsters', () => {
    const { sim } = makeRift({ mutator: 'twin-week' });
    sim.state.stage = 39;
    sim.run.timer = 1e6;
    for (let i = 0; i < RIFT.monstersPerStage; i++) {
      sim.run.choice = null;
      sim.run.queue = [];
      kill(sim);
    }
    sim.run.choice = null;
    sim.run.queue = [];
    run(sim, 1.5);
    expect(sim.state.monster?.riftBoss).toBe('hive-mother');
    expect(sim.riftMech?.kind).toBe('twins');
    const swarm = makeRift({ mutator: 'swarm' }).sim;
    expect(swarm.cfg.stage.monstersPerStage).toBe(RIFT.monstersPerStage * 2);
  });

  it('records the weekly best', () => {
    const now = Date.UTC(2026, 11, 10);
    const { sim, main } = makeRift({ mutator: 'glass' }, 'ironheart-vanguard', now);
    sim.abandon();
    expect(main.riftProfile.weekly).toEqual({ week: '2026-W50', stage: 1 });
  });
});

describe('challenges', () => {
  it('every challenge has a title', () => {
    for (const ch of CHALLENGES) expect(getTitleDef(ch.title)).toBeDefined();
  });

  it('Pacifist blocks taps; Lone Wolf blocks recruiting; Ascetic has no rerolls and no shop', () => {
    expect(makeRift({ mode: 'challenge', challenge: 'pacifist' }).sim.tap()).toBeNull();
    const wolf = makeRift({ mode: 'challenge', challenge: 'lone-wolf' }).sim;
    wolf.state.gold = wolf.state.gold.add(1e12);
    expect(wolf.recruitCompanion(COMPANIONS[0].id)).toBe(false);
    const ascetic = makeRift({ mode: 'challenge', challenge: 'ascetic' }).sim;
    expect(ascetic.run.rerolls).toBe(0);
    expect(ascetic.run.banishes).toBe(0);
  });

  it('Cursed Path offers only Cursed and Legendary Boons, and the best stage is recorded', () => {
    const { sim, main } = makeRift({ mode: 'challenge', challenge: 'cursed-path' });
    for (let i = 0; i < RIFT.monstersPerStage * RIFT.pickEvery; i++) kill(sim);
    const c = sim.run.choice;
    if (c?.kind !== 'boon') throw new Error('expected a pick');
    for (const id of c.options) expect(['cursed', 'legendary']).toContain(getBoon(id)?.rarity);
    sim.abandon();
    expect(main.riftProfile.challenges['cursed-path']).toBe(4);
  });
});

describe('codex and saves', () => {
  it('has a set per family plus fusions', () => {
    const sets = codexSets();
    expect(sets.find((s) => s.id === 'fusions')?.ids).toHaveLength(15);
    expect(sets.length).toBeGreaterThanOrEqual(10);
  });

  it('the new record and run fields survive the save (version 27)', () => {
    const { sim, main } = makeRift({ heat: { short: 1 }, mutator: 'legends' });
    main.riftProfile.heatPreset = { short: 1 };
    main.riftProfile.mutatorOn = true;
    main.riftProfile.daily = { day: '2026-12-10', stage: 33, done: true };
    main.riftProfile.challenges = { blitz: 12 };
    main.riftProfile.codexClaimed = ['fusions'];
    main.riftProfile.heatBest = 4;
    const back = decodeSave(encodeSave(main), 1_000_000, 10);
    expect(SAVE_VERSION).toBe(38);
    expect(back.riftProfile.heatPreset).toEqual({ short: 1 });
    expect(back.riftProfile.mutatorOn).toBe(true);
    expect(back.riftProfile.daily.stage).toBe(33);
    expect(back.riftProfile.challenges.blitz).toBe(12);
    expect(back.riftProfile.codexClaimed).toEqual(['fusions']);
    expect(back.riftProfile.heatBest).toBe(4);
    const runBack = decodeSave(encodeSave(sim.state), 1_000_000, 10);
    expect(runBack.rift?.heat).toEqual({ short: 1 });
    expect(runBack.rift?.mutator).toBe('legends');
    expect(runBack.rift?.mode).toBe('normal');
  });
});
