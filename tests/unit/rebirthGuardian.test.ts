import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/config/balance';
import { isRealmGuardianStage } from '../../src/economy/formulas';
import { createInitialState } from '../../src/simulation/state';
import { rebirthGuardianBeaten } from '../../src/systems/progression';
import { makeSim, waitUntilAlive } from './helpers';

const STAGE = BALANCE.rebirth.stage;

function onGuardianStage() {
  const state = createInitialState(1);
  state.stage = STAGE;
  state.highestStage = STAGE;
  return makeSim({ state });
}

function killOutright(sim: ReturnType<typeof makeSim>): void {
  waitUntilAlive(sim);
  sim.applyDamage(sim.state.monster!.maxHp.mul(2));
}

describe('Rebirth needs the Realm Guardian defeated', () => {
  it('uses a Realm Guardian stage as the Rebirth stage', () => {
    expect(isRealmGuardianStage(STAGE)).toBe(true);
  });

  it('is only satisfied once the run is past the Rebirth stage', () => {
    expect(rebirthGuardianBeaten(STAGE - 1, 0)).toBe(false);
    expect(rebirthGuardianBeaten(STAGE, 0)).toBe(false);
    expect(rebirthGuardianBeaten(STAGE + 1, 0)).toBe(true);
    expect(rebirthGuardianBeaten(STAGE * 2, 1)).toBe(false);
    expect(rebirthGuardianBeaten(STAGE * 2 + 1, 1)).toBe(true);
  });

  it('stays locked on the Rebirth stage, through the regular monsters and while the Guardian is alive', () => {
    const sim = onGuardianStage();
    expect(sim.rebirthPreview().allowed).toBe(false);
    expect(sim.rebirth()).toBe(false);
    for (let i = 0; i < sim.cfg.stage.monstersPerStage; i++) {
      killOutright(sim);
      expect(sim.rebirthPreview().allowed).toBe(false);
    }
    waitUntilAlive(sim);
    expect(sim.state.monster!.isBoss).toBe(true);
    expect(sim.state.monster!.ascendant).toBe(true);
    expect(sim.rebirthPreview().allowed).toBe(false);
    expect(sim.rebirth()).toBe(false);
    expect(sim.state.rebirths).toBe(0);
  });

  it('stays locked after losing to the Guardian', () => {
    const sim = onGuardianStage();
    for (let i = 0; i < sim.cfg.stage.monstersPerStage; i++) killOutright(sim);
    waitUntilAlive(sim);
    for (let t = 0; t < sim.cfg.realmGuardian.timerSeconds + 2; t += 0.05) sim.tick(0.05);
    expect(sim.state.bossFailed).toBe(true);
    expect(sim.state.stage).toBe(STAGE);
    expect(sim.rebirthPreview().allowed).toBe(false);
  });

  it('opens the moment the Guardian falls', () => {
    const sim = onGuardianStage();
    for (let i = 0; i < sim.cfg.stage.monstersPerStage; i++) killOutright(sim);
    waitUntilAlive(sim);
    sim.applyDamage(sim.state.monster!.maxHp.mul(2));
    expect(sim.state.stage).toBe(STAGE + 1);
    expect(sim.rebirthPreview().allowed).toBe(true);
    expect(sim.rebirth()).toBe(true);
    expect(sim.state.rebirths).toBe(1);
  });
});
