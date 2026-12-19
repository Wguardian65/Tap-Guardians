import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/config/balance';
import { CHARACTERS } from '../../src/content/characters';
import { goalList, nextGoal } from '../../src/content/goals';
import { REALM_STORIES, storyUnlockStage, storyUnlocked } from '../../src/content/realmStories';
import { REALMS } from '../../src/content/realms';
import { isWeekend, weekendBoundary, weekendGold, weekendKeys } from '../../src/content/weekend';
import { WORLD_BOSSES, getWorldBoss, worldBossFor, worldBossTierHp, worldBossTiers, worldBossWeekend } from '../../src/content/worldBoss';
import { getMonsterDef } from '../../src/content/monsters';
import { createRng } from '../../src/core/rng';
import { Decimal } from '../../src/core/bignum';
import { checksumOf, decodeSave, encodeSave, SAVE_VERSION, toSaveData } from '../../src/persistence/saveFormat';
import { bossAdvice } from '../../src/simulation/advice';
import { GameSimulation } from '../../src/simulation/GameSimulation';
import { createInitialState } from '../../src/simulation/state';

const DAY = 86_400_000;
const WED = Date.parse('2026-12-16T12:00:00Z');
const SAT = Date.parse('2026-12-19T00:00:00Z');

function sim(clock: { t: number }) {
  const s = new GameSimulation({ state: createInitialState(clock.t), rng: createRng(7), now: () => clock.t });
  s.start();
  return s;
}

const decode = (raw: string) => decodeSave(raw, BALANCE.guardian.maxLevel, BALANCE.stage.monstersPerStage);

describe('weekend boosts', () => {
  it('runs all of Saturday and Sunday in UTC', () => {
    expect(isWeekend(SAT - 1)).toBe(false);
    expect(isWeekend(SAT)).toBe(true);
    expect(isWeekend(SAT + 2 * DAY - 1)).toBe(true);
    expect(isWeekend(SAT + 2 * DAY)).toBe(false);
    expect(weekendBoundary(WED)).toBe(SAT);
    expect(weekendBoundary(SAT + 3_600_000)).toBe(SAT + 2 * DAY);
    expect(weekendBoundary(SAT + DAY + 5)).toBe(SAT + 2 * DAY);
    expect(weekendGold(WED)).toBe(1);
    expect(weekendGold(SAT)).toBe(BALANCE.weekend.goldMultiplier);
    expect(weekendKeys(SAT)).toBe(BALANCE.weekend.keyChanceMultiplier);
  });

  it('multiplies kill gold on the weekend only', () => {
    const clock = { t: WED };
    const s = sim(clock);
    expect(s.weekendActive).toBe(false);
    const weekday = s.bonusGoldMultiplier();
    clock.t = SAT + 3_600_000;
    expect(s.weekendActive).toBe(true);
    expect(s.bonusGoldMultiplier()).toBeCloseTo(weekday * BALANCE.weekend.goldMultiplier);
  });
});

describe('28-day login calendar', () => {
  it('fills a square per claim, pays crystal days, and gives a Vault Guardian on the last day', () => {
    const clock = { t: WED };
    const s = sim(clock);
    const first = CHARACTERS.find((c) => c.unlock.kind === 'vault' && c.unlock.rarity === BALANCE.calendar.guardianRarities[0]);
    expect(first).toBeDefined();
    let crystals = 0;
    for (let day = 1; day <= BALANCE.calendar.days; day++) {
      const claim = s.claimDaily()!;
      expect(claim.calendar.day).toBe(day);
      crystals += claim.calendar.crystals;
      if (day < BALANCE.calendar.days) expect(claim.calendar.prize).toBeNull();
      else expect(claim.calendar.prize).toEqual({ kind: 'guardian', id: first!.id, name: first!.name });
      // Missing days never resets the calendar.
      clock.t += day % 3 === 0 ? 3 * DAY : DAY;
    }
    expect(crystals).toBe(Object.values(BALANCE.calendar.crystalDays).reduce((a, b) => a + b, 0));
    expect(s.state.cosmetics.guardians).toContain(first!.id);
    expect(s.ownsGuardian(first!.id)).toBe(true);
    expect(s.calendarStatus()).toMatchObject({ filled: 0, cycles: 1, nextDay: 1 });
    expect(s.calendarPrize()).not.toEqual({ kind: 'guardian', id: first!.id, name: first!.name });
  });

  it('pays Vault Sigils once every calendar Guardian is owned', () => {
    const s = sim({ t: WED });
    s.state.cosmetics.guardians = CHARACTERS.filter((c) => c.unlock.kind === 'vault').map((c) => c.id);
    expect(s.calendarPrize()).toEqual({ kind: 'sigils', amount: BALANCE.calendar.fallbackSigils });
  });
});

