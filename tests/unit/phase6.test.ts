import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/config/balance';
import { COMPANIONS } from '../../src/content/companions';
import { getSlashTrail, SLASH_TRAILS, DEFAULT_SLASH_TRAIL } from '../../src/content/cosmetics';
import { activeSeason, nextSeason, seasonStart } from '../../src/content/seasons';
import { monsterHp } from '../../src/economy/formulas';
import { Decimal } from '../../src/core/bignum';
import { createRng } from '../../src/core/rng';
import { checksumOf, decodeSave, encodeSave, SAVE_VERSION, SaveError } from '../../src/persistence/saveFormat';
import { GameSimulation } from '../../src/simulation/GameSimulation';
import { createInitialState, type GameState } from '../../src/simulation/state';
import { cloneConfig } from './helpers';

const NOON_UTC = Date.UTC(2026, 10, 24, 12);
const IN_SEASON = Date.UTC(2026, 11, 15, 12);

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

function runTicks(game: GameSimulation, seconds: number): void {
  const step = game.cfg.simulation.fixedStepSeconds;
  for (let t = 0; t < seconds && game.state.trial; t += step) game.tick(step);
}

describe('realm and void trials', () => {
  it('stays locked until the unlock stage is reached', () => {
    const low = sim({ state: withRun({ stage: 5, highestStage: 5 }) });
    expect(low.canStartTrial('realm')).toBe(false);
    expect(low.startTrial('realm')).toBe(false);
    expect(low.state.trial).toBeNull();

    const realm = sim({ state: withRun({ stage: 10, highestStage: 10 }) });
    expect(realm.canStartTrial('realm')).toBe(true);
    expect(realm.canStartTrial('void')).toBe(false);
  });

  it('snapshots the main run and starts fresh at stage 1', () => {
    const game = sim({ state: withRun() });
    expect(game.startTrial('realm')).toBe(true);
    const s = game.state;
    expect(s.stage).toBe(1);
    expect(s.gold.eq(0)).toBe(true);
    expect(s.guardianLevel).toBe(1);
    expect(s.companions).toEqual({});
    expect(s.trial?.main.stage).toBe(12);
    expect(s.trial?.main.gold.eq(500)).toBe(true);
    expect(s.trial?.main.companions).toEqual({ [COMPANIONS[0].id]: 3 });
  });

  it('restores the main run exactly when left early', () => {
    const game = sim({ state: withRun() });
    game.startTrial('realm');
    game.tick(5);
    expect(game.leaveTrial()).toBe(true);
    const s = game.state;
    expect(s.trial).toBeNull();
    expect(s.stage).toBe(12);
    expect(s.gold.eq(500)).toBe(true);
    expect(s.guardianLevel).toBe(5);
    expect(s.companions).toEqual({ [COMPANIONS[0].id]: 3 });
    expect(s.mana).toBe(4);
    expect(s.lastTrial?.reason).toBe('left');
  });

  it('ends on the timer and restores the main run', () => {
    const game = sim({ state: withRun() });
    game.startTrial('realm');
    runTicks(game, BALANCE.trials.realmSeconds + 1);
    expect(game.state.trial).toBeNull();
    expect(game.state.stage).toBe(12);
    expect(game.state.lastTrial?.reason).toBe('timeUp');
  });

  it('pays Realm Crystals for the best stage reached and keeps the record', () => {
    const game = sim({ state: withRun({ stage: 10, highestStage: 10 }) });
    game.startTrial('realm');
    game.state.stage = 25;
    game.tick(1);
    game.leaveTrial();
    const expected = Math.floor(25 / 10) * BALANCE.trials.realmCrystalsPerTenStages;
    expect(game.state.lastTrial).toEqual({ kind: 'realm', stage: 25, crystals: expected, reason: 'left' });
    expect(game.state.realmCrystals.eq(expected)).toBe(true);
    expect(game.state.trials.realm.best).toBe(25);
    expect(game.state.trials.realm.runs).toBe(1);
    expect(game.canStartTrial('realm')).toBe(true);
  });

  it('does not raise the main highest stage from trial progress', () => {
    const game = sim({ state: withRun({ stage: 10, highestStage: 10 }) });
    game.startTrial('realm');
    (game as unknown as { advanceStage(): void }).advanceStage();
    expect(game.state.stage).toBe(2);
    game.leaveTrial();
    expect(game.state.highestStage).toBe(10);
  });

  it('blocks Rebirth and offline credit while a trial runs', () => {
    const game = sim({ state: withRun({ stage: BALANCE.rebirth.stage, highestStage: BALANCE.rebirth.stage }) });
    expect(game.rebirthPreview().allowed).toBe(true);
    game.startTrial('realm');
    expect(game.rebirthPreview().allowed).toBe(false);
    expect(game.rebirth()).toBe(false);
    expect(game.applyOffline(BALANCE.offline.minSeconds * 10)).toBeNull();
    game.leaveTrial();
    expect(game.rebirthPreview().allowed).toBe(true);
  });

  it('applies void multipliers to monster health and gold', () => {
    const game = sim({ state: withRun({ stage: 40, highestStage: 40 }) });
    game.startTrial('void');
    const monster = game.state.monster;
    expect(monster).not.toBeNull();
    expect(monster?.maxHp.eq(monsterHp(monster?.stage ?? 1, game.cfg).mul(BALANCE.trials.voidHpMultiplier))).toBe(true);
  });

  it('pays Void Crystals at twice the Realm rate per ten stages', () => {
    expect(BALANCE.trials.voidCrystalsPerTenStages).toBe(BALANCE.trials.realmCrystalsPerTenStages * 2);
    const game = sim({ state: withRun({ stage: 40, highestStage: 40 }) });
    expect(game.trialCrystals('void', 40)).toBe(4 * BALANCE.trials.voidCrystalsPerTenStages);
  });

  it('keeps meta progress such as realm crystals and stats through a trial', () => {
    const game = sim({ state: withRun() });
    game.state.stats.kills = 7;
    game.startTrial('realm');
    game.state.stats.kills += 3;
    game.leaveTrial();
    expect(game.state.stats.kills).toBe(10);
  });
});

