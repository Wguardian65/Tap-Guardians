import { describe, expect, it } from 'vitest';
import { COMPANIONS } from '../../src/content/companions';
import { ITEM_BASES } from '../../src/content/equipment';
import { Decimal } from '../../src/core/bignum';
import { createRng } from '../../src/core/rng';
import { computeBonuses, computeModifiers, isAbilityUnlocked, type BonusSources } from '../../src/systems/modifiers';

import { companionRecruitCost, companionUpgradeCost, canRecruit } from '../../src/systems/companions';
import { createItem } from '../../src/systems/equipment';
import { craftCost } from '../../src/systems/equipment';
import { emptyBonuses } from '../../src/content/stats';
import { decodeSave, encodeSave, checksumOf, SAVE_VERSION } from '../../src/persistence/saveFormat';
import { createInitialState, type GameState, type Item } from '../../src/simulation/state';
import { cloneConfig, makeSim, waitUntilAlive } from './helpers';

const sourcesWith = (companions: Record<string, number>): BonusSources => ({
  equipped: {},
  companions,
  familiars: {},
  equippedFamiliar: null,
  relics: {},
  paths: {},
  rebirths: 0,
});

const firstTier = COMPANIONS.find((c) => c.tier === 0)!;
const secondTier = COMPANIONS.find((c) => c.tier === 1)!;

function newItem(sim: ReturnType<typeof makeSim>, slot: Item['slot'], setId?: string): Item {
  const rng = createRng(sim.state.nextItemUid + 7);
  const pool = ITEM_BASES.filter((b) => b.slot === slot && (setId ? b.setId === setId : true));
  const item = createItem({ uid: sim.state.nextItemUid++, stage: 10, rarity: 0, baseId: pool[0].id }, rng);
  sim.state.inventory.push(item);
  return item;
}

describe('companions', () => {
  it('recruiting needs gold and deducts the cost', () => {
    const sim = makeSim();
    expect(sim.recruitCompanion(firstTier.id)).toBe(false);
    sim.state.gold = new Decimal(1e9);
    const before = sim.state.gold;
    expect(sim.recruitCompanion(firstTier.id)).toBe(true);
    expect(sim.state.companions[firstTier.id]).toBe(1);
    expect(sim.state.gold.eq(before.sub(companionRecruitCost(firstTier, sim.cfg)))).toBe(true);
    expect(sim.companionDps(firstTier.id).gt(0)).toBe(true);
  });

  it('follows the recruitment chain', () => {
    const sim = makeSim();
    sim.state.gold = new Decimal(1e30);
    expect(canRecruit(secondTier, sim.state.companions)).toBe(false);
    expect(sim.recruitCompanion(secondTier.id)).toBe(false);
    sim.recruitCompanion(firstTier.id);
    expect(sim.recruitCompanion(secondTier.id)).toBe(true);
  });

  it('upgrades raise level and damage output', () => {
    const sim = makeSim();
    sim.state.gold = new Decimal(1e12);
    sim.recruitCompanion(firstTier.id);
    const dps1 = sim.companionDps(firstTier.id);
    const cost = companionUpgradeCost(firstTier, 1, sim.cfg);
    expect(sim.upgradeCompanion(firstTier.id)).toBe(true);
    expect(sim.state.companions[firstTier.id]).toBe(2);
    expect(sim.companionDps(firstTier.id).gt(dps1)).toBe(true);
    expect(cost.gt(0)).toBe(true);
  });

  it('strikes monsters without any taps once recruited', () => {
    const sim = makeSim({ cfg: cloneConfig((c) => (c.monster.baseHp = 1e9)) });
    sim.state.gold = new Decimal(1e9);
    sim.recruitCompanion(firstTier.id);
    sim.invalidate();
    waitUntilAlive(sim);
    const hpBefore = sim.state.monster!.hp;
    for (let i = 0; i < 60 * 30; i++) sim.tick(1 / 30);
    expect(sim.state.stats.companionStrikes).toBeGreaterThan(0);
    expect(sim.state.monster!.hp.lt(hpBefore)).toBe(true);
    expect(sim.state.stats.taps).toBe(0);
  });

  it('passives grow at milestones only', () => {
    const base = computeBonuses(sourcesWith({ [firstTier.id]: 9 }));
    expect(base).toEqual(emptyBonuses());
    const at10 = computeBonuses(sourcesWith({ [firstTier.id]: 10 }));
    expect(at10[firstTier.passive.stat]).toBeCloseTo(firstTier.passive.perMilestone);
  });
});

