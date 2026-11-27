import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/config/balance';
import { FAMILIARS, familiarArtDef, getFamiliarDef } from '../../src/content/familiars';
import { computeBonuses } from '../../src/systems/modifiers';
import layouts from '../../src/rendering/art/familiars/layouts.json';
import type { GameSimulation } from '../../src/simulation/GameSimulation';
import { cloneConfig, makeSim } from './helpers';

const SOURCES = { equipped: {}, companions: {}, paths: {}, rebirths: 0 };

function sim(): GameSimulation {
  return makeSim({ seed: 7, cfg: cloneConfig((c) => (c.monster.baseHp = 1e12)) });
}

describe('familiar cast', () => {
  it('is twelve painted familiars with unique ids, a fallback look and a rig', () => {
    expect(FAMILIARS).toHaveLength(12);
    expect(new Set(FAMILIARS.map((f) => f.id)).size).toBe(12);
    for (const f of FAMILIARS) {
      expect(getFamiliarDef(f.id)).toBe(f);
      expect(familiarArtDef(f).id).toBe(`familiar:${f.id}`);
      expect(Object.keys(layouts)).toContain(f.id);
    }
  });

  it('gives every familiar its own special bonus stat', () => {
    expect(new Set(FAMILIARS.map((f) => f.activeStat)).size).toBe(FAMILIARS.length);
    expect(new Set(FAMILIARS.map((f) => f.perk)).size).toBe(FAMILIARS.length);
  });

  it('keeps each special bonus modest at a typical level', () => {
    for (const f of FAMILIARS) {
      const at20 = f.activePerLevel * 22;
      if (f.activeStat === 'critChance') expect(at20).toBeLessThan(0.12);
      else if (f.activeStat === 'critDamage') expect(at20).toBeLessThan(1);
      else expect(at20).toBeLessThan(1);
    }
  });
});

describe('equipping familiars', () => {
  it('allows up to three at a time and refuses a fourth', () => {
    const s = sim();
    s.state.familiars = { cinderwing: 1, lunara: 1, solpup: 1, voidling: 1 };
    expect(BALANCE.familiars.slots).toBe(3);
    expect(s.equipFamiliar('cinderwing')).toBe(true);
    expect(s.equipFamiliar('lunara')).toBe(true);
    expect(s.equipFamiliar('solpup')).toBe(true);
    expect(s.equipFamiliar('voidling')).toBe(false);
    expect(s.equipFamiliar('solpup')).toBe(false);
    expect(s.state.equippedFamiliars).toEqual(['cinderwing', 'lunara', 'solpup']);
    expect(s.unequipFamiliar('lunara')).toBe(true);
    expect(s.equipFamiliar('voidling')).toBe(true);
    expect(s.state.equippedFamiliars).toEqual(['cinderwing', 'solpup', 'voidling']);
  });

  it('hatching fills a free slot with a new familiar but not once all three are used', () => {
    const s = sim();
    s.state.familiars = { cinderwing: 1, lunara: 1, solpup: 1 };
    s.state.equippedFamiliars = ['cinderwing', 'lunara', 'solpup'];
    s.state.eggs = 200;
    for (let i = 0; i < 200; i++) s.hatchEgg();
    expect(s.state.equippedFamiliars).toEqual(['cinderwing', 'lunara', 'solpup']);
  });

  it('equipped familiars each add their own bonus and unequipped ones add only the passive', () => {
    const base = { ...SOURCES, familiars: { solpup: 5, shadefeather: 5 } };
    const none = computeBonuses({ ...base, equippedFamiliars: [] });
    const some = computeBonuses({ ...base, equippedFamiliars: ['solpup', 'shadefeather'] });
    const solpup = getFamiliarDef('solpup')!;
    const raven = getFamiliarDef('shadefeather')!;
    expect(some[solpup.activeStat] - none[solpup.activeStat]).toBeGreaterThan(0);
    expect(some[raven.activeStat] - none[raven.activeStat]).toBeGreaterThan(0);
    expect(none[solpup.passiveStat]).toBeGreaterThan(0);
  });

  it('never counts more than the slot limit or the same familiar twice', () => {
    const familiars = { solpup: 3, lunara: 3, cinderwing: 3, voidling: 3 };
    const four = computeBonuses({ ...SOURCES, familiars, equippedFamiliars: ['solpup', 'lunara', 'cinderwing', 'voidling'] });
    const three = computeBonuses({ ...SOURCES, familiars, equippedFamiliars: ['solpup', 'lunara', 'cinderwing'] });
    expect(four).toEqual(three);
    const twice = computeBonuses({ ...SOURCES, familiars, equippedFamiliars: ['solpup', 'solpup'] });
    const once = computeBonuses({ ...SOURCES, familiars, equippedFamiliars: ['solpup'] });
    expect(twice).toEqual(once);
  });

  it('familiars take turns striking, and more equipped means more damage', () => {
    const s = sim();
    s.state.familiars = { cinderwing: 1, lunara: 1, solpup: 1 };
    s.state.equippedFamiliars = ['cinderwing'];
    s.invalidate();
    const one = s.familiarDps;
    s.equipFamiliar('lunara');
    s.equipFamiliar('solpup');
    const three = s.familiarDps;
    expect(three.gt(one)).toBe(true);
    const struck: string[] = [];
    s.events.on('familiarStrike', ({ familiarId }) => struck.push(familiarId));
    for (let i = 0; i < 30 * 20; i++) s.tick(1 / 30);
    expect(new Set(struck)).toEqual(new Set(['cinderwing', 'lunara', 'solpup']));
    expect(struck.slice(0, 3)).toEqual(['cinderwing', 'lunara', 'solpup']);
  });
});
