import { describe, expect, it } from 'vitest';
import { Decimal } from '../../src/core/bignum';
import { createRng } from '../../src/core/rng';
import { COMPANIONS } from '../../src/content/companions';
import { FAMILIARS } from '../../src/content/familiars';
import { getItemBase, RARITY_INDEX } from '../../src/content/equipment';
import { DEFAULT_SLASH_TRAIL, EXCLUSIVE_COSMETICS, getExclusiveCosmetic } from '../../src/content/cosmetics';
import { getMonsterDef } from '../../src/content/monsters';
import { TITLES, getTitleDef } from '../../src/content/titles';
import { PASSIVE_BOSS_ABILITIES, TOWER_FINALES, TOWER_FLOORS, TOWER_MODE_DEFS, towerFloorDef, type TowerBossAbility } from '../../src/content/tower';
import { createBossFight, phaseIndexFor, pickAbility } from '../../src/simulation/bossFight';
import { GameSimulation } from '../../src/simulation/GameSimulation';
import { createInitialState, type GameState } from '../../src/simulation/state';
import { createItem } from '../../src/systems/equipment';
import { decodeSave, encodeSave } from '../../src/persistence/saveFormat';
import { cloneConfig } from './helpers';

const NOON_UTC = Date.UTC(2026, 10, 27, 12);
const HARD = TOWER_FINALES.hard;
const ORIGINAL_ABILITIES = [...HARD.fight!.abilities];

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

/** A Hard climb standing on the hundredth floor, with the Eternal already alive. */
function finale(seed = 3, overrides: Partial<GameState> = {}) {
  const game = sim({ stage: 10, highestStage: 10, ...overrides }, seed);
  game.state.towers.normal.best = TOWER_FLOORS;
  game.state.towers.hard.best = TOWER_FLOORS - 1;
  expect(game.startTower('hard')).toBe(true);
  const m = game.state.monster!;
  m.phase = 'alive';
  return { game, m, fight: m.fight! };
}

