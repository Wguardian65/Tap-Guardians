import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/config/balance';
import { FAMILIARS } from '../../src/content/familiars';
import { PATH_NODES, getPathNode } from '../../src/content/paths';
import { RELICS, getRelicDef } from '../../src/content/relics';
import { Decimal } from '../../src/core/bignum';
import { decodeSave, encodeSave, checksumOf, SAVE_VERSION, savedAtOf, SaveError } from '../../src/persistence/saveFormat';
import { rebirthShardReward, relicUpgradeCost, skillPointsEarned, effectiveLevel } from '../../src/systems/progression';
import { createInitialState } from '../../src/simulation/state';
import { cloneConfig, makeSim } from './helpers';

function atRebirthStage(overrides: Partial<ReturnType<typeof createInitialState>> = {}) {
  const sim = makeSim();
  Object.assign(sim.state, { stage: 60, highestStage: 60, gold: new Decimal(5e6), guardianLevel: 40 }, overrides);
  sim.invalidate();
  return sim;
}

describe('rebirth', () => {
  it('is locked below the configured stage', () => {
    const sim = makeSim();
    sim.state.stage = BALANCE.rebirth.stage - 1;
    expect(sim.rebirthPreview().allowed).toBe(false);
    expect(sim.rebirth()).toBe(false);
    expect(sim.state.rebirths).toBe(0);
  });

  it('grants shards and resets the run while keeping meta progress', () => {
    const sim = atRebirthStage({
      companions: { 'kael-bladeborn': 3 },
      relics: { 'blade-of-forgotten-souls': 2 },
      paths: { 'vanguard-0': 1 },
      familiars: { emberfang: 2 },
      equippedFamiliar: 'emberfang',
    });
    const preview = sim.rebirthPreview();
    expect(sim.rebirth()).toBe(true);

    expect(sim.state.rebirths).toBe(1);
    expect(sim.state.shards.eq(preview.shards)).toBe(true);
    expect(sim.state.stage).toBe(preview.startStage);
    expect(sim.state.gold.eq(0)).toBe(true);
    expect(sim.state.guardianLevel).toBe(1);
    expect(sim.state.companions).toEqual({});

    expect(sim.state.relics).toEqual({ 'blade-of-forgotten-souls': 2 });
    expect(sim.state.paths).toEqual({ 'vanguard-0': 1 });
    expect(sim.state.familiars).toEqual({ emberfang: 2 });
    expect(sim.state.equippedFamiliar).toBe('emberfang');
    expect(sim.state.highestStage).toBe(60);
  });

  it('adds permanent all-damage and gold bonuses per rebirth', () => {
    const sim = atRebirthStage();
    sim.rebirth();
    expect(sim.bonuses.allDamage).toBeCloseTo(BALANCE.rebirth.allDamagePerRebirth);
    expect(sim.bonuses.goldGain).toBeCloseTo(BALANCE.rebirth.goldPerRebirth);
  });

  it('shard reward grows with stage and shard gain', () => {
    expect(rebirthShardReward(60, 0).toNumber()).toBe(14);
    expect(rebirthShardReward(120, 0).gt(rebirthShardReward(60, 0))).toBe(true);
    expect(rebirthShardReward(60, 1).toNumber()).toBe(29);
  });

  it('emits a rebirthed event with the stage and count', () => {
    const sim = atRebirthStage();
    let seen: { rebirths: number } | null = null;
    sim.events.on('rebirthed', (e) => (seen = e));
    sim.rebirth();
    expect(seen).toEqual(expect.objectContaining({ rebirths: 1 }));
  });
});

