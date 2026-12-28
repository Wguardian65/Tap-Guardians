import { describe, expect, it } from 'vitest';
import { BALANCE, type BalanceConfig } from '../../src/config/balance';
import { REALM_TRICKS, TRICK_ANSWER } from '../../src/content/battleFlow';
import { COMPANION_TEAMS } from '../../src/content/companionTeams';
import { COMPANIONS } from '../../src/content/companions';
import { DAILY_QUESTS, WEEKLY_QUESTS, questsForPeriod } from '../../src/content/quests';
import { REALMS } from '../../src/content/realms';
import { Decimal } from '../../src/core/bignum';
import { createRng } from '../../src/core/rng';
import { decodeSave, encodeSave } from '../../src/persistence/saveFormat';
import { GameSimulation } from '../../src/simulation/GameSimulation';
import { createInitialState } from '../../src/simulation/state';

const STEP = 1 / 30;
const F = BALANCE.flow;

function make(edit: Partial<BalanceConfig['flow']['elite']> = {}, battleFlow = true): GameSimulation {
  const cfg: BalanceConfig = {
    ...BALANCE,
    flow: { ...F, elite: { ...F.elite, chance: 0, ...edit } },
    specials: { ...BALANCE.specials, spawnChance: 0, mimicChestChance: 0 },
  };
  // 1 June 2026: a Monday with no event, so no weekend boost or seasonal monsters.
  return new GameSimulation({ state: createInitialState(), cfg, rng: createRng(5), now: () => Date.parse('2026-06-01T08:00:00Z'), bossTells: true, battleFlow });
}

function run(sim: GameSimulation, seconds: number, each?: () => void): void {
  for (let t = 0; t < seconds; t += STEP) {
    sim.tick(STEP);
    each?.();
  }
}

/** A monster that outlives the test. */
function toughen(sim: GameSimulation): void {
  const m = sim.state.monster!;
  m.maxHp = new Decimal(1e12);
  m.hp = m.maxHp;
}

function atStage(sim: GameSimulation, stage: number): GameSimulation {
  sim.state.stage = stage;
  sim.state.highestStage = stage;
  sim.start();
  run(sim, 1);
  toughen(sim);
  return sim;
}

function atBoss(stage: number): GameSimulation {
  const sim = make();
  sim.state.stage = stage;
  sim.state.highestStage = stage;
  sim.state.killsThisStage = BALANCE.stage.monstersPerStage;
  sim.start();
  if (!sim.state.monster?.isBoss) sim.challengeBoss();
  run(sim, BALANCE.stage.bossSpawnSeconds + 0.1);
  expect(sim.state.monster?.isBoss).toBe(true);
  toughen(sim);
  return sim;
}

describe('combo and Fury', () => {
  it('fills with taps, pays more damage as it grows, then turns into Fury', () => {
    const sim = atStage(make(), 5);
    let furies = 0;
    sim.events.on('furyStarted', () => furies++);
    expect(sim.flow!.tapMultiplier).toBe(1);
    let taps = 0;
    run(sim, 30, () => {
      if (furies === 0 && sim.tap()) taps++;
    });
    expect(taps).toBe(F.combo.full);
    expect(furies).toBe(1);
  });

  it('pays more damage and gold in Fury, then starts again from nothing', () => {
    const sim = atStage(make(), 5);
    sim.flow!.combo = F.combo.full - 1;
    sim.tap();
    expect(sim.flow!.tapMultiplier).toBe(F.combo.furyDamage);
    expect(sim.flow!.goldMultiplier).toBe(F.combo.furyGold);
    run(sim, F.combo.furySeconds + 0.1);
    expect(sim.flow!.fury).toBe(0);
    expect(sim.flow!.combo).toBe(0);
    expect(sim.flow!.goldMultiplier).toBe(1);
  });

  it('fades when the player stops, but not straight away', () => {
    const sim = atStage(make(), 5);
    sim.flow!.combo = 30;
    sim.tap();
    run(sim, F.combo.graceSeconds - 0.2);
    expect(sim.flow!.combo).toBe(31);
    run(sim, 4);
    expect(sim.flow!.combo).toBe(0);
  });

  it('stays off for a brand-new player, in the Tower, and when the mode has no battle flow', () => {
    const fresh = atStage(make(), 1);
    fresh.tap();
    expect(fresh.flow!.combo).toBe(0);

    const tower = atStage(make(), 60);
    tower.flow!.combo = 40;
    expect(tower.startTower('normal')).toBe(true);
    run(tower, 3, () => tower.tap());
    expect(tower.flow!.combo).toBe(0);
    expect(tower.flow!.weakPoint).toBeNull();

    expect(make({}, false).flow).toBeNull();
  });
});

