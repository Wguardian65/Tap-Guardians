import { describe, expect, it } from 'vitest';
import { RAID_BOSSES, raidBossForWeek } from '../../src/content/raids';
import { createRng } from '../../src/core/rng';
import { decodeSave, encodeSave, SAVE_VERSION } from '../../src/persistence/saveFormat';
import { GameSimulation } from '../../src/simulation/GameSimulation';
import { createInitialState } from '../../src/simulation/state';
import { cloneConfig } from './helpers';

function sim(): GameSimulation {
  const cfg = cloneConfig((c) => {
    c.specials.spawnChance = 0;
  });
  const g = new GameSimulation({ state: createInitialState(1), cfg, rng: createRng(3), now: () => Date.parse('2026-06-03T12:00:00Z') });
  g.start();
  g.state.guardianLevel = 50;
  g.invalidate();
  return g;
}

function play(g: GameSimulation, seconds: number, tapsPerSecond = 0): void {
  const step = 0.05;
  let tapClock = 0;
  for (let t = 0; t < seconds; t += step) {
    g.tick(step);
    tapClock += step * tapsPerSecond;
    while (tapClock >= 1) {
      tapClock -= 1;
      g.tap();
    }
  }
}

describe('Guild Raids', () => {
  it('rotates the Raid Boss by week, the same way the database does', () => {
    // Database: ((year * 53 + week) % 4) + 1 into ['gorrak', 'sylvanyx', 'vyrmathra', 'hollow-king'].
    expect(raidBossForWeek('2026-W50').id).toBe('gorrak');
    expect(raidBossForWeek('2026-W51').id).toBe('sylvanyx');
    expect(raidBossForWeek('2026-W52').id).toBe('vyrmathra');
    expect(raidBossForWeek('2026-W53').id).toBe('hollow-king');
    expect(new Set(RAID_BOSSES.map((b) => b.id)).size).toBe(4);
  });

  it('runs a timed attempt against the raid boss and scores it against the player own strength', () => {
    const g = sim();
    const stage = g.state.stage;
    expect(g.startRaid('gorrak', 2, 'attempt-1')).toBe(true);
    expect(g.state.monster?.raid).toEqual({ bossId: 'gorrak', tier: 2 });
    expect(g.state.monster?.fight).toBeTruthy();
    play(g, 2); // spawn
    play(g, g.cfg.raid.attemptSeconds + 1);
    const result = g.state.lastRaid!;
    expect(g.state.raid).toBeNull();
    // Companions alone (no taps) deal about the companion share of 100 points; no taps means under 100.
    expect(result.points).toBeGreaterThanOrEqual(0);
    expect(result.points).toBeLessThan(100);
    expect(result.attemptId).toBe('attempt-1');
    expect(g.state.raidProgress.attempts).toBe(1);
    expect(g.state.stage).toBe(stage);
    expect(g.state.monster?.raid).toBeUndefined();
  });

  it('scores about 100 points for steady tapping, and more for faster tapping', () => {
    const steady = sim();
    steady.startRaid('sylvanyx', 1, 'a');
    play(steady, 2);
    play(steady, steady.cfg.raid.attemptSeconds + 1, steady.cfg.companions.behindTapsPerSecond);
    const fast = sim();
    fast.startRaid('sylvanyx', 1, 'b');
    play(fast, 2);
    play(fast, fast.cfg.raid.attemptSeconds + 1, 12);
    expect(steady.state.lastRaid!.points).toBeGreaterThan(40);
    expect(steady.state.lastRaid!.points).toBeLessThan(160);
    expect(fast.state.lastRaid!.points).toBeGreaterThan(steady.state.lastRaid!.points);
  });

  it('caps points and pays medals only for real attempts', () => {
    const g = sim();
    expect(g.raidPoints(g.raidPointUnit().mul(1e30), g.raidPointUnit(), true, 30)).toBe(g.cfg.raid.maxPoints);
    g.startRaid('gorrak', 1, null);
    play(g, 2);
    g.leaveRaid();
    expect(g.state.lastRaid?.medals).toBe(0);
    expect(g.state.raidProgress.attempts).toBe(0);
  });

  it('pays each cleared tier once per week', () => {
    const g = sim();
    const crystals = g.state.realmCrystals.toNumber();
    expect(g.payRaidTiers('2026-W50', 2)).toBe(2);
    expect(g.payRaidTiers('2026-W50', 2)).toBe(0);
    expect(g.payRaidTiers('2026-W50', 3)).toBe(1);
    const cfg = g.cfg.raid;
    expect(g.state.realmCrystals.toNumber()).toBe(crystals + cfg.tierCrystals * (1 + 2 + 3));
    expect(g.state.raidProgress.medals).toBe(cfg.tierMedals * (1 + 2 + 3));
  });

  it('sells Raid Shop items for medals, one-off items once', () => {
    const g = sim();
    g.state.raidProgress.medals = 5000;
    expect(g.buyRaidItem('warlord-aura')).toBe(true);
    expect(g.buyRaidItem('warlord-aura')).toBe(false);
    expect(g.state.cosmetics.exclusive).toContain('warlord-aura');
    expect(g.buyRaidItem('bronze-key')).toBe(true);
    expect(g.buyRaidItem('bronze-key')).toBe(true);
    g.state.raidProgress.medals = 0;
    expect(g.raidShopLockReason('bronze-key')).toMatch(/more Raid Medals/);
  });

  it('cannot start a raid during another raid or a Tower climb, or Rebirth during one', () => {
    const g = sim();
    expect(g.startRaid('gorrak', 1, 'x')).toBe(true);
    expect(g.startRaid('gorrak', 1, 'y')).toBe(false);
    expect(g.rebirth()).toBe(false);
    expect(g.startRaid('nobody', 1, 'z')).toBe(false);
  });

  it('saves raid progress (SAVE_VERSION 29)', () => {
    const g = sim();
    g.state.raidProgress.medals = 77;
    g.payRaidTiers('2026-W50', 1);
    const restored = decodeSave(encodeSave(g.state), 1_000_000, 10);
    expect(SAVE_VERSION).toBe(35);
    expect(restored.raidProgress).toEqual(g.state.raidProgress);
    expect(restored.raid).toBeNull();
  });
});