describe('relics', () => {
  it('unlock at base cost and scale by the configured growth', () => {
    const relic = getRelicDef('blade-of-forgotten-souls')!;
    const sim = makeSim();
    sim.state.shards = new Decimal(1000);
    expect(sim.upgradeRelic(relic.id)).toBe(true);
    expect(sim.relicLevel(relic.id)).toBe(1);
    expect(sim.state.shards.toNumber()).toBe(1000 - relic.baseCost);

    const nextCost = relicUpgradeCost(relic, 1).toNumber();
    expect(nextCost).toBe(Math.ceil(relic.baseCost * BALANCE.relics.costGrowth));
    expect(sim.upgradeRelic(relic.id)).toBe(true);
    expect(sim.state.shards.toNumber()).toBe(1000 - relic.baseCost - nextCost);
  });

  it('refuses purchases without enough shards and beyond max level', () => {
    const relic = getRelicDef('orb-of-the-first-guardian')!;
    const sim = makeSim();
    expect(sim.upgradeRelic(relic.id)).toBe(false);
    sim.state.shards = new Decimal(1e9);
    sim.state.relics[relic.id] = relic.maxLevel;
    expect(sim.upgradeRelic(relic.id)).toBe(false);
  });

  it('relic bonuses are applied to their stat', () => {
    const sim = makeSim();
    sim.state.relics = { 'blade-of-forgotten-souls': 4 };
    sim.invalidate();
    const relic = getRelicDef('blade-of-forgotten-souls')!;
    expect(sim.bonuses.tapDamage).toBeCloseTo(relic.perLevel * 4);
  });

  it('relic power scales relic bonuses', () => {
    const sim = makeSim();
    const relic = getRelicDef('blade-of-forgotten-souls')!;
    const power = getPathNode('beastwarden-6')!;
    expect(power.stat).toBe('relicPower');
    sim.state.relics = { [relic.id]: 1 };
    sim.state.paths = { [power.id]: 1 };
    sim.invalidate();
    expect(sim.bonuses.tapDamage).toBeCloseTo(relic.perLevel * (1 + power.perLevel));
  });

  it('every relic points at a real stat with a positive value', () => {
    for (const r of RELICS) {
      expect(r.perLevel).toBeGreaterThan(0);
      expect(r.maxLevel).toBeGreaterThan(0);
    }
  });
});

describe('guardian paths', () => {
  it('skill points come from highest stage and rebirths', () => {
    expect(skillPointsEarned(10, 0)).toBe(2);
    expect(skillPointsEarned(10, 2, BALANCE)).toBe(2 + 2 * BALANCE.skillPoints.rebirthBonus);
  });

  it('nodes need their prerequisites and skill points', () => {
    const sim = makeSim();
    expect(sim.upgradePathNode('vanguard-1')).toBe(false);
    sim.state.highestStage = 50;
    expect(sim.skillPointsAvailable).toBe(10);
    expect(sim.upgradePathNode('vanguard-0')).toBe(true);
    expect(sim.upgradePathNode('vanguard-1')).toBe(true);
    expect(sim.skillPointsAvailable).toBe(10 - 1 - 1);
  });

  it('advanced nodes are rebirth gated', () => {
    const sim = makeSim();
    sim.state.highestStage = 500;
    sim.state.paths = { 'nightblade-0': 1, 'nightblade-1': 1, 'nightblade-2': 1, 'nightblade-3': 1, 'nightblade-4': 1, 'nightblade-5': 1, 'nightblade-6': 1 };
    sim.invalidate();
    expect(sim.pathNodeAvailable('nightblade-7')).toBe(false);
    sim.state.rebirths = 2;
    expect(sim.pathNodeAvailable('nightblade-7')).toBe(true);
  });

  it('respects per-node max levels', () => {
    const sim = makeSim();
    sim.state.highestStage = 1000;
    sim.state.paths = { 'soulbinder-0': getPathNode('soulbinder-0')!.maxLevel };
    sim.invalidate();
    expect(sim.upgradePathNode('soulbinder-0')).toBe(false);
  });

  it('reset refunds all skill points', () => {
    const sim = makeSim();
    sim.state.highestStage = 50;
    sim.upgradePathNode('vanguard-0');
    expect(sim.skillPointsAvailable).toBeLessThan(10);
    expect(sim.resetPaths()).toBe(true);
    expect(sim.skillPointsAvailable).toBe(10);
  });

  it('every node references a valid prerequisite inside its own path', () => {
    const ids = new Set(PATH_NODES.map((n) => n.id));
    for (const node of PATH_NODES) {
      for (const req of node.requires) {
        expect(ids.has(req)).toBe(true);
        expect(req.startsWith(node.path + '-')).toBe(true);
      }
    }
  });
});

