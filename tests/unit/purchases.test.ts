import { describe, expect, it } from 'vitest';
import { STORE_PRODUCTS, getStoreProduct } from '../../src/content/storeProducts';
import { getSlashTrail, getExclusiveCosmetic } from '../../src/content/cosmetics';
import { getTitleDef } from '../../src/content/titles';
import { checksumOf, decodeSave, encodeSave, toSaveData } from '../../src/persistence/saveFormat';
import { createInitialState } from '../../src/simulation/state';
import { FOUNDER_BORDER, FOUNDER_TITLE } from '../../src/simulation/GameSimulation';
import { makeSim } from './helpers';

describe('In-App Purchases (iPhone app)', () => {
  it('lists the agreed products and prices, and everything they give exists', () => {
    expect(STORE_PRODUCTS.map((p) => [p.id, p.usd])).toEqual([
      ['sigils_50', 1.99],
      ['sigils_140', 4.99],
      ['sigils_220', 7.99],
      ['sigils_450', 14.99],
      ['sigils_950', 29.99],
      ['starter_pack', 4.99],
      ['supporter_pack', 9.99],
    ]);
    expect(getSlashTrail('trailblazer')?.packOnly).toBe(true);
    expect(getExclusiveCosmetic(FOUNDER_BORDER)?.kind).toBe('profileBorder');
    expect(getTitleDef(FOUNDER_TITLE)).toBeTruthy();
  });

  it('pays a Sigil pack once per transaction, however often it is delivered', () => {
    const s = makeSim();
    expect(s.applyPurchase('2000000123', 'sigils_220')).toBe(true);
    expect(s.state.vaultSigils).toBe(220);
    expect(s.applyPurchase('2000000123', 'sigils_220')).toBe(false);
    expect(s.state.vaultSigils).toBe(220);
    expect(s.applyPurchase('2000000124', 'sigils_50')).toBe(true);
    expect(s.state.vaultSigils).toBe(270);
    expect(s.applyPurchase('2000000125', 'not_a_product')).toBe(false);
  });

  it('pays the Starter Pack and offers it only from stage 25 until bought', () => {
    const s = makeSim();
    expect(s.starterPackOffered()).toBe(false);
    s.state.highestStage = 25;
    expect(s.starterPackOffered()).toBe(true);
    const keys = [...s.state.keys];
    const crystals = s.state.realmCrystals.toNumber();
    expect(s.applyPurchase('3000000001', 'starter_pack')).toBe(true);
    expect(s.state.vaultSigils).toBe(220);
    expect(s.state.realmCrystals.toNumber()).toBe(crystals + 300);
    expect(s.state.keys[3]).toBe((keys[3] ?? 0) + 1);
    expect(s.state.keys[2]).toBe((keys[2] ?? 0) + 3);
    expect(s.state.cosmetics.owned).toContain('trailblazer');
    expect(s.starterPackOffered()).toBe(false);
  });

  it('gives Supporters +25% gold, double offline time, the Founder title and border, and takes them back on a refund', () => {
    const s = makeSim();
    const gold = s.bonuses.goldGain;
    const offline = s.bonuses.offlineHours;
    expect(s.applyPurchase('4000000001', 'supporter_pack')).toBe(true);
    expect(s.bonuses.goldGain).toBeCloseTo(gold + 0.25, 9);
    expect(s.bonuses.offlineHours).toBe(offline + s.cfg.offline.capHours);
    expect(s.state.titles).toContain(FOUNDER_TITLE);
    expect(s.state.cosmetics.profileBorder).toBe(FOUNDER_BORDER);
    expect(s.revokePurchase('4000000001', 'supporter_pack')).toBe(true);
    expect(s.state.purchases.supporter).toBe(false);
    expect(s.bonuses.goldGain).toBeCloseTo(gold, 9);
    expect(s.state.titles).not.toContain(FOUNDER_TITLE);
    expect(s.state.cosmetics.profileBorder).toBeUndefined();
    expect(s.revokePurchase('4000000001', 'supporter_pack')).toBe(false);
    // A refunded transaction is never paid again.
    expect(s.applyPurchase('4000000001', 'supporter_pack')).toBe(false);
  });

  it('takes refunded Sigils back without going below zero', () => {
    const s = makeSim();
    s.applyPurchase('5000000001', 'sigils_140');
    s.state.vaultSigils = 40;
    expect(s.revokePurchase('5000000001', 'sigils_140')).toBe(true);
    expect(s.state.vaultSigils).toBe(0);
  });

  it('keeps purchases through a save and starts older saves with none', () => {
    const s = makeSim();
    s.applyPurchase('6000000001', 'supporter_pack');
    s.applyPurchase('6000000002', 'sigils_50');
    s.revokePurchase('6000000002', 'sigils_50');
    const back = decodeSave(encodeSave(s.state), 100, 10);
    expect(back.purchases).toEqual({ applied: ['6000000001', '6000000002'], revoked: ['6000000002'], supporter: true, starter: false });
    const data = toSaveData(createInitialState(1)) as unknown as Record<string, unknown>;
    delete data.purchases;
    const v42 = JSON.stringify({ game: 'tap-guardians', version: 42, savedAt: 1, checksum: checksumOf(data), data });
    expect(decodeSave(v42, 100, 10).purchases).toEqual({ applied: [], revoked: [], supporter: false, starter: false });
    expect(getStoreProduct('sigils_950')?.sigils).toBe(950);
  });
});
