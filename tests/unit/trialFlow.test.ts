import { describe, expect, it } from 'vitest';
import { Decimal } from '../../src/core/bignum';
import { createRng } from '../../src/core/rng';
import { monsterGold, monsterHp } from '../../src/economy/formulas';
import { decodeSave, encodeSave, SAVE_VERSION } from '../../src/persistence/saveFormat';
import { GameSimulation } from '../../src/simulation/GameSimulation';
import { createInitialState, type GameState } from '../../src/simulation/state';
import { cloneConfig } from './helpers';

function readyState(overrides: Partial<GameState> = {}): GameState {
  const state = createInitialState();
  state.highestStage = 50;
  state.stage = 50;
  state.gold = new Decimal(1000);
  state.guardianLevel = 20;
  state.cosmetics.starter = 'ironheart-vanguard';
  state.cosmetics.character = 'ironheart-vanguard';
  return Object.assign(state, overrides);
}

function sim(state?: GameState, seed = 3) {
  const game = new GameSimulation({
    state: state ?? readyState(),
    cfg: cloneConfig((c) => {
      c.specials.spawnChance = 0;
      c.trials.boonEveryStages = 10;
      c.trials.boonChoices = 3;
    }),
    rng: createRng(seed),
  });
  game.start();
  return game;
}

describe('Realm Trials v2', () => {
  it('parks and restores the main run, including the Guardian', () => {
    const game = sim();
    const before = {
      stage: game.state.stage,
      gold: game.state.gold.toString(),
      guardianLevel: game.state.guardianLevel,
      character: game.state.cosmetics.character,
      highest: game.state.highestStage,
    };
    expect(game.startTrial('realm', 'ironheart-vanguard')).toBe(true);
    expect(game.state.trial?.kind).toBe('realm');
    expect(game.state.stage).toBe(1);
    expect(game.state.gold.eq(0)).toBe(true);
    expect(game.state.guardianLevel).toBe(1);
    expect(game.state.highestStage).toBe(before.highest);

    game.state.stage = 12;
    game.state.trial!.bestStage = 12;
    expect(game.leaveTrial()).toBe(true);
    expect(game.state.trial).toBeNull();
    expect(game.state.stage).toBe(before.stage);
    expect(game.state.gold.toString()).toBe(before.gold);
    expect(game.state.guardianLevel).toBe(before.guardianLevel);
    expect(game.state.cosmetics.character).toBe(before.character);
    expect(game.state.highestStage).toBe(before.highest);
    expect(game.state.trials.realm.best).toBe(12);
    expect(game.state.trials.realm.runs).toBe(1);
    expect(game.state.lastTrial?.crystals).toBe(game.trialCrystals('realm', 12));
  });

  it('does not raise main Best stage during a trial', () => {
    const game = sim();
    const best = game.state.highestStage;
    expect(game.startTrial('realm', 'ironheart-vanguard')).toBe(true);
    for (let i = 0; i < 5; i++) {
      game.state.killsThisStage = game.cfg.stage.monstersPerStage;
      (game as unknown as { advanceStage(): void }).advanceStage();
    }
    expect(game.state.stage).toBe(6);
    expect(game.state.highestStage).toBe(best);
  });

  it('applies Realm and Void health multipliers', () => {
    const realm = sim();
    expect(realm.startTrial('realm', 'ironheart-vanguard')).toBe(true);
    expect(realm.state.monster!.maxHp.eq(monsterHp(1, realm.cfg).mul(realm.cfg.trials.realmHpMultiplier))).toBe(true);

    const voidRun = sim(readyState({ highestStage: 40, stage: 40 }));
    expect(voidRun.startTrial('void', 'ironheart-vanguard')).toBe(true);
    const m = voidRun.state.monster!;
    const expectedHp = monsterHp(1, voidRun.cfg).mul(voidRun.cfg.trials.voidHpMultiplier);
    const expectedGold = monsterGold(1, voidRun.guardianStats.goldMultiplier, voidRun.cfg).mul(
      voidRun.cfg.trials.voidGoldMultiplier,
    );
    expect(m.maxHp.eq(expectedHp)).toBe(true);
    expect(m.goldReward.eq(expectedGold)).toBe(true);
  });

  it('offers and applies a Trial Boon every ten stages', () => {
    const game = sim();
    expect(game.startTrial('realm', 'ironheart-vanguard')).toBe(true);
    const offered: string[] = [];
    game.events.on('trialBoonOffer', (e) => {
      offered.splice(0, offered.length, ...e.choices);
    });
    game.state.stage = 9;
    game.state.killsThisStage = game.cfg.stage.monstersPerStage;
    (game as unknown as { advanceStage(): void }).advanceStage();
    expect(game.state.stage).toBe(10);
    expect(game.state.trial?.pendingBoons?.length).toBe(3);
    expect(offered.length).toBe(3);
    const pick = game.state.trial!.pendingBoons![0];
    expect(game.pickTrialBoon(pick)).toBe(true);
    expect(game.state.trial?.pendingBoons).toBeNull();
    expect(game.state.trial?.boons).toEqual([pick]);
  });

  it('blocks Tower and Arcade while a trial runs', () => {
    const game = sim();
    expect(game.startTrial('realm', 'ironheart-vanguard')).toBe(true);
    expect(game.canStartTower('normal')).toBe(false);
    expect(game.canStartArcade()).toBe(false);
  });

  it('round-trips an active trial through the save format', () => {
    const game = sim();
    expect(game.startTrial('realm', 'ironheart-vanguard')).toBe(true);
    game.state.stage = 7;
    game.state.trial!.bestStage = 7;
    const raw = encodeSave(game.state);
    const loaded = decodeSave(raw, 1_000_000, 10);
    expect(SAVE_VERSION).toBe(24);
    expect(loaded.trial?.kind).toBe('realm');
    expect(loaded.trial?.characterId).toBe('ironheart-vanguard');
    expect(loaded.trial?.main.stage).toBe(50);
    expect(loaded.trial?.main.highestStage).toBe(50);
    expect(loaded.cosmetics.character).toBe('ironheart-vanguard');
  });

  it('pays Vault Sigils for deep stages', () => {
    const game = sim();
    expect(game.trialSigils('realm', 39)).toBe(1);
    expect(game.trialSigils('realm', 40)).toBe(2);
    expect(game.trialSigils('void', 40)).toBe(4);
  });

  it('counts trial time on the wall clock, including while closed', () => {
    let now = 1_000_000;
    const state = readyState();
    const game = new GameSimulation({
      state,
      cfg: cloneConfig((c) => {
        c.specials.spawnChance = 0;
        c.trials.realmSeconds = 3600;
      }),
      rng: createRng(3),
      now: () => now,
    });
    game.start();
    expect(game.startTrial('realm', 'ironheart-vanguard')).toBe(true);
    expect(game.state.trial!.endsAt).toBe(now + 3600_000);
    now += 1800_000;
    game.tick(0.1);
    expect(game.state.trial!.timeLeft).toBeCloseTo(1800, 0);
    now += 1800_000;
    game.tick(0.1);
    expect(game.state.trial).toBeNull();
    expect(game.state.lastTrial?.reason).toBe('timeUp');
  });
});
