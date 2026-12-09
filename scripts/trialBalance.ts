/**
 * Monte Carlo Realm Trial balance probe.
 *   npx tsx scripts/trialBalance.ts
 * Optional: TRIAL_RUNS=50 TRIAL_KIND=realm TRIAL_TAPS=6
 */
import { writeFileSync } from 'node:fs';
import { BALANCE } from '../src/config/balance';
import { ABILITIES } from '../src/content/abilities';
import { COMPANIONS } from '../src/content/companions';
import { CHEST_TIERS } from '../src/content/chests';
import { getTrialBoon, type TrialBoonId } from '../src/content/trialBoons';
import { createRng } from '../src/core/rng';
import { GameSimulation } from '../src/simulation/GameSimulation';
import { createInitialState } from '../src/simulation/state';
import { companionDps, companionRecruitCost, companionUpgradeCost } from '../src/systems/companions';
import { itemScore } from '../src/systems/equipment';

const RUNS = Number(process.env.TRIAL_RUNS ?? 50);
const KIND = (process.env.TRIAL_KIND ?? 'realm') as 'realm' | 'void';
const TAPS = Number(process.env.TRIAL_TAPS ?? 6);
const STEP = 0.1;
const OFF_SEASON = Date.parse('2026-06-01T12:00:00Z');

function boonScore(id: TrialBoonId, stage: number): number {
  const def = getTrialBoon(id)!;
  // Early: gold helps recruit; mid/late: damage and crit win stages.
  const goldWeight = stage < 25 ? 1.1 : stage < 45 ? 0.55 : 0.25;
  return (
    (def.damage ?? 0) * 1.4 +
    (def.gold ?? 0) * goldWeight +
    (def.critChance ?? 0) * 1.6 +
    (def.abilityCooldown ?? 0) * 0.7 +
    (def.companion ?? 0) * 1.0
  );
}

function pickBoon(choices: TrialBoonId[], stage: number): TrialBoonId {
  let best = choices[0];
  let score = -1;
  for (const id of choices) {
    const s = boonScore(id, stage);
    if (s > score) {
      score = s;
      best = id;
    }
  }
  return best;
}

function spendGold(sim: GameSimulation): void {
  const s = sim.state;
  for (let guard = 0; guard < 40; guard++) {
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
        const value = companionDps(c, level + 1, sim.cfg)
          .sub(companionDps(c, level, sim.cfg))
          .div(cost)
          .toNumber();
        if (!best || value > best.value) best = { id: c.id, value };
      }
      if (best && sim.upgradeCompanion(best.id)) acted = true;
    }
    if (!acted) break;
  }
  sim.buyGuardianLevels('max');
}

function manageGear(sim: GameSimulation): void {
  const s = sim.state;
  for (let tier = CHEST_TIERS.length - 1; tier >= 0; tier--) sim.openChest(tier, 10);
  for (const item of [...s.inventory]) {
    const current = s.equipped[item.slot];
    if (!current || itemScore(item) > itemScore(current)) sim.equipItem(item.uid);
  }
  if (s.inventory.length > 80) sim.sellUnlocked(3);
}

function manageAbilities(sim: GameSimulation): void {
  for (const ability of ABILITIES) {
    for (let i = 0; i < 12; i++) {
      const quote = sim.quoteAbility(ability.id);
      if (!quote || !quote.affordable) break;
      if (quote.level > 0 && quote.cost.gt(sim.state.gold.mul(0.25))) break;
      sim.buyAbility(ability.id);
    }
  }
}

interface TrialSample {
  seed: number;
  stage: number;
  crystals: number;
  sigils: number;
  reason: string;
  boons: string[];
  companions: number;
  guardianLevel: number;
  marks: Record<string, number>;
}

function runOneTracked(seed: number): TrialSample {
  const state = createInitialState(OFF_SEASON);
  state.highestStage = KIND === 'void' ? 50 : 20;
  state.stage = state.highestStage;
  state.cosmetics.starter = 'ironheart-vanguard';
  state.cosmetics.character = 'ironheart-vanguard';
  const sim = new GameSimulation({
    state,
    rng: createRng(seed),
    now: () => OFF_SEASON,
    cfg: structuredClone(BALANCE),
  });
  sim.cfg.specials.spawnChance = 0.02;
  sim.start();
  const picked: string[] = [];
  sim.events.on('trialBoonPicked', (e) => picked.push(e.id));
  if (!sim.startTrial(KIND, 'ironheart-vanguard')) throw new Error(`start failed ${seed}`);

  const duration = sim.trialDuration(KIND);
  const marks: Record<string, number> = {};
  let tapDebt = 0;
  let spendClock = 0;
  let peakCompanions = 0;
  let peakLevel = 1;
  sim.setAutoBoss(true);

  for (let t = 0; t < duration + 5 && sim.state.trial; t += STEP) {
    const pending = sim.state.trial.pendingBoons;
    if (pending?.length) sim.pickTrialBoon(pickBoon(pending, sim.state.stage));
    sim.tick(STEP);
    tapDebt += STEP * TAPS;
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
      peakCompanions = Math.max(peakCompanions, Object.keys(sim.state.companions).length);
      peakLevel = Math.max(peakLevel, sim.state.guardianLevel);
    }
    for (const mark of [10, 20, 30, 40, 50, 60, 70, 80, 90, 100]) {
      if (marks[mark] === undefined && sim.state.stage >= mark) marks[mark] = +(t / 60).toFixed(2);
    }
  }

  const last = sim.state.lastTrial;
  if (!last) throw new Error(`no result ${seed}`);
  return {
    seed,
    stage: last.stage,
    crystals: last.crystals,
    sigils: last.sigils,
    reason: last.reason,
    boons: picked,
    companions: peakCompanions,
    guardianLevel: peakLevel,
    marks,
  };
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const i = (sorted.length - 1) * p;
  const lo = Math.floor(i);
  const hi = Math.ceil(i);
  if (lo === hi) return sorted[lo];
  return sorted[lo] * (hi - i) + sorted[hi] * (i - lo);
}

