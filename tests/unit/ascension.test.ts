import { describe, expect, it } from 'vitest';
import { Decimal } from '../../src/core/bignum';
import { CONSTELLATIONS, constellationCost, getConstellation } from '../../src/content/ascension';
import { nodesForPath, PATHS, PATH_NODES } from '../../src/content/paths';
import { createRng } from '../../src/core/rng';
import { checksumOf, decodeSave, encodeSave, SAVE_VERSION } from '../../src/persistence/saveFormat';
import { GameSimulation } from '../../src/simulation/GameSimulation';
import { createInitialState } from '../../src/simulation/state';
import { cloneConfig } from './helpers';

function sim(): GameSimulation {
  const cfg = cloneConfig((c) => {
    c.specials.spawnChance = 0;
  });
  const g = new GameSimulation({ state: createInitialState(1), cfg, rng: createRng(5), now: () => Date.parse('2026-06-03T12:00:00Z') });
  g.start();
  return g;
}

describe('Ascension', () => {
  it('needs 12 Rebirths and pays more Stars for more Rebirths and a deeper stage', () => {
    const g = sim();
    g.state.rebirths = 11;
    expect(g.ascensionPreview().allowed).toBe(false);
    expect(g.ascend()).toBe(false);
    g.state.rebirths = 12;
    g.state.stage = 100;
    const at12 = g.ascensionPreview();
    expect(at12.allowed).toBe(true);
    expect(at12.stars).toBe(8);
    g.state.rebirths = 15;
    g.state.stage = 900;
    expect(g.ascensionPreview().stars).toBe(8 + 9 + 6);
  });

  it('raises the Rebirth goal with every Ascension', () => {
    const g = sim();
    g.state.ascensions = 2;
    g.state.rebirths = 19;
    expect(g.ascensionPreview()).toMatchObject({ allowed: false, requiredRebirths: 20 });
    g.state.rebirths = 22;
    g.state.stage = 0;
    expect(g.ascensionPreview()).toMatchObject({ allowed: true, stars: 8 + 2 * 3 });
  });

  it('resets Rebirths, skills and the run but keeps crystals, records and Stars', () => {
    const g = sim();
    g.state.rebirths = 14;
    g.state.stage = 640;
    g.state.highestStage = 900;
    g.state.realmCrystals = new Decimal(321);
    g.state.skillPointsEarned = 500;
    g.state.paths = { 'vanguard-0': 5 };
    g.state.guardianLevel = 400;
    g.state.companions = { [Object.keys(g.cfg.companions ?? {})[0] ?? 'x']: { level: 3 } } as never;
    g.invalidate();
    const stars = g.ascensionPreview().stars;
    expect(g.ascend()).toBe(true);
    const s = g.state;
    expect(s.ascensions).toBe(1);
    expect(s.starsEarned).toBe(stars);
    expect(g.starsAvailable).toBe(stars);
    expect(s.pastRebirths).toBe(14);
    expect(g.lifetimeRebirths).toBe(14);
    expect(s.rebirths).toBe(0);
    expect(s.paths).toEqual({});
    expect(s.skillPointsEarned).toBe(0);
    expect(s.stage).toBe(1);
    expect(s.guardianLevel).toBe(1);
    expect(s.companions).toEqual({});
    expect(s.realmCrystals.toNumber()).toBe(321);
    expect(s.highestStage).toBe(900);
  });

  it('Constellations cost Stars, stop at their cap and raise stats permanently', () => {
    const g = sim();
    g.state.starsEarned = 1000;
    const before = g.bonuses.starPower;
    expect(g.buyConstellation('starfire')).toBe(true);
    expect(g.state.constellations.starfire).toBe(1);
    expect(g.bonuses.starPower).toBeGreaterThan(before);
    const def = getConstellation('starfire')!;
    expect(g.starsAvailable).toBe(1000 - constellationCost(def, 0));
    g.state.constellations.starfire = def.maxLevel;
    expect(g.constellationLockReason('starfire')).toBe('Mastered');
    expect(g.buyConstellation('starfire')).toBe(false);
    g.state.starsEarned = 0;
    g.state.constellations = {};
    expect(g.buyConstellation('celestial-bond')).toBe(false);
  });

  it('Star Harvest adds skill points to every Rebirth', () => {
    const g = sim();
    g.state.stage = 160;
    g.state.killsThisStage = 0;
    const base = g.rebirthPreview().skillPoints;
    g.state.constellations = { 'star-harvest': 5 };
    expect(g.rebirthPreview().skillPoints).toBe(Math.floor(base * 2));
  });

  it('every path has an Ascendant node that opens after the first Ascension', () => {
    for (const path of PATHS) {
      const nodes = nodesForPath(path.id);
      expect(nodes).toHaveLength(9);
      expect(nodes[8].ascensions).toBe(1);
    }
    expect(PATH_NODES.filter((n) => n.ascensions > 0)).toHaveLength(PATHS.length);
    const g = sim();
    const node = nodesForPath('vanguard')[8];
    g.state.rebirths = 20;
    g.state.skillPointsEarned = 100_000;
    for (const req of node.requires) g.state.paths[req] = 1;
    expect(g.upgradePathNode(node.id)).toBe(false);
    g.state.ascensions = 1;
    expect(g.upgradePathNode(node.id)).toBe(true);
  });

  it('saves Ascension progress and migrates older saves', () => {
    expect(SAVE_VERSION).toBe(36);
    const g = sim();
    g.state.ascensions = 2;
    g.state.pastRebirths = 27;
    g.state.starsEarned = 44;
    g.state.constellations = { starfire: 3, 'comet-path': 99, bogus: 4 };
    const back = decodeSave(encodeSave(g.state), g.cfg.guardian.maxLevel, g.cfg.stage.monstersPerStage);
    expect(back.ascensions).toBe(2);
    expect(back.pastRebirths).toBe(27);
    expect(back.starsEarned).toBe(44);
    expect(back.constellations).toEqual({ starfire: 3, 'comet-path': getConstellation('comet-path')!.maxLevel });
    const data = { ...JSON.parse(encodeSave(createInitialState())).data };
    delete data.ascensions;
    delete data.starsEarned;
    delete data.constellations;
    delete data.pastRebirths;
    const env = { game: 'tap-guardians', version: 29, savedAt: 1, checksum: checksumOf(data), data };
    const migrated = decodeSave(JSON.stringify(env), g.cfg.guardian.maxLevel, g.cfg.stage.monstersPerStage);
    expect(migrated.ascensions).toBe(0);
    expect(migrated.constellations).toEqual({});
  });

  it('every Constellation has a positive effect and growing costs', () => {
    for (const def of CONSTELLATIONS) {
      expect(def.effect.perLevel).toBeGreaterThan(0);
      expect(constellationCost(def, 5)).toBeGreaterThanOrEqual(constellationCost(def, 0));
    }
  });
});
