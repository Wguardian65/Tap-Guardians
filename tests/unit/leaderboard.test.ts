import { describe, expect, it } from 'vitest';
import { cleanName, Leaderboard } from '../../src/cloud/Leaderboard';
import { CloudError, SESSION_KEY, SupabaseClient, type FetchFn } from '../../src/cloud/supabase';
import { MemoryStorageAdapter } from '../../src/persistence/storage';

const ENV = { url: 'https://proj.supabase.co', key: 'sb_publishable_test' };
const ME = 'aaaaaaaa-0000-0000-0000-000000000001';
const NOW = 1_000_000;

function token(sub: string): string {
  const b = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');
  return `${b({ alg: 'HS256' })}.${b({ sub, exp: NOW / 1000 + 3600 })}.sig`;
}

interface Row {
  user_id: string;
  name: string;
  best_stage: number;
  rebirths: number;
}

/** A tiny stand-in for the leaderboard table, enforcing its rules. */
function fakeServer(rows: Row[]) {
  const calls: { method: string; url: URL; auth: boolean }[] = [];
  const fetchFn: FetchFn = async (input, init = {}) => {
    const url = new URL(input);
    const method = init.method ?? 'GET';
    const headers = new Headers(init.headers);
    const auth = headers.has('Authorization');
    calls.push({ method, url, auth });
    const json = (b: unknown, status = 200, extra: Record<string, string> = {}) =>
      new Response(JSON.stringify(b), { status, headers: { 'Content-Type': 'application/json', ...extra } });
    const eq = (k: string) => url.searchParams.get(k)?.replace(/^eq\./, '');
    if (method === 'GET') {
      if (url.searchParams.get('or')) {
        // rank query: count rows ahead of the player (stage order)
        const me = rows.find((r) => r.user_id === ME)!;
        const ahead = rows.filter((r) => r.best_stage > me.best_stage || (r.best_stage === me.best_stage && r.rebirths > me.rebirths)).length;
        return json([], 200, { 'Content-Range': ahead ? `0-0/${ahead}` : '*/0' });
      }
      const id = eq('user_id');
      const out = id ? rows.filter((r) => r.user_id === id) : [...rows].sort((a, b) => b.best_stage - a.best_stage || b.rebirths - a.rebirths);
      return json(out.slice(0, Number(url.searchParams.get('limit') ?? 1000)));
    }
    expect(auth).toBe(true);
    const body = JSON.parse(String(init.body)) as Partial<Row>;
    if (method === 'POST') {
      if (rows.some((r) => r.user_id !== body.user_id && r.name.toLowerCase() === body.name!.toLowerCase())) return json({ code: '23505' }, 409);
      const existing = rows.find((r) => r.user_id === body.user_id);
      if (existing) Object.assign(existing, body);
      else rows.push(body as Row);
      return json([rows.find((r) => r.user_id === body.user_id)]);
    }
    if (method === 'PATCH') {
      const r = rows.find((x) => x.user_id === eq('user_id'));
      if (r) Object.assign(r, body);
      return new Response(null, { status: 204 });
    }
    return json({}, 405);
  };
  return { calls, fetchFn };
}

function boardFor(rows: Row[], signedIn: boolean) {
  const server = fakeServer(rows);
  const storage = new MemoryStorageAdapter();
  if (signedIn) {
    storage.write(SESSION_KEY, JSON.stringify({ accessToken: token(ME), refreshToken: 'r', expiresAt: NOW + 3_600_000, userId: ME, email: null }));
  }
  const client = new SupabaseClient(ENV, storage, server.fetchFn, () => NOW);
  return { board: new Leaderboard(client), ...server };
}

describe('leaderboard names', () => {
  it('accepts 3 to 16 friendly characters and tidies spaces', () => {
    expect(cleanName('  Sir   Tapalot ')).toBe('Sir Tapalot');
    expect(cleanName('Ab')).toBeNull();
    expect(cleanName('x'.repeat(17))).toBeNull();
    expect(cleanName('<script>')).toBeNull();
    expect(cleanName('_lead')).toBeNull();
    expect(cleanName('Rift_Walker-9')).toBe('Rift_Walker-9');
  });
});

describe('leaderboard', () => {
  const others: Row[] = [
    { user_id: 'b', name: 'Bravo', best_stage: 300, rebirths: 2 },
    { user_id: 'c', name: 'Charlie', best_stage: 120, rebirths: 5 },
  ];

  it('can be read without signing in', async () => {
    const { board, calls } = boardFor(others.map((r) => ({ ...r })), false);
    const top = await board.top('stage');
    expect(top.map((e) => e.name)).toEqual(['Bravo', 'Charlie']);
    expect(calls.every((c) => !c.auth)).toBe(true);
    expect(await board.mine()).toBeNull();
  });

  it('joining needs a free name; a taken one is refused', async () => {
    const rows = others.map((r) => ({ ...r }));
    const { board } = boardFor(rows, true);
    await expect(board.setName('bravo', 50, 0)).rejects.toThrow('That name is taken');
    await expect(board.setName('no', 50, 0)).rejects.toBeInstanceOf(CloudError);
    const me = await board.setName('Delta Force', 150, 1);
    expect(me).toMatchObject({ name: 'Delta Force', bestStage: 150, rebirths: 1 });
    expect(await board.standing('stage')).toMatchObject({ rank: 2 });
  });

  it('reports progress only after joining and only when it changed', async () => {
    const rows = others.map((r) => ({ ...r }));
    const { board, calls } = boardFor(rows, true);
    await board.report(80, 0);
    expect(rows.some((r) => r.user_id === ME)).toBe(false);
    await board.setName('Delta', 80, 0);
    const before = calls.filter((c) => c.method === 'PATCH').length;
    await board.report(80, 0);
    expect(calls.filter((c) => c.method === 'PATCH').length).toBe(before);
    await board.report(400, 1);
    expect(rows.find((r) => r.user_id === ME)).toMatchObject({ best_stage: 400, rebirths: 1 });
    expect(await board.standing('stage')).toMatchObject({ rank: 1 });
  });
});
