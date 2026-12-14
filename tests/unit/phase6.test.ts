import { describe, expect, it } from 'vitest';
import { COMPANIONS } from '../../src/content/companions';
import { getSlashTrail, SLASH_TRAILS, DEFAULT_SLASH_TRAIL } from '../../src/content/cosmetics';
import { activeSeason, nextSeason, seasonStart } from '../../src/content/seasons';
import { Decimal } from '../../src/core/bignum';
import { createRng } from '../../src/core/rng';
import { checksumOf, decodeSave, encodeSave, SAVE_VERSION, SaveError } from '../../src/persistence/saveFormat';
import { GameSimulation } from '../../src/simulation/GameSimulation';
import { createInitialState, type GameState } from '../../src/simulation/state';
import { cloneConfig } from './helpers';

const NOON_UTC = Date.UTC(2026, 10, 24, 12);
const IN_SEASON = Date.UTC(2026, 11, 5, 12);

function sim(options: { state?: GameState; now?: number; cfg?: ReturnType<typeof cloneConfig>; seed?: number } = {}) {
  const now = { t: options.now ?? NOON_UTC };
  const cfg = options.cfg ?? cloneConfig((c) => (c.specials.spawnChance = 0));
  const game = new GameSimulation({
    state: options.state ?? createInitialState(now.t),
    cfg,
    rng: createRng(options.seed ?? 11),
    now: () => now.t,
  });
  game.start();
  return game;
}

function withRun(overrides: Partial<GameState> = {}): GameState {
  const state = createInitialState(NOON_UTC);
  state.stage = 12;
  state.highestStage = 12;
  state.gold = new Decimal(500);
  state.guardianLevel = 5;
  state.companions = { [COMPANIONS[0].id]: 3 };
  state.mana = 4;
  return Object.assign(state, overrides);
}

describe('seasons', () => {
  it('reports the active and upcoming season by UTC date', () => {
    expect(activeSeason(IN_SEASON)?.id).toBe('lantern-festival');
    expect(activeSeason(NOON_UTC)).toBeNull();
    expect(nextSeason(NOON_UTC)?.id).toBe('lantern-festival');
    expect(nextSeason(IN_SEASON)?.id).toBe('frostfall-christmas');
  });

  it('starts the festival on the first UTC day of the season', () => {
    const start = seasonStart(activeSeason(IN_SEASON) ?? nextSeason(NOON_UTC)!);
    expect(activeSeason(start)?.id).toBe('lantern-festival');
    expect(activeSeason(start - 1)).toBeNull();
  });

  it('raises the special chance during a season', () => {
    const cfg = cloneConfig((c) => (c.specials.spawnChance = 0.2));
    const countSpecials = (now: number) => {
      const game = sim({ cfg, now, seed: 5 });
      const roll = (game as unknown as { rollSpecial(): unknown }).rollSpecial.bind(game);
      let count = 0;
      for (let i = 0; i < 4000; i++) if (roll() !== null) count++;
      return count;
    };
    expect(countSpecials(IN_SEASON)).toBeGreaterThan(countSpecials(NOON_UTC) * 1.5);
  });
});

describe('slash trail shop', () => {
  it('starts with the free trail owned and equipped', () => {
    const game = sim();
    expect(game.state.cosmetics.owned).toEqual([DEFAULT_SLASH_TRAIL]);
    expect(game.state.cosmetics.equippedTrail).toBe(DEFAULT_SLASH_TRAIL);
  });

  it('buys with Realm Crystals once and then equips', () => {
    const game = sim({ state: withRun() });
    game.state.realmCrystals = new Decimal(100);
    const cost = getSlashTrail('ember-arc')!.cost;
    expect(game.buySlashTrail('ember-arc')).toBe(true);
    expect(game.state.realmCrystals.eq(100 - cost)).toBe(true);
    expect(game.buySlashTrail('ember-arc')).toBe(false);
    expect(game.equipSlashTrail('ember-arc')).toBe(true);
    expect(game.state.cosmetics.equippedTrail).toBe('ember-arc');
  });

  it('refuses a purchase without enough crystals and an unowned equip', () => {
    const game = sim();
    game.state.realmCrystals = new Decimal(10);
    expect(game.buySlashTrail('frost-arc')).toBe(false);
    expect(game.equipSlashTrail('void-arc')).toBe(false);
    expect(game.state.cosmetics.equippedTrail).toBe(DEFAULT_SLASH_TRAIL);
  });

  it('sells the season trail only during its season', () => {
    const outside = sim();
    outside.state.realmCrystals = new Decimal(1000);
    expect(outside.buySlashTrail('lantern-arc')).toBe(false);

    const inside = sim({ now: IN_SEASON });
    inside.state.realmCrystals = new Decimal(1000);
    expect(inside.buySlashTrail('lantern-arc')).toBe(true);
  });

  it('lists every trail with a unique id and a known color', () => {
    const ids = SLASH_TRAILS.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const trail of SLASH_TRAILS) expect(getSlashTrail(trail.id)).toBe(trail);
  });
});

