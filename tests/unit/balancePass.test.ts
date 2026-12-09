import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/config/balance';
import { COMPANIONS } from '../../src/content/companions';
import { TOWER_FLOORS, towerFloorDef, towerTopFloor } from '../../src/content/tower';
import { GameSimulation } from '../../src/simulation/GameSimulation';
import { createInitialState } from '../../src/simulation/state';

function sim(): GameSimulation {
  return new GameSimulation({ state: createInitialState(1) });
}

describe('taps scale with companions', () => {
  it('each tap adds a share of the companions’ damage per second', () => {
    const g = sim();
    const bare = g.guardianStats.tapDamage;
    g.state.companions[COMPANIONS[0].id] = 200;
    g.invalidate();
    const companionDps = g.companionDps(COMPANIONS[0].id);
    const withCompanion = g.guardianStats.tapDamage;
    expect(withCompanion.gt(bare)).toBe(true);
    const expected = bare.add(companionDps.mul(BALANCE.guardian.tapCompanionShare));
    expect(withCompanion.sub(expected).abs().div(expected).toNumber()).toBeLessThan(0.02);
  });
});

describe('endless Mythic Tower', () => {
  it('Normal and Hard stop at 100; Mythic goes on with harder floors and no finale past 100', () => {
    expect(towerTopFloor('normal')).toBe(TOWER_FLOORS);
    expect(towerTopFloor('hard')).toBe(TOWER_FLOORS);
    expect(towerTopFloor('mythic')).toBeGreaterThan(TOWER_FLOORS);
    expect(towerFloorDef('mythic', 100).finale).toBe(true);
    expect(towerFloorDef('mythic', 150).finale).toBe(false);
    expect(towerFloorDef('mythic', 150).floor).toBe(150);
    expect(towerFloorDef('normal', 150).floor).toBe(TOWER_FLOORS);
    const g = sim();
    expect(g.towerFloorStage('mythic', 200)).toBeGreaterThan(g.towerFloorStage('mythic', 100));
  });

  it('after the finale the next Mythic floor is 101, and damage stops growing at 100 floors', () => {
    const g = sim();
    g.state.towers.hard.best = 100;
    g.state.towers.mythic.best = 100;
    expect(g.towerNextFloor('mythic')).toBe(101);
    g.state.towers.normal.best = 100;
    expect(g.towerNextFloor('normal')).toBe(100);
    g.state.towers.mythic.best = 300;
    expect(g.towerDamageBonus('mythic')).toBeCloseTo(TOWER_FLOORS * BALANCE.tower.damagePerFloor.mythic);
  });
});
