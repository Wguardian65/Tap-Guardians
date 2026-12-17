import { describe, expect, it } from 'vitest';
import { ALL_GUARDIANS, CHARACTERS, ownsGuardian, unlockLabel, type GuardianProgress } from '../../src/content/characters';
import { GUARDIAN_PERKS, GUARDIAN_SECOND_PERKS, dailyRift } from '../../src/content/rift';

const base: GuardianProgress = { highestStage: 1, rebirths: 0, bossesDefeated: 0, towerClears: {}, vault: [] };
const def = (id: string) => ALL_GUARDIANS.find((c) => c.id === id)!;

describe('Guardians earned in every mode', () => {
  it('spreads the roster over the campaign, Arena, Towers, Rift, Corruption, Bestiary and Vault', () => {
    const kinds = new Set(ALL_GUARDIANS.map((c) => c.unlock.kind));
    for (const k of ['starter', 'stage', 'rebirth', 'tower', 'towerFloor', 'arena', 'rift', 'seals', 'bestiary', 'vault']) expect(kinds.has(k as never), k).toBe(true);
    expect(ALL_GUARDIANS).toHaveLength(75);
    expect(ALL_GUARDIANS.filter((c) => c.unlock.kind === 'starter')).toHaveLength(3);
    expect(new Set(ALL_GUARDIANS.map((c) => c.id)).size).toBe(ALL_GUARDIANS.length);
    for (const c of ALL_GUARDIANS) {
      expect(GUARDIAN_PERKS[c.id], c.id).toBeDefined();
      expect(GUARDIAN_SECOND_PERKS[c.id], c.id).toBeDefined();
    }
  });

  it('keeps Guardians without a painting out of the game, the Vault and the Daily Rift', () => {
    expect(CHARACTERS.some((c) => c.pendingArt)).toBe(false);
    const pending = new Set(ALL_GUARDIANS.filter((c) => c.pendingArt).map((c) => c.id));
    for (let d = 0; d < 400; d++) expect(pending.has(dailyRift(Date.UTC(2027, 0, 1) + d * 86_400_000).guardian)).toBe(false);
  });

  it('unlocks from Arena rating, Tower floors, Rift stages, wins and Heat, Seals and Bestiary pages', () => {
    expect(ownsGuardian(def('crimson-gladiator'), base)).toBe(false);
    expect(ownsGuardian(def('crimson-gladiator'), { ...base, arenaBest: 1100 })).toBe(true);
    expect(ownsGuardian(def('colossus-battlemage'), { ...base, arenaBest: 1599 })).toBe(false);
    expect(ownsGuardian(def('spirewatch-archer'), { ...base, towerBest: { normal: 50 } })).toBe(true);
    expect(ownsGuardian(def('spirewatch-archer'), { ...base, towerBest: { hard: 80 } })).toBe(false);
    expect(ownsGuardian(def('riftwalker-seer'), { ...base, riftBest: 50 })).toBe(true);
    expect(ownsGuardian(def('shardlance-reaver'), { ...base, riftBest: 100 })).toBe(false);
    expect(ownsGuardian(def('shardlance-reaver'), { ...base, riftWins: 1 })).toBe(true);
    expect(ownsGuardian(def('voidstep-stalker'), { ...base, riftWins: 9, riftHeat: 4 })).toBe(false);
    expect(ownsGuardian(def('voidstep-stalker'), { ...base, riftHeat: 5 })).toBe(true);
    expect(ownsGuardian(def('starweaver-sage'), { ...base, seals: 5 })).toBe(true);
    expect(ownsGuardian(def('emberwing-archer'), { ...base, bestiaryBronze: 24 })).toBe(false);
    expect(ownsGuardian(def('emberwing-archer'), { ...base, bestiaryBronze: 25 })).toBe(true);
    expect(unlockLabel(def('voidstep-stalker'))).toBe('Win a Rift Run at Heat 5');
    expect(unlockLabel(def('colossus-battlemage'))).toBe('Reach Diamond League in the Arena');
    expect(unlockLabel(def('spirewatch-archer'))).toBe('Reach floor 50 of the Normal Tower');
  });
});
