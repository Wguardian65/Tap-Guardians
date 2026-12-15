/** How a veteran's team fares against Easy / Fair / Hard bots, for different player tap speeds. */
import { ARENA, makeBot, type ArenaTeam } from '../../src/content/arena';
import { ArenaBattle } from '../../src/simulation/arena/ArenaBattle';

const player = (ids: string[], stars: number, evo: number, guardian = 'ironheart-vanguard'): ArenaTeam => ({
  name: 'me',
  fighters: [{ kind: 'guardian', id: guardian, stars, evolution: 1 }, ...ids.map((id) => ({ kind: 'companion' as const, id, stars, evolution: evo }))],
});
const teams: [string, ArenaTeam][] = [
  ['late three 8*', player(['orin-the-unbroken', 'morrigan-void-regent', 'ysolde-glassmaiden'], 8, 3)],
  ['backline 8*', player(['morrigan-void-regent', 'ysolde-glassmaiden', 'nerith-tidecaller'], 8, 3)],
  ['early 3*', player(['kael-bladeborn', 'lyra-moonweaver', 'thorne-iron-sentinel'], 3, 1)],
];
const players: [string, { tapsPerSecond: number; reaction: number }][] = [
  ['no taps, slow casts', { tapsPerSecond: 0, reaction: 3 }],
  ['2 tps', { tapsPerSecond: 2, reaction: 1.5 }],
  ['5 tps', { tapsPerSecond: 5, reaction: 0.6 }],
];
const N = 300;
for (const [tn, team] of teams) {
  const stars = team.fighters.reduce((a, f) => a + f.stars, 0) / team.fighters.length;
  for (const [pn, skill] of players) {
    const row: string[] = [];
    for (const d of ['easy', 'fair', 'hard'] as const) {
      let wins = 0;
      let len = 0;
      for (let i = 0; i < N; i++) {
        const bot = makeBot(i * 31 + 7, d, ARENA.startRating, stars);
        const b = new ArenaBattle(team, bot.team, { seed: i + 1, bot: bot.skill, auto: skill });
        if (b.runToEnd() === 0) wins++;
        len += b.time;
      }
      row.push(`${d} ${((100 * wins) / N).toFixed(0)}% (${(len / N).toFixed(0)}s)`);
    }
    console.log(`${tn.padEnd(14)} ${pn.padEnd(20)} ${row.join('  ')}`);
  }
}
