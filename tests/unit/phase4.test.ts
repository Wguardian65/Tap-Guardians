import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/config/balance';
import { FAMILIARS } from '../../src/content/familiars';
import { PATH_NODES, getPathNode, pathNodeCost, pathNodeSpent } from '../../src/content/paths';
import { Decimal } from '../../src/core/bignum';
import { monsterGold } from '../../src/economy/formulas';
import { decodeSave, encodeSave, checksumOf, SAVE_VERSION, savedAtOf, SaveError } from '../../src/persistence/saveFormat';
import { skillPointsForRebirth, skillPointsSpent, effectiveLevel } from '../../src/systems/progression';
import { createInitialState } from '../../src/simulation/state';
import { cloneConfig, makeSim } from './helpers';

function atRebirthStage(overrides: Partial<ReturnType<typeof createInitialState>> = {}) {
  const sim = makeSim();
  Object.assign(sim.state, { stage: BALANCE.rebirth.stage + 1, highestStage: BALANCE.rebirth.stage + 1, gold: new Decimal(5e6), guardianLevel: 40 }, overrides);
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

  it('grants skill points and resets the run while keeping meta progress', () => {
    const sim = atRebirthStage({
      companions: { 'kael-bladeborn': 3 },
      paths: { 'vanguard-0': 1 },
      familiars: { cinderwing: 2 },
      equippedFamiliars: ['cinderwing'],
    });
    const preview = sim.rebirthPreview();
    expect(sim.rebirth()).toBe(true);

    expect(sim.state.rebirths).toBe(1);
    expect(sim.state.skillPointsEarned).toBe(preview.skillPoints);
    expect(sim.state.stage).toBe(preview.startStage);
    expect(sim.state.gold.eq(preview.startGold)).toBe(true);
    expect(sim.state.guardianLevel).toBe(1);
    expect(sim.state.companions).toEqual({});

    expect(sim.state.paths).toEqual({ 'vanguard-0': 1 });
    expect(sim.state.highestStage).toBe(BALANCE.rebirth.stage + 1);
  });

  it('wipes everything owned and keeps only skill points, skills, cosmetics and records', () => {
    const sim = atRebirthStage({
      familiars: { cinderwing: 2 },
      equippedFamiliars: ['cinderwing'],
      eggs: 4,
      fragments: new Decimal(500),
      realmCrystals: new Decimal(77),
      keys: [3, 2, 1, 0, 0].slice(0, createInitialState().keys.length),
      paths: { 'vanguard-0': 1 },
      skillPointsEarned: 12,
      titles: ['a-title'],
      achievementsClaimed: ['an-achievement'],
    });
    const s = sim.state;
    const item = (uid: number) => ({ uid, baseId: 'x', slot: 'weapon', rarity: 0, level: 1, primary: { stat: 'tapDamage', value: 1 }, secondaries: [], setId: null, locked: false }) as never;
    s.inventory = [item(1)];
    s.equipped = { weapon: item(2) };
    s.nextItemUid = 9;
    s.cosmetics.owned = [...s.cosmetics.owned, 'extra-trail'];
    s.cosmetics.exclusive = ['an-aura'];
    s.stats.taps = 321;
    const preview = sim.rebirthPreview();
    expect(sim.rebirth()).toBe(true);

    expect(s.inventory).toEqual([]);
    expect(s.equipped).toEqual({});
    expect(s.nextItemUid).toBe(1);
    expect(s.fragments.eq(0)).toBe(true);
    expect(s.familiars).toEqual({});
    expect(s.equippedFamiliars).toEqual([]);
    expect(s.eggs).toBe(0);
    expect(s.keys.every((k) => k === 0)).toBe(true);
    expect(s.realmCrystals.eq(0)).toBe(true);

    expect(s.skillPointsEarned).toBe(12 + preview.skillPoints);
    expect(s.paths).toEqual({ 'vanguard-0': 1 });
    expect(s.cosmetics.owned).toContain('extra-trail');
    expect(s.cosmetics.exclusive).toEqual(['an-aura']);
    expect(s.titles).toEqual(['a-title']);
    expect(s.achievementsClaimed).toEqual(['an-achievement']);
    expect(s.stats.taps).toBe(321);
    expect(s.highestStage).toBe(BALANCE.rebirth.stage + 1);
  });

  it('gives each rebirth a head start: a later starting stage and a purse of gold', () => {
    const sim = atRebirthStage();
    const rb = BALANCE.rebirth;
    const preview = sim.rebirthPreview();
    expect(preview.startStage).toBe(1 + rb.startStagePerRebirth);
    expect(preview.startGold.eq(monsterGold(preview.startStage).mul(rb.startGoldKills))).toBe(true);
    sim.rebirth();
    Object.assign(sim.state, { stage: BALANCE.rebirth.stage + 1 });
    expect(sim.rebirthPreview().startStage).toBe(1 + 2 * rb.startStagePerRebirth);
  });

  it('never starts a run beyond the share of the best stage allowed', () => {
    const sim = atRebirthStage();
    sim.state.rebirths = 1000;
    const preview = sim.rebirthPreview();
    expect(preview.startStage).toBeLessThanOrEqual(1 + Math.floor(sim.state.highestStage * BALANCE.rebirth.startStageMaxShare));
    expect(preview.startStage).toBeLessThanOrEqual(sim.state.highestStage);
  });

  it('adds permanent all-damage and gold bonuses per rebirth', () => {
    const sim = atRebirthStage();
    sim.rebirth();
    expect(sim.bonuses.allDamage).toBeCloseTo(BALANCE.rebirth.allDamagePerRebirth);
    expect(sim.bonuses.goldGain).toBeCloseTo(BALANCE.rebirth.goldPerRebirth);
  });

  it('emits a rebirthed event with the stage and count', () => {
    const sim = atRebirthStage();
    let seen: { rebirths: number } | null = null;
    sim.events.on('rebirthed', (e) => (seen = e));
    sim.rebirth();
    expect(seen).toEqual(expect.objectContaining({ rebirths: 1 }));
  });
});