describe('Guardian stars', () => {
  it('earns stars from kills and Vault duplicates, up to the cap, with a gold bonus', () => {
    const s = sim({ t: WED });
    const id = CHARACTERS[0]!.id;
    expect(s.guardianStarCount(id)).toBe(0);
    s.state.guardianStars[id] = { kills: BALANCE.guardianStars.kills[1]!, dups: 0 };
    expect(s.guardianStarCount(id)).toBe(2);
    expect(s.guardianNextStar(id)).toEqual({ kills: BALANCE.guardianStars.kills[1], need: BALANCE.guardianStars.kills[2] });
    s.state.guardianStars[id] = { kills: 0, dups: 9 };
    expect(s.guardianStarCount(id)).toBe(BALANCE.guardianStars.max);
    expect(s.guardianNextStar(id)).toBeNull();
    s.state.cosmetics.character = id;
    expect(s.bonusGoldMultiplier()).toBeCloseTo(1 + BALANCE.guardianStars.max * BALANCE.guardianStars.goldPerStar);
  });
});

describe('World Boss', () => {
  it('keys weekends by their Saturday and rotates bosses with painted art', () => {
    expect(worldBossWeekend(SAT)).toBe('2026-12-19');
    expect(worldBossWeekend(SAT + DAY + 10)).toBe('2026-12-19');
    expect(worldBossWeekend(SAT + 3 * DAY)).toBe('2026-12-19');
    expect(worldBossWeekend(SAT - 1)).toBe('2026-12-12');
    const seen = new Set<string>();
    for (let w = 0; w < WORLD_BOSSES.length; w++) seen.add(worldBossFor(worldBossWeekend(SAT + w * 7 * DAY)).id);
    expect(seen.size).toBe(WORLD_BOSSES.length);
    // Same rotation as tg_wb_boss in supabase/migrations/0013_world_boss.sql.
    expect(worldBossFor('2026-12-19').id).toBe('wb-worldeater');
    expect(worldBossFor('2027-01-02').id).toBe('wb-obsidian');
    for (const b of WORLD_BOSSES) {
      expect(getWorldBoss(b.id)).toBe(b);
      expect(getMonsterDef(b.monsterId)).toBeDefined();
    }
  });

  it('counts tiers like the server', () => {
    expect(worldBossTierHp(1)).toBe(20000);
    expect(worldBossTierHp(2)).toBe(32000);
    expect(worldBossTierHp(5)).toBe(131072);
    expect(worldBossTiers(0)).toEqual({ cleared: 0, into: 0, need: 20000 });
    expect(worldBossTiers(52500)).toEqual({ cleared: 2, into: 500, need: 51200 });
  });

  it('pays each weekend once', () => {
    const s = sim({ t: WED });
    const before = s.state.realmCrystals;
    expect(s.payWorldBossTiers('2026-12-19', 3)).toBe(3);
    expect(s.payWorldBossTiers('2026-12-19', 3)).toBe(0);
    expect(s.payWorldBossTiers('2026-12-19', 4)).toBe(1);
    expect(s.state.realmCrystals.gt(before)).toBe(true);
    expect(s.state.worldBossPaid['2026-12-19']).toBe(4);
  });

  it('World Boss attempts give no Raid Medals', () => {
    const s = sim({ t: SAT });
    expect(s.startRaid(WORLD_BOSSES[0]!.id, 1, 'wb:test')).toBe(true);
    expect(s.state.monster?.name ?? WORLD_BOSSES[0]!.name).toBeTruthy();
    s.leaveRaid();
    expect(s.state.raidProgress.medals).toBe(0);
    expect(s.state.lastRaid?.attemptId).toBe('wb:test');
  });
});

