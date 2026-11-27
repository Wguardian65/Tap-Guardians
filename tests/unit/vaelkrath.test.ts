import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/config/balance';
import { Decimal } from '../../src/core/bignum';
import { createRng } from '../../src/core/rng';
import { COMPANIONS } from '../../src/content/companions';
import { getItemBase, RARITY_INDEX } from '../../src/content/equipment';
import { MONSTERS, getMonsterDef } from '../../src/content/monsters';
import { TITLES, getTitleDef } from '../../src/content/titles';
import { TOWER_FINALES, TOWER_FLOORS, type BossFightDef, type TowerBossAbility } from '../../src/content/tower';
import { castInterval, createBossFight, phaseIndexFor, pickAbility } from '../../src/simulation/bossFight';
import { GameSimulation } from '../../src/simulation/GameSimulation';
import { createItem } from '../../src/systems/equipment';
import { createInitialState, type GameState } from '../../src/simulation/state';
import { decodeSave, encodeSave, checksumOf, migrate, toSaveData } from '../../src/persistence/saveFormat';
import { cloneConfig } from './helpers';

const NOON_UTC = Date.UTC(2026, 10, 27, 12);
const ORIGINAL_ABILITIES = [...TOWER_FINALES.normal.fight!.abilities];
const ability = (kind: TowerBossAbility['kind']): TowerBossAbility => ORIGINAL_ABILITIES.find((a) => a.kind === kind)!;

function sim(overrides: Partial<GameState> = {}, seed = 3) {
  const state = createInitialState(1);
  state.stage = 30;
  state.highestStage = 30;
  state.guardianLevel = 40;
  state.gold = new Decimal(500);
  state.companions = { [COMPANIONS[0].id]: 3 };
  Object.assign(state, overrides);
  const game = new GameSimulation({ state, rng: createRng(seed), cfg: cloneConfig((c) => (c.specials.spawnChance = 0)) });
  game.start();
  return game;
}

/** A normal climb standing on the hundredth floor, with the boss already alive. */
function finale(seed = 3) {
  const game = sim({ stage: 10, highestStage: 10 }, seed);
  game.state.towers.normal.best = TOWER_FLOORS - 1;
  expect(game.startTower('normal')).toBe(true);
  const m = game.state.monster!;
  m.phase = 'alive';
  return { game, m, fight: m.fight! };
}

/** Runs the real fight with one ability in the boss's list, then forces it to cast right away. */
function castOnly(kind: TowerBossAbility['kind'], healthShare = 1) {
  const { game, m, fight } = finale();
  const fightDef = TOWER_FINALES.normal.fight!;
  fightDef.abilities = [ability(kind)];
  try {
    m.hp = m.maxHp.mul(healthShare);
    fight.castTimer = 0;
    game.tick(0.01);
  } finally {
    fightDef.abilities = ORIGINAL_ABILITIES;
  }
  return { game, m, fight };
}

function killFloor(game: GameSimulation): boolean {
  const floor = game.state.tower?.floor;
  let killed = false;
  const off = game.events.on('towerFloorCleared', () => (killed = true));
  for (let i = 0; i < 4000 && !killed; i++) {
    game.tick(0.05);
    const m = game.state.monster;
    if (!game.state.tower) break;
    if (m?.phase === 'alive') game.applyDamage(m.maxHp, false, true);
  }
  off?.();
  for (let i = 0; i < 400 && killed && game.state.tower && !game.state.tower.finished && game.state.monster?.tower?.floor === floor; i++) game.tick(0.05);
  return killed;
}