/** Runs the real fight with a single ability in the boss's list and forces it to cast on the next tick. */
function castOnly(kind: TowerBossAbility['kind'], healthShare = 1, setup: { mana?: number } = {}) {
  const { game, m, fight } = finale();
  if (setup.mana !== undefined) game.state.mana = setup.mana;
  HARD.fight!.abilities = [HARD.fight!.abilities.find((a) => a.kind === kind)!];
  try {
    m.hp = m.maxHp.mul(healthShare);
    fight.castTimer = 0;
    game.tick(0.01);
  } finally {
    HARD.fight!.abilities = ORIGINAL_ABILITIES;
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

describe('The Eternal content', () => {
  it('is the Hard finale on floor 100 with its own monster, phases and last stand', () => {
    expect(HARD.name).toBe('The Eternal');
    expect(HARD.title).toBe('Conqueror of Eternity');
    expect(HARD.monsterId).toBe('the-eternal');
    expect(getMonsterDef('the-eternal').isBoss).toBe(true);
    expect(HARD.fight!.phases.map((p) => p.name)).toEqual(['The Awakening', 'Beyond Reality', 'The Eternal Hunger', 'Oblivion']);
    expect(HARD.fight!.phases.map((p) => p.startsAt)).toEqual([1, 0.75, 0.5, 0.25]);
    expect(HARD.fight!.lastStand.name).toBe('The End of All Things');
    expect(HARD.fight!.lastStand.startsAt).toBe(0.1);
    expect(HARD.fight!.lastStand.frequencyMultiplier).toBe(1.5);
  });

  it('lists seven abilities with their phase gates, plus the Last Stand', () => {
    const byName = Object.fromEntries(HARD.fight!.abilities.map((a) => [a.name, a.fromPhase]));
    expect(byName).toEqual({
      'Reality Collapse': 0,
      'Temporal Prison': 2,
      'Familiar Banishment': 2,
      'Devourer of Magic': 0,
      'Primordial Seal': 1,
      'Echoes of Oblivion': 1,
      'Eternal Rebirth': 3,
    });
    expect(HARD.fight!.abilities).toHaveLength(7);
    expect(PASSIVE_BOSS_ABILITIES.has('eternal-rebirth')).toBe(true);
  });

  it('gives the abilities the numbers the player was promised', () => {
    const get = <K extends TowerBossAbility['kind']>(kind: K) => HARD.fight!.abilities.find((a) => a.kind === kind) as Extract<TowerBossAbility, { kind: K }>;
    expect(get('reality-collapse')).toMatchObject({ seconds: 5, multiplier: 0.7 });
    expect(get('temporal-prison').seconds).toBe(3);
    expect(get('devourer-of-magic').manaShare).toBe(0.35);
    expect(get('primordial-seal')).toMatchObject({ seals: 4 });
    expect(get('echoes-of-oblivion').shadows).toBe(3);
    expect(get('eternal-rebirth').shareOfMaxHp).toBe(0.1);
  });

  it('pays the rewards the player was promised', () => {
    expect(HARD.rewards).toMatchObject({
      crystals: 750,
      eggs: 1,
      eggName: 'Primordial Familiar Egg',
      keys: 10,
      artifact: { baseId: 'heart-of-eternity', rarity: 'mythic' },
      title: 'conqueror-of-eternity',
    });
    expect(HARD.rewards.cosmetics.sort()).toEqual(['eternity-aura', 'eternity-border', 'oblivions-edge']);
    expect(getItemBase('heart-of-eternity')?.slot).toBe('aura');
    expect(getItemBase('heart-of-eternity')?.reward).toBe(true);
    expect(RARITY_INDEX.has('mythic')).toBe(true);
    expect(getTitleDef('conqueror-of-eternity')?.name).toBe('Conqueror of Eternity');
    expect(new Set(TITLES.map((t) => t.id)).size).toBe(TITLES.length);
  });

  it('never rolls the Heart of Eternity as a random drop', () => {
    for (let i = 0; i < 400; i++) {
      const item = createItem({ uid: i, stage: 50, slot: 'aura' }, createRng(i + 1));
      expect(item.baseId).not.toBe('heart-of-eternity');
    }
  });

  it('defines exactly three exclusive cosmetics in the three kinds the player sees', () => {
    expect(EXCLUSIVE_COSMETICS.map((c) => c.id).sort()).toEqual(['eternity-aura', 'eternity-border', 'oblivions-edge']);
    expect(getExclusiveCosmetic('eternity-aura')?.kind).toBe('guardianAura');
    expect(getExclusiveCosmetic('eternity-border')?.kind).toBe('profileBorder');
    expect(getExclusiveCosmetic("oblivions-edge")?.kind).toBe('weaponSkin');
  });

  it('uses the Eternal on floor 100 of the Hard Tower and keeps the Normal finale unchanged', () => {
    expect(towerFloorDef('hard', TOWER_FLOORS).monsterId).toBe('the-eternal');
    expect(towerFloorDef('normal', TOWER_FLOORS).monsterId).toBe('vaelkrath');
    expect(TOWER_MODE_DEFS.find((m) => m.id === 'hard')?.summary).toContain('The Eternal');
  });
});

describe('phases and readiness', () => {
  const def = HARD.fight!;

  it('moves through the four phases at 75%, 50% and 25% health, inclusively', () => {
    expect(phaseIndexFor(def, 1)).toBe(0);
    expect(phaseIndexFor(def, 0.76)).toBe(0);
    expect(phaseIndexFor(def, 0.75)).toBe(1);
    expect(phaseIndexFor(def, 0.5)).toBe(2);
    expect(phaseIndexFor(def, 0.25)).toBe(3);
  });

  it('offers only abilities whose phase has begun, never the passive one', () => {
    const fight = createBossFight(def);
    const seen = new Set<string>();
    for (let i = 0; i < 400; i++) {
      const pick = pickAbility(def.abilities, fight, { mana: 100, familiars: 2 }, createRng(i + 1));
      if (pick) seen.add(pick.kind);
    }
    expect([...seen].sort()).toEqual(['devourer-of-magic', 'reality-collapse'].sort());

    const oblivion = { ...createBossFight(def), phase: 3 };
    for (let i = 0; i < 400; i++) {
      const pick = pickAbility(def.abilities, oblivion, { mana: 100, familiars: 2 }, createRng(i + 1));
      expect(pick?.kind).not.toBe('eternal-rebirth');
    }
  });

  it('skips abilities whose requirements are not met', () => {
    const fight = { ...createBossFight(def), phase: 3 };
    const rolls = () => 0;
    const noFamiliars = pickAbility(def.abilities, fight, { mana: 100, familiars: 0 }, rolls);
    expect(noFamiliars?.kind).not.toBe('familiar-banishment');
    const noMana = pickAbility(def.abilities, fight, { mana: 0, familiars: 2 }, rolls);
    expect(noMana?.kind).not.toBe('devourer-of-magic');
    const sealed = pickAbility(def.abilities, { ...fight, barrier: { kind: 'seal', count: 2, hitsEach: 5, hits: 0, drainShare: 0, drainEvery: 0, drainTimer: 0 } }, { mana: 100, familiars: 2 }, rolls);
    expect(sealed?.kind).not.toBe('primordial-seal');
    expect(sealed?.kind).not.toBe('echoes-of-oblivion');
  });

  it('announces Last Stand under the boss-specific name, below 10% health', () => {
    const { game, m } = finale();
    const names: string[] = [];
    game.events.on('bossLastStand', ({ name }) => names.push(name));
    m.hp = m.maxHp.mul(0.11);
    game.tick(0.01);
    expect(names).toEqual([]);
    m.hp = m.maxHp.mul(0.09);
    game.tick(0.01);
    expect(names).toEqual(['The End of All Things']);
  });
});

describe('abilities in play', () => {
  it('Reality Collapse cuts all player damage by 30% for five seconds', () => {
    const { game, m, fight } = castOnly('reality-collapse');
    expect(fight.realityTimer).toBeCloseTo(5, 1);
    expect(fight.realityMultiplier).toBe(0.7);
    m.hp = m.maxHp;
    fight.castTimer = 1e9;
    game.applyDamage(new Decimal(100));
    expect(m.hp.eq(m.maxHp.sub(70))).toBe(true);
    fight.realityTimer = 0;
    game.applyDamage(new Decimal(100));
    expect(m.hp.eq(m.maxHp.sub(170))).toBe(true);
  });

  it('Temporal Prison stops companion strikes for three seconds, then they resume', () => {
    const strikes = (game: GameSimulation, seconds: number): number => {
      let count = 0;
      const off = game.events.on('companionStrike', () => count++);
      for (let t = 0; t < seconds / 0.05; t++) game.tick(0.05);
      off();
      return count;
    };
    const free = finale(5);
    free.fight.castTimer = 1e9;
    expect(strikes(free.game, 2.5)).toBeGreaterThan(0);

    const prisoned = castOnly('temporal-prison', 0.4);
    expect(prisoned.fight.prisonTimer).toBeCloseTo(3, 1);
    prisoned.fight.castTimer = 1e9;
    expect(strikes(prisoned.game, 2.5)).toBe(0);
    expect(strikes(prisoned.game, 3)).toBeGreaterThan(0);
  });

  it('Familiar Banishment switches one equipped familiar off for ten seconds', () => {
    const [a, b] = FAMILIARS;
    const { game, m, fight } = finale(7, { familiars: { [a.id]: 1, [b.id]: 1 }, equippedFamiliars: [a.id, b.id] });
    HARD.fight!.abilities = [HARD.fight!.abilities.find((x) => x.kind === 'familiar-banishment')!];
    try {
      m.hp = m.maxHp.mul(0.4);
      fight.castTimer = 0;
      game.tick(0.01);
    } finally {
      HARD.fight!.abilities = ORIGINAL_ABILITIES;
    }
    expect([a.id, b.id]).toContain(fight.banishedFamiliar);
    expect(fight.banishTimer).toBeCloseTo(10, 1);
    const banished = fight.banishedFamiliar!;
    const other = banished === a.id ? b.id : a.id;
    fight.castTimer = 1e9;
    const struck = new Set<string>();
    game.events.on('familiarStrike', ({ familiarId }) => struck.add(familiarId));
    for (let t = 0; t < 9 / 0.05; t++) game.tick(0.05);
    expect(struck.has(banished)).toBe(false);
    expect(struck.has(other)).toBe(true);
    for (let t = 0; t < 2 / 0.05; t++) game.tick(0.05);
    expect(fight.banishedFamiliar).toBeNull();
    struck.clear();
    for (let t = 0; t < 6 / 0.05; t++) game.tick(0.05);
    expect(struck.has(banished)).toBe(true);
  });

  it('Devourer of Magic drains 35% of the mana the player holds', () => {
    const { game } = castOnly('devourer-of-magic', 1, { mana: 100 });
    expect(game.state.mana).toBeCloseTo(65, 0);
  });

  it('Primordial Seal raises four seals that each take five hits, one at a time', () => {
    const { game, m, fight } = castOnly('primordial-seal', 0.5);
    expect(fight.barrier).toMatchObject({ kind: 'seal', count: 4, hitsEach: 5 });
    const before = m.hp;
    for (let i = 0; i < 4 * 5 - 1; i++) game.applyDamage(new Decimal(1));
    expect(m.hp.eq(before)).toBe(true);
    expect(fight.barrier?.count).toBe(1);
    game.applyDamage(new Decimal(1));
    expect(fight.barrier).toBeNull();
    game.applyDamage(new Decimal(1));
    expect(m.hp.eq(before.sub(1))).toBe(true);
  });

  it('Echoes of Oblivion summons three shadows that block hits and drain mana while they stand', () => {
    const { game, m, fight } = castOnly('echoes-of-oblivion', 0.5);
    expect(fight.barrier).toMatchObject({ kind: 'shadow', count: 3, hitsEach: 3 });
    const before = m.hp;
    for (let i = 0; i < 3 * 3 - 1; i++) game.applyDamage(new Decimal(1));
    expect(m.hp.eq(before)).toBe(true);
    expect(fight.barrier?.count).toBe(1);

    const idle = finale(3);
    idle.game.state.mana = idle.game.maxMana * 0.5;
    idle.fight.castTimer = 1e9;
    const shadowed = finale(3);
    shadowed.game.state.mana = shadowed.game.maxMana * 0.5;
    shadowed.fight.castTimer = 1e9;
    shadowed.fight.barrier = { kind: 'shadow', count: 3, hitsEach: 3, hits: 0, drainShare: 0.02, drainEvery: 4, drainTimer: 4 };
    for (let t = 0; t < 4.5 / 0.05; t++) {
      shadowed.game.tick(0.05);
      idle.game.tick(0.05);
    }
    expect(shadowed.game.state.mana).toBeLessThan(idle.game.state.mana);
  });

  it('Eternal Rebirth restores 10% health once when the boss falls in the Oblivion phase', () => {
    const { game, m, fight } = finale();
    fight.castTimer = 1e9;
    m.hp = m.maxHp.mul(0.2);
    game.tick(0.01);
    expect(fight.phase).toBe(3);

    expect(game.applyDamage(m.maxHp)).toBe(false);
    expect(m.phase).toBe('alive');
    expect(m.hp.eq(m.maxHp.mul(0.1))).toBe(true);
    expect(fight.rebirthUsed).toBe(true);

    expect(game.applyDamage(m.maxHp)).toBe(true);
    expect(m.phase).toBe('dying');
  });

  it('Eternal Rebirth does not save the boss before the Oblivion phase', () => {
    const { game, m, fight } = finale();
    fight.castTimer = 1e9;
    m.hp = m.maxHp.mul(0.4);
    game.tick(0.01);
    expect(fight.phase).toBe(2);
    expect(game.applyDamage(m.maxHp)).toBe(true);
    expect(fight.rebirthUsed).toBe(false);
  });

  it('gives the boss a fresh fight state with every timer cleared', () => {
    const fresh = createBossFight(HARD.fight!);
    expect(fresh).toMatchObject({ realityTimer: 0, prisonTimer: 0, banishTimer: 0, banishedFamiliar: null, barrier: null, rebirthUsed: false });
  });
});

describe('the first Hard clear', () => {
  it('pays crystals, eggs, keys, the artifact, the title and all exclusive cosmetics, and only once', () => {
    const game = sim({ stage: 10, highestStage: 10 });
    game.state.towers.normal.best = TOWER_FLOORS;
    game.state.towers.hard.best = TOWER_FLOORS - 1;
    const keysBefore = game.state.keys.reduce((a, b) => a + b, 0);
    const eggs = game.state.eggs;
    const crystals = game.state.realmCrystals;
    const items = game.state.inventory.length;
    expect(game.startTower('hard')).toBe(true);
    expect(killFloor(game)).toBe(true);

    expect(game.state.realmCrystals.sub(crystals).gte(HARD.rewards.crystals)).toBe(true);
    expect(game.state.eggs).toBe(eggs + HARD.rewards.eggs);
    expect(game.state.keys.reduce((a, b) => a + b, 0)).toBe(keysBefore + HARD.rewards.keys);
    const artifact = game.state.inventory[game.state.inventory.length - 1];
    expect(game.state.inventory.length).toBe(items + 1);
    expect(artifact.baseId).toBe('heart-of-eternity');
    expect(artifact.locked).toBe(true);
    expect(game.state.titles).toEqual(['conqueror-of-eternity']);
    expect(game.state.cosmetics.exclusive?.slice().sort()).toEqual(['eternity-aura', 'eternity-border', 'oblivions-edge']);
    expect(game.state.cosmetics.guardianAura).toBe('eternity-aura');
    expect(game.state.cosmetics.profileBorder).toBe('eternity-border');
    expect(game.state.cosmetics.weaponSkin).toBe("oblivions-edge");

    for (let i = 0; i < 100 && game.state.tower; i++) game.tick(0.05);
    expect(game.startTower('hard')).toBe(true);
    expect(killFloor(game)).toBe(true);
    expect(game.state.titles).toEqual(['conqueror-of-eternity']);
    expect(game.state.cosmetics.exclusive).toHaveLength(3);
    expect(game.state.inventory.filter((i) => i.baseId === 'heart-of-eternity')).toHaveLength(1);
  });

  it('keeps an exclusive cosmetic the player already chose to wear', () => {
    const cosmetics = { ...createInitialState(NOON_UTC).cosmetics, owned: [DEFAULT_SLASH_TRAIL], equippedTrail: DEFAULT_SLASH_TRAIL, guardianAura: 'eternity-aura' };
    const game = sim({ stage: 10, highestStage: 10, cosmetics });
    game.state.towers.normal.best = TOWER_FLOORS;
    game.state.towers.hard.best = TOWER_FLOORS - 1;
    expect(game.startTower('hard')).toBe(true);
    expect(killFloor(game)).toBe(true);
    expect(game.state.cosmetics.guardianAura).toBe('eternity-aura');
  });
});

describe('exclusive cosmetics', () => {
  it('cannot be bought in the shop, only worn once earned', () => {
    const game = sim();
    expect(game.buySlashTrail('eternity-aura')).toBe(false);
    expect(game.equipExclusiveCosmetic('eternity-aura')).toBe(false);
    game.state.cosmetics.exclusive = ['eternity-aura'];
    expect(game.equipExclusiveCosmetic('eternity-aura')).toBe(true);
    expect(game.state.cosmetics.guardianAura).toBe('eternity-aura');
    expect(game.equipExclusiveCosmetic("oblivions-edge")).toBe(false);
  });

  it('takes a worn cosmetic off without losing it', () => {
    const game = sim();
    game.state.cosmetics.exclusive = ['eternity-border'];
    game.state.cosmetics.profileBorder = 'eternity-border';
    expect(game.unequipExclusiveCosmetic('profileBorder')).toBe(true);
    expect(game.state.cosmetics.profileBorder).toBeUndefined();
    expect(game.state.cosmetics.exclusive).toEqual(['eternity-border']);
    expect(game.unequipExclusiveCosmetic('profileBorder')).toBe(false);
  });

  it('round-trips the earned and worn cosmetics through a save', () => {
    const state = createInitialState(NOON_UTC);
    state.cosmetics.exclusive = ['eternity-aura', 'oblivions-edge'];
    state.cosmetics.guardianAura = 'eternity-aura';
    state.cosmetics.weaponSkin = "oblivions-edge";
    const restored = decodeSave(encodeSave(state, NOON_UTC), 1_000_000, 10, 100);
    expect(restored.cosmetics.exclusive).toEqual(['eternity-aura', 'oblivions-edge']);
    expect(restored.cosmetics.guardianAura).toBe('eternity-aura');
    expect(restored.cosmetics.weaponSkin).toBe("oblivions-edge");
    expect(restored.cosmetics.profileBorder).toBeUndefined();
  });

  it('drops a worn cosmetic the save does not list as earned', () => {
    const state = createInitialState(NOON_UTC);
    state.cosmetics.guardianAura = 'eternity-aura';
    const restored = decodeSave(encodeSave(state, NOON_UTC), 1_000_000, 10, 100);
    expect(restored.cosmetics.guardianAura).toBeUndefined();
    expect(restored.cosmetics.exclusive).toBeUndefined();
  });
});