describe('familiars', () => {
  it('hatching an egg grants a familiar and auto-equips the first one', () => {
    const sim = makeSim({ seed: 9 });
    expect(sim.hatchEgg()).toBeNull();
    sim.state.eggs = 2;
    const hatch = sim.hatchEgg();
    expect(hatch).not.toBeNull();
    expect(hatch!.isNew).toBe(true);
    expect(sim.state.eggs).toBe(1);
    expect(sim.state.equippedFamiliar).toBe(hatch!.familiarId);
    expect(sim.state.stats.familiarsHatched).toBe(1);
  });

  it('duplicates raise the level instead of creating a second copy', () => {
    const sim = makeSim({ seed: 9 });
    const owned = FAMILIARS[0].id;
    sim.state.familiars = { [owned]: 1 };
    sim.state.equippedFamiliar = owned;
    sim.state.eggs = 1000;
    sim.invalidate();
    for (let i = 0; i < 1000; i++) sim.hatchEgg();
    expect(Object.keys(sim.state.familiars).length).toBeLessThanOrEqual(FAMILIARS.length);
    for (const level of Object.values(sim.state.familiars)) expect(level).toBeLessThanOrEqual(BALANCE.familiars.maxLevel);
    expect(sim.state.familiars[owned]).toBeGreaterThan(1);
  });

  it('only owned familiars can be equipped', () => {
    const sim = makeSim();
    expect(sim.equipFamiliar(FAMILIARS[0].id)).toBe(false);
    sim.state.familiars = { [FAMILIARS[0].id]: 1 };
    expect(sim.equipFamiliar(FAMILIARS[0].id)).toBe(true);
    expect(sim.equipFamiliar(null)).toBe(true);
    expect(sim.state.equippedFamiliar).toBeNull();
  });

  it('an equipped familiar strikes on its interval and adds ally damage', () => {
    const sim = makeSim({ seed: 3, cfg: cloneConfig((c) => (c.monster.baseHp = 1e9)) });
    sim.state.familiars = { [FAMILIARS[0].id]: 1 };
    sim.state.equippedFamiliar = FAMILIARS[0].id;
    sim.invalidate();
    for (let i = 0; i < 30 * 10; i++) sim.tick(1 / 30);
    expect(sim.state.stats.familiarStrikes).toBeGreaterThan(0);
    expect(sim.familiarDps.gt(0)).toBe(true);
  });

  it('effective level adds one bonus level per milestone', () => {
    const every = BALANCE.familiars.milestoneEvery;
    expect(effectiveLevel(every - 1, every)).toBe(every - 1);
    expect(effectiveLevel(every, every)).toBe(every + 1);
  });
});

describe('offline progress', () => {
  it('ignores very short absences', () => {
    const sim = makeSim();
    expect(sim.applyOffline(BALANCE.offline.minSeconds - 1)).toBeNull();
  });

  it('never advances the stage or fights the boss', () => {
    const sim = makeSim({ cfg: cloneConfig((c) => (c.monster.baseHp = 1)) });
    sim.state.stage = 5;
    sim.state.killsThisStage = BALANCE.stage.monstersPerStage;
    sim.state.gold = new Decimal(0);
    sim.state.familiars = { [FAMILIARS[0].id]: 1 };
    sim.state.equippedFamiliar = FAMILIARS[0].id;
    sim.invalidate();
    const report = sim.applyOffline(8 * 3600);
    expect(report).not.toBeNull();
    expect(report!.kills).toBe(0);
    expect(sim.state.stage).toBe(5);
  });

  it('credits kills at a real rate and caps the duration', () => {
    const sim = makeSim({ cfg: cloneConfig((c) => (c.monster.baseHp = 1)) });
    sim.state.familiars = { [FAMILIARS[0].id]: 5 };
    sim.state.equippedFamiliar = FAMILIARS[0].id;
    sim.state.killsThisStage = 0;
    sim.invalidate();
    const day = sim.applyOffline(24 * 3600)!;
    expect(day.capped).toBe(true);
    expect(day.creditedSeconds).toBe(BALANCE.offline.capHours * 3600);
    expect(day.kills).toBeLessThanOrEqual(BALANCE.stage.monstersPerStage);
    expect(day.gold.gt(0)).toBe(true);
    expect(sim.state.gold.eq(day.gold)).toBe(true);
    expect(sim.state.stats.offlineKills).toBe(day.kills);
  });
});