describe('Vaelkrath content', () => {
  it('is the Normal finale, with a monster def and three phases', () => {
    const f = TOWER_FINALES.normal;
    expect(f.name).toBe('Vaelkrath');
    expect(f.title).toBe('The Thronebreaker');
    expect(f.monsterId).toBe('vaelkrath');
    expect(getMonsterDef('vaelkrath').isBoss).toBe(true);
    expect(MONSTERS.filter((m) => m.id === 'vaelkrath')).toHaveLength(1);
    expect(f.fight!.phases.map((p) => p.name)).toEqual(['The Fallen King', 'The Shattered Throne', 'Wrath of the King']);
    expect(f.fight!.phases.map((p) => p.startsAt)).toEqual([1, 0.7, 0.3]);
    expect(f.fight!.abilities.map((a) => a.name).sort()).toEqual(
      ["King's Wrath", 'Royal Judgment', 'Shattered Dominion', 'Soul Tax', 'Unbroken Will'].sort(),
    );
  });

  it('leaves the Normal finale without a Hard fight in its own record', () => {
    expect(TOWER_FINALES.normal.rewards.cosmetics).toEqual([]);
  });

  it('never rolls the Thronebreaker\'s Crown as a random helmet drop', () => {
    for (let i = 0; i < 400; i++) {
      const item = createItem({ uid: i, stage: 50, slot: 'helmet' }, createRng(i + 1));
      expect(item.baseId).not.toBe('thronebreaker-crown');
    }
  });

  it('gives the artifact a real helmet base and the title a catalog entry', () => {
    const base = getItemBase(TOWER_FINALES.normal.rewards.artifact!.baseId);
    expect(base?.name).toBe("Thronebreaker's Crown");
    expect(base?.slot).toBe('helmet');
    expect(RARITY_INDEX.has(TOWER_FINALES.normal.rewards.artifact!.rarity)).toBe(true);
    const title = getTitleDef(TOWER_FINALES.normal.rewards.title!);
    expect(title?.name).toBe('The Thronebreaker');
    expect(new Set(TITLES.map((t) => t.id)).size).toBe(TITLES.length);
  });
});

describe('phases and cadence', () => {
  const def: BossFightDef = TOWER_FINALES.normal.fight!;

  it('moves to the next phase at 70% and 30% health, inclusively', () => {
    expect(phaseIndexFor(def, 1)).toBe(0);
    expect(phaseIndexFor(def, 0.8)).toBe(0);
    expect(phaseIndexFor(def, 0.7)).toBe(1);
    expect(phaseIndexFor(def, 0.5)).toBe(1);
    expect(phaseIndexFor(def, 0.3)).toBe(2);
    expect(phaseIndexFor(def, 0.01)).toBe(2);
  });

  it('casts faster in later phases and faster again below 15% health', () => {
    expect(castInterval(def, 0, 0.9)).toBe(15);
    expect(castInterval(def, 1, 0.5)).toBe(12.5);
    expect(castInterval(def, 2, 0.5)).toBe(10);
    expect(castInterval(def, 2, 0.1)).toBeCloseTo(8, 10);
  });

  it('only offers abilities from the phase they unlock in, and not spent ones', () => {
    const fight = createBossFight(def);
    const phaseOne = new Set<string>();
    for (let i = 0; i < 200; i++) {
      const pick = pickAbility(def.abilities, fight, { mana: 100, familiars: 0 }, createRng(i + 1));
      if (pick) phaseOne.add(pick.kind);
    }
    expect(phaseOne.has('shattered-dominion')).toBe(false);
    expect(phaseOne.has('soul-tax')).toBe(false);

    const later = { ...fight, phase: 1 };
    const rolls = () => 0;
    const ctx = { mana: 0, familiars: 0 };
    expect(pickAbility(def.abilities, { ...later, barrier: null }, ctx, rolls)?.kind).not.toBe('soul-tax');
    expect(pickAbility(def.abilities, { ...later, shieldUsed: true }, ctx, rolls)?.kind).not.toBe('unbroken-will');
    const crystals = { kind: 'crystal' as const, count: 2, hitsEach: 4, hits: 0, drainShare: 0, drainEvery: 0, drainTimer: 0 };
    expect(pickAbility(def.abilities, { ...later, barrier: crystals }, { mana: 100, familiars: 0 }, rolls)?.kind).not.toBe('shattered-dominion');
  });

  it('avoids repeating the last cast when it has a choice', () => {
    const fight = { ...createBossFight(def), lastCast: 'kings-wrath' };
    for (let i = 0; i < 20; i++) {
      const pick = pickAbility(def.abilities, fight, { mana: 100, familiars: 0 }, createRng(i + 1));
      expect(pick?.kind).not.toBe('kings-wrath');
    }
  });
});

