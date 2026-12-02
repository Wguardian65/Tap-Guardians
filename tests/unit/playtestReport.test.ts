/**
 * Broad playtest probe used to retune BALANCE. Run with:
 *   PLAYTEST_REPORT=1 npx vitest run tests/unit/playtestReport.test.ts
 * It always asserts a few shape guards; the report is the main deliverable.
 */
import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/config/balance';
import { ABILITIES } from '../../src/content/abilities';
import { ACHIEVEMENTS } from '../../src/content/achievements';
import { COMPANIONS } from '../../src/content/companions';
import { CHEST_TIERS } from '../../src/content/chests';
import { SLASH_TRAILS } from '../../src/content/cosmetics';
import { PATH_NODES, pathNodeCost } from '../../src/content/paths';
import { Decimal } from '../../src/core/bignum';
import { createRng } from '../../src/core/rng';
import { monsterHp, bossHp } from '../../src/economy/formulas';
import { GameSimulation } from '../../src/simulation/GameSimulation';
import { itemScore } from '../../src/systems/equipment';
import { companionDps, companionRecruitCost, companionUpgradeCost } from '../../src/systems/companions';
import { TOWER_FLOORS } from '../../src/content/tower';

const OFF_SEASON = Date.parse('2026-06-01T12:00:00Z');
const STEP = 0.1;

const NODE_WEIGHT: Record<string, number> = {
  allDamage: 1,
  tapDamage: 0.5,
  companionDamage: 0.5,
  goldGain: 0.6,
  attackSpeed: 0.5,
  critDamage: 0.2,
  critChance: 0.2,
  startStage: 0.0005,
  abilityPower: 0.1,
};

function spendSkillPoints(sim: GameSimulation) {
  for (let guard = 0; guard < 500; guard++) {
    let best: { id: string; score: number } | null = null;
    for (const node of PATH_NODES) {
      if (!sim.pathNodeAvailable(node.id)) continue;
      const cost = pathNodeCost(node, sim.state.paths[node.id] ?? 0);
      if (cost > sim.skillPointsAvailable) continue;
      const score = (node.perLevel * (NODE_WEIGHT[node.stat] ?? 0)) / cost;
      if (!best || score > best.score) best = { id: node.id, score };
    }
    if (!best) return;
    sim.upgradePathNode(best.id);
  }
}

function spendGold(sim: GameSimulation) {
  const s = sim.state;
  for (let guard = 0; guard < 50; guard++) {
    const next = COMPANIONS.find((c) => !s.companions[c.id]);
    let acted = false;
    if (next && s.gold.gte(companionRecruitCost(next, sim.cfg)) && sim.recruitCompanion(next.id)) acted = true;
    if (!acted) {
      let best: { id: string; value: number } | null = null;
      for (const c of COMPANIONS) {
        const level = s.companions[c.id];
        if (!level) continue;
        const cost = companionUpgradeCost(c, level, sim.cfg);
        if (s.gold.mul(0.5).lt(cost)) continue;
        const value = companionDps(c, level + 1, sim.cfg).sub(companionDps(c, level, sim.cfg)).div(cost).toNumber();
        if (!best || value > best.value) best = { id: c.id, value };
      }
      if (best && sim.upgradeCompanion(best.id)) acted = true;
    }
    if (!acted) break;
  }
  sim.buyGuardianLevels('max');
}

function manageAbilities(sim: GameSimulation) {
  for (const ability of ABILITIES) {
    for (let i = 0; i < 20; i++) {
      const quote = sim.quoteAbility(ability.id);
      if (!quote || !quote.affordable) break;
      if (quote.level > 0 && quote.cost.gt(sim.state.gold.mul(0.2))) break;
      sim.buyAbility(ability.id);
    }
  }
}

function manageGear(sim: GameSimulation) {
  const s = sim.state;
  for (let tier = CHEST_TIERS.length - 1; tier >= 0; tier--) sim.openChest(tier, 20);
  for (const item of [...s.inventory]) {
    const current = s.equipped[item.slot];
    if (!current || itemScore(item) > itemScore(current)) sim.equipItem(item.uid);
  }
  if (s.inventory.length > 100) sim.sellUnlocked(3);
}

function claimRewards(sim: GameSimulation) {
  for (const period of ['daily', 'weekly'] as const) {
    for (const entry of sim.questBoard(period)) {
      if (entry.progress >= entry.quest.target && !entry.claimed) sim.claimQuest(period, entry.quest.id);
    }
  }
  for (const a of ACHIEVEMENTS) sim.claimAchievement(a.id);
}

function buyAffordableCosmetics(sim: GameSimulation) {
  for (const trail of SLASH_TRAILS) {
    if (trail.cost <= 0 || trail.season) continue;
    if (sim.state.cosmetics.owned.includes(trail.id)) continue;
    if (sim.state.realmCrystals.gte(trail.cost)) sim.buySlashTrail(trail.id);
  }
}

