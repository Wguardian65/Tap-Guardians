import { describe, expect, it } from 'vitest';
import { arenaSeason, cleanOnlineTeam, seasonDaysLeft, seasonResetRating, seasonReward, type OnlineArenaPlayer } from '../../src/content/arena';
import { checksumOf, decodeSave, encodeSave } from '../../src/persistence/saveFormat';
import { GameSimulation } from '../../src/simulation/GameSimulation';
import { createInitialState } from '../../src/simulation/state';
import { createRng } from '../../src/core/rng';
import { cloneConfig } from './helpers';

function sim(start = '2026-12-14T12:00:00Z') {
  const state = createInitialState(1);
  state.highestStage = 150;
  state.stage = 150;
  for (const id of ['kael-bladeborn', 'lyra-moonweaver', 'thorne-iron-sentinel']) state.companions[id] = 30;
  let now = Date.parse(start);
  const s = new GameSimulation({ state, cfg: cloneConfig(), rng: createRng(2), now: () => now });
  return { s, setNow: (t: string) => (now = Date.parse(t)) };
}

const team = (g = 'stormcaller', stars = 2) => [
  { kind: 'guardian', id: g, stars, evolution: 1 },
  { kind: 'companion', id: 'kael-bladeborn', stars, evolution: 1 },
  { kind: 'companion', id: 'lyra-moonweaver', stars, evolution: 2 },
  { kind: 'companion', id: 'vex-shadow-archer', stars, evolution: 1 },
];

describe('Arena seasons', () => {
  it('names seasons by UTC month, counts the days left, and softly resets ratings', () => {
    expect(arenaSeason(Date.parse('2026-12-31T23:59:00Z'))).toBe('2026-12');
    expect(arenaSeason(Date.parse('2027-01-01T00:00:00Z'))).toBe('2027-01');
    expect(seasonDaysLeft(Date.parse('2026-12-30T12:00:00Z'))).toBe(2);
    expect(seasonResetRating(1600)).toBe(1300);
    expect(seasonResetRating(900)).toBe(950);
    expect(seasonReward(1000)).toEqual({ league: 'bronze', tokens: 40, title: null, cosmetic: null });
    expect(seasonReward(1300)).toMatchObject({ league: 'gold', title: 'gold-gladiator', cosmetic: null });
    expect(seasonReward(1700)).toMatchObject({ league: 'diamond', title: 'diamond-gladiator', cosmetic: 'laurel-border' });
  });

  it('pays the season by its best league, grants title and border, and resets the rating', () => {
    const { s, setNow } = sim('2026-12-20T12:00:00Z');
    s.arenaFightsLeft();
    const a = s.state.arena;
    expect(a.season).toBe('2026-12');
    expect(s.startArenaFight('fair')).not.toBeNull();
    s.finishArenaFight(true);
    a.rating = 1650;
    a.seasonBest = 1700;
    a.weekBest = 1700;
    const tokens = a.tokens;
    setNow('2027-01-02T12:00:00Z');
    s.arenaFightsLeft();
    expect(a.season).toBe('2027-01');
    expect(a.rating).toBe(1325);
    expect(a.seasonBest).toBe(1325);
    expect(a.seasons[0]).toEqual({ id: '2026-12', best: 1700, league: 'diamond' });
    expect(s.state.titles).toContain('diamond-gladiator');
    expect(s.state.cosmetics.exclusive).toContain('laurel-border');
    expect(a.lastPayout).toMatchObject({ kind: 'season', league: 'diamond', tokens: 400 });
    // The week changed too (and the player fought in it).
    expect(a.tokens).toBe(tokens + 400 + 70);
    s.dismissArenaPayout();
    expect(a.lastPayout).toBeNull();
  });

  it('pays nothing for a season or week without fights', () => {
    const { s, setNow } = sim('2026-12-20T12:00:00Z');
    s.arenaFightsLeft();
    const a = s.state.arena;
    a.rating = 1500;
    a.seasonBest = 1500;
    setNow('2027-01-10T12:00:00Z');
    s.arenaFightsLeft();
    expect(a.tokens).toBe(0);
    expect(a.lastPayout).toBeNull();
    expect(a.rating).toBe(1500);
  });

  it('pays the week by its best league', () => {
    const { s, setNow } = sim('2026-12-14T12:00:00Z');
    s.arenaFightsLeft();
    s.startArenaFight('easy');
    s.finishArenaFight(false);
    const a = s.state.arena;
    a.weekBest = 1260;
    const before = a.tokens;
    setNow('2026-12-21T12:00:00Z');
    s.arenaFightsLeft();
    expect(a.tokens).toBe(before + 35);
    expect(a.lastPayout).toMatchObject({ kind: 'week', league: 'gold', tokens: 35 });
    expect(a.weekFights).toBe(0);
  });
});