describe('the fight in play', () => {
  it('announces each phase once as health falls', () => {
    const { game, m } = finale();
    const phases: string[] = [];
    game.events.on('bossPhase', ({ name }) => phases.push(name));
    m.hp = m.maxHp.mul(0.65);
    game.tick(0.01);
    game.tick(0.01);
    m.hp = m.maxHp.mul(0.25);
    game.tick(0.01);
    expect(phases).toEqual(['The Shattered Throne', 'Wrath of the King']);
    expect(m.fight!.phase).toBe(2);
  });

  it('announces Last Stand once, below 15% health', () => {
    const { game, m } = finale();
    let calls = 0;
    game.events.on('bossLastStand', () => calls++);
    m.hp = m.maxHp.mul(0.2);
    game.tick(0.01);
    expect(calls).toBe(0);
    m.hp = m.maxHp.mul(0.1);
    game.tick(0.01);
    game.tick(0.01);
    expect(calls).toBe(1);
    expect(m.fight!.lastStand).toBe(true);
  });

  it("King's Wrath cuts tap damage by 25% while it lasts", () => {
    const plain = finale(9);
    const wrath = finale(9);
    wrath.fight.wrathTimer = 8;
    wrath.fight.wrathMultiplier = 0.75;
    plain.fight.castTimer = 1e9;
    wrath.fight.castTimer = 1e9;
    const base = plain.game.tap()!;
    const reduced = wrath.game.tap()!;
    expect(base.damage.gt(0)).toBe(true);
    expect(reduced.damage.eq(Decimal.max(1, base.damage.mul(0.75).floor()))).toBe(true);
  });

  it("Royal Judgment cuts companion damage by 30% while it lasts", () => {
    const strikeDamage = (judged: boolean): Decimal => {
      const { game, fight } = finale(5);
      fight.castTimer = 1e9;
      if (judged) {
        fight.judgmentTimer = 8;
        fight.judgmentMultiplier = 0.7;
      }
      let damage: Decimal | null = null;
      game.events.on('companionStrike', (e) => {
        damage ??= e.damage;
      });
      for (let i = 0; i < 2000 && !damage; i++) game.tick(0.05);
      return damage!;
    };
    const base = strikeDamage(false);
    const judged = strikeDamage(true);
    expect(judged.eq(Decimal.max(1, base.mul(0.7).floor()))).toBe(true);
  });

  it('casts King’s Wrath and Royal Judgment with their durations and multipliers', () => {
    const wrath = castOnly('kings-wrath');
    expect(wrath.fight.wrathTimer).toBeCloseTo(8, 1);
    expect(wrath.fight.wrathMultiplier).toBe(0.75);
    const judgment = castOnly('royal-judgment');
    expect(judgment.fight.judgmentTimer).toBeCloseTo(8, 1);
    expect(judgment.fight.judgmentMultiplier).toBe(0.7);
  });

  it('Shattered Dominion blocks every hit until its three crystals are broken', () => {
    const { game, m, fight } = castOnly('shattered-dominion', 0.5);
    expect(fight.barrier?.count).toBe(3);
    const before = m.hp;
    for (let i = 0; i < 3 * 4 - 1; i++) game.applyDamage(new Decimal(1));
    expect(m.hp.eq(before)).toBe(true);
    expect(fight.barrier?.count).toBe(1);
    game.applyDamage(new Decimal(1));
    expect(fight.barrier).toBeNull();
    expect(m.hp.eq(before)).toBe(true);
    game.applyDamage(new Decimal(1));
    expect(m.hp.eq(before.sub(1))).toBe(true);
  });

  it('Soul Tax drains 20% of the mana the player holds', () => {
    const { game, m } = finale(4);
    game.state.mana = 100;
    const before = game.state.mana;
    m.hp = m.maxHp.mul(0.5);
    const fightDef = TOWER_FINALES.normal.fight!;
    fightDef.abilities = [ability('soul-tax')];
    try {
      m.fight!.castTimer = 0;
      game.tick(0.01);
    } finally {
      fightDef.abilities = ORIGINAL_ABILITIES;
    }
    expect(game.state.mana).toBeCloseTo(before * 0.8, 0);
  });

  it('Unbroken Will adds a shield of 5% max health that soaks damage before health, once per battle', () => {
    const { game, m, fight } = castOnly('unbroken-will');
    expect(fight.shieldUsed).toBe(true);
    expect(fight.shield.eq(m.maxHp.mul(0.05))).toBe(true);
    const before = m.hp;
    game.applyDamage(fight.shield);
    expect(m.hp.eq(before)).toBe(true);
    expect(fight.shield.lte(0)).toBe(true);
    game.applyDamage(new Decimal(1));
    expect(m.hp.eq(before.sub(1))).toBe(true);
  });

});

