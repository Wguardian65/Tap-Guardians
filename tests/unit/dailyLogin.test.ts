import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/config/balance';
import { createRng } from '../../src/core/rng';
import { monsterGold } from '../../src/economy/formulas';
import { checksumOf, decodeSave, encodeSave, SAVE_VERSION, toSaveData } from '../../src/persistence/saveFormat';
import { GameSimulation } from '../../src/simulation/GameSimulation';
import { createInitialState } from '../../src/simulation/state';

const DAY = 86_400_000;
const START = 20_000 * DAY + 9 * 3_600_000; // 09:00 UTC on some day

function sim(clock: { t: number }) {
  const s = new GameSimulation({ state: createInitialState(clock.t), rng: createRng(5), now: () => clock.t });
  s.start();
  return s;
}

const keyCount = (s: GameSimulation) => s.state.keys.reduce((a, b) => a + b, 0);

describe('daily login reward', () => {
  it('pays day 1 once per UTC day', () => {
    const clock = { t: START };
    const s = sim(clock);
    const status = s.dailyStatus();
    expect(status).toMatchObject({ available: true, day: 1, streak: 1, broken: false });
    const gold = s.state.gold;
    const claim = s.claimDaily()!;
    expect(claim.day).toBe(1);
    expect(claim.gold.eq(monsterGold(1, 1).mul(BALANCE.dailyLogin.days[0]!.goldKills))).toBe(true);
    expect(s.state.gold.eq(gold.add(claim.gold))).toBe(true);
    expect(s.claimDaily()).toBeNull();
    clock.t += 14 * 3_600_000; // 23:00 the same UTC day
    expect(s.dailyStatus().available).toBe(false);
    expect(s.claimDaily()).toBeNull();
  });

  it('grows a streak on consecutive days and pays each day of the week', () => {
    const clock = { t: START };
    const s = sim(clock);
    const days = BALANCE.dailyLogin.days;
    for (let d = 1; d <= days.length; d++) {
      const crystals = s.state.realmCrystals;
      const keys = keyCount(s);
      const claim = s.claimDaily()!;
      expect(claim.day).toBe(d);
      expect(claim.streak).toBe(d);
      expect(s.state.realmCrystals.sub(crystals).toNumber() + 0).toBe(days[d - 1]!.crystals + claim.calendar.crystals);
      expect(keyCount(s) - keys).toBe(days[d - 1]!.keys);
      expect(claim.keyTiers.every((t) => t >= days[d - 1]!.keyMinTier)).toBe(true);
      clock.t += DAY;
    }
    // Day 8 starts the week again but keeps counting the streak.
    const status = s.dailyStatus();
    expect(status.day).toBe(1);
    expect(status.streak).toBe(days.length + 1);
  });

  it('a missed day starts the streak again from day 1', () => {
    const clock = { t: START };
    const s = sim(clock);
    s.claimDaily();
    clock.t += DAY;
    s.claimDaily();
    clock.t += 2 * DAY;
    const status = s.dailyStatus();
    expect(status).toMatchObject({ available: true, day: 1, streak: 1, broken: true });
  });

  it('gold grows with the best stage reached', () => {
    const clock = { t: START };
    const s = sim(clock);
    s.state.highestStage = 50;
    expect(s.dailyReward(1).gold.eq(monsterGold(50, 1).mul(BALANCE.dailyLogin.days[0]!.goldKills))).toBe(true);
  });

  it('the streak survives a save round trip', () => {
    const clock = { t: START };
    const s = sim(clock);
    s.claimDaily();
    clock.t += DAY;
    s.claimDaily();
    const back = decodeSave(encodeSave(s.state), BALANCE.guardian.maxLevel, BALANCE.stage.monstersPerStage);
    expect(back.daily).toEqual({ lastDay: Math.floor(clock.t / DAY), streak: 2 });
  });

  it('older saves start with no claims', () => {
    expect(SAVE_VERSION).toBe(44);
    const data = toSaveData(createInitialState(START)) as unknown as Record<string, unknown>;
    delete data.daily;
    const raw = JSON.stringify({ game: 'tap-guardians', version: 18, savedAt: START, checksum: checksumOf(data), data });
    const state = decodeSave(raw, BALANCE.guardian.maxLevel, BALANCE.stage.monstersPerStage);
    expect(state.daily).toEqual({ lastDay: -1, streak: 0 });
  });

  it('a damaged daily record resets the streak instead of losing the save', () => {
    const data = toSaveData(createInitialState(START)) as unknown as Record<string, unknown>;
    data.daily = { lastDay: 'soon', streak: -4 };
    const raw = JSON.stringify({ game: 'tap-guardians', version: SAVE_VERSION, savedAt: START, checksum: checksumOf(data), data });
    expect(decodeSave(raw, BALANCE.guardian.maxLevel, BALANCE.stage.monstersPerStage).daily).toEqual({ lastDay: -1, streak: 0 });
  });

  it('day 7 pays Evolution Essence on top of the grand chest', () => {
    const clock = { t: START };
    const s = sim(clock);
    expect(s.dailyReward(7).essence).toBe(BALANCE.dailyLogin.days[6]!.essence);
    let essence = 0;
    for (let d = 1; d <= 7; d++) {
      const claim = s.claimDaily()!;
      essence += claim.essence;
      clock.t += 86_400_000;
    }
    expect(essence).toBeGreaterThan(0);
    expect(s.state.evolutionEssence).toBe(essence);
  });

  it('the offline report carries the cap and the Arcade energy refilled', () => {
    const clock = { t: START };
    const s = sim(clock);
    s.state.arcade.energy = 0;
    const report = s.applyOffline(3 * 3600)!;
    expect(report.capSeconds).toBeGreaterThan(0);
    expect(report.arcadeEnergy).toBeGreaterThanOrEqual(0);
    expect(report.creditedSeconds).toBeLessThanOrEqual(report.capSeconds);
  });
});
