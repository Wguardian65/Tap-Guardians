import { describe, expect, it } from 'vitest';
import { HIDDEN_NAME, Moderation } from '../../src/cloud/Moderation';
import { SESSION_KEY, SupabaseClient, type FetchFn } from '../../src/cloud/supabase';
import { NAME_REFUSED, nameAllowed } from '../../src/content/nameFilter';
import { MemoryStorageAdapter } from '../../src/persistence/storage';

const ENV = { url: 'https://proj.supabase.co', key: 'sb_publishable_test' };
const ME = 'aaaaaaaa-0000-0000-0000-000000000001';
const THEM = 'bbbbbbbb-0000-0000-0000-000000000002';
const NOW = 1_000_000;

function token(sub: string): string {
  const b = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');
  return `${b({ alg: 'HS256' })}.${b({ sub, exp: NOW / 1000 + 3600 })}.sig`;
}

/** A stand-in for report_player / report_guild with the SQL function's rules: the third reporter renames. */
function service(signedIn = true) {
  const reporters = new Map<string, Set<string>>();
  const calls: string[] = [];
  let me = ME;
  const fetchFn: FetchFn = async (input, init = {}) => {
    const url = new URL(input);
    calls.push(url.pathname);
    const body = JSON.parse(String(init.body)) as { p_user?: string; p_guild?: string };
    const target = body.p_user ?? body.p_guild ?? '';
    if (target === me || !target) return new Response(JSON.stringify({ message: 'NOT_FOUND' }), { status: 400 });
    const set = reporters.get(target) ?? new Set<string>();
    set.add(me);
    reporters.set(target, set);
    return new Response(JSON.stringify(set.size >= 3 ? 'renamed' : 'reported'), { status: 200 });
  };
  const storage = new MemoryStorageAdapter();
  if (signedIn) storage.write(SESSION_KEY, JSON.stringify({ accessToken: token(ME), refreshToken: 'r', expiresAt: NOW + 3_600_000, userId: ME, email: null }));
  const mod = new Moderation(new SupabaseClient(ENV, storage, fetchFn, () => NOW), storage);
  return { mod, calls, storage, as: (id: string) => (me = id) };
}

describe('name filter', () => {
  it('lets ordinary names through, including ones that contain a short rude word', () => {
    for (const n of ['Josh', 'Guardian', 'Cassandra', 'Assassin', 'Peacock', 'Therapist', 'Swanky', 'Fukuoka', 'Dickens', 'Analyst', 'Torpedo', 'Shadow_Knight', 'Bob']) {
      expect(nameAllowed(n), n).toBe(true);
    }
  });

  it('refuses profanity and slurs, also spelled with digits, symbols, separators or repeated letters', () => {
    for (const n of ['FuckYou', 'fuuuck', 'sh1t', 'Big Dick', 'n1gga', 'Hitler88', 'b1tch', 'f.u.c.k', 'The-Nazi', 'KKK', 'B00bs', 'Wanker', '$lut']) {
      expect(nameAllowed(n), n).toBe(false);
    }
    expect(NAME_REFUSED).toMatch(/not allowed/);
  });
});

describe('reporting and hiding players', () => {
  it('reports a player; the third different reporter gets the name replaced', async () => {
    const { mod, calls, as } = service();
    await expect(mod.reportPlayer(THEM)).resolves.toBe('reported');
    as('c');
    await expect(mod.reportPlayer(THEM)).resolves.toBe('reported');
    as('d');
    await expect(mod.reportPlayer(THEM)).resolves.toBe('renamed');
    expect(calls[0]).toBe('/rest/v1/rpc/report_player');
    await expect(mod.reportGuild('guild-1')).resolves.toBe('reported');
    expect(calls.at(-1)).toBe('/rest/v1/rpc/report_guild');
  });

  it('explains refusals and needs a signed-in player', async () => {
    await expect(service().mod.reportPlayer(ME)).rejects.toThrow(/no longer on the board/);
    const signedOut = service(false);
    await expect(signedOut.mod.reportPlayer(THEM)).rejects.toThrow(/Sign in/);
    expect(signedOut.calls).toHaveLength(0);
  });

  it('hides a player on this device only, and remembers it', () => {
    const { mod, storage } = service();
    expect(mod.displayName(THEM, 'Rudeish')).toBe('Rudeish');
    mod.setHidden(THEM, true);
    expect(mod.isHidden(THEM)).toBe(true);
    expect(mod.displayName(THEM, 'Rudeish')).toBe(HIDDEN_NAME);
    const again = new Moderation(mod.client, storage);
    expect(again.isHidden(THEM)).toBe(true);
    again.setHidden(THEM, false);
    expect(again.displayName(THEM, 'Rudeish')).toBe('Rudeish');
  });
});
