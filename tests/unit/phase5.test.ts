import { describe, expect, it } from 'vitest';
import { ACHIEVEMENTS, achievementProgress, getAchievementDef, isAchievementUnlocked } from '../../src/content/achievements';
import { COMPANIONS } from '../../src/content/companions';
import { ITEM_BASES, SETS } from '../../src/content/equipment';
import { DAILY_QUESTS, WEEKLY_QUESTS, periodKeysAt, questsForPeriod, secondsUntilReset } from '../../src/content/quests';
import { SPECIALS, SPECIAL_KINDS, getSpecialDef, specialArtDef } from '../../src/content/specials';
import { MONSTERS } from '../../src/content/monsters';
import { Decimal } from '../../src/core/bignum';
import { createRng } from '../../src/core/rng';
import { checksumOf, decodeSave, encodeSave, SAVE_VERSION } from '../../src/persistence/saveFormat';
import { GameSimulation } from '../../src/simulation/GameSimulation';
import { createInitialState } from '../../src/simulation/state';
import { cloneConfig, makeSim, waitUntilAlive } from './helpers';

const NOON_UTC = Date.UTC(2026, 10, 24, 12);
const DAY_MS = 86_400_000;

function clockedSim(now: { t: number }, cfg = cloneConfig()) {
  return new GameSimulation({ state: createInitialState(now.t), cfg, rng: createRng(7), now: () => now.t });
}

function specialSim() {
  const cfg = cloneConfig((c) => {
    c.specials.spawnChance = 1;
    c.specials.fleeSeconds = 5;
  });
  const sim = makeSim({ cfg, seed: 3 });
  return sim;
}

describe('special monsters', () => {
  it('spawns every regular encounter as a special when the chance is 1', () => {
    const sim = specialSim();
    expect(sim.state.monster?.special).not.toBeNull();
    expect(SPECIAL_KINDS).toContain(sim.state.monster?.special);
  });

  it('pays out and records the discovery when defeated', () => {
    const sim = specialSim();
    const found: string[] = [];
    sim.events.on('specialFound', ({ kind }) => found.push(kind));
    waitUntilAlive(sim);
    const kind = sim.state.monster!.special!;
    expect(sim.applyDamage(new Decimal('1e300'))).toBe(true);
    expect(found).toEqual([kind]);
    expect(sim.state.specialsSeen).toEqual([kind]);
    expect(sim.state.stats.specialsDefeated).toBe(1);
  });

  it('flees without a reward when it is not defeated in time', () => {
    const sim = specialSim();
    const fled: string[] = [];
    sim.events.on('specialFled', ({ kind }) => fled.push(kind));
    const before = sim.state.monster!.uid;
    const kind = sim.state.monster!.special!;
    for (let i = 0; i < 200 && fled.length === 0; i++) sim.tick(0.1);
    expect(fled).toEqual([kind]);
    expect(sim.state.monster?.uid).not.toBe(before);
    expect(sim.state.specialsSeen).toEqual([]);
    expect(sim.state.stats.specialsDefeated).toBe(0);
  });

  it('gives every special a distinct recoloured, scaled art definition', () => {
    const base = MONSTERS[0];
    const arts = SPECIALS.map((s) => specialArtDef(base, s));
    expect(new Set(arts.map((a) => a.id)).size).toBe(SPECIALS.length);
    for (const [i, art] of arts.entries()) {
      if (SPECIALS[i].id !== 'mimicChest') expect(art.palette.primary).toBe(SPECIALS[i].palette.primary);
      expect(getSpecialDef(SPECIALS[i].id)?.name).toBe(SPECIALS[i].name);
    }
  });
});

describe('quests', () => {
  it('lists three daily and three weekly quests from the pools', () => {
    const keys = periodKeysAt(NOON_UTC);
    expect(questsForPeriod('daily', keys)).toHaveLength(3);
    expect(questsForPeriod('weekly', keys)).toHaveLength(3);
    for (const q of questsForPeriod('daily', keys)) expect(DAILY_QUESTS).toContain(q);
    for (const q of questsForPeriod('weekly', keys)) expect(WEEKLY_QUESTS).toContain(q);
  });

  it('pays crystals once when a finished quest is claimed', () => {
    const now = { t: NOON_UTC };
    const sim = clockedSim(now);
    const entry = sim.questBoard('daily')[0];
    expect(sim.claimQuest('daily', entry.quest.id)).toBeNull();
    sim.state.quests.daily.progress[entry.quest.id] = entry.quest.target;
    const before = sim.state.realmCrystals;
    expect(sim.claimQuest('daily', entry.quest.id)).toBe(entry.quest.crystals);
    expect(sim.state.realmCrystals.sub(before).eq(entry.quest.crystals)).toBe(true);
    expect(sim.claimQuest('daily', entry.quest.id)).toBeNull();
    expect(sim.state.stats.questsCompleted).toBe(1);
  });

  it('resets progress and claims when the UTC day rolls over', () => {
    const now = { t: NOON_UTC };
    const sim = clockedSim(now);
    const entry = sim.questBoard('daily')[0];
    sim.state.quests.daily.progress[entry.quest.id] = entry.quest.target;
    sim.claimQuest('daily', entry.quest.id);
    now.t += DAY_MS;
    expect(sim.questBoard('daily').every((e) => e.progress === 0 && !e.claimed)).toBe(true);
    expect(sim.questBoard('weekly').every((e) => !e.claimed)).toBe(true);
  });

  it('counts down to the next reset', () => {
    expect(secondsUntilReset('daily', NOON_UTC)).toBe(12 * 3600);
    expect(secondsUntilReset('weekly', NOON_UTC)).toBeGreaterThan(0);
    expect(secondsUntilReset('weekly', NOON_UTC)).toBeLessThanOrEqual(7 * 86_400);
  });
});

