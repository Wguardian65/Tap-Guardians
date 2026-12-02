import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/config/balance';
import { CRYSTAL_OFFERS, getCrystalOffer } from '../../src/content/crystalShop';
import { CHEST_TIERS } from '../../src/content/chests';
import { Decimal } from '../../src/core/bignum';
import { createInitialState } from '../../src/simulation/state';
import { killCurrent, makeSim, waitUntilAlive } from './helpers';

function sim(crystals = 500) {
  const state = createInitialState(1);
  state.stage = 20;
  state.highestStage = 20;
  state.guardianLevel = 30;
  state.realmCrystals = new Decimal(crystals);
  state.arcade.energy = 1;
  return makeSim({ state, seed: 4 });
}

describe('Realm Exchange', () => {
  it('lists useful offers with positive costs', () => {
    expect(CRYSTAL_OFFERS.length).toBeGreaterThanOrEqual(6);
    for (const offer of CRYSTAL_OFFERS) {
      expect(offer.cost).toBeGreaterThan(0);
      expect(getCrystalOffer(offer.id)).toBe(offer);
    }
  });

  it('refills arcade energy and mana', () => {
    const game = sim();
    game.state.arcade.energy = 0.2;
    game.state.mana = 0;
    expect(game.buyCrystalOffer('arcade-refill')).toBe(true);
    expect(game.state.arcade.energy).toBe(BALANCE.arcade.maxEnergy);
    expect(game.buyCrystalOffer('mana-surge')).toBe(true);
    expect(game.state.mana).toBeGreaterThan(0);
    expect(game.crystalOfferLockReason('mana-surge')).toMatch(/full/i);
  });

  it('grants key bundles and fortune loot', () => {
    const game = sim();
    const before = game.state.realmCrystals;
    expect(game.buyCrystalOffer('wooden-bundle')).toBe(true);
    expect(game.state.keys[0]).toBe(3);
    expect(game.state.realmCrystals.eq(before.sub(getCrystalOffer('wooden-bundle')!.cost))).toBe(true);

    const itemsBefore = game.state.inventory.length;
    expect(game.buyCrystalOffer('fortune-pull')).toBe(true);
    expect(game.state.inventory.length).toBe(itemsBefore + 1);
    expect(game.state.stats.chestsOpened).toBe(1);
  });

  it('skips stages when not in a boss or tower', () => {
    const game = sim();
    const from = game.state.stage;
    expect(game.buyCrystalOffer('stage-skip')).toBe(true);
    expect(game.state.stage).toBe(from + 3);
    expect(game.state.monster).toBeTruthy();
  });

  it('refuses stage skips during a boss fight', () => {
    const game = sim();
    for (let i = 0; i < game.cfg.stage.monstersPerStage; i++) killCurrent(game);
    waitUntilAlive(game);
    expect(game.state.monster?.isBoss).toBe(true);
    expect(game.crystalOfferLockReason('stage-skip')).toMatch(/boss/i);
    expect(game.buyCrystalOffer('stage-skip')).toBe(false);
  });

  it('refuses purchases without crystals or when already full', () => {
    const game = sim(0);
    expect(game.buyCrystalOffer('arcade-refill')).toBe(false);
    game.state.realmCrystals = new Decimal(100);
    game.state.arcade.energy = BALANCE.arcade.maxEnergy;
    expect(game.crystalOfferLockReason('arcade-refill')).toMatch(/full/i);
  });

  it('keeps silver and golden key offers aligned with chest tiers', () => {
    expect(CHEST_TIERS[2].keyName).toMatch(/Silver/i);
    expect(CHEST_TIERS[3].keyName).toMatch(/Golden/i);
    expect(getCrystalOffer('silver-key')?.keyTier).toBe(2);
    expect(getCrystalOffer('golden-key')?.keyTier).toBe(3);
  });
});