describe('next goal', () => {
  it('walks the goals in order', () => {
    const base = { highestStage: 1, rebirths: 0, ascensions: 0, companions: 0 };
    expect(nextGoal(base, false)?.goal.id).toBe('tower');
    expect(nextGoal({ ...base, highestStage: 12 }, true)?.goal.id).toBe('starter');
    expect(nextGoal({ ...base, highestStage: 12 }, false)?.goal.id).toBe('companions3');
    expect(nextGoal({ ...base, highestStage: 50, companions: 3 }, false)).toMatchObject({ left: 50 });
    expect(nextGoal({ ...base, highestStage: 120, companions: 3 }, false)?.goal.id).toBe('rift');
    expect(nextGoal({ ...base, highestStage: 5000, companions: 15, ascensions: 1 }, false)).toBeNull();
    expect(goalList().length).toBeGreaterThan(5);
  });
});

describe('realm stories', () => {
  it('has one story per realm, unlocked past its Realm Guardian', () => {
    expect(REALM_STORIES.map((st) => st.realmId).sort()).toEqual(REALMS.map((r) => r.id).sort());
    expect(storyUnlockStage('hollowwood')).toBe(BALANCE.stage.stagesPerRealm);
    expect(storyUnlocked('hollowwood', 100)).toBe(false);
    expect(storyUnlocked('hollowwood', 101)).toBe(true);
    expect(storyUnlocked('frostveil', 250)).toBe(false);
  });
});

describe('boss advice', () => {
  it('suggests something concrete when gold is there', () => {
    const s = sim({ t: WED });
    expect(bossAdvice(s, 1).kind).toBe('farm');
    s.state.gold = new Decimal('1e9');
    expect(['ability', 'recruit']).toContain(bossAdvice(s, 1).kind);
  });
});

describe('offline from the start', () => {
  it('reports the offline cap', () => {
    const s = sim({ t: WED });
    expect(s.offlineCapNow()).toBe(BALANCE.offline.capHours * 3600);
  });
});

describe('save version 44', () => {
  it('round-trips the calendar, stars and World Boss payments', () => {
    expect(SAVE_VERSION).toBe(44);
    const s = sim({ t: WED });
    const id = CHARACTERS[0]!.id;
    s.state.calendar = { filled: 9, cycles: 2 };
    s.state.guardianStars[id] = { kills: 1234, dups: 1 };
    s.state.worldBossPaid['2026-12-19'] = 3;
    s.state.settings.reminders = true;
    const back = decode(encodeSave(s.state));
    expect(back.calendar).toEqual({ filled: 9, cycles: 2 });
    expect(back.guardianStars[id]).toEqual({ kills: 1234, dups: 1 });
    expect(back.worldBossPaid).toEqual({ '2026-12-19': 3 });
    expect(back.settings.reminders).toBe(true);
  });

  it('older saves start with an empty calendar', () => {
    const data = toSaveData(createInitialState(WED)) as unknown as Record<string, unknown>;
    delete data.calendar;
    delete data.guardianStars;
    delete data.worldBossPaid;
    const raw = JSON.stringify({ game: 'tap-guardians', version: 43, savedAt: WED, checksum: checksumOf(data), data });
    const back = decode(raw);
    expect(back.calendar).toEqual({ filled: 0, cycles: 0 });
    expect(back.guardianStars).toEqual({});
    expect(back.worldBossPaid).toEqual({});
    expect(back.settings.reminders).toBe(false);
  });
});
