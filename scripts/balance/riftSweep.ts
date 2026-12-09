/**
 * Rift balance sweep (not part of the game build): bots of different skill play full Rift runs headless.
 *   npx esbuild scripts/balance/riftSweep.ts --bundle --platform=node --format=esm --outfile=rift.mjs
 *   node rift.mjs <runs> [skill 0..1] > out.jsonl
 * Skill sets tap rate, how well boss mechanics are played and how wisely Boons are picked.
 */
import { ABILITIES } from '../../src/content/abilities';
import { COMPANIONS } from '../../src/content/companions';
import { getBoon } from '../../src/content/rift';
import { createRng } from '../../src/core/rng';
import { RiftSimulation } from '../../src/simulation/RiftSimulation';
import { createInitialState } from '../../src/simulation/state';
import { companionDps, companionRecruitCost, companionUpgradeCost } from '../../src/systems/companions';

const STEP = 0.1;
const GUARDIANS = ['ironheart-vanguard', 'dawnforged-knight', 'emberlord', 'stormcaller', 'ironfist-monk', 'hollow-sun-king'];

function spend(sim: RiftSimulation) {
  const s = sim.state;
  for (let guard = 0; guard < 60; guard++) {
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
  for (const a of ABILITIES) {
    for (let i = 0; i < 10; i++) {
      const q = sim.quoteAbility(a.id);
      if (!q || !q.affordable || (q.level > 0 && q.cost.gt(s.gold.mul(0.2)))) break;
      sim.buyAbility(a.id);
    }
  }
}

const RANK: Record<string, number> = { legendary: 2.5, rare: 3, common: 2, cursed: 0.5 };
const SPECIAL: Record<string, number> = { 'hands-off': -5, 'second-wind': 5, phoenix: 5, 'borrowed-time': 4, 'extra-breath': 3.5, 'mirror-soul': 4 };
const score = (sim: RiftSimulation, id: string) => (SPECIAL[id] ?? RANK[getBoon(id)!.rarity]) + sim.level(id) * 0.8;

function answer(sim: RiftSimulation, rng: () => number, skill: number) {
  const c = sim.run.choice;
  if (!c) return;
  if (c.kind === 'boon') {
    // Skilled players take rarer Boons and evolve what they hold; others pick at random.
    const sorted = [...c.options].sort((a, b) => score(sim, b) - score(sim, a));
    sim.chooseBoon(rng() < skill ? sorted[0] : c.options[Math.floor(rng() * c.options.length)]);
  } else if (c.kind === 'shop') {
    c.offers.forEach((_, i) => {
      if (rng() < 0.5) sim.buy(i);
    });
    sim.leaveShop();
  } else {
    sim.chooseDoor(c.doors[Math.floor(rng() * c.doors.length)]);
  }
}

function playMech(sim: RiftSimulation, rng: () => number, skill: number, t: number) {
  const mech = sim.riftMech;
  if (!mech) return;
  if (mech.kind === 'glyph' && mech.phase === 'show' && rng() < 0.25) {
    // A good player taps the right glyph; a weaker one sometimes taps the wrong one.
    sim.riftGlyph(rng() < 0.75 + 0.24 * skill ? mech.next : (mech.next + 1) % mech.glyphs.length);
  } else if (mech.kind === 'twins' && mech.shuffling === 0 && rng() < 0.6) {
    sim.riftTwin(rng() < 0.6 + 0.38 * skill ? mech.real : 1 - mech.real);
  } else if (mech.kind === 'storm') {
    const until = sim.beatIn;
    // Aim for the beat with a timing error that shrinks with skill.
    const err = (rng() - 0.5) * (0.5 - 0.42 * skill);
    if (Math.abs(until - Math.abs(err)) < STEP / 2 && rng() < 0.9) sim.riftBeat();
  }
  void t;
}

export function runRift(seed: number, skill: number) {
  const rng = createRng(seed * 13 + 5);
  const main = createInitialState(1);
  main.rebirths = 1;
  const guardian = GUARDIANS[seed % GUARDIANS.length];
  let t = 0;
  const sim = new RiftSimulation({ state: RiftSimulation.newRun(main, guardian, 1000 + seed), profile: main.riftProfile, now: () => 1000 + t * 1000 });
  sim.setAutoBoss(true);
  sim.start();
  const tps = 3 + 7 * skill;
  let debt = 0;
  let manage = 0;
  const bossTimes: Record<number, number> = {};
  while (!sim.run.over && t < 3 * 3600) {
    answer(sim, rng, skill);
    sim.tick(STEP);
    t += STEP;
    debt += STEP * tps;
    const busy = sim.riftMech?.kind === 'twins';
    while (debt >= 1) {
      debt--;
      if (!busy) sim.tap();
    }
    playMech(sim, rng, skill, t);
    const tell = sim.bossTell;
    if (tell && tell.windup > 0 && rng() < 0.1 * skill) sim.parryBoss();
    manage += STEP;
    if (manage >= 2) {
      manage = 0;
      spend(sim);
      for (const a of ABILITIES) sim.useAbility(a.id);
    }
    if (sim.state.monster?.riftBoss && bossTimes[sim.state.stage] === undefined) bossTimes[sim.state.stage] = t;
  }
  const r = sim.run;
  return {
    seed, skill, guardian, minutes: +(t / 60).toFixed(1), stage: r.over?.stage ?? sim.state.stage, reason: r.over?.reason ?? 'timeout',
    cause: r.over?.cause, essence: r.essence, bosses: r.bossesBeaten, boons: Object.keys(r.boons).length,
    grades: r.grades, firstBossMin: bossTimes[10] !== undefined ? +(bossTimes[10] / 60).toFixed(1) : null,
  };
}

const runs = Number(process.argv[2] ?? 20);
if (process.env.RIFT_TUNE) Object.assign((await import('../../src/content/rift')).RIFT as Record<string, unknown>, JSON.parse(process.env.RIFT_TUNE));
const skill = Number(process.argv[3] ?? 0.5);
for (let i = 0; i < runs; i++) process.stdout.write(JSON.stringify(runRift(i + 1, skill)) + '\n');
