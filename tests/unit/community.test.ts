import { describe, expect, it } from 'vitest';
import { Analytics } from '../../src/cloud/Analytics';
import { cleanGuildName, Community, isoWeekKey } from '../../src/cloud/Community';
import { CloudError, SESSION_KEY, SupabaseClient, type FetchFn } from '../../src/cloud/supabase';
import { BALANCE } from '../../src/config/balance';
import { createRng } from '../../src/core/rng';
import { MemoryStorageAdapter } from '../../src/persistence/storage';
import { GameSimulation } from '../../src/simulation/GameSimulation';
import { createInitialState } from '../../src/simulation/state';

const ENV = { url: 'https://proj.supabase.co', key: 'sb_publishable_test' };
const ME = 'aaaaaaaa-0000-0000-0000-000000000001';
const NOW = Date.UTC(2026, 11, 8, 12);

function token(): string {
  const b = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');
  return `${b({ alg: 'HS256' })}.${b({ sub: ME, exp: NOW / 1000 + 3600 })}.sig`;
}

interface Call {
  path: string;
  method: string;
  body: unknown;
  auth: boolean;
}

function setup(reply: (call: Call) => Response, signedIn = true) {
  const calls: Call[] = [];
  const fetchFn: FetchFn = async (input, init = {}) => {
    const url = new URL(input);
    const call = {
      path: url.pathname + url.search,
      method: init.method ?? 'GET',
      body: init.body ? JSON.parse(String(init.body)) : null,
      auth: new Headers(init.headers).has('Authorization'),
    };
    calls.push(call);
    return reply(call);
  };
  const storage = new MemoryStorageAdapter();
  if (signedIn) storage.write(SESSION_KEY, JSON.stringify({ accessToken: token(), refreshToken: 'r', expiresAt: NOW + 3_600_000, userId: ME, email: null }));
  const client = new SupabaseClient(ENV, storage, fetchFn, () => NOW);
  return { calls, storage, client, community: new Community(client, storage, () => NOW) };
}

const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { 'Content-Type': 'application/json' } });

describe('week keys', () => {
  it('match the database (ISO weeks in UTC, Monday to Sunday)', () => {
    // Values from the database's tg_week() for the same moments.
    expect(isoWeekKey(Date.UTC(2026, 11, 8, 12))).toBe('2026-W50');
    expect(isoWeekKey(Date.UTC(2026, 11, 13, 23, 59))).toBe('2026-W50');
    expect(isoWeekKey(Date.UTC(2026, 11, 14, 0, 30))).toBe('2026-W51');
    expect(isoWeekKey(Date.UTC(2027, 0, 1, 10))).toBe('2026-W53');
    expect(isoWeekKey(Date.UTC(2027, 0, 4))).toBe('2027-W01');
    expect(isoWeekKey(Date.UTC(2025, 11, 29))).toBe('2026-W01');
  });
});

