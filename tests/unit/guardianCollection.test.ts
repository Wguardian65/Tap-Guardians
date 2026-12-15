import { describe, expect, it } from 'vitest';
import { checksumOf, decodeSave, encodeSave } from '../../src/persistence/saveFormat';
import { createInitialState } from '../../src/simulation/state';
import { guardianMilestones } from '../../src/content/guardianCollection';
import { makeSim } from './helpers';

describe('Guardian collection milestones', () => {
  it('pays each milestone once, with titles at 20 and 40 and the Pantheon Border at 50', () => {
    const list = guardianMilestones();
    expect(list.map((m) => m.count)).toEqual([10, 20, 30, 40, 50]);
    expect(list.find((m) => m.count === 50)).toMatchObject({ title: 'master-of-guardians', cosmetic: 'pantheon-border' });

    const s = makeSim();
    s.chooseStarter('stormcaller');
    expect(s.claimGuardianMilestone(10)).toBeNull();
    // Everything that comes from progress, plus every Vault Guardian.
    const st = s.state;
    st.highestStage = 10_000;
    st.rebirths = 20;
    st.stats.bossesDefeated = 10_000;
    for (const m of ['normal', 'hard', 'mythic'] as const) {
      st.towers[m].best = 100;
      st.towers[m].clears = 1;
    }
    st.arena.best = 2000;
    st.riftProfile.bestStage = 100;
    st.riftProfile.wins = 10;
    st.riftProfile.heatBest = 10;
    st.corruptionSeals = Array.from({ length: 20 }, (_, i) => `1:seal-${i}`);
    expect(s.ownedGuardians().length).toBeGreaterThanOrEqual(30);
    const crystals = st.realmCrystals;
    expect(s.guardianMilestoneStatus().find((m) => m.count === 10)?.ready).toBe(true);
    expect(s.claimGuardianMilestone(10)).toBe(5);
    expect(s.claimGuardianMilestone(10)).toBeNull();
    expect(s.claimGuardianMilestone(20)).toBe(10);
    expect(st.titles).toContain('guardian-collector');
    expect(st.realmCrystals.toNumber()).toBe(crystals.toNumber() + 15);
    expect(s.claimGuardianMilestone(50)).toBeNull();
    expect(s.claimGuardianMilestone(7)).toBeNull();
  });

  it('gives the Pantheon Border for owning all 50 and keeps claims through a save', () => {
    const s = makeSim();
    s.chooseStarter('stormcaller');
    const owned = s.ownedGuardians.bind(s);
    // Pretend the player owns every Guardian.
    (s as unknown as { ownedGuardians: () => unknown[] }).ownedGuardians = () => Array.from({ length: 50 }, () => owned()[0]);
    expect(s.claimGuardianMilestone(50)).toBe(40);
    expect(s.state.titles).toContain('master-of-guardians');
    expect(s.state.cosmetics.exclusive).toContain('pantheon-border');
    expect(s.state.cosmetics.profileBorder).toBe('pantheon-border');
    const back = decodeSave(encodeSave(s.state), s.cfg.guardian.maxLevel, s.cfg.stage.monstersPerStage);
    expect(back.guardianMilestones).toEqual([50]);
  });

  it('migrates v37 saves and drops unknown milestone counts', () => {
    const data = { ...JSON.parse(encodeSave(createInitialState())).data };
    delete data.guardianMilestones;
    const env = { game: 'tap-guardians', version: 37, savedAt: 1, checksum: checksumOf(data), data };
    expect(decodeSave(JSON.stringify(env), 1000, 10).guardianMilestones).toEqual([]);
    const s = createInitialState();
    s.guardianMilestones = [10, 13, 20];
    expect(decodeSave(encodeSave(s), 1000, 10).guardianMilestones).toEqual([10, 20]);
  });
});