interface RunReport {
  minutes: number;
  marks: Record<number, number>;
  companionsAtEnd: number;
  guardianLevel: number;
  crystalsBeforeRebirth: number;
  cosmeticsOwned: number;
  highestStage: number;
}

function playToStage(
  sim: GameSimulation,
  targetStage: number,
  tapsPerSecond: number,
  maxHours = 14,
): RunReport {
  const marks: Record<number, number> = {};
  let tapDebt = 0;
  let spendClock = 0;
  sim.setAutoBoss(true);
  for (let t = 0; t < maxHours * 3600; t += STEP) {
    sim.tick(STEP);
    tapDebt += STEP * tapsPerSecond;
    while (tapDebt >= 1) {
      tapDebt -= 1;
      sim.tap();
    }
    spendClock += STEP;
    if (spendClock >= 1) {
      spendClock = 0;
      spendGold(sim);
      if (Math.floor(t) % 5 === 0) manageGear(sim);
      manageAbilities(sim);
      claimRewards(sim);
      buyAffordableCosmetics(sim);
      for (const ability of ABILITIES) sim.useAbility(ability.id);
      if (sim.state.bossFailed && sim.canChallengeBoss && sim.state.farmKillsSinceFail >= 3) sim.challengeBoss();
    }
    for (const mark of [5, 10, 15, 25, 40, 50, 75, 100]) {
      if (marks[mark] === undefined && sim.state.stage >= mark) marks[mark] = t / 60;
    }
    if (sim.state.stage > targetStage || (targetStage === BALANCE.rebirth.stage && sim.state.stage > BALANCE.rebirth.stage)) {
      return {
        minutes: t / 60,
        marks,
        companionsAtEnd: Object.keys(sim.state.companions).length,
        guardianLevel: sim.state.guardianLevel,
        crystalsBeforeRebirth: sim.state.realmCrystals.toNumber(),
        cosmeticsOwned: sim.state.cosmetics.owned.length,
        highestStage: sim.state.highestStage,
      };
    }
  }
  throw new Error(`Stuck on stage ${sim.state.stage} (target ${targetStage})`);
}

/** Real-combat tower push: tap + companions + abilities until a floor times out. */
function pushTower(sim: GameSimulation, mode: 'normal' | 'hard', tapsPerSecond: number, maxMinutes = 25) {
  if (!sim.canStartTower(mode)) return { floors: 0, crystals: 0, reason: 'locked' as const };
  const startBest = sim.state.towers[mode].best;
  sim.startTower(mode);
  let tapDebt = 0;
  let spendClock = 0;
  let lastFloor = sim.state.tower?.floor ?? 1;
  for (let t = 0; t < maxMinutes * 60; t += STEP) {
    if (!sim.state.tower) break;
    sim.tick(STEP);
    tapDebt += STEP * tapsPerSecond;
    while (tapDebt >= 1) {
      tapDebt -= 1;
      sim.tap();
    }
    spendClock += STEP;
    if (spendClock >= 1) {
      spendClock = 0;
      for (const ability of ABILITIES) sim.useAbility(ability.id);
    }
    const floor = sim.state.tower?.floor ?? lastFloor;
    if (floor > lastFloor) lastFloor = floor;
    if (sim.state.tower?.finished) {
      sim.leaveTower();
      break;
    }
  }
  if (sim.state.tower) sim.leaveTower();
  return {
    floors: Math.max(0, sim.state.towers[mode].best - startBest),
    best: sim.state.towers[mode].best,
    crystals: sim.state.lastTower?.crystals ?? 0,
    reason: sim.state.lastTower?.reason ?? 'left',
  };
}

function curveSnapshot() {
  const stages = [1, 10, 25, 50, 75, 100];
  return stages.map((stage) => ({
    stage,
    hp: monsterHp(stage).toNumber(),
    bossHp: bossHp(stage).toNumber(),
    guardianHp: BALANCE.realmGuardian.every === stage || stage % BALANCE.realmGuardian.every === 0
      ? bossHp(stage).mul(BALANCE.realmGuardian.hpMultiplier).toNumber()
      : null,
  }));
}