function summarize(samples: TrialSample[]) {
  const stages = samples.map((s) => s.stage).sort((a, b) => a - b);
  const crystals = samples.map((s) => s.crystals).sort((a, b) => a - b);
  const sigils = samples.map((s) => s.sigils).sort((a, b) => a - b);
  const levels = samples.map((s) => s.guardianLevel).sort((a, b) => a - b);
  const companions = samples.map((s) => s.companions).sort((a, b) => a - b);
  const boonCounts: Record<string, number> = {};
  for (const s of samples) for (const b of s.boons) boonCounts[b] = (boonCounts[b] ?? 0) + 1;
  const markKeys = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
  const markReach: Record<string, number> = {};
  const markMedianMin: Record<string, number | null> = {};
  for (const m of markKeys) {
    const hit = samples.filter((s) => s.marks[String(m)] !== undefined);
    markReach[m] = hit.length / samples.length;
    const times = hit.map((s) => s.marks[String(m)]!).sort((a, b) => a - b);
    markMedianMin[m] = times.length ? +percentile(times, 0.5).toFixed(2) : null;
  }
  return {
    kind: KIND,
    tapsPerSecond: TAPS,
    runs: samples.length,
    durationSeconds: KIND === 'void' ? BALANCE.trials.voidSeconds : BALANCE.trials.realmSeconds,
    payout: {
      crystalsPerTen: KIND === 'void' ? BALANCE.trials.voidCrystalsPerTenStages : BALANCE.trials.realmCrystalsPerTenStages,
      sigilsEvery: BALANCE.trials.sigilsEveryStages,
      sigilsPerChunk: KIND === 'void' ? BALANCE.trials.voidSigilsPerChunk : BALANCE.trials.realmSigilsPerChunk,
    },
    stage: {
      min: stages[0],
      p10: +percentile(stages, 0.1).toFixed(1),
      p25: +percentile(stages, 0.25).toFixed(1),
      median: +percentile(stages, 0.5).toFixed(1),
      p75: +percentile(stages, 0.75).toFixed(1),
      p90: +percentile(stages, 0.9).toFixed(1),
      max: stages[stages.length - 1],
      mean: +(stages.reduce((a, b) => a + b, 0) / stages.length).toFixed(1),
    },
    crystals: {
      min: crystals[0],
      median: +percentile(crystals, 0.5).toFixed(1),
      mean: +(crystals.reduce((a, b) => a + b, 0) / crystals.length).toFixed(1),
      max: crystals[crystals.length - 1],
    },
    sigils: {
      min: sigils[0],
      median: +percentile(sigils, 0.5).toFixed(1),
      mean: +(sigils.reduce((a, b) => a + b, 0) / sigils.length).toFixed(2),
      max: sigils[sigils.length - 1],
      zeroRate: sigils.filter((n) => n === 0).length / sigils.length,
    },
    guardianLevel: {
      median: +percentile(levels, 0.5).toFixed(1),
      mean: +(levels.reduce((a, b) => a + b, 0) / levels.length).toFixed(1),
    },
    companions: {
      median: +percentile(companions, 0.5).toFixed(1),
      mean: +(companions.reduce((a, b) => a + b, 0) / companions.length).toFixed(1),
    },
    markReach,
    markMedianMin,
    boonCounts,
    reasons: samples.reduce<Record<string, number>>((acc, s) => {
      acc[s.reason] = (acc[s.reason] ?? 0) + 1;
      return acc;
    }, {}),
  };
}

const samples: TrialSample[] = [];
const t0 = Date.now();
for (let i = 0; i < RUNS; i++) {
  samples.push(runOneTracked(1000 + i * 17));
  if ((i + 1) % 10 === 0) {
    // eslint-disable-next-line no-console
    console.error(`… ${i + 1}/${RUNS} (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
  }
}
const summary = summarize(samples);
const out = { summary, samples };
writeFileSync('/tmp/trial-balance.json', JSON.stringify(out, null, 2));
writeFileSync('/opt/cursor/artifacts/trial-balance.json', JSON.stringify(out, null, 2));
// eslint-disable-next-line no-console
console.log(JSON.stringify(summary, null, 2));
// eslint-disable-next-line no-console
console.error(`wrote /tmp/trial-balance.json and /opt/cursor/artifacts/trial-balance.json in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