describe('save format v3', () => {
  it('round-trips the new fields', () => {
    const s = createInitialState();
    s.shards = new Decimal(42);
    s.rebirths = 3;
    s.relics = { 'crystal-of-eternity': 2 };
    s.familiars = { emberfang: 4 };
    s.equippedFamiliar = 'emberfang';
    s.eggs = 2;
    s.paths = { 'vanguard-0': 2 };
    const restored = decodeSave(encodeSave(s), 1_000_000, 10, 100);
    expect(restored.shards.eq(42)).toBe(true);
    expect(restored.rebirths).toBe(3);
    expect(restored.relics).toEqual(s.relics);
    expect(restored.familiars).toEqual(s.familiars);
    expect(restored.equippedFamiliar).toBe('emberfang');
    expect(restored.eggs).toBe(2);
    expect(restored.paths).toEqual(s.paths);
  });

  it('migrates a v2 save with empty meta progress', () => {
    const v2Data = {
      stage: 3,
      highestStage: 3,
      killsThisStage: 0,
      bossFailed: false,
      farmKillsSinceFail: 0,
      gold: '10',
      realmCrystals: '0',
      guardianLevel: 2,
      companions: {},
      mana: 0,
      inventory: [],
      equipped: {},
      nextItemUid: 1,
      fragments: '0',
      abilities: {},
      stats: {
        taps: 1,
        kills: 1,
        bossesDefeated: 0,
        bossesFailed: 0,
        crits: 0,
        totalGoldEarned: '10',
        playTimeSeconds: 1,
        itemsFound: 0,
        rareFinds: 0,
        itemsCrafted: 0,
        companionStrikes: 0,
        abilitiesUsed: 0,
      },
      settings: createInitialState().settings,
      createdAt: 1,
    };
    const env = { game: 'tap-guardians', version: 2, savedAt: 1, checksum: checksumOf(v2Data), data: v2Data };
    const restored = decodeSave(JSON.stringify(env), 1_000_000, 10, 100);
    expect(restored.shards.eq(0)).toBe(true);
    expect(restored.rebirths).toBe(0);
    expect(restored.paths).toEqual({});
    expect(restored.stats.offlineKills).toBe(0);
    expect(SAVE_VERSION).toBe(4);
  });

  it('rejects unknown relics, familiars and path nodes', () => {
    const base = JSON.parse(encodeSave(createInitialState()));
    for (const patch of [{ relics: { nope: 1 } }, { familiars: { nope: 1 } }, { paths: { nope: 1 } }]) {
      const data = { ...base.data, ...patch };
      const env = { ...base, checksum: checksumOf(data), data };
      expect(() => decodeSave(JSON.stringify(env), 1e6, 10, 100)).toThrow(SaveError);
    }
  });

  it('rejects an equipped familiar that is not owned', () => {
    const base = JSON.parse(encodeSave(createInitialState()));
    const data = { ...base.data, equippedFamiliar: FAMILIARS[0].id };
    const env = { ...base, checksum: checksumOf(data), data };
    expect(() => decodeSave(JSON.stringify(env), 1e6, 10, 100)).toThrow(/not owned/);
  });

  it('reads savedAt from a save envelope', () => {
    expect(savedAtOf(encodeSave(createInitialState(), 12345))).toBe(12345);
    expect(savedAtOf('nope')).toBeNull();
  });
});