describe('weak points', () => {
  const untilShown = (sim: GameSimulation) => run(sim, F.weakPoint.every[1] + 1, () => undefined);

  it('appear on their own, always crit when hit, and leave if ignored', () => {
    const sim = atStage(make(), 5);
    let shown = 0;
    for (let t = 0; t < 12 && !sim.flow!.weakPoint; t += STEP) sim.tick(STEP);
    if (sim.flow!.weakPoint) shown++;
    expect(shown).toBe(1);
    const plain = sim.guardianStats.tapDamage;
    const hit = sim.tap({ weakPoint: true })!;
    expect(hit.crit).toBe(true);
    expect(hit.weakPoint).toBe(true);
    expect(hit.damage.gt(plain.mul(F.weakPoint.damage))).toBe(true);
    expect(sim.flow!.weakPoint).toBeNull();
    // A claim with nothing on screen is an ordinary tap.
    expect(sim.tap({ weakPoint: true })!.weakPoint).toBe(false);

    for (let t = 0; t < 12 && !sim.flow!.weakPoint; t += STEP) sim.tick(STEP);
    expect(sim.flow!.weakPoint).not.toBeNull();
    run(sim, F.weakPoint.seconds + 0.1);
    expect(sim.flow!.weakPoint).toBeNull();
  });

  it('never appear before their stage, and explain themselves once per save', () => {
    const early = atStage(make(), F.weakPoint.unlockStage - 1);
    const tips: string[] = [];
    early.events.on('flowTip', ({ id }) => tips.push(id));
    untilShown(early);
    expect(tips).not.toContain('weakPoint');

    const sim = atStage(make(), 5);
    sim.events.on('flowTip', ({ id }) => tips.push(id));
    run(sim, 40);
    expect(tips.filter((id) => id === 'weakPoint')).toHaveLength(1);
    expect(decodeSave(encodeSave(sim.state), Date.now(), 10).onboarding.tips).toContain('weakPoint');
  });
});

describe('Elites', () => {
  const elite = (sim: GameSimulation, trait: 'armored' | 'swift' | 'golden') => {
    for (let i = 0; i < 200 && sim.state.monster?.trait !== trait; i++) sim.start();
    expect(sim.state.monster?.trait).toBe(trait);
    run(sim, 1);
    return sim.state.monster!;
  };
  const make12 = () => {
    const sim = make({ chance: 1 });
    sim.state.stage = 12;
    sim.state.highestStage = 12;
    sim.start();
    return sim;
  };

  it('carry their trait in the name, health and gold', () => {
    const plain = make();
    plain.state.stage = 12;
    plain.state.highestStage = 12;
    plain.start();
    const m = elite(make12(), 'golden');
    expect(m.name).toMatch(/^Golden /);
    expect(m.goldReward.div(plain.state.monster!.goldReward).toNumber()).toBeCloseTo(F.elite.gold.golden, 1);
    expect(m.maxHp.div(plain.state.monster!.maxHp).toNumber()).toBeCloseTo(F.elite.hp.golden, 1);
  });

  it('Armored: halves hits except on the weak point, which comes quickly', () => {
    const sim = make12();
    elite(sim, 'armored');
    toughen(sim);
    const m = sim.state.monster!;
    sim.applyDamage(new Decimal(1000));
    expect(m.maxHp.sub(m.hp).toNumber()).toBeCloseTo(1000 * F.elite.armoredDamage, 0);
    const before = m.hp;
    sim.applyDamage(new Decimal(1000), true, false, true);
    expect(before.sub(m.hp).toNumber()).toBeCloseTo(1000, 0);
    run(sim, F.weakPoint.armoredWait);
    expect(sim.flow!.weakPoint).not.toBeNull();
  });

  it('Swift: runs away, and the next monster comes', () => {
    const sim = make12();
    const m = elite(sim, 'swift');
    toughen(sim);
    let fled = 0;
    sim.events.on('eliteFled', () => fled++);
    run(sim, F.elite.swiftFleeSeconds);
    expect(fled).toBe(1);
    expect(sim.state.monster!.uid).not.toBe(m.uid);
  });

  it('never appear before their stage', () => {
    const sim = make({ chance: 1 });
    sim.state.highestStage = F.elite.unlockStage - 1;
    sim.start();
    expect(sim.state.monster!.trait).toBeUndefined();
  });
});

