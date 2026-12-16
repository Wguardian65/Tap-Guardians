import { describe, expect, it } from 'vitest';
import { VAULT_GUARDIANS } from '../../src/content/characters';
import { formatOdds, vaultOdds } from '../../src/content/vaultOdds';
import { GameSimulation } from '../../src/simulation/GameSimulation';
import { createInitialState } from '../../src/simulation/state';
import { createRng } from '../../src/core/rng';
import { cloneConfig } from './helpers';

describe('Relic Vault odds', () => {
  it('lists every Vault Guardian once and adds up to 100%', () => {
    const rows = vaultOdds();
    const ids = rows.flatMap((r) => r.guardians.map((g) => g.id));
    expect(new Set(ids).size).toBe(VAULT_GUARDIANS.length);
    expect(rows.reduce((s, r) => s + r.chance, 0)).toBeCloseTo(1, 9);
    for (const r of rows) expect(r.guardians.reduce((s, g) => s + g.chance, 0)).toBeCloseTo(r.chance, 9);
    expect(formatOdds(0.07)).toBe('7%');
    expect(formatOdds(0.48)).toBe('48%');
    expect(formatOdds(0.0233333)).toBe('2.33%');
  });

  it('matches what the spins actually give', () => {
    const state = createInitialState(1);
    const s = new GameSimulation({ state, cfg: cloneConfig(), rng: createRng(11), now: () => 0 });
    const counts = new Map<string, number>();
    const n = 40000;
    const roll = (s as unknown as { rollVaultGuardian(): { id: string } }).rollVaultGuardian.bind(s);
    for (let i = 0; i < n; i++) {
      const id = roll().id;
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    for (const r of vaultOdds()) {
      const got = r.guardians.reduce((sum, g) => sum + (counts.get(g.id) ?? 0), 0) / n;
      expect(Math.abs(got - r.chance)).toBeLessThan(0.01);
    }
  });
});
