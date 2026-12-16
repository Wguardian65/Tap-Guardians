import { describe, expect, it } from 'vitest';
import { getSeason, activeSeasonEvent } from '../../src/content/seasons';
import { createRng } from '../../src/core/rng';
import { checksumOf, decodeSave, encodeSave, SAVE_VERSION } from '../../src/persistence/saveFormat';
import { GameSimulation } from '../../src/simulation/GameSimulation';
import { createInitialState } from '../../src/simulation/state';
import { cloneConfig, killCurrent } from './helpers';

const DAY = 86_400_000;
const IN_SEASON = Date.parse('2026-12-20T12:00:00Z');
// After both Frostfall Christmas and the Moonrise Festival (no event runs).
const AFTER = Date.parse('2027-03-01T12:00:00Z');
const SEASON = getSeason('frostfall-christmas')!;

function seasonSim(now: { t: number }, tune: (cfg: ReturnType<typeof cloneConfig>) => void = () => {}): GameSimulation {
  const cfg = cloneConfig((c) => {
    c.specials.spawnChance = 0;
    c.specials.mimicChestChance = 0;
    tune(c);
  });
  const sim = new GameSimulation({ state: createInitialState(1), cfg, rng: createRng(7), now: () => now.t });
  sim.start();
  return sim;
}

describe('Frostfall Christmas', () => {
  it('runs from 13 December 2026 to 7 January 2027 and replaces the Lantern Festival', () => {
    expect(activeSeasonEvent(Date.parse('2026-12-12T23:00:00Z'))).toBeNull();
    expect(activeSeasonEvent(Date.parse('2026-12-13T00:00:00Z'))?.id).toBe('frostfall-christmas');
    expect(activeSeasonEvent(Date.parse('2027-01-07T23:59:00Z'))?.id).toBe('frostfall-christmas');
    expect(activeSeasonEvent(Date.parse('2027-01-08T00:00:00Z'))?.id).toBe('moonrise-festival');
    expect(activeSeasonEvent(AFTER)).toBeNull();
  });

  it('swaps ordinary monsters for event monsters that pay Snowflakes', () => {
    const now = { t: IN_SEASON };
    const sim = seasonSim(now, (c) => {
      c.season.monsterChance = 1;
      c.season.monsterCooldownSeconds = 0;
    });
    const first = sim.state.monster!;
    expect(first.seasonal).toBe('monster');
    expect(SEASON.event!.monsters).toContain(first.defId);
    killCurrent(sim);
    expect(sim.state.seasonEvent?.earned).toBe(sim.cfg.season.monsterReward);
    expect(sim.state.seasonEvent?.monstersDefeated).toBe(1);
  });

  it('spawns nothing seasonal outside the season', () => {
    const now = { t: AFTER };
    const sim = seasonSim(now, (c) => {
      c.season.monsterChance = 1;
      c.season.monsterCooldownSeconds = 0;
    });
    expect(sim.state.monster?.seasonal).toBeUndefined();
    killCurrent(sim);
    expect(sim.state.seasonEvent).toBeNull();
  });

  it('opens one present per UTC day', () => {
    const now = { t: IN_SEASON };
    const sim = seasonSim(now);
    const crystals = sim.state.realmCrystals.toNumber();
    expect(sim.openSeasonPresent()).toBe(true);
    expect(sim.openSeasonPresent()).toBe(false);
    expect(sim.state.seasonEvent?.earned).toBe(sim.cfg.season.presentReward);
    expect(sim.state.realmCrystals.toNumber()).toBe(crystals + sim.cfg.season.presentCrystals);
    now.t += DAY;
    expect(sim.seasonPresentReady).toBe(true);
    expect(sim.openSeasonPresent()).toBe(true);
    expect(sim.state.seasonEvent?.presentsOpened).toBe(2);
  });

  it('pays each milestone once, then bonus gift boxes', () => {
    const now = { t: IN_SEASON };
    const sim = seasonSim(now);
    const progress = sim.seasonProgress()!;
    expect(sim.claimSeasonMilestone(0)).toBe(false);
    progress.earned = 1250;
    const milestones = SEASON.event!.milestones;
    for (let i = 0; i < milestones.length; i++) expect(sim.claimSeasonMilestone(i)).toBe(true);
    expect(sim.claimSeasonMilestone(0)).toBe(false);
    expect(sim.state.cosmetics.owned).toContain('candy-cane-arc');
    expect(sim.state.cosmetics.exclusive).toEqual(expect.arrayContaining(['frostfall-aura', 'frostfall-border']));
    expect(sim.state.titles).toContain('frostfall-hero');
    expect(sim.seasonBonusReady).toBe(2);
    expect(sim.claimSeasonBonus()).toBe(true);
    expect(sim.claimSeasonBonus()).toBe(true);
    expect(sim.claimSeasonBonus()).toBe(false);
  });

  it('paces event monsters by play time, not by kills', () => {
    const now = { t: IN_SEASON };
    const sim = seasonSim(now, (c) => {
      c.season.monsterChance = 1;
      c.season.monsterCooldownSeconds = 60;
    });
    sim.state.guardianLevel = 400;
    sim.invalidate();
    let seasonal = 0;
    let played = 0;
    for (let i = 0; i < 400; i++) {
      if (sim.state.monster?.seasonal) seasonal++;
      killCurrent(sim);
      for (let k = 0; k < 20; k++) sim.tick(0.05);
      played += 1;
    }
    const seconds = sim.state.stats.playTimeSeconds;
    void played;
    expect(seasonal).toBeGreaterThan(0);
    expect(seasonal).toBeLessThanOrEqual(Math.ceil(seconds / 60) + 1);
  });

  it('cannot buy the reward trail in the Shop', () => {
    const now = { t: IN_SEASON };
    const sim = seasonSim(now);
    sim.state.realmCrystals = sim.state.realmCrystals.add(1000);
    expect(sim.buySlashTrail('candy-cane-arc')).toBe(false);
  });

  it('sends Krampus in place of an ordinary boss, never a Realm Guardian', () => {
    const now = { t: IN_SEASON };
    const sim = seasonSim(now, (c) => {
      c.season.bossChance = 1;
      c.season.bossCooldownSeconds = 0;
    });
    sim.state.stage = 10;
    sim.state.guardianLevel = 400;
    sim.invalidate();
    sim.state.killsThisStage = sim.cfg.stage.monstersPerStage - 1;
    killCurrent(sim);
    for (let i = 0; i < 200 && !sim.state.monster?.isBoss; i++) sim.tick(0.05);
    expect(sim.state.monster?.defId).toBe('krampus');
    killCurrent(sim);
    expect(sim.state.seasonEvent?.earned).toBe(sim.cfg.season.bossReward);
  });

  it('keeps season progress through a save round trip and migrates v27 saves', () => {
    const now = { t: IN_SEASON };
    const sim = seasonSim(now);
    sim.openSeasonPresent();
    const restored = decodeSave(encodeSave(sim.state), 1_000_000, 10);
    expect(restored.seasonEvent).toEqual(sim.state.seasonEvent);
    expect(SAVE_VERSION).toBe(41);
    const data = { ...JSON.parse(encodeSave(createInitialState())).data };
    delete data.seasonEvent;
    const env = { game: 'tap-guardians', version: 27, savedAt: 1, checksum: checksumOf(data), data };
    const migrated = decodeSave(JSON.stringify(env), 1_000_000, 10);
    expect(migrated.seasonEvent).toBeNull();
  });
});

