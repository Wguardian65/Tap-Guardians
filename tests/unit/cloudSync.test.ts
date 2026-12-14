import { describe, expect, it } from 'vitest';
import { CloudSync, type CloudSyncHost, type SaveSummary } from '../../src/cloud/CloudSync';
import { cloudEnv, SESSION_KEY, SupabaseClient, type FetchFn } from '../../src/cloud/supabase';
import { MemoryStorageAdapter } from '../../src/persistence/storage';

const ENV = { url: 'https://proj.supabase.co', key: 'sb_publishable_test' };
const USER = '11111111-2222-3333-4444-555555555555';

function b64url(obj: unknown): string {
  return Buffer.from(JSON.stringify(obj)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function jwt(sub: string, expSeconds: number, email = 'player@example.com'): string {
  return `${b64url({ alg: 'HS256' })}.${b64url({ sub, email, exp: expSeconds })}.sig`;
}

/** A save the fake host understands: just the summary as JSON. */
function save(stage: number, rebirths: number, taps: number, savedAt = 1000): string {
  return JSON.stringify({ stage, rebirths, taps, savedAt });
}

interface Row {
  user_id: string;
  rev: number;
  data: string;
}

/** An in-memory stand-in for the Supabase auth and REST endpoints the client uses. */
class FakeSupabase {
  rows = new Map<string, Row>();
  refuseDelete = false;
  refreshes = 0;
  calls: string[] = [];
  now = 1_000_000;

  readonly fetch: FetchFn = async (input, init = {}) => {
    const url = new URL(input);
    const method = init.method ?? 'GET';
    this.calls.push(`${method} ${url.pathname}`);
    const headers = new Headers(init.headers);
    expect(headers.get('apikey')).toBe(ENV.key);
    const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
    if (url.pathname === '/auth/v1/token') {
      this.refreshes++;
      return json({ access_token: jwt(USER, this.now / 1000 + 3600), refresh_token: 'refresh-2', expires_in: 3600 });
    }
    if (url.pathname === '/auth/v1/otp') return json({});
    if (url.pathname === '/auth/v1/logout') return new Response(null, { status: 204 });
    if (url.pathname === '/rest/v1/rpc/delete_my_account') {
      if (this.refuseDelete) return json({ message: 'nope' }, 500);
      this.rows.clear();
      return new Response(null, { status: 204 });
    }
    if (url.pathname !== '/rest/v1/saves') return json({ message: 'not found' }, 404);

    const auth = headers.get('Authorization') ?? '';
    const token = auth.replace('Bearer ', '');
    const claims = JSON.parse(Buffer.from(token.split('.')[1]!, 'base64url').toString()) as { sub: string; exp: number };
    if (claims.exp * 1000 <= this.now) return json({ message: 'JWT expired' }, 401);
    const uid = claims.sub;
    const filter = (k: string) => url.searchParams.get(k)?.replace(/^eq\./, '') ?? null;
    expect(filter('user_id') ?? uid).toBe(uid); // row level security: only your own row

    if (method === 'GET') {
      const row = this.rows.get(uid);
      return json(row ? [{ rev: row.rev, data: row.data }] : []);
    }
    const body = JSON.parse(String(init.body)) as Partial<Row>;
    if (method === 'POST') {
      if (this.rows.has(uid)) return json({ code: '23505' }, 409);
      this.rows.set(uid, { user_id: uid, rev: body.rev!, data: body.data! });
      return new Response(null, { status: 201 });
    }
    if (method === 'PATCH') {
      const row = this.rows.get(uid);
      const rev = Number(filter('rev'));
      if (!row || row.rev !== rev) return json([]);
      row.rev = body.rev!;
      row.data = body.data!;
      return json([{ rev: row.rev }]);
    }
    return json({}, 405);
  };
}

class FakeHost implements CloudSyncHost {
  local: string | null;
  adopted: string[] = [];
  constructor(local: string | null) {
    this.local = local;
  }
  readLocal(): string | null {
    return this.local;
  }
  summarize(raw: string): SaveSummary | null {
    try {
      const s = JSON.parse(raw) as { stage: number; rebirths: number; taps: number; savedAt: number; future?: boolean };
      if (s.future) return null;
      return { stage: s.stage, rebirths: s.rebirths, taps: s.taps, savedAt: s.savedAt };
    } catch {
      return null;
    }
  }
  adopt(raw: string): void {
    this.adopted.push(raw);
    this.local = raw;
  }
}

/** One device: its own storage, game and sign-in, talking to the shared fake server. */
function device(server: FakeSupabase, local: string | null, signedIn = true) {
  const storage = new MemoryStorageAdapter();
  if (signedIn) {
    storage.write(
      SESSION_KEY,
      JSON.stringify({ accessToken: jwt(USER, server.now / 1000 + 3600), refreshToken: 'refresh-1', expiresAt: server.now + 3_600_000, userId: USER, email: 'player@example.com' }),
    );
  }
  const client = new SupabaseClient(ENV, storage, server.fetch, () => server.now);
  const host = new FakeHost(local);
  const sync = new CloudSync(client, host, storage, () => server.now);
  return { storage, client, host, sync };
}

describe('cloud configuration', () => {
  it('stays off without a project URL and key, and only accepts https', () => {
    expect(cloudEnv({})).toBeNull();
    expect(cloudEnv({ NEXT_PUBLIC_SUPABASE_URL: 'https://x.supabase.co' })).toBeNull();
    expect(cloudEnv({ NEXT_PUBLIC_SUPABASE_URL: 'http://x.supabase.co', NEXT_PUBLIC_SUPABASE_ANON_KEY: 'k' })).toBeNull();
    expect(cloudEnv({ NEXT_PUBLIC_SUPABASE_URL: 'https://x.supabase.co/', NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon' })).toEqual({ url: 'https://x.supabase.co', key: 'anon' });
    expect(cloudEnv({ NEXT_PUBLIC_SUPABASE_URL: 'https://x.supabase.co', NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon', NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'pub' })!.key).toBe('pub');
  });

  it('never reads secret or service-role keys', () => {
    expect(cloudEnv({ NEXT_PUBLIC_SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'secret', SUPABASE_SECRET_KEY: 'secret' })).toBeNull();
  });
});

describe('sign-in redirect', () => {
  it('stores the session handed back in the address fragment', () => {
    const server = new FakeSupabase();
    const { client, storage } = device(server, null, false);
    const r = client.consumeRedirect(`#access_token=${jwt(USER, server.now / 1000 + 3600)}&refresh_token=abc&expires_in=3600&token_type=bearer&type=magiclink`);
    expect(r.kind).toBe('signedIn');
    expect(client.session?.userId).toBe(USER);
    expect(client.session?.email).toBe('player@example.com');
    expect(storage.read(SESSION_KEY)).not.toBeNull();
  });

  it('reports errors and ignores unrelated fragments', () => {
    const server = new FakeSupabase();
    const { client } = device(server, null, false);
    expect(client.consumeRedirect('#error=access_denied&error_description=Email+link+is+invalid+or+has+expired')).toEqual({
      kind: 'error',
      message: 'Email link is invalid or has expired',
    });
    expect(client.consumeRedirect('#settings').kind).toBe('none');
    expect(client.consumeRedirect('').kind).toBe('none');
    expect(client.session).toBeNull();
  });
});

describe('cloud sync', () => {
  it('uploads this device on the first sign-in when the cloud is empty', async () => {
    const server = new FakeSupabase();
    const a = device(server, save(12, 1, 500));
    await a.sync.sync();
    expect(a.sync.status.kind).toBe('synced');
    expect(server.rows.get(USER)).toMatchObject({ rev: 1, data: save(12, 1, 500) });
  });

  it('a new device takes the cloud progress without asking', async () => {
    const server = new FakeSupabase();
    server.rows.set(USER, { user_id: USER, rev: 4, data: save(30, 2, 900) });
    const b = device(server, save(1, 0, 3));
    await b.sync.sync();
    expect(b.host.adopted).toEqual([save(30, 2, 900)]);
    expect(server.rows.get(USER)!.rev).toBe(4);
  });

  it('asks which progress to keep when both have played, and keeping this device replaces the cloud', async () => {
    const server = new FakeSupabase();
    server.rows.set(USER, { user_id: USER, rev: 4, data: save(30, 2, 900) });
    const b = device(server, save(18, 0, 400));
    await b.sync.sync();
    expect(b.sync.status.kind).toBe('conflict');
    if (b.sync.status.kind === 'conflict') {
      expect(b.sync.status.conflict.cloud.stage).toBe(30);
      expect(b.sync.status.conflict.local.stage).toBe(18);
    }
    expect(b.host.adopted).toEqual([]);
    await b.sync.keepLocal();
    expect(server.rows.get(USER)).toMatchObject({ rev: 5, data: save(18, 0, 400) });
    expect(b.sync.status.kind).toBe('synced');
  });

  it('using the cloud save loads it on this device', async () => {
    const server = new FakeSupabase();
    server.rows.set(USER, { user_id: USER, rev: 4, data: save(30, 2, 900) });
    const b = device(server, save(18, 0, 400));
    await b.sync.sync();
    b.sync.useCloud();
    expect(b.host.adopted).toEqual([save(30, 2, 900)]);
    expect(server.rows.get(USER)!.rev).toBe(4);
  });

  it('keeps uploading as the player progresses', async () => {
    const server = new FakeSupabase();
    const a = device(server, save(5, 0, 50));
    await a.sync.sync();
    a.host.local = save(6, 0, 80, 2000);
    await a.sync.maybeUpload(true);
    expect(server.rows.get(USER)).toMatchObject({ rev: 2, data: save(6, 0, 80, 2000) });
    // Nothing new to send: no request.
    const before = server.calls.length;
    await a.sync.maybeUpload(true);
    expect(server.calls.length).toBe(before);
  });

  it('waits between automatic uploads unless forced', async () => {
    const server = new FakeSupabase();
    const a = device(server, save(5, 0, 50));
    await a.sync.sync();
    a.host.local = save(6, 0, 80, 2000);
    await a.sync.maybeUpload();
    expect(server.rows.get(USER)!.rev).toBe(1);
    server.now += 60_000;
    await a.sync.maybeUpload();
    expect(server.rows.get(USER)!.rev).toBe(2);
  });

  it('an out-of-date device never overwrites newer progress from another device', async () => {
    const server = new FakeSupabase();
    const a = device(server, save(10, 0, 100));
    await a.sync.sync();
    const b = device(server, save(1, 0, 0));
    await b.sync.sync(); // B takes A's progress
    b.host.local = save(25, 1, 700, 5000);
    await b.sync.maybeUpload(true); // B plays on and uploads
    expect(server.rows.get(USER)!.rev).toBe(2);

    a.host.local = save(11, 0, 140, 3000); // A also played a little
    await a.sync.maybeUpload(true);
    expect(server.rows.get(USER)).toMatchObject({ rev: 2, data: save(25, 1, 700, 5000) });
    expect(a.sync.status.kind).toBe('conflict');
  });

  it('a device left untouched since its last sync quietly takes the newer cloud progress', async () => {
    const server = new FakeSupabase();
    const a = device(server, save(10, 0, 100));
    await a.sync.sync();
    server.rows.set(USER, { user_id: USER, rev: 2, data: save(25, 1, 700, 5000) });
    a.host.local = save(10, 0, 100, 4000); // idle earnings and autosaves, but no taps
    await a.sync.sync();
    expect(a.host.adopted).toEqual([save(25, 1, 700, 5000)]);
  });

  it('does not touch a cloud save from a newer version of the game', async () => {
    const server = new FakeSupabase();
    const future = JSON.stringify({ stage: 50, rebirths: 3, taps: 9, savedAt: 1, future: true });
    server.rows.set(USER, { user_id: USER, rev: 7, data: future });
    const a = device(server, save(20, 0, 300));
    await a.sync.sync();
    expect(a.sync.status.kind).toBe('error');
    expect(server.rows.get(USER)).toMatchObject({ rev: 7, data: future });
    expect(a.host.adopted).toEqual([]);
  });

  it('a blank device with a stale link adopts cloud progress instead of uploading stage 1', async () => {
    const server = new FakeSupabase();
    const cloud = save(904, 2, 124352);
    server.rows.set(USER, { user_id: USER, rev: 8, data: cloud });
    const a = device(server, save(1, 0, 0));
    // Pretend we were synced at this revision, then the local save was wiped to a new game.
    a.storage.write(
      'tap-guardians.cloud',
      JSON.stringify({ userId: USER, rev: 8, taps: 124352 }),
    );
    await a.sync.sync();
    expect(a.host.adopted).toEqual([cloud]);
    expect(server.rows.get(USER)).toMatchObject({ rev: 8, data: cloud });
    expect(a.sync.status.kind).toBe('synced');
  });

  it('refreshes an expired sign-in before syncing', async () => {
    const server = new FakeSupabase();
    const a = device(server, save(8, 0, 60));
    server.now += 2 * 3_600_000; // the stored token is now two hours old
    await a.sync.sync();
    expect(server.refreshes).toBe(1);
    expect(a.sync.status.kind).toBe('synced');
    expect(a.client.session!.refreshToken).toBe('refresh-2');
  });

  it('works offline as a guest and reports a lost connection without losing anything', async () => {
    const server = new FakeSupabase();
    const guest = device(server, save(3, 0, 20), false);
    await guest.sync.sync();
    expect(guest.sync.status.kind).toBe('signedOut');
    expect(server.calls).toEqual([]);

    const storage = new MemoryStorageAdapter();
    storage.write(SESSION_KEY, JSON.stringify({ accessToken: jwt(USER, server.now / 1000 + 3600), refreshToken: 'r', expiresAt: server.now + 3_600_000, userId: USER, email: null }));
    const offline = new SupabaseClient(ENV, storage, () => Promise.reject(new TypeError('Failed to fetch')), () => server.now);
    const sync = new CloudSync(offline, new FakeHost(save(3, 0, 20)), storage, () => server.now);
    await sync.sync();
    expect(sync.status.kind).toBe('offline');
  });

  it('signing out forgets the session and the link but keeps the local save', async () => {
    const server = new FakeSupabase();
    const a = device(server, save(9, 0, 90));
    await a.sync.sync();
    await a.sync.signOut();
    expect(a.sync.signedIn).toBe(false);
    expect(a.storage.read(SESSION_KEY)).toBeNull();
    expect(a.host.local).toBe(save(9, 0, 90));
    expect(a.sync.status.kind).toBe('signedOut');
  });
});

describe('cloud account deletion', () => {
  it('deletes the account, signs out and keeps local progress', async () => {
    const server = new FakeSupabase();
    const local = save(12, 1, 400);
    const d = device(server, local);
    await d.sync.sync();
    expect(server.rows.size).toBe(1);
    await d.sync.deleteAccount();
    expect(server.rows.size).toBe(0);
    expect(d.sync.signedIn).toBe(false);
    expect(d.sync.status.kind).toBe('signedOut');
    expect(d.host.local).toBe(local);
  });

  it('stays signed in when the server refuses', async () => {
    const server = new FakeSupabase();
    server.refuseDelete = true;
    const d = device(server, save(3, 0, 20));
    await expect(d.sync.deleteAccount()).rejects.toThrow();
    expect(d.sync.signedIn).toBe(true);
  });
});