describe('Arena online opponents', () => {
  it('accepts only well-formed teams of known fighters', () => {
    expect(cleanOnlineTeam(team())).toHaveLength(4);
    expect(cleanOnlineTeam(team().slice(0, 3))).toBeNull();
    expect(cleanOnlineTeam([...team().slice(0, 3), { kind: 'companion', id: 'kael-bladeborn', stars: 2, evolution: 1 }])).toBeNull();
    expect(cleanOnlineTeam(team('nobody'))).toBeNull();
    expect(cleanOnlineTeam(team('stormcaller', 99))).toBeNull();
    expect(cleanOnlineTeam('x')).toBeNull();
  });

  it('puts real players into the offers by rating band, keeps bots otherwise, and stays offline-safe', () => {
    const { s } = sim();
    const bots = s.arenaOffers();
    expect(bots.every((o) => !o.online)).toBe(true);
    const r = s.state.arena.rating;
    const mk = (id: string, rating: number, stars = 1): OnlineArenaPlayer => ({ id, name: id, rating, team: cleanOnlineTeam(team('stormcaller', stars))! });
    s.setArenaPool([mk('low', r - 100), mk('mid', r + 10), mk('high', r + 150), mk('strong-low', r - 100, 8)]);
    const offers = s.arenaOffers();
    expect(offers.find((o) => o.difficulty === 'fair')?.online?.id).toBe('mid');
    expect(offers.find((o) => o.difficulty === 'hard')?.online?.id).toBe('high');
    // The Easy slot never takes a team with more stars than yours.
    expect(offers.find((o) => o.difficulty === 'easy')?.online?.id).toBe('low');
    s.setArenaPool([mk('strong-low', r - 100, 8)]);
    expect(s.arenaOffers().find((o) => o.difficulty === 'easy')?.online).toBeUndefined();
    // A fight against a player counts like any other.
    s.setArenaPool([mk('mid', r + 10)]);
    const offer = s.startArenaFight('fair');
    expect(offer?.online?.id).toBe('mid');
    expect(s.finishArenaFight(true)?.ratingDelta).toBeGreaterThan(0);
  });
});

describe('Arena season saves', () => {
  it('round-trips the season and migrates v38 saves', () => {
    const { s } = sim();
    s.arenaFightsLeft();
    const a = s.state.arena;
    a.seasons = [{ id: '2026-11', best: 1300, league: 'gold' }];
    a.lastPayout = { kind: 'week', id: '2026-W50', league: 'silver', tokens: 20, title: null, cosmetic: null, rating: null };
    const back = decodeSave(encodeSave(s.state), s.cfg.guardian.maxLevel, s.cfg.stage.monstersPerStage).arena;
    expect(back.season).toBe('2026-12');
    expect(back.seasons).toEqual(a.seasons);
    expect(back.lastPayout).toEqual(a.lastPayout);
    const data = { ...JSON.parse(encodeSave(createInitialState())).data };
    data.arena = { ...data.arena };
    delete data.arena.season;
    delete data.arena.seasons;
    const env = { game: 'tap-guardians', version: 38, savedAt: 1, checksum: checksumOf(data), data };
    const old = decodeSave(JSON.stringify(env), 1000, 10).arena;
    expect(old.season).toBe('');
    expect(old.seasons).toEqual([]);
  });
});