describe('Moonrise Festival', () => {
  const MOON = getSeason('moonrise-festival')!;
  const IN_MOON = Date.parse('2027-01-20T12:00:00Z');

  it('runs from 8 January to 21 February 2027, right after Frostfall', () => {
    expect(activeSeasonEvent(Date.parse('2027-02-21T23:59:00Z'))?.id).toBe('moonrise-festival');
    expect(activeSeasonEvent(Date.parse('2027-02-22T00:00:00Z'))).toBeNull();
    expect(MOON.event!.weather).toBe('lanterns');
    expect(MOON.event!.currency.many).toBe('Lanterns');
  });

  it('has every monster, reward and cosmetic it names', async () => {
    const { getMonsterDef } = await import('../../src/content/monsters');
    const { getExclusiveCosmetic, getSlashTrail } = await import('../../src/content/cosmetics');
    const { getTitleDef } = await import('../../src/content/titles');
    for (const id of [...MOON.event!.monsters, MOON.event!.boss]) expect(getMonsterDef(id).realmId).toBe('season:moonrise-festival');
    expect(getMonsterDef(MOON.event!.boss).isBoss).toBe(true);
    expect(getSlashTrail(MOON.trailId)).toBeDefined();
    for (const m of MOON.event!.milestones)
      for (const r of m.rewards) {
        if (r.kind === 'cosmetic') expect(getExclusiveCosmetic(r.id)).toBeDefined();
        if (r.kind === 'trail') expect(getSlashTrail(r.id)).toBeDefined();
        if (r.kind === 'title') expect(getTitleDef(r.id)).toBeDefined();
      }
    // The track only rises.
    const ats = MOON.event!.milestones.map((m) => m.at);
    expect([...ats].sort((a, b) => a - b)).toEqual(ats);
  });

  it('spawns festival monsters that pay Lanterns, and starts fresh after Frostfall', () => {
    const now = { t: IN_SEASON };
    const sim = seasonSim(now, (c) => {
      c.season.monsterChance = 1;
      c.season.monsterCooldownSeconds = 0;
    });
    killCurrent(sim);
    expect(sim.state.seasonEvent?.id).toBe('frostfall-christmas');
    now.t = IN_MOON;
    killCurrent(sim);
    killCurrent(sim);
    expect(sim.state.seasonEvent?.id).toBe('moonrise-festival');
    expect(sim.state.monster?.seasonal).toBe('monster');
    expect(MOON.event!.monsters).toContain(sim.state.monster!.defId);
    expect(sim.openSeasonPresent()).toBe(true);
    expect(sim.state.seasonEvent!.earned).toBeGreaterThanOrEqual(sim.cfg.season.presentReward);
  });
});

