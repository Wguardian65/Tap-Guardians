import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/config/balance';
import { ABILITIES, abilityEffectAt, abilityEffectsAt, getAbilityDef } from '../../src/content/abilities';
import { COMPANIONS } from '../../src/content/companions';
import { ITEM_BASES } from '../../src/content/equipment';
import { Decimal } from '../../src/core/bignum';
import { createRng } from '../../src/core/rng';
import { computeBonuses, computeModifiers, isAbilityUnlocked, type BonusSources } from '../../src/systems/modifiers';

import { abilityStatsAt } from '../../src/systems/abilities';
import { companionRecruitCost, companionUpgradeCost, canRecruit } from '../../src/systems/companions';
import { createItem } from '../../src/systems/equipment';
import { emptyBonuses } from '../../src/content/stats';
import { decodeSave, encodeSave, checksumOf, SAVE_VERSION } from '../../src/persistence/saveFormat';
import { createInitialState, type GameState, type Item } from '../../src/simulation/state';
import { cloneConfig, makeSim, waitUntilAlive } from './helpers';

const sourcesWith = (companions: Record<string, number>): BonusSources => ({
  equipped: {},
  companions,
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
    expect(at10[firstTier.passive.stat]).toBeCloseTo(firstTier.passive.perMilestone * 1.25);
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

  it('a complete set adds its bonuses', () => {
    const setId = 'dawnforged';
    const sim = makeSim();
    const parts = ['weapon', 'helmet', 'armor'] as const;
    for (const slot of parts) sim.equipItem(newItem(sim, slot, setId).uid);
    expect(sim.bonuses.tapDamage).toBeGreaterThan(0.25);
  });
});

