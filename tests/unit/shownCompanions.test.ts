import { describe, expect, it } from 'vitest';
import { COMPANIONS } from '../../src/content/companions';
import { decodeSave, encodeSave } from '../../src/persistence/saveFormat';
import { MAX_SHOWN_COMPANIONS, shownCompanions } from '../../src/systems/companions';
import { makeSim } from './helpers';

const recruitAll = (sim: ReturnType<typeof makeSim>, n: number) => {
  for (const def of COMPANIONS.slice(0, n)) sim.state.companions[def.id] = 1;
};

describe('companions on the battlefield', () => {
  it('shows the strongest four until the player chooses', () => {
    const sim = makeSim();
    recruitAll(sim, 8);
    const shown = shownCompanions(sim.state.companions, undefined);
    expect(shown).toHaveLength(MAX_SHOWN_COMPANIONS);
    expect(shown.map((c) => c.id)).toEqual(COMPANIONS.slice(4, 8).reverse().map((c) => c.id));
  });

  it('lets the player hide and show recruits, never more than four, and keeps them all fighting', () => {
    const sim = makeSim();
    recruitAll(sim, 7);
    sim.invalidate();
    const dpsBefore = COMPANIONS.slice(0, 7).map((c) => sim.companionDps(c.id).toString());
    const first = COMPANIONS[0].id;
    const top = COMPANIONS[6].id;

    expect(sim.toggleCompanionShown('nobody')).toBe(false);
    expect(sim.toggleCompanionShown(first)).toBe(false);
    expect(sim.toggleCompanionShown(top)).toBe(true);
    expect(shownCompanions(sim.state.companions, sim.state.cosmetics.shownCompanions).map((c) => c.id)).not.toContain(top);
    expect(sim.toggleCompanionShown(first)).toBe(true);
    expect(shownCompanions(sim.state.companions, sim.state.cosmetics.shownCompanions)).toHaveLength(MAX_SHOWN_COMPANIONS);
    expect(sim.toggleCompanionShown(top)).toBe(false);
    expect(COMPANIONS.slice(0, 7).map((c) => sim.companionDps(c.id).toString())).toEqual(dpsBefore);
  });

  it('cannot show a companion that has not been recruited', () => {
    const sim = makeSim();
    expect(sim.toggleCompanionShown(COMPANIONS[0].id)).toBe(false);
    expect(sim.state.cosmetics.shownCompanions).toBeUndefined();
  });

  it('remembers the picks across a save and drops ids it no longer knows', () => {
    const sim = makeSim();
    recruitAll(sim, 6);
    sim.toggleCompanionShown(COMPANIONS[5].id);
    const restored = decodeSave(encodeSave(sim.state), Date.now(), 10);
    expect(restored.cosmetics.shownCompanions).toEqual(sim.state.cosmetics.shownCompanions);
    sim.state.cosmetics.shownCompanions = [...(sim.state.cosmetics.shownCompanions ?? []), 'ghost'];
    const cleaned = decodeSave(encodeSave(sim.state), Date.now(), 10);
    expect(cleaned.cosmetics.shownCompanions).not.toContain('ghost');
  });
});
