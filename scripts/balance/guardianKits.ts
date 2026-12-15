/**
 * Guardian kit balance: mirror fights where both sides field the same three companions and only the Guardians
 * differ, so the win rate measures the Guardian alone. Prints each Guardian's win rate, and with TUNE=1 nudges
 * every kit's `power` toward 50% for a few rounds and prints the new values to copy into guardianKits.ts.
 * Usage: node guardianKits.mjs [fightsPerRound] [stars] [rounds]
 */
import { ARENA, COMPANION_KITS, seeded, type ArenaTeam } from '../../src/content/arena';
import { CHARACTERS } from '../../src/content/characters';
import { GUARDIAN_KIT_DEFS } from '../../src/content/guardianKits';
import { ArenaBattle } from '../../src/simulation/arena/ArenaBattle';

const N = Number(process.argv[2] ?? 20000);
const STARS = Number(process.argv[3] ?? 4);
const ROUNDS = Number(process.argv[4] ?? 1);
const TUNE = process.env.TUNE === '1';
const comps = Object.keys(COMPANION_KITS);
const gids = CHARACTERS.map((c) => c.id);
const skill = { tapsPerSecond: 4, reaction: 0.6 };

function team(g: string, picks: string[]): ArenaTeam {
  return { name: 'x', fighters: [{ kind: 'guardian', id: g, stars: STARS, evolution: 1 }, ...picks.map((id) => ({ kind: 'companion' as const, id, stars: STARS, evolution: 1 }))] };
}

function round(seed: number): Record<string, number> {
  const rng = seeded(seed);
  const w: Record<string, [number, number]> = {};
  for (let i = 0; i < N; i++) {
    const pool = [...comps];
    const picks: string[] = [];
    while (picks.length < ARENA.teamSize) picks.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]!);
    const a = gids[Math.floor(rng() * gids.length)]!;
    let b = a;
    while (b === a) b = gids[Math.floor(rng() * gids.length)]!;
    const winner = new ArenaBattle(team(a, picks), team(b, picks), { seed: seed * 100003 + i, bot: skill, auto: skill }).runToEnd();
    (w[a] ??= [0, 0])[1]++;
    (w[b] ??= [0, 0])[1]++;
    if (winner === 0) w[a]![0]++;
    else w[b]![0]++;
  }
  return Object.fromEntries(Object.entries(w).map(([k, [x, n]]) => [k, x / n]));
}

for (let r = 0; r < ROUNDS; r++) {
  const wr = round(r + 1 + Number(process.env.SEED ?? 0));
  const rows = Object.entries(wr).sort((x, y) => y[1] - x[1]);
  const spread = rows.map(([, v]) => v);
  console.log(`round ${r + 1}: best ${(100 * spread[0]!).toFixed(1)}% worst ${(100 * spread[spread.length - 1]!).toFixed(1)}%`);
  if (!TUNE || r === ROUNDS - 1) for (const [k, v] of rows) console.log(`${k.padEnd(26)} ${(100 * v).toFixed(1)}%  power ${GUARDIAN_KIT_DEFS[k]!.power.toFixed(2)}`);
  if (TUNE) {
    for (const [k, v] of rows) {
      const def = GUARDIAN_KIT_DEFS[k]!;
      def.power = Math.min(3, Math.max(0.4, def.power * Math.pow(0.5 / Math.max(0.05, v), 1.2)));
    }
  }
}
if (TUNE) console.log(JSON.stringify(Object.fromEntries(gids.map((g) => [g, Math.round(GUARDIAN_KIT_DEFS[g]!.power * 100) / 100]))));