describe('realm boss tricks', () => {
  it('every realm has its own, with an answer', () => {
    for (const realm of REALMS) expect(TRICK_ANSWER[REALM_TRICKS[realm.id].kind], realm.id).toBeTruthy();
    expect(new Set(Object.values(REALM_TRICKS).map((t) => t.name)).size).toBe(REALMS.length);
  });

  const startTrick = (sim: GameSimulation) => {
    for (let t = 0; t < 25 && !sim.flow!.trick; t += STEP) {
      sim.tick(STEP);
      if ((sim.bossTell?.windup ?? 0) > 0) sim.parryBoss();
      sim.state.boss.timeLeft = 30;
    }
    expect(sim.flow!.trick).not.toBeNull();
  };

  it('a shield takes the edge off hits until enough taps break it, which staggers the boss', () => {
    const sim = atBoss(10);
    startTrick(sim);
    const m = sim.state.monster!;
    const before = m.hp;
    sim.applyDamage(new Decimal(1000));
    expect(before.sub(m.hp).toNumber()).toBeCloseTo(1000 * F.trick.shieldDamage, 0);
    const ends: boolean[] = [];
    sim.events.on('bossTrickEnded', ({ beaten }) => ends.push(beaten));
    run(sim, F.trick.seconds - 0.5, () => ends.length === 0 && sim.tap());
    expect(ends).toEqual([true]);
    expect(sim.flow!.trick).toBeNull();
  });

  it('runs out by itself, so a player who never taps is not stuck behind it', () => {
    const sim = atBoss(10);
    startTrick(sim);
    const ends: boolean[] = [];
    sim.events.on('bossTrickEnded', ({ beaten }) => ends.push(beaten));
    run(sim, F.trick.seconds + 0.1);
    expect(ends).toEqual([false]);
    expect(sim.bossTell?.stagger ?? 0).toBe(0);
  });

  it('mending heals until the weak point is hit', () => {
    const stage = [...Array(400).keys()].map((i) => (i + 1) * 10).find((s) => {
      const sim = make();
      sim.state.stage = s;
      return REALM_TRICKS[sim.realm.id].kind === 'mend';
    })!;
    const sim = atBoss(stage);
    startTrick(sim);
    const m = sim.state.monster!;
    m.hp = m.maxHp.mul(0.5);
    run(sim, 1);
    expect(m.hp.gt(m.maxHp.mul(0.51))).toBe(true);
    expect(sim.tap({ weakPoint: true })!.weakPoint).toBe(true);
    expect(sim.flow!.trick).toBeNull();
    expect(sim.bossTell!.stagger).toBeGreaterThan(0);
  });

  it('ordinary stage bosses have none', () => {
    const sim = atBoss(13);
    run(sim, 12);
    expect(sim.flow!.trick).toBeNull();
  });
});