describe('full-game playtest report', () => {
  it('samples engaged and casual climbs, rebirths, tower and crystals', () => {
    const report: Record<string, unknown> = {
      balance: {
        hpGrowth: BALANCE.monster.hpGrowthPerStage,
        bossHp: BALANCE.monster.bossHpMultiplier,
        goldPerHp: BALANCE.gold.goldPerHp,
        rebirthDamage: BALANCE.rebirth.allDamagePerRebirth,
        rebirthGold: BALANCE.rebirth.goldPerRebirth,
        skillBase: BALANCE.skillPoints.rebirthBase,
        towerFloorSec: BALANCE.tower.floorSeconds,
        towerMilestone: BALANCE.tower.milestoneMultiplier,
        realmGuardianCrystals: BALANCE.realmGuardian.crystals,
      },
      curve: curveSnapshot(),
      cosmetics: SLASH_TRAILS.filter((t) => !t.season).map((t) => ({ id: t.id, cost: t.cost })),
    };

    // Engaged multi-rebirth (seed 7 — matches rebirthPacing). No Tower here so rebirth ratios stay pure.
    {
      const sim = new GameSimulation({ rng: createRng(7), now: () => OFF_SEASON });
      sim.start();
      const runs: RunReport[] = [];
      for (let run = 0; run <= 5; run++) {
        const r = playToStage(sim, BALANCE.rebirth.stage, 6);
        runs.push(r);
        sim.rebirth();
        spendSkillPoints(sim);
      }
      report.engagedRebirths = runs.map((r, i) => ({
        run: i,
        minutes: +r.minutes.toFixed(1),
        marks: Object.fromEntries(Object.entries(r.marks).map(([k, v]) => [k, +v.toFixed(1)])),
        companions: r.companionsAtEnd,
        level: r.guardianLevel,
        crystals: r.crystalsBeforeRebirth,
        cosmetics: r.cosmeticsOwned,
        guardianFightMin: +(r.minutes - (r.marks[100] ?? r.minutes)).toFixed(1),
      }));
    }

    // Tower after a clean first climb (separate sim so it does not skew rebirth timing).
    {
      const sim = new GameSimulation({ rng: createRng(7), now: () => OFF_SEASON });
      sim.start();
      playToStage(sim, BALANCE.rebirth.stage, 6);
      report.towerAfterFirstClimb = pushTower(sim, 'normal', 6, 20);
    }

    // Casual first climb (3 taps/s)
    {
      const sim = new GameSimulation({ rng: createRng(11), now: () => OFF_SEASON });
      sim.start();
      const casual = playToStage(sim, 50, 3, 16);
      report.casualTo50 = {
        minutes: +casual.minutes.toFixed(1),
        marks: Object.fromEntries(Object.entries(casual.marks).map(([k, v]) => [k, +v.toFixed(1)])),
        companions: casual.companionsAtEnd,
        level: casual.guardianLevel,
      };
    }

    // Mid-game tower at stage 30 with forced state (engaged power level from a short climb)
    {
      const sim = new GameSimulation({ rng: createRng(3), now: () => OFF_SEASON });
      sim.start();
      playToStage(sim, 30, 6, 8);
      report.towerAt30 = pushTower(sim, 'normal', 6, 15);
      // Offline sample
      const before = sim.state.gold;
      const offline = sim.applyOffline(4 * 3600);
      report.offline4hAt30 = offline
        ? { kills: offline.kills, gold: offline.gold.toString(), goldGain: sim.state.gold.sub(before).toString() }
        : null;
    }

    // Crystal sink coverage: crystals earned in first engaged run vs shop
    {
      const shop = SLASH_TRAILS.filter((t) => t.cost > 0 && !t.season).reduce((s, t) => s + t.cost, 0);
      const first = (report.engagedRebirths as Array<{ crystals: number }>)[0];
      report.crystalEconomy = {
        firstRunCrystals: first?.crystals ?? 0,
        nonSeasonShopTotal: shop,
        canBuyEmberOnFirstRun: (first?.crystals ?? 0) >= 25 || ((report.engagedRebirths as Array<{ cosmetics: number }>)[0]?.cosmetics ?? 0) > 1,
        canBuyGildedOnFirstRun: (first?.crystals ?? 0) >= 120,
      };
    }

    if (process.env.PLAYTEST_REPORT) {
      writeFileSync('/tmp/playtest-report.json', JSON.stringify(report, null, 2));
      // eslint-disable-next-line no-console
      console.log('wrote /tmp/playtest-report.json');
    }

    const engaged = report.engagedRebirths as Array<{ minutes: number; marks: Record<string, number>; guardianFightMin: number }>;
    expect(engaged[0].minutes).toBeGreaterThan(50);
    expect(engaged[0].minutes).toBeLessThan(180);
    expect(engaged[0].guardianFightMin).toBeGreaterThan(6);
    expect(engaged[0].guardianFightMin).toBeLessThan(45);
    expect((report.crystalEconomy as { canBuyEmberOnFirstRun: boolean }).canBuyEmberOnFirstRun).toBe(true);
    expect(engaged[1].minutes).toBeLessThan(engaged[0].minutes * 0.45);
    expect(engaged[5].minutes).toBeLessThan(engaged[0].minutes * 0.28);
  });
});