describe('abilities', () => {
  const learn = (sim: ReturnType<typeof makeSim>, id: string, level = 1) => {
    sim.state.gold = new Decimal('1e60');
    for (let i = 0; i < level; i++) expect(sim.buyAbility(id)).toBe(true);
  };

  it('require the guardian level to unlock', () => {
    expect(isAbilityUnlocked('rally-cry', 4)).toBe(false);
    expect(isAbilityUnlocked('rally-cry', 5)).toBe(true);
  });

  it('cannot be learned before the guardian level or without gold', () => {
    const sim = makeSim();
    sim.state.gold = new Decimal('1e60');
    expect(sim.buyAbility('rally-cry')).toBe(false);
    sim.state.guardianLevel = 5;
    sim.state.gold = new Decimal(0);
    expect(sim.buyAbility('rally-cry')).toBe(false);
    sim.state.gold = new Decimal('1e60');
    expect(sim.buyAbility('rally-cry')).toBe(true);
    expect(sim.state.abilities['rally-cry'].level).toBe(1);
  });

  it('must be learned before they can be used', () => {
    const sim = makeSim();
    sim.state.guardianLevel = 5;
    sim.state.mana = 1000;
    expect(sim.useAbility('rally-cry')).toBe(false);
    learn(sim, 'rally-cry');
    expect(sim.useAbility('rally-cry')).toBe(true);
  });

  it('cost rises with each level and stops at the cap', () => {
    const sim = makeSim();
    sim.state.guardianLevel = 5;
    const first = sim.quoteAbility('rally-cry')!;
    learn(sim, 'rally-cry');
    const second = sim.quoteAbility('rally-cry')!;
    expect(second.cost.gt(first.cost)).toBe(true);
    learn(sim, 'rally-cry', BALANCE.abilities.maxLevel - 1);
    const done = sim.quoteAbility('rally-cry')!;
    expect(done.maxed).toBe(true);
    expect(sim.buyAbility('rally-cry')).toBe(false);
  });

  it('get stronger with every level', () => {
    for (const def of ABILITIES) {
      const one = abilityStatsAt(def, 1);
      const ten = abilityStatsAt(def, 10);
      const strength = (level: number) => {
        const effect = abilityEffectAt(def, level);
        return 'value' in effect ? effect.value : (effect.critDamage ?? 0);
      };
      expect(strength(10)).toBeGreaterThan(strength(1));
      expect(ten.durationSeconds).toBeGreaterThan(one.durationSeconds);
      expect(ten.cooldownSeconds).toBeLessThan(one.cooldownSeconds);
    }
  });

  it('cost mana, enter cooldown and then return', () => {
    const sim = makeSim();
    sim.state.guardianLevel = 5;
    learn(sim, 'rally-cry');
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
    learn(sim, 'rally-cry');
    sim.state.mana = 0;
    expect(sim.useAbility('rally-cry')).toBe(false);
  });

  it('a full mana bar casts every ability once, and the set is not ready again when cooldowns return', () => {
    const sim = makeSim();
    sim.state.guardianLevel = 200;
    for (const def of ABILITIES) sim.state.abilities[def.id] = { level: 40, cooldown: 0, active: 0 };
    sim.invalidate();
    sim.state.mana = sim.maxMana;
    expect(ABILITIES.filter((def) => sim.useAbility(def.id)).length).toBe(ABILITIES.length);
    const longest = Math.max(...ABILITIES.map((def) => abilityStatsAt(def, 40).cooldownSeconds));
    for (let i = 0; i < Math.ceil(longest * 30) + 2; i++) sim.tick(1 / 30);
    const again = ABILITIES.filter((def) => sim.useAbility(def.id)).length;
    expect(again).toBeGreaterThan(0);
    expect(again).toBeLessThan(ABILITIES.length);
  });

  it('folds the retired abilities into the five that remain', () => {
    const state = createInitialState(1);
    state.abilities = {
      'rally-cry': { level: 4, cooldown: 3, active: 1 },
      'keen-eye': { level: 12, cooldown: 0, active: 0 },
      executioner: { level: 9, cooldown: 0, active: 0 },
      frenzy: { level: 2, cooldown: 0, active: 0 },
      beastcall: { level: 15, cooldown: 4, active: 2 },
      quickening: { level: 6, cooldown: 0, active: 0 },
      'meteor-storm': { level: 3, cooldown: 1, active: 0 },
      'treasure-sense': { level: 1, cooldown: 0, active: 0 },
      'titans-might': { level: 8, cooldown: 5, active: 0 },
      'fortunes-edge': { level: 20, cooldown: 0, active: 0 },
    };
    const env = JSON.parse(encodeSave(state)) as { version: number; data: Record<string, unknown> };
    env.version = 15;
    env.data.abilities = state.abilities;
    const restored = decodeSave(JSON.stringify({ ...env, checksum: checksumOf(env.data) }), 1_000_000, 10);
    expect(restored.abilities['rally-cry'].level).toBe(20);
    expect(restored.abilities.frenzy.level).toBe(15);
    expect(restored.abilities['meteor-storm'].level).toBe(3);
    expect(restored.abilities['titans-might'].level).toBe(8);
    expect(restored.abilities['keen-eye']).toBeUndefined();
    expect(restored.abilities.beastcall).toBeUndefined();
    expect(Object.keys(restored.abilities).sort()).toEqual(['frenzy', 'meteor-storm', 'rally-cry', 'titans-might', 'treasure-sense']);
  });

  it('a higher level multiplies tap damage more', () => {
    const low = makeSim();
    low.state.guardianLevel = 5;
    learn(low, 'rally-cry', 1);
    const high = makeSim();
    high.state.guardianLevel = 5;
    learn(high, 'rally-cry', 20);
    for (const sim of [low, high]) {
      sim.state.mana = 1000;
      sim.useAbility('rally-cry');
    }
    expect(high.guardianStats.tapDamage.gt(low.guardianStats.tapDamage)).toBe(true);
  });

  it('tap multiplier applies at full power', () => {
    const mods = computeModifiers(emptyBonuses(), [{ kind: 'tapMultiplier', value: 2 }]);
    expect(mods.tapDamageMultiplier.toNumber()).toBe(2);
  });

  it('each effect kind feeds its own modifier', () => {
    const none = computeModifiers(emptyBonuses(), []);
    const mods = computeModifiers(emptyBonuses(), [
      { kind: 'attackSpeed', value: 0.5 },
      { kind: 'critChance', value: 0.2 },
      { kind: 'critDamage', value: 1.5 },
      { kind: 'allDamage', value: 2 },
      { kind: 'guaranteedCrits', critDamage: 0.5 },
    ]);
    expect(mods.attackSpeedMultiplier).toBeCloseTo(1.5);
    expect(mods.critChanceBonus).toBeCloseTo(0.2);
    expect(mods.critMultiplierBonus).toBeCloseTo(2);
    expect(mods.guaranteedCrits).toBe(true);
    expect(mods.tapDamageMultiplier.toNumber()).toBe(2 * none.tapDamageMultiplier.toNumber());
    expect(mods.companionMultiplier.toNumber()).toBe(2 * none.companionMultiplier.toNumber());
  });

  it('Meteor Storm keeps hitting while it lasts', () => {
    const sim = makeSim();
    sim.state.guardianLevel = 12;
    learn(sim, 'meteor-storm');
    sim.state.mana = 1000;
    let pulses = 0;
    sim.events.on('abilityPulse', () => pulses++);
    expect(sim.useAbility('meteor-storm')).toBe(true);
    for (let i = 0; i < 30 * 20; i++) {
      sim.tick(1 / 30);
      const m = sim.state.monster;
      if (m && m.phase === 'alive') m.hp = m.maxHp;
    }
    const lasts = abilityStatsAt(getAbilityDef('meteor-storm')!, 1).durationSeconds;
    expect(pulses).toBeGreaterThanOrEqual(Math.floor(lasts / BALANCE.abilities.pulseSeconds) - 2);
    expect(pulses).toBeLessThanOrEqual(Math.ceil(lasts / BALANCE.abilities.pulseSeconds) + 1);
  });

  it('Spirit Barrage auto-taps for its duration', () => {
    const sim = makeSim();
    sim.state.guardianLevel = 18;
    learn(sim, 'spirit-barrage');
    sim.state.mana = 1000;
    waitUntilAlive(sim);
    const tank = sim.state.monster!;
    tank.maxHp = new Decimal('1e40');
    tank.hp = tank.maxHp;
    let pulses = 0;
    const tapsBefore = sim.state.stats.taps;
    sim.events.on('abilityPulse', (pulse) => {
      expect(pulse.kind).toBe('autoTap');
      pulses++;
    });
    expect(sim.useAbility('spirit-barrage')).toBe(true);
    for (let i = 0; i < 30 * 12; i++) {
      sim.tick(1 / 30);
      if (sim.state.monster?.phase === 'alive') sim.state.monster.hp = sim.state.monster.maxHp;
    }
    const stats = abilityStatsAt(getAbilityDef('spirit-barrage')!, 1);
    const rate = abilityEffectsAt(getAbilityDef('spirit-barrage')!, 1).find((e) => e.kind === 'autoTap');
    expect(rate?.kind).toBe('autoTap');
    const tapsPerSecond = rate && rate.kind === 'autoTap' ? rate.value : 0;
    const expected = stats.durationSeconds * tapsPerSecond;
    expect(pulses).toBeGreaterThanOrEqual(Math.floor(expected) - 3);
    expect(pulses).toBeLessThanOrEqual(Math.ceil(expected) + 3);
    expect(sim.state.stats.taps - tapsBefore).toBe(pulses);
  });

  it('idle auto-tap keeps swinging when the setting is on', () => {
    const sim = makeSim();
    waitUntilAlive(sim);
    const tank = sim.state.monster!;
    tank.maxHp = new Decimal('1e40');
    tank.hp = tank.maxHp;
    let swings = 0;
    sim.events.on('autoTapped', () => swings++);
    sim.setAutoTap(true);
    for (let i = 0; i < 30 * 3; i++) {
      sim.tick(1 / 30);
      if (sim.state.monster?.phase === 'alive') sim.state.monster.hp = sim.state.monster.maxHp;
    }
    const expected = 3 * BALANCE.input.autoTapPerSecond;
    expect(swings).toBeGreaterThanOrEqual(expected - 2);
    expect(swings).toBeLessThanOrEqual(expected + 2);
  });

  it('abilities reset with a Rebirth', () => {
    const sim = makeSim();
    sim.state.guardianLevel = 5;
    learn(sim, 'rally-cry');
    sim.state.stage = sim.cfg.rebirth.stage + 1;
    sim.state.highestStage = sim.cfg.rebirth.stage + 1;
    expect(sim.rebirth()).toBe(true);
    expect(sim.state.abilities).toEqual({});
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

describe('save format v12 abilities', () => {
  it('round-trips ability levels', () => {
    const state = createInitialState(1);
    state.abilities['rally-cry'] = { level: 7, cooldown: 12, active: 0 };
    const restored = decodeSave(encodeSave(state), 1_000_000, 10);
    expect(restored.abilities['rally-cry']).toEqual({ level: 7, cooldown: 12, active: 0 });
  });

  it('migrates a v11 save: the four original abilities stay learned at level 1', () => {
    const state = createInitialState(1);
    state.guardianLevel = 30;
    const env = JSON.parse(encodeSave(state)) as { game: string; data: Record<string, unknown> };
    const legacy: Record<string, unknown> = { ...env.data, abilities: { 'rally-cry': { cooldown: 9, active: 0 } } };
    const v11 = { game: env.game, version: 11, savedAt: 1, checksum: checksumOf(legacy), data: legacy };
    const restored = decodeSave(JSON.stringify(v11), 1_000_000, 10);
    expect(restored.abilities['rally-cry']).toEqual({ level: 1, cooldown: 0, active: 0 });
    expect(restored.abilities['keen-eye']).toBeUndefined();
    expect(restored.abilities['frenzy']).toBeUndefined();
    expect(restored.abilities['meteor-storm']).toBeUndefined();
  });
});