describe('rebirth skill tree', () => {
  it('a rebirth grants a base amount of skill points at the rebirth stage', () => {
    expect(skillPointsForRebirth(BALANCE.rebirth.stage)).toBe(BALANCE.skillPoints.rebirthBase);
    expect(skillPointsForRebirth(BALANCE.rebirth.stage - 20)).toBe(BALANCE.skillPoints.rebirthBase);
  });

  it('skill points grow faster the further past the rebirth stage you rebirth', () => {
    const at = (past: number) => skillPointsForRebirth(BALANCE.rebirth.stage + past);
    expect(at(10)).toBeGreaterThan(at(0));
    expect(at(30)).toBeGreaterThan(at(10));
    expect(at(40) - at(30)).toBeGreaterThan(at(10) - at(0));
  });

  it('rebirth credits the skill points for the stage it happened at', () => {
    const sim = atRebirthStage({ stage: BALANCE.rebirth.stage + 20, highestStage: BALANCE.rebirth.stage + 20 });
    const expected = skillPointsForRebirth(BALANCE.rebirth.stage + 20);
    expect(sim.rebirthPreview().skillPoints).toBe(expected);
    expect(sim.skillPointsAvailable).toBe(0);
    sim.rebirth();
    expect(sim.skillPointsAvailable).toBe(expected);
    expect(sim.state.skillPointsEarned).toBe(expected);
  });

  it('points keep accumulating across rebirths and the tree is kept', () => {
    const sim = atRebirthStage();
    sim.rebirth();
    expect(sim.upgradePathNode('vanguard-0')).toBe(true);
    Object.assign(sim.state, { stage: BALANCE.rebirth.stage + 1, highestStage: BALANCE.rebirth.stage + 1 });
    sim.rebirth();
    expect(sim.state.skillPointsEarned).toBe(2 * BALANCE.skillPoints.rebirthBase);
    expect(sim.state.paths).toEqual({ 'vanguard-0': 1 });
    expect(sim.skillPointsAvailable).toBe(2 * BALANCE.skillPoints.rebirthBase - pathNodeCost(getPathNode('vanguard-0')!, 0));
  });

  it('the tree is locked until the first rebirth', () => {
    const sim = makeSim();
    sim.state.skillPointsEarned = 500;
    expect(sim.pathNodeAvailable('vanguard-0')).toBe(false);
    expect(sim.upgradePathNode('vanguard-0')).toBe(false);
    sim.state.rebirths = 1;
    expect(sim.upgradePathNode('vanguard-0')).toBe(true);
  });

  it('each level costs more than the one before', () => {
    for (const node of PATH_NODES) {
      expect(pathNodeCost(node, 1)).toBeGreaterThan(pathNodeCost(node, 0));
      expect(pathNodeCost(node, node.maxLevel - 1)).toBeGreaterThan(pathNodeCost(node, 0) * 2);
    }
    const node = getPathNode('vanguard-0')!;
    expect(pathNodeSpent(node, 3)).toBe(pathNodeCost(node, 0) + pathNodeCost(node, 1) + pathNodeCost(node, 2));
  });

  it('the whole tree costs far more than a long stretch of rebirths pays out', () => {
    const total = PATH_NODES.reduce((sum, node) => sum + pathNodeSpent(node, node.maxLevel), 0);
    const rebirthAtTwentyPast = skillPointsForRebirth(BALANCE.rebirth.stage + 20);
    expect(total / rebirthAtTwentyPast).toBeGreaterThan(300);
  });

  it('nodes need their prerequisites and enough skill points', () => {
    const sim = makeSim();
    sim.state.rebirths = 1;
    expect(sim.upgradePathNode('vanguard-1')).toBe(false);
    sim.state.skillPointsEarned = 10;
    expect(sim.skillPointsAvailable).toBe(10);
    expect(sim.upgradePathNode('vanguard-0')).toBe(true);
    expect(sim.upgradePathNode('vanguard-1')).toBe(true);
    const spent = pathNodeCost(getPathNode('vanguard-0')!, 0) + pathNodeCost(getPathNode('vanguard-1')!, 0);
    expect(sim.skillPointsAvailable).toBe(10 - spent);
    expect(skillPointsSpent(sim.state.paths)).toBe(spent);
    sim.state.skillPointsEarned = spent;
    expect(sim.upgradePathNode('vanguard-0')).toBe(false);
  });

  it('advanced nodes are rebirth gated', () => {
    const sim = makeSim();
    sim.state.skillPointsEarned = 100_000;
    sim.state.paths = { 'nightblade-0': 1, 'nightblade-1': 1, 'nightblade-2': 1, 'nightblade-3': 1, 'nightblade-4': 1, 'nightblade-5': 1, 'nightblade-6': 1 };
    sim.invalidate();
    sim.state.rebirths = getPathNode('nightblade-7')!.rebirths - 1;
    expect(sim.pathNodeAvailable('nightblade-7')).toBe(false);
    sim.state.rebirths = getPathNode('nightblade-7')!.rebirths;
    expect(sim.pathNodeAvailable('nightblade-7')).toBe(true);
  });

  it('respects per-node max levels', () => {
    const sim = makeSim();
    sim.state.rebirths = 1;
    sim.state.skillPointsEarned = 100_000;
    sim.state.paths = { 'soulbinder-0': getPathNode('soulbinder-0')!.maxLevel };
    sim.invalidate();
    expect(sim.upgradePathNode('soulbinder-0')).toBe(false);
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
    expect(sim.state.equippedFamiliars).toEqual([hatch!.familiarId]);
    expect(sim.state.stats.familiarsHatched).toBe(1);
  });

  it('duplicates raise the level instead of creating a second copy', () => {
    const sim = makeSim({ seed: 9 });
    const owned = FAMILIARS[0].id;
    sim.state.familiars = { [owned]: 1 };
    sim.state.equippedFamiliars = [owned];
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
    expect(sim.equipFamiliar(FAMILIARS[0].id)).toBe(false);
    expect(sim.unequipFamiliar(FAMILIARS[0].id)).toBe(true);
    expect(sim.state.equippedFamiliars).toEqual([]);
    expect(sim.unequipFamiliar(FAMILIARS[0].id)).toBe(false);
  });

  it('an equipped familiar strikes on its interval and adds ally damage', () => {
    const sim = makeSim({ seed: 3, cfg: cloneConfig((c) => (c.monster.baseHp = 1e9)) });
    sim.state.familiars = { [FAMILIARS[0].id]: 1 };
    sim.state.equippedFamiliars = [FAMILIARS[0].id];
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
    sim.state.equippedFamiliars = [FAMILIARS[0].id];
    sim.invalidate();
    const report = sim.applyOffline(8 * 3600);
    expect(report).not.toBeNull();
    expect(report!.kills).toBe(0);
    expect(sim.state.stage).toBe(5);
  });

  it('credits kills at a real rate and caps the duration', () => {
    const sim = makeSim({ cfg: cloneConfig((c) => (c.monster.baseHp = 1)) });
    sim.state.familiars = { [FAMILIARS[0].id]: 5 };
    sim.state.equippedFamiliars = [FAMILIARS[0].id];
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
    s.rebirths = 3;
    s.familiars = { cinderwing: 4, lunara: 2 };
    s.equippedFamiliars = ['lunara', 'cinderwing'];
    s.eggs = 2;
    s.paths = { 'vanguard-0': 2 };
    s.skillPointsEarned = 40;
    const restored = decodeSave(encodeSave(s), 1_000_000, 10, 100);
    expect(restored.rebirths).toBe(3);
    expect(restored.familiars).toEqual(s.familiars);
    expect(restored.equippedFamiliars).toEqual(['lunara', 'cinderwing']);
    expect(restored.eggs).toBe(2);
    expect(restored.paths).toEqual(s.paths);
    expect(restored.skillPointsEarned).toBe(40);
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
    expect(restored.rebirths).toBe(0);
    expect(restored.paths).toEqual({});
    expect(restored.stats.offlineKills).toBe(0);
    expect(SAVE_VERSION).toBe(14);
  });

  it('migrates a v6 save: relics and shards become skill points and retired gear stats are kept on live stats', () => {
    const v7 = JSON.parse(encodeSave(createInitialState()));
    const item = {
      uid: 1,
      baseId: 'greatsword',
      slot: 'weapon',
      rarity: 2,
      level: 1,
      primary: { stat: 'tapDamage', value: 0.2 },
      secondaries: [{ stat: 'shardGain', value: 0.07 }, { stat: 'relicPower', value: 0.05 }],
      setId: null,
      locked: false,
    };
    const data = {
      ...v7.data,
      shards: '26',
      relics: { 'blade-of-forgotten-souls': 3, 'eye-of-the-void': 2 },
      skillPointsEarned: 10,
      achievementsClaimed: ['relics-1', 'kills-1', 'crafting-1'],
      inventory: [item],
    };
    const env = { game: 'tap-guardians', version: 6, savedAt: 1, checksum: checksumOf(data), data };
    const restored = decodeSave(JSON.stringify(env), 1_000_000, 10, 100);
    expect(restored.skillPointsEarned).toBe(10 + 5 + 5);
    expect(restored.achievementsClaimed).toEqual(['kills-1']);
    expect(restored.inventory[0].secondaries.map((x) => x.stat)).toEqual(['goldGain', 'allDamage']);
    expect(restored).not.toHaveProperty('relics');
    expect(restored).not.toHaveProperty('shards');
  });

  it('rejects unknown familiars and path nodes', () => {
    const base = JSON.parse(encodeSave(createInitialState()));
    for (const patch of [{ familiars: { nope: 1 } }, { paths: { nope: 1 } }]) {
      const data = { ...base.data, ...patch };
      const env = { ...base, checksum: checksumOf(data), data };
      expect(() => decodeSave(JSON.stringify(env), 1e6, 10, 100)).toThrow(SaveError);
    }
  });

  it('rejects an equipped familiar that is not owned', () => {
    const base = JSON.parse(encodeSave(createInitialState()));
    const data = { ...base.data, equippedFamiliars: [FAMILIARS[0].id] };
    const env = { ...base, checksum: checksumOf(data), data };
    expect(() => decodeSave(JSON.stringify(env), 1e6, 10, 100)).toThrow(/not owned/);
  });

  it('reads savedAt from a save envelope', () => {
    expect(savedAtOf(encodeSave(createInitialState(), 12345))).toBe(12345);
    expect(savedAtOf('nope')).toBeNull();
  });
});