describe('save format v5', () => {
  it('bumps the save version', () => {
    expect(SAVE_VERSION).toBe(34);
  });

  it('round-trips Tower records, the last climb and cosmetics', () => {
    const game = sim({ state: withRun() });
    game.state.realmCrystals = new Decimal(77);
    game.state.cosmetics.owned.push('frost-arc');
    game.state.cosmetics.equippedTrail = 'frost-arc';
    game.state.towers.hard = { best: 33, clears: 0, attempts: 2 };
    game.state.lastTower = { mode: 'hard', floor: 34, newFloors: 3, crystals: 12, reason: 'defeated' };
    game.startTower('normal');
    const restored = decodeSave(encodeSave(game.state), 1_000_000, 10);
    expect(restored.tower).toBeNull();
    expect(restored.stage).toBe(12);
    expect(restored.gold.eq(500)).toBe(true);
    expect(restored.realmCrystals.eq(77)).toBe(true);
    expect(restored.towers.hard).toEqual({ best: 33, clears: 0, attempts: 2 });
    expect(restored.lastTower).toEqual({ mode: 'hard', floor: 34, newFloors: 3, crystals: 12, reason: 'defeated' });
    expect(restored.cosmetics).toEqual({ owned: [DEFAULT_SLASH_TRAIL, 'frost-arc'], equippedTrail: 'frost-arc' });
  });

  it('migrates a v4 save with no trial state and the default trail', () => {
    const env = JSON.parse(encodeSave(createInitialState(NOON_UTC))) as { game: string; data: Record<string, unknown> };
    const legacy: Record<string, unknown> = { ...env.data };
    for (const key of ['tower', 'towers', 'lastTower', 'cosmetics']) delete legacy[key];
    const v4 = { game: env.game, version: 4, savedAt: NOON_UTC, checksum: checksumOf(legacy), data: legacy };
    const restored = decodeSave(JSON.stringify(v4), 1_000_000, 10);
    expect(restored.tower).toBeNull();
    expect(restored.lastTower).toBeNull();
    expect(restored.towers.normal).toEqual({ best: 0, clears: 0, attempts: 0 });
    expect(restored.cosmetics.equippedTrail).toBe(DEFAULT_SLASH_TRAIL);
  });

  it('puts the main run back when a v12 save was saved in the middle of a trial', () => {
    const main = JSON.parse(encodeSave(withRun({ stage: 44, highestStage: 51, guardianLevel: 33 }))) as { data: Record<string, unknown> };
    const env = JSON.parse(encodeSave(createInitialState(NOON_UTC))) as { game: string; data: Record<string, unknown> };
    const legacy: Record<string, unknown> = { ...env.data };
    for (const key of ['towers', 'lastTower']) delete legacy[key];
    const runKeys = ['stage', 'highestStage', 'killsThisStage', 'bossFailed', 'farmKillsSinceFail', 'gold', 'guardianLevel', 'companions', 'mana', 'inventory', 'equipped', 'abilities'];
    legacy.trial = { kind: 'realm', timeLeft: 100, duration: 900, bestStage: 3, main: Object.fromEntries(runKeys.map((k) => [k, main.data[k]])) };
    legacy.trials = { realm: { best: 9, runs: 1 }, void: { best: 0, runs: 0 } };
    legacy.lastTrial = null;
    const v12 = { game: env.game, version: 12, savedAt: NOON_UTC, checksum: checksumOf(legacy), data: legacy };
    const restored = decodeSave(JSON.stringify(v12), 1_000_000, 10);
    expect(restored.tower).toBeNull();
    expect(restored.stage).toBe(44);
    expect(restored.highestStage).toBe(51);
    expect(restored.guardianLevel).toBe(33);
    expect(restored.towers.normal).toEqual({ best: 0, clears: 0, attempts: 0 });
    expect((restored as unknown as Record<string, unknown>).trial).toBeUndefined();
  });

  it('rejects an equipped trail the player does not own', () => {
    const env = JSON.parse(encodeSave(createInitialState(NOON_UTC))) as { game: string; version: number; data: Record<string, unknown> };
    env.data.cosmetics = { owned: [DEFAULT_SLASH_TRAIL], equippedTrail: 'void-arc' };
    const bad = { game: env.game, version: env.version, savedAt: NOON_UTC, checksum: checksumOf(env.data), data: env.data };
    expect(() => decodeSave(JSON.stringify(bad), 1_000_000, 10)).toThrow(SaveError);
  });

  it('rejects an unknown Tower mode in the last climb', () => {
    const game = sim({ state: withRun() });
    game.state.lastTower = { mode: 'normal', floor: 2, newFloors: 1, crystals: 1, reason: 'left' };
    const env = JSON.parse(encodeSave(game.state)) as { game: string; version: number; data: { lastTower: { mode: string } } };
    env.data.lastTower.mode = 'abyss';
    const bad = { game: env.game, version: env.version, savedAt: NOON_UTC, checksum: checksumOf(env.data), data: env.data };
    expect(() => decodeSave(JSON.stringify(bad), 1_000_000, 10)).toThrow(/mode/);
  });
});