describe('guilds', () => {
  it('guild names allow 3 to 20 friendly characters', () => {
    expect(cleanGuildName('  Dawn   Watch ')).toBe('Dawn Watch');
    expect(cleanGuildName("Knight's Rest")).toBe("Knight's Rest");
    expect(cleanGuildName('ab')).toBeNull();
    expect(cleanGuildName('x'.repeat(21))).toBeNull();
    expect(cleanGuildName('<b>bad</b>')).toBeNull();
  });

  it('turns database error codes into sentences', async () => {
    const { community } = setup(() => json({ code: 'P0001', message: 'NO_NAME' }, 400));
    await expect(community.createGuild('Dawn Watch', true)).rejects.toThrow('Pick a leaderboard name first');
    const full = setup(() => json({ code: 'P0001', message: 'GUILD_FULL' }, 400));
    await expect(full.community.joinGuild('id', null)).rejects.toThrow('full');
    const taken = setup(() => json({ code: '23505', message: 'duplicate key' }, 409));
    await expect(taken.community.createGuild('Dawn Watch', true)).rejects.toThrow('taken');
  });

  it('browsing open guilds works signed out; everything else needs a sign-in', async () => {
    const { community, calls } = setup(() => json([{ id: 'g', name: 'Dawn Watch', members: 3, hp: 4500, hits: 100 }]), false);
    expect(await community.openGuilds()).toHaveLength(1);
    expect(calls[0]).toMatchObject({ path: '/rest/v1/rpc/open_guilds', method: 'POST', auth: false });
    await expect(community.myGuild()).resolves.toBeNull();
    await expect(community.createGuild('Dawn Watch', true)).rejects.toBeInstanceOf(CloudError);
    expect(calls).toHaveLength(1);
  });

  it('collects hits only while in a guild and sends them in capped batches', async () => {
    const { community, calls } = setup((c) => (c.path.endsWith('my_guild') ? json({ id: 'g', name: 'Dawn Watch' }) : new Response(null, { status: 204 })));
    community.addHits(50);
    expect(community.pendingHits()).toBe(0);
    await community.myGuild();
    expect(community.inGuild).toBe(true);
    community.addHits(7000);
    community.addHits(10);
    expect(community.pendingHits()).toBe(7010);
    await community.flushHits();
    const sent = calls.filter((c) => c.path.endsWith('add_guild_hits')).map((c) => (c.body as { p_hits: number }).p_hits);
    expect(sent).toEqual([5000, 2010]);
    expect(community.pendingHits()).toBe(0);
  });

  it('keeps hits for later when sending fails', async () => {
    let fail = true;
    const { community } = setup((c) => {
      if (c.path.endsWith('my_guild')) return json({ id: 'g' });
      return fail ? json({ message: 'down' }, 503) : new Response(null, { status: 204 });
    });
    await community.myGuild();
    community.addHits(30);
    await community.flushHits();
    expect(community.pendingHits()).toBe(30);
    fail = false;
    await community.flushHits();
    expect(community.pendingHits()).toBe(0);
  });
});

describe('weekly Tower race', () => {
  it('reports only new bests for this week', async () => {
    const { community, calls } = setup(() => new Response(null, { status: 204 }));
    await community.reportRaceFloor(5);
    await community.reportRaceFloor(3);
    await community.reportRaceFloor(9);
    expect(calls.map((c) => (c.body as { p_floor: number }).p_floor)).toEqual([5, 9]);
    expect(community.raceBestThisWeek()).toBe(9);
  });

  it('pays prizes through the game once the service confirms the placing', () => {
    const sim = new GameSimulation({ state: createInitialState(NOW), rng: createRng(4), now: () => NOW });
    const race = BALANCE.community.towerRace;
    const keys = sim.state.keys.reduce((a, b) => a + b, 0);
    const tiers = sim.grantReward({ crystals: race.prizes[0]! + race.racerCrystals, keys: race.racerKeys, keyMinTier: race.racerKeyMinTier });
    expect(sim.state.realmCrystals.toNumber()).toBe(race.prizes[0]! + race.racerCrystals);
    expect(sim.state.keys.reduce((a, b) => a + b, 0) - keys).toBe(race.racerKeys);
    expect(tiers.every((t) => t >= race.racerKeyMinTier)).toBe(true);
  });
});

describe('analytics', () => {
  it('sends anonymous batches and keeps them when offline', async () => {
    let online = false;
    const { client, storage, calls } = setup(() => (online ? new Response(null, { status: 201 }) : Promise.reject(new TypeError('offline')) as never), false);
    const a = new Analytics(client, storage, 'abc1234', () => NOW);
    a.track('session_start', { stage: 3, note: 'x'.repeat(500) });
    a.track('Bad Name', {});
    a.labels = () => ({ platform: 'ios', test: false });
    expect(a.pending).toBe(1);
    await a.flush();
    expect(a.pending).toBe(1);
    online = true;
    await a.flush();
    expect(a.pending).toBe(0);
    const body = calls[calls.length - 1]!.body as { player: string; name: string; build: string; props: { note: string } }[];
    expect(body[0]).toMatchObject({ name: 'session_start', build: 'abc1234', player: a.player });
    expect(body[0]!.props.note.length).toBe(200);
    expect(body[0]!.props).toMatchObject({ stage: 3, platform: 'ios', test: false });
    expect(calls.every((c) => !c.auth)).toBe(true);
    // The same device keeps its id.
    expect(new Analytics(client, storage, 'abc1234').player).toBe(a.player);
  });
});