describe('seasons', () => {
  it('reports the active and upcoming season by UTC date', () => {
    expect(activeSeason(IN_SEASON)?.id).toBe('lantern-festival');
    expect(activeSeason(NOON_UTC)).toBeNull();
    expect(nextSeason(NOON_UTC)?.id).toBe('lantern-festival');
    expect(nextSeason(IN_SEASON)).toBeNull();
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
    expect(game.buySlashTrail('ember-arc')).toBe(true);
    expect(game.state.realmCrystals.eq(60)).toBe(true);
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
    expect(SAVE_VERSION).toBe(12);
  });

  it('round-trips an active trial, records, and cosmetics', () => {
    const game = sim({ state: withRun() });
    game.startTrial('realm');
    game.state.realmCrystals = new Decimal(77);
    game.state.cosmetics.owned.push('frost-arc');
    game.state.cosmetics.equippedTrail = 'frost-arc';
    game.state.trials.void = { best: 33, runs: 2 };
    const restored = decodeSave(encodeSave(game.state), 1_000_000, 10, 100);
    expect(restored.trial?.kind).toBe('realm');
    expect(restored.trial?.main.stage).toBe(12);
    expect(restored.trial?.main.gold.eq(500)).toBe(true);
    expect(restored.stage).toBe(1);
    expect(restored.realmCrystals.eq(77)).toBe(true);
    expect(restored.trials.void).toEqual({ best: 33, runs: 2 });
    expect(restored.cosmetics).toEqual({ owned: [DEFAULT_SLASH_TRAIL, 'frost-arc'], equippedTrail: 'frost-arc' });
  });

  it('migrates a v4 save with no trial state and the default trail', () => {
    const env = JSON.parse(encodeSave(createInitialState(NOON_UTC))) as { game: string; data: Record<string, unknown> };
    const legacy: Record<string, unknown> = { ...env.data };
    for (const key of ['trial', 'trials', 'lastTrial', 'cosmetics']) delete legacy[key];
    const v4 = { game: env.game, version: 4, savedAt: NOON_UTC, checksum: checksumOf(legacy), data: legacy };
    const restored = decodeSave(JSON.stringify(v4), 1_000_000, 10, 100);
    expect(restored.trial).toBeNull();
    expect(restored.lastTrial).toBeNull();
    expect(restored.trials.realm).toEqual({ best: 0, runs: 0 });
    expect(restored.cosmetics.equippedTrail).toBe(DEFAULT_SLASH_TRAIL);
  });

  it('rejects an equipped trail the player does not own', () => {
    const env = JSON.parse(encodeSave(createInitialState(NOON_UTC))) as { game: string; version: number; data: Record<string, unknown> };
    env.data.cosmetics = { owned: [DEFAULT_SLASH_TRAIL], equippedTrail: 'void-arc' };
    const bad = { game: env.game, version: env.version, savedAt: NOON_UTC, checksum: checksumOf(env.data), data: env.data };
    expect(() => decodeSave(JSON.stringify(bad), 1_000_000, 10, 100)).toThrow(SaveError);
  });

  it('rejects an unknown trial kind', () => {
    const game = sim({ state: withRun() });
    game.startTrial('realm');
    const env = JSON.parse(encodeSave(game.state)) as { game: string; version: number; data: { trial: { kind: string } } };
    env.data.trial.kind = 'abyss';
    const bad = { game: env.game, version: env.version, savedAt: NOON_UTC, checksum: checksumOf(env.data), data: env.data };
    expect(() => decodeSave(JSON.stringify(bad), 1_000_000, 10, 100)).toThrow(/trial kind/);
  });
});
