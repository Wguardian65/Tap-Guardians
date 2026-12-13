import { describe, expect, it } from 'vitest';
import { COMPANIONS } from '../../src/content/companions';
import { Decimal } from '../../src/core/bignum';
import { GameSimulation } from '../../src/simulation/GameSimulation';
import { createInitialState } from '../../src/simulation/state';

function sim(): GameSimulation {
  return new GameSimulation({ state: createInitialState(1) });
}

describe('companions are falling behind hint', () => {
  it('fires for a high-level Guardian with untouched companions and gold to spend', () => {
    const g = sim();
    g.state.guardianLevel = 300;
    g.state.companions[COMPANIONS[0].id] = 1;
    g.state.gold = new Decimal('1e30');
    g.invalidate();
    expect(g.companionsFallingBehind).toBe(true);
  });

  it('stays quiet when nothing on the companions side is affordable', () => {
    const g = sim();
    g.state.guardianLevel = 300;
    g.state.companions[COMPANIONS[0].id] = 1;
    g.state.gold = new Decimal(0);
    g.invalidate();
    expect(g.companionsFallingBehind).toBe(false);
  });

  it('stays quiet when the companions are already levelled in step with the Guardian', () => {
    const g = sim();
    g.state.guardianLevel = 20;
    for (const def of COMPANIONS.slice(0, 3)) g.state.companions[def.id] = 150;
    g.state.gold = new Decimal(500);
    g.invalidate();
    expect(g.companionsFallingBehind).toBe(false);
  });
});
