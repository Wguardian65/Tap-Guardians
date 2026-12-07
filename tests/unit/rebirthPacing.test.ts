import { describe, expect, it } from 'vitest';
import { createRng } from '../../src/core/rng';
import { ABILITIES } from '../../src/content/abilities';
import { COMPANIONS } from '../../src/content/companions';
import { CHEST_TIERS } from '../../src/content/chests';
import { PATH_NODES, pathNodeCost } from '../../src/content/paths';
import { GameSimulation } from '../../src/simulation/GameSimulation';
import { itemScore } from '../../src/systems/equipment';
import { companionDps, companionRecruitCost, companionUpgradeCost } from '../../src/systems/companions';
import { rebirthRequiredStage } from '../../src/systems/progression';

/**
 * An engaged bot plays the real simulation through several Rebirths: steady tapping, companions, gear,
 * abilities and a greedy spend of skill points. It guards the shape of the whole game: the first run to the
 * Rebirth stage is a long grind, and every Rebirth makes the next run clearly faster, skipping the early game.
 */
const TAPS_PER_SECOND = 6;
/** Outside every season, so a running festival (which doubles special monsters) cannot shift the pacing. */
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

/** Learns every ability as soon as it is available and levels them while a level costs a modest slice of the gold on hand. */
const ABILITY_SPEND_SHARE = 0.2;

function manageAbilities(sim: GameSimulation) {
  for (const ability of ABILITIES) {
    for (let i = 0; i < 20; i++) {
      const quote = sim.quoteAbility(ability.id);
      if (!quote || !quote.affordable) break;
      if (quote.level > 0 && quote.cost.gt(sim.state.gold.mul(ABILITY_SPEND_SHARE))) break;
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

/** Plays until the next Rebirth gate; returns the minutes it took and when the early stage marks were passed. */
function playRun(sim: GameSimulation): { minutes: number; marks: Record<number, number>; gate: number } {
  const marks: Record<number, number> = {};
  let tapDebt = 0;
  let spendClock = 0;
  const gate = rebirthRequiredStage(sim.state.rebirths, sim.cfg);
  sim.setAutoBoss(true);
  for (let t = 0; t < 18 * 3600; t += STEP) {
    sim.tick(STEP);
    tapDebt += STEP * TAPS_PER_SECOND;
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
      for (const ability of ABILITIES) sim.useAbility(ability.id);
      if (sim.state.bossFailed && sim.canChallengeBoss && sim.state.farmKillsSinceFail >= 3) sim.challengeBoss();
    }
    for (const mark of [10, 25, 50]) if (marks[mark] === undefined && sim.state.stage >= mark) marks[mark] = t / 60;
    if (sim.state.stage > gate) return { minutes: t / 60, marks, gate };
  }
  throw new Error(`Never reached Rebirth gate ${gate} (stuck on stage ${sim.state.stage})`);
}

describe('the grind and the Rebirth payoff (engaged bot)', () => {
  const sim = new GameSimulation({ rng: createRng(7), now: () => OFF_SEASON });
  sim.start();
  // Three climbs is enough to prove the rising gate and early-game speedup without a multi-hour sim.
  const runs: Array<{ minutes: number; marks: Record<number, number>; gate: number }> = [];
  for (let run = 0; run <= 2; run++) {
    runs.push(playRun(sim));
    expect(sim.rebirth()).toBe(true);
    spendSkillPoints(sim);
  }
  if (process.env.PACING_REPORT) {
    runs.forEach((r, i) =>
      console.log(
        `run ${i}: gate ${r.gate}, stage 10 ${r.marks[10]?.toFixed(1)}m, 25 ${r.marks[25]?.toFixed(1)}m, 50 ${r.marks[50]?.toFixed(1)}m, gate ${r.minutes.toFixed(1)}m`,
      ),
    );
  }

  it('the first run to the Rebirth stage is a real grind, but not endless', () => {
    expect(runs[0].gate).toBe(100);
    expect(runs[0].minutes).toBeGreaterThan(50);
    expect(runs[0].minutes).toBeLessThan(180);
    expect(runs[0].marks[10]).toBeGreaterThan(1.5);
    expect(runs[0].marks[50]).toBeGreaterThan(8);
  });

  it('raises the Rebirth gate each run while early stages get faster', () => {
    expect(runs.map((r) => r.gate)).toEqual([100, 200, 300]);
    // Gear wipe hurts run 2; by run 3 the skill tree should clearly beat the first climb's early stages.
    expect(runs[2].marks[25] ?? 0).toBeLessThan((runs[0].marks[25] ?? 1) * 0.7);
    expect(runs[2].marks[50] ?? runs[2].minutes).toBeLessThan((runs[0].marks[50] ?? runs[0].minutes) * 0.75);
  });

  it('later runs fly through the early game', () => {
    expect(runs[0].marks[25]).toBeGreaterThan(3);
    expect(runs[2].marks[25] ?? 0).toBeLessThan(runs[0].marks[25]! * 0.55);
    expect(runs[2].marks[10] ?? 0).toBeLessThan(0.5);
  });
});