describe('equipment', () => {
  it('equipping swaps the previous item back into the pack', () => {
    const sim = makeSim();
    const first = newItem(sim, 'weapon');
    const second = newItem(sim, 'weapon');
    expect(sim.equipItem(first.uid)).toBe(true);
    expect(sim.state.equipped.weapon?.uid).toBe(first.uid);
    expect(sim.equipItem(second.uid)).toBe(true);
    expect(sim.state.equipped.weapon?.uid).toBe(second.uid);
    expect(sim.state.inventory.some((i) => i.uid === first.uid)).toBe(true);
  });

  it('equipped items change the guardian stats through bonuses', () => {
    const sim = makeSim();
    const before = sim.modifiers.tapDamageMultiplier;
    const item = newItem(sim, 'weapon');
    sim.equipItem(item.uid);
    expect(sim.bonuses.tapDamage).toBeGreaterThan(0);
    expect(sim.modifiers.tapDamageMultiplier.gt(before)).toBe(true);
  });

  it('locked items cannot be sold and unlocked items sell for gold', () => {
    const sim = makeSim();
    const item = newItem(sim, 'armor');
    sim.toggleLock(item.uid);
    expect(sim.sellItem(item.uid)).toBeNull();
    sim.toggleLock(item.uid);
    const gold = sim.sellItem(item.uid);
    expect(gold).not.toBeNull();
    expect(gold!.gt(0)).toBe(true);
    expect(sim.state.inventory.some((i) => i.uid === item.uid)).toBe(false);
  });

  it('sellUnlocked respects the rarity ceiling and locks', () => {
    const sim = makeSim();
    const keep = newItem(sim, 'aura');
    sim.toggleLock(keep.uid);
    newItem(sim, 'aura');
    const result = sim.sellUnlocked(0);
    expect(result.count).toBe(1);
    expect(sim.state.inventory.some((i) => i.uid === keep.uid)).toBe(true);
  });

  it('crafting spends fragments and adds a new item of that rarity', () => {
    const sim = makeSim();
    expect(sim.craftItem(1)).toBe(false);
    sim.state.fragments = craftCost(1);
    expect(sim.craftItem(1)).toBe(true);
    expect(sim.state.fragments.eq(0)).toBe(true);
    expect(sim.state.inventory.at(-1)?.rarity).toBe(1);
    expect(sim.state.stats.itemsCrafted).toBe(1);
  });

  it('a complete set adds its bonuses', () => {
    const setId = 'dawnforged';
    const sim = makeSim();
    const parts = ['weapon', 'helmet', 'armor'] as const;
    for (const slot of parts) sim.equipItem(newItem(sim, slot, setId).uid);
    expect(sim.bonuses.tapDamage).toBeGreaterThan(0.25);
  });
});

describe('abilities', () => {
  it('require the guardian level to unlock', () => {
    expect(isAbilityUnlocked('rally-cry', 4)).toBe(false);
    expect(isAbilityUnlocked('rally-cry', 5)).toBe(true);
  });

  it('cost mana, enter cooldown and then return', () => {
    const sim = makeSim();
    sim.state.guardianLevel = 5;
    sim.state.mana = 1000;
    expect(sim.useAbility('rally-cry')).toBe(true);
    expect(sim.state.mana).toBeLessThan(1000);
    expect(sim.useAbility('rally-cry')).toBe(false);
    for (let i = 0; i < 60 * 60; i++) sim.tick(1 / 30);
    sim.state.mana = 1000;
    expect(sim.useAbility('rally-cry')).toBe(true);
  });

  it('refuses when mana is insufficient', () => {
    const sim = makeSim();
    sim.state.guardianLevel = 5;
    sim.state.mana = 0;
    expect(sim.useAbility('rally-cry')).toBe(false);
  });

  it('tap multiplier applies at full power', () => {
    const mods = computeModifiers(emptyBonuses(), [{ kind: 'tapMultiplier', value: 2 }]);
    expect(mods.tapDamageMultiplier.toNumber()).toBe(2);
  });
});

describe('save migration', () => {
  it('upgrades a version 1 save to version 2 with empty progression data', () => {
    const state = createInitialState(1_700_000_000_000);
    state.stage = 12;
    state.guardianLevel = 30;
    const env = JSON.parse(encodeSave(state)) as { version: number; checksum: string; data: Record<string, unknown> };
    expect(env.version).toBe(SAVE_VERSION);
    const legacy: Record<string, unknown> = { ...env.data };
    for (const key of ['companions', 'mana', 'inventory', 'equipped', 'nextItemUid', 'fragments', 'abilities']) delete legacy[key];
    env.data = legacy;
    env.version = 1;
    env.checksum = checksumOf(legacy);
    const restored: GameState = decodeSave(JSON.stringify(env), 1_000_000, 10);
    expect(restored.stage).toBe(12);
    expect(restored.guardianLevel).toBe(30);
    expect(restored.companions).toEqual({});
    expect(restored.inventory).toEqual([]);
    expect(restored.fragments.eq(0)).toBe(true);
  });
});