describe('achievements', () => {
  it('has unique ids and none unlocked on a new save', () => {
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(ACHIEVEMENTS.length);
    const fresh = createInitialState(NOON_UTC);
    expect(ACHIEVEMENTS.filter((a) => isAchievementUnlocked(a, fresh))).toEqual([]);
  });

  it('pays once after it unlocks and never before', () => {
    const sim = makeSim();
    const def = getAchievementDef('kills-1')!;
    expect(sim.claimAchievement(def.id)).toBeNull();
    sim.state.stats.kills = def.target;
    expect(achievementProgress(def, sim.state)).toBe(def.target);
    const before = sim.state.realmCrystals;
    expect(sim.claimAchievement(def.id)).toBe(def.crystals);
    expect(sim.state.realmCrystals.sub(before).eq(def.crystals)).toBe(true);
    expect(sim.claimAchievement(def.id)).toBeNull();
    expect(sim.state.achievementsClaimed).toEqual([def.id]);
  });

  it('claims everything finished at once, and only once', () => {
    const sim = makeSim();
    sim.state.stats.kills = getAchievementDef('kills-1')!.target;
    sim.state.stats.taps = 1_000_000;
    const due = ACHIEVEMENTS.filter((a) => isAchievementUnlocked(a, sim.state));
    expect(due.length).toBeGreaterThan(1);
    const before = sim.state.realmCrystals;
    const paid = sim.claimAllAchievements();
    expect(paid).toBe(due.reduce((n, a) => n + a.crystals, 0));
    expect(sim.state.realmCrystals.sub(before).eq(paid)).toBe(true);
    expect(sim.claimAllAchievements()).toBe(0);
  });
});

describe('content sets', () => {
  it('has fifteen companions with unique ids', () => {
    expect(COMPANIONS).toHaveLength(15);
    expect(new Set(COMPANIONS.map((c) => c.id)).size).toBe(15);
  });

  it('gives every set items in each of its slots', () => {
    for (const set of SETS) {
      for (const slot of set.slots) {
        expect(ITEM_BASES.some((b) => b.setId === set.id && b.slot === slot), `${set.id}/${slot}`).toBe(true);
      }
    }
  });
});

describe('save format v4', () => {
  it('round-trips the Phase 5 fields', () => {
    const s = createInitialState(NOON_UTC);
    s.specialsSeen = ['gildedMimic', 'riftWalker'];
    s.achievementsClaimed = ['kills-1'];
    s.quests.daily = { key: 'd20000', progress: { 'daily-kills-60': 12 }, claimed: [], stage: 1 };
    s.stats.legendaryFinds = 2;
    s.stats.specialsDefeated = 3;
    s.stats.questsCompleted = 4;
    const restored = decodeSave(encodeSave(s), 1_000_000, 10);
    expect(restored.specialsSeen).toEqual(['gildedMimic', 'riftWalker']);
    expect(restored.achievementsClaimed).toEqual(['kills-1']);
    expect(restored.quests.daily).toEqual(s.quests.daily);
    expect(restored.stats.legendaryFinds).toBe(2);
    expect(restored.stats.specialsDefeated).toBe(3);
    expect(restored.stats.questsCompleted).toBe(4);
    expect(SAVE_VERSION).toBe(45);
  });

  it('migrates a v3 save with empty Journal progress', () => {
    const env = JSON.parse(encodeSave(createInitialState(NOON_UTC))) as { game: string; version: number; checksum: string; data: Record<string, unknown> };
    const legacy: Record<string, unknown> = { ...env.data };
    for (const key of ['specialsSeen', 'achievementsClaimed', 'quests']) delete legacy[key];
    const stats = { ...(legacy.stats as Record<string, unknown>) };
    for (const key of ['legendaryFinds', 'specialsDefeated', 'questsCompleted']) delete stats[key];
    legacy.stats = stats;
    const v3 = { game: env.game, version: 3, savedAt: NOON_UTC, checksum: checksumOf(legacy), data: legacy };
    const restored = decodeSave(JSON.stringify(v3), 1_000_000, 10);
    expect(restored.specialsSeen).toEqual([]);
    expect(restored.achievementsClaimed).toEqual([]);
    expect(restored.quests.daily.progress).toEqual({});
    expect(restored.quests.weekly.claimed).toEqual([]);
    expect(restored.stats.specialsDefeated).toBe(0);
  });
});
