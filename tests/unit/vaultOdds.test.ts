import { describe, expect, it } from 'vitest';
import { formatOdds, vaultOdds } from '../../src/content/vaultOdds';
import { VAULT_PRIZES, VAULT_SETS, isTopVaultRarity } from '../../src/content/vaultPrizes';
import { VAULT_GUARDIANS } from '../../src/content/characters';
import { RARITY_INDEX } from '../../src/content/equipment';
import { GameSimulation, type VaultDrop } from '../../src/simulation/GameSimulation';
import { createInitialState } from '../../src/simulation/state';
import { createRng } from '../../src/core/rng';
import { cloneConfig } from './helpers';

describe('Relic Vault odds', () => {
  it('lists every Vault prize once (37 Guardians and 60 set pieces) and adds up to 100%', () => {
    expect(VAULT_GUARDIANS).toHaveLength(37);
    expect(VAULT_SETS).toHaveLength(20);
    expect(VAULT_PRIZES).toHaveLength(37 + 60);
    const rows = vaultOdds();
    const ids = rows.flatMap((r) => r.prizes.map((g) => g.id));
    expect(new Set(ids).size).toBe(VAULT_PRIZES.length);
    expect(rows.reduce((s, r) => s + r.chance, 0)).toBeCloseTo(1, 9);
    for (const r of rows) expect(r.prizes.reduce((s, g) => s + g.chance, 0)).toBeCloseTo(r.chance, 9);
    expect(formatOdds(0.07)).toBe('7%');
    expect(formatOdds(0.48)).toBe('48%');
    expect(formatOdds(0.0233333)).toBe('2.33%');
    expect(formatOdds(0.00088)).toBe('0.088%');
  });

  it('matches what ordinary spins actually give', () => {
    const state = createInitialState(1);
    const cfg = cloneConfig();
    cfg.guardians.vaultPityEvery = 1_000_000;
    const s = new GameSimulation({ state, cfg, rng: createRng(11), now: () => 0 });
    const counts = new Map<string, number>();
    const n = 40000;
    const spin = (s as unknown as { vaultSpin(): VaultDrop }).vaultSpin.bind(s);
    for (let i = 0; i < n; i++) {
      const id = spin().id;
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    for (const r of vaultOdds()) {
      const got = r.prizes.reduce((sum, g) => sum + (counts.get(g.id) ?? 0), 0) / n;
      expect(Math.abs(got - r.chance)).toBeLessThan(0.01);
    }
  });

  it('never goes 20 spins without an Eternal or Absolute prize', () => {
    const state = createInitialState(1);
    const s = new GameSimulation({ state, cfg: cloneConfig(), rng: createRng(5), now: () => 0 });
    const spin = (s as unknown as { vaultSpin(): VaultDrop }).vaultSpin.bind(s);
    const top = new Set(['eternal', 'absolute'].map((r) => RARITY_INDEX.get(r)));
    let since = 0;
    let guaranteed = 0;
    for (let i = 0; i < 5000; i++) {
      const d = spin();
      if (d.guaranteed) guaranteed++;
      since = top.has(d.rarity) ? 0 : since + 1;
      expect(since).toBeLessThan(20);
    }
    expect(guaranteed).toBeGreaterThan(0);
    expect(isTopVaultRarity('eternal') && isTopVaultRarity('absolute') && !isTopVaultRarity('primordial')).toBe(true);
  });
});
