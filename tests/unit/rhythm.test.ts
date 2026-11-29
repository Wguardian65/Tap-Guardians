import { describe, expect, it } from 'vitest';
import { cloneConfig, killCurrent, makeSim, waitUntilAlive } from './helpers';

const quiet = (c: ReturnType<typeof cloneConfig>) => {
  c.specials.spawnChance = 0;
  c.specials.mimicChestChance = 0;
  c.guardian.baseCritChance = 0;
};

describe('tap chain', () => {
  it('grows on a steady rhythm and breaks on a mash or a pause', () => {
    const sim = makeSim({ cfg: cloneConfig((c) => { quiet(c); c.monster.baseHp = 1e9; }) });
    waitUntilAlive(sim);
    const step = 0.2;
    sim.tick(step);
    sim.tap();
    expect(sim.chainCount).toBe(1);
    sim.tick(step);
    const built = sim.tap()!;
    expect(built.chain).toBe(2);
    expect(built.damage.toNumber()).toBeGreaterThan(1);

    sim.tick(0.02);
    const mashed = sim.tap()!;
    expect(mashed.chain).toBe(1);
    expect(mashed.damage.toNumber()).toBe(1);

    sim.tick(step);
    sim.tap();
    sim.tick(step);
    expect(sim.chainCount).toBe(2);
    sim.tick(sim.cfg.rhythm.chainMaxGap + 0.05);
    expect(sim.chainCount).toBe(0);
  });
});

describe('stage boss tells', () => {
  function reachBoss() {
    const sim = makeSim({ cfg: cloneConfig((c) => { quiet(c); c.monster.baseHp = 1; c.monster.bossHpMultiplier = 80; }) });
    sim.state.killsThisStage = sim.cfg.stage.monstersPerStage;
    killCurrent(sim);
    waitUntilAlive(sim);
    expect(sim.state.monster?.isBoss).toBe(true);
    return sim;
  }

  it('a tap during the glow hits harder and ends the tell', () => {
    const sim = reachBoss();
    const tell = sim.state.monster!.tell!;
    sim.tick(tell.timer + 0.05);
    expect(sim.state.monster!.tell!.mode).toBe('windup');
    const before = sim.state.monster!.hp;
    const result = sim.tap()!;
    expect(result.interrupted).toBe(true);
    expect(sim.state.monster!.tell!.mode).toBe('wait');
    expect(before.sub(sim.state.monster!.hp).gt(result.damage)).toBe(true);
  });

  it('missing the glow makes the next hits glance', () => {
    const sim = reachBoss();
    const tell = sim.state.monster!.tell!;
    sim.tick(tell.timer + 0.05);
    expect(sim.state.monster!.tell!.mode).toBe('windup');
    sim.tick(sim.cfg.rhythm.windupSeconds + 0.05);
    expect(sim.state.monster!.tell!.mode).toBe('braced');
    const glanced = sim.tap()!;
    expect(glanced.damage.toNumber()).toBe(1);
    expect(sim.state.monster!.hp.lt(sim.state.monster!.maxHp)).toBe(false);
    expect(sim.state.monster!.tell!.bracedHits).toBe(sim.cfg.rhythm.bracedHits - 1);
  });
});

describe('companion calls', () => {
  it('spends one full charge and will not fire a second call immediately', () => {
    const sim = makeSim({ cfg: cloneConfig((c) => { quiet(c); c.monster.baseHp = 1e9; c.companions.strikeSeconds = 0.2; }) });
    sim.state.companions['kael-bladeborn'] = 1;
    sim.invalidate();
    waitUntilAlive(sim);
    for (let i = 0; i < 40 && sim.companionCharge('kael-bladeborn') < 1; i++) sim.tick(0.2);
    expect(sim.companionCharge('kael-bladeborn')).toBe(1);
    const before = sim.state.monster!.hp;
    expect(sim.callCompanion('kael-bladeborn')).toBe(true);
    expect(sim.state.monster!.hp.lt(before)).toBe(true);
    expect(sim.companionCharge('kael-bladeborn')).toBe(0);
    expect(sim.callCompanion('kael-bladeborn')).toBe(false);
    expect(sim.callReady).toBe(false);
  });
});

describe('the battlefield goal', () => {
  it('names the closer of the boss and the next chest key', () => {
    const sim = makeSim({ cfg: cloneConfig((c) => { quiet(c); c.monster.baseHp = 1; c.keys.regularChance = 0; c.rhythm.keyPity = 4; }) });
    expect(sim.battleGoal().text).toBe('Chest key in 4');
    sim.state.killsThisStage = 9;
    expect(sim.battleGoal().text).toBe('Boss in 1');
    sim.state.killsThisStage = 0;
    for (let i = 0; i < 4; i++) killCurrent(sim);
    expect(sim.state.keys.reduce((a, b) => a + b, 0)).toBeGreaterThan(0);
  });

  it('asks for the strike while a tell is open', () => {
    const sim = makeSim({ cfg: cloneConfig(quiet) });
    sim.state.monster = {
      ...sim.state.monster!,
      isBoss: true,
      tell: { mode: 'windup', timer: 1, bracedHits: 0 },
    };
    sim.state.boss = { active: true, timeLeft: 20, duration: 30 };
    expect(sim.battleGoal()).toEqual({ text: 'Strike now', tone: 'strike' });
  });
});