describe('companion teams', () => {
  it('name real companions and give each pair one bonus', () => {
    const ids = COMPANIONS.map((c) => c.id);
    for (const team of COMPANION_TEAMS) for (const id of team.members) expect(ids).toContain(id);
  });

  it('give their bonus only while both are on the battlefield, and fielding one keeps four or fewer', () => {
    const sim = make();
    for (const c of COMPANIONS.slice(0, 7)) sim.state.companions[c.id] = 10;
    sim.invalidate();
    const id = 'blade-and-moon';
    expect(sim.activeTeams.map((t) => t.id)).not.toContain(id);
    const before = sim.bonuses.tapDamage;
    expect(sim.fieldTeam(id)).toBe(true);
    expect(sim.activeTeams.map((t) => t.id)).toContain(id);
    expect(sim.bonuses.tapDamage - before).toBeCloseTo(0.12, 5);
    expect(sim.state.cosmetics.shownCompanions).toHaveLength(4);
    sim.toggleCompanionShown('kael-bladeborn');
    expect(sim.bonuses.tapDamage).toBeCloseTo(before, 5);
    expect(sim.fieldTeam('beyond-the-grave')).toBe(false);
  });
});

describe('quests that use the whole game', () => {
  const keys = (d: number) => ({ daily: `d${d}`, weekly: `w${d}`, dayIndex: d, weekIndex: d });

  it('always fill the board, and never ask a new player for something they have not met', () => {
    for (let d = 0; d < 12; d++) {
      for (const stage of [1, 6, 11, 500]) {
        for (const period of ['daily', 'weekly'] as const) {
          const board = questsForPeriod(period, keys(d), stage);
          expect(new Set(board.map((q) => q.id)).size).toBe(3);
          for (const q of board) expect(q.minStage ?? 1).toBeLessThanOrEqual(stage);
        }
      }
    }
    expect(new Set([...DAILY_QUESTS, ...WEEKLY_QUESTS].map((q) => q.id)).size).toBe(DAILY_QUESTS.length + WEEKLY_QUESTS.length);
  });

  it('keeps the same board all day even when the player passes a new stage, also through a save', () => {
    const sim = make();
    sim.start();
    const ids = () => sim.questBoard('daily').map((q) => q.quest.id);
    const before = ids();
    sim.state.highestStage = 200;
    expect(ids()).toEqual(before);
    expect(decodeSave(encodeSave(sim.state), Date.now(), 10).quests.daily.stage).toBe(1);
  });

  it('counts weak points, Fury, chests, Arcade games, parries and Elites', () => {
    let current = make();
    const count = (kind: string, act: () => void) => {
      const quest = DAILY_QUESTS.find((q) => q.kind === kind)!;
      // Look at every day's board until this quest is on it.
      for (let d = 0; d < 4; d++) {
        const s = make({ chance: 1 });
        Object.assign(s, { clock: () => Date.parse('2026-06-01T08:00:00Z') + d * 86_400_000 });
        s.state.highestStage = 50;
        s.state.stage = 12;
        s.start();
        if (!s.questBoard('daily').some((q) => q.quest.id === quest.id)) continue;
        current = s;
        run(s, 1);
        act();
        expect(s.state.quests.daily.progress[quest.id], kind).toBeGreaterThanOrEqual(1);
        return;
      }
      throw new Error(`${kind} never on the board`);
    };
    count('weakPoints', () => {
      toughen(current);
      run(current, 12, () => current.flow!.weakPoint && current.tap({ weakPoint: true }));
    });
    count('furies', () => {
      toughen(current);
      current.flow!.combo = F.combo.full - 1;
      current.tap();
    });
    count('chests', () => {
      current.state.keys[0] = 50;
      current.openChest(0);
    });
    count('arcade', () => current.finishArcade('gems' as never, 0.5));
    count('elites', () => current.applyDamage(new Decimal('1e30')));
    count('parries', () => {
      current.state.stage = 13;
      current.state.killsThisStage = BALANCE.stage.monstersPerStage;
      current.start();
      if (!current.state.monster?.isBoss) current.challengeBoss();
      run(current, 1.5);
      toughen(current);
      run(current, 10, () => current.parryBoss());
    });
  });
});
