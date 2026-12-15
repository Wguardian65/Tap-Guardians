/**
 * Arena kit balance: random equal-star teams fight with the same bot skill on both sides.
 * Prints the win rate when each companion (and each Guardian style) is on a team, fight lengths and timeouts.
 * Usage: node arenaSweep.mjs [fights] [stars] [tapsPerSecond]
 */
import { ARENA, COMPANION_KITS, seeded, type ArenaFighter, type ArenaTeam } from '../../src/content/arena';
import { CHARACTERS } from '../../src/content/characters';
import { ArenaBattle } from '../../src/simulation/arena/ArenaBattle';

const N = Number(process.argv[2] ?? 4000);
const STARS = Number(process.argv[3] ?? 4);
const TPS = Number(process.argv[4] ?? 4);
const ids = Object.keys(COMPANION_KITS);
const rng = seeded(12345);
const skill = { tapsPerSecond: TPS, reaction: 0.6 };
/** Side B can differ, to measure how much taps and stars matter: TPS_B=2 STARS_B=3. */
const skillB = { tapsPerSecond: Number(process.env.TPS_B ?? TPS), reaction: Number(process.env.REACT_B ?? 0.6) };
const STARS_B = Number(process.env.STARS_B ?? STARS);

function team(stars = STARS): ArenaTeam {
  const pool = [...ids];
  const picks: string[] = [];
  while (picks.length < ARENA.teamSize) picks.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]!);
  const g = CHARACTERS[Math.floor(rng() * CHARACTERS.length)]!;
  const fighters: ArenaFighter[] = [{ kind: 'guardian', id: g.id, stars, evolution: 1 }, ...picks.map((id) => ({ kind: 'companion' as const, id, stars, evolution: 1 }))];
  return { name: 'x', fighters };
}

const wins: Record<string, [number, number]> = {};
const add = (k: string, w: boolean) => {
  const r = (wins[k] ??= [0, 0]);
  r[0] += w ? 1 : 0;
  r[1]++;
};
let timeouts = 0;
let sideA = 0;
const compare = !!(process.env.TPS_B || process.env.STARS_B || process.env.REACT_B);
const lengths: number[] = [];
for (let i = 0; i < N; i++) {
  const a = team();
  const b = team(compare ? STARS_B : STARS);
  const battle = new ArenaBattle(a, b, { seed: i + 1, bot: compare ? skillB : skill, auto: skill });
  if (compare) {
    if (battle.runToEnd() === 0) sideA++;
    continue;
  }
  const w = battle.runToEnd();
  if (battle.time >= ARENA.fightSeconds) timeouts++;
  lengths.push(battle.time);
  for (const side of [0, 1] as const) for (const syn of battle.synergies[side]) add(`S:${syn}`, w === side);
  for (const [side, t] of [[0, a], [1, b]] as const) {
    for (const f of t.fighters) {
      const key = f.kind === 'guardian' ? `G:${battle.units.find((u) => u.side === side && u.slot === 0)!.kit.id}` : f.id;
      add(key, w === side);
    }
  }
}
if (compare) {
  console.log(`side A wins ${((100 * sideA) / N).toFixed(1)}%`);
  process.exit(0);
}
lengths.sort((x, y) => x - y);
console.log(`fights ${N} stars ${STARS} tps ${TPS} | length median ${lengths[N >> 1]!.toFixed(1)}s p10 ${lengths[Math.floor(N * 0.1)]!.toFixed(1)} p90 ${lengths[Math.floor(N * 0.9)]!.toFixed(1)} | timeouts ${((100 * timeouts) / N).toFixed(1)}%`);
for (const [k, [w, n]] of Object.entries(wins).sort((x, y) => y[1][0] / y[1][1] - x[1][0] / x[1][1])) console.log(`${k.padEnd(28)} ${((100 * w) / n).toFixed(1)}%  (${n})`);
