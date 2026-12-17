import { describe, expect, it } from 'vitest';
import { checksumOf, decodeSave, encodeSave } from '../../src/persistence/saveFormat';
import { createInitialState } from '../../src/simulation/state';
import { CHARACTERS, VAULT_GUARDIANS } from '../../src/content/characters';
import { ALL_FREE_GUARDIANS, ALL_VAULT_GUARDIANS, guardianMilestones } from '../../src/content/guardianCollection';
import { makeSim } from './helpers';

describe('Guardian collection milestones', () => {
  it('pays each milestone once, with titles at 20, 40 and 50, and the all-free / all-Vault rewards', () => {
    const list = guardianMilestones();
    expect(list.map((m) => m.count)).toEqual([10, 20, 30, 40, 50, 60, 75, ALL_FREE_GUARDIANS, ALL_VAULT_GUARDIANS]);
    expect(list.find((m) => m.count === 50)).toMatchObject({ title: 'master-of-guardians' });
    expect(list.find((m) => m.count === ALL_FREE_GUARDIANS)).toMatchObject({ cosmetic: 'pantheon-border', need: 'free' });
    expect(list.find((m) => m.count === ALL_VAULT_GUARDIANS)).toMatchObject({ title: 'keeper-of-the-vault', need: 'vault' });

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

  it('gives the Pantheon Border for every free Guardian, without any Vault Guardian, and keeps claims through a save', () => {
    const s = makeSim();
    s.chooseStarter('stormcaller');
    const free = CHARACTERS.filter((c) => c.unlock.kind !== 'vault');
    (s as unknown as { ownedGuardians: () => unknown[] }).ownedGuardians = () => free;
    expect(s.claimGuardianMilestone(ALL_VAULT_GUARDIANS)).toBeNull();
    expect(s.claimGuardianMilestone(ALL_FREE_GUARDIANS)).toBe(s.cfg.guardians.collectionAllFree);
    expect(s.state.cosmetics.exclusive).toContain('pantheon-border');
    expect(s.state.cosmetics.profileBorder).toBe('pantheon-border');
    const back = decodeSave(encodeSave(s.state), s.cfg.guardian.maxLevel, s.cfg.stage.monstersPerStage);
    expect(back.guardianMilestones).toEqual([ALL_FREE_GUARDIANS]);
  });

  it('gives Keeper of the Vault for every Vault Guardian and Master of Guardians at 50', () => {
    const s = makeSim();
    s.chooseStarter('stormcaller');
    (s as unknown as { ownedGuardians: () => unknown[] }).ownedGuardians = () => [...VAULT_GUARDIANS, ...CHARACTERS.slice(0, 20)];
    expect(s.claimGuardianMilestone(ALL_VAULT_GUARDIANS)).toBe(s.cfg.guardians.collectionAllVault);
    expect(s.state.titles).toContain('keeper-of-the-vault');
    expect(s.claimGuardianMilestone(50)).toBe(40);
    expect(s.state.titles).toContain('master-of-guardians');
    expect(s.claimGuardianMilestone(ALL_FREE_GUARDIANS)).toBeNull();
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