describe('the first Vaelkrath defeat', () => {
  it('pays crystals, an egg, keys, the crown and the title, and only once', () => {
    const game = sim({ stage: 10, highestStage: 10 });
    game.state.towers.normal.best = TOWER_FLOORS - 1;
    const rewards = TOWER_FINALES.normal.rewards;
    const keysBefore = game.state.keys.reduce((a, b) => a + b, 0);
    const eggs = game.state.eggs;
    const crystals = game.state.realmCrystals;
    const items = game.state.inventory.length;
    expect(game.startTower('normal')).toBe(true);
    expect(killFloor(game)).toBe(true);

    const floorCrystals = BALANCE.tower.crystalsPerFloor.normal * BALANCE.tower.milestoneMultiplier;
    expect(game.state.realmCrystals.sub(crystals).eq(floorCrystals + rewards.crystals)).toBe(true);
    expect(game.state.eggs).toBe(eggs + rewards.eggs);
    expect(game.state.keys.reduce((a, b) => a + b, 0)).toBe(keysBefore + rewards.keys);
    expect(game.state.inventory.length).toBe(items + 1);
    const crown = game.state.inventory[game.state.inventory.length - 1];
    expect(crown.baseId).toBe('thronebreaker-crown');
    expect(crown.locked).toBe(true);
    expect(crown.rarity).toBe(RARITY_INDEX.get('mythic'));
    expect(game.state.titles).toEqual(['the-thronebreaker']);

    for (let i = 0; i < 100 && game.state.tower; i++) game.tick(0.05);
    expect(game.startTower('normal')).toBe(true);
    expect(killFloor(game)).toBe(true);
    expect(game.state.titles).toEqual(['the-thronebreaker']);
    expect(game.state.inventory.filter((i) => i.baseId === 'thronebreaker-crown')).toHaveLength(1);
    expect(game.state.keys.reduce((a, b) => a + b, 0)).toBe(keysBefore + rewards.keys);
  });

  it('keeps the title through a Rebirth', () => {
    const game = sim({ titles: ['the-thronebreaker'] });
    game.state.stage = BALANCE.rebirth.stage + 1;
    game.state.highestStage = BALANCE.rebirth.stage + 1;
    expect(game.rebirth()).toBe(true);
    expect(game.state.titles).toEqual(['the-thronebreaker']);
  });
});

describe('titles in the save', () => {
  it('round-trips earned titles', () => {
    const state = createInitialState(NOON_UTC);
    state.titles = ['the-thronebreaker'];
    const restored = decodeSave(encodeSave(state, NOON_UTC), 1_000_000, 10, 100);
    expect(restored.titles).toEqual(['the-thronebreaker']);
  });

  it('rejects a title it does not know', () => {
    const state = createInitialState(NOON_UTC);
    state.titles = ['not-a-title'];
    expect(() => decodeSave(encodeSave(state, NOON_UTC), 1_000_000, 10, 100)).toThrow(/Unknown title/);
  });

  it('gives a v13 save an empty title list', () => {
    const data = { ...toSaveData(createInitialState(NOON_UTC)) } as unknown as Record<string, unknown>;
    delete data.titles;
    const v13 = { game: 'tap-guardians', version: 13, savedAt: NOON_UTC, checksum: checksumOf(data), data };
    const restored = decodeSave(JSON.stringify(v13), 1_000_000, 10, 100);
    expect(restored.titles).toEqual([]);
    expect(migrate(data, 13).titles).toEqual([]);
  });
});
