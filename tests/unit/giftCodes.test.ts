import { describe, expect, it } from 'vitest';
import { GiftCodes } from '../../src/cloud/GiftCodes';
import { SESSION_KEY, SupabaseClient, type FetchFn } from '../../src/cloud/supabase';
import { MemoryStorageAdapter } from '../../src/persistence/storage';
import { describeGift } from '../../src/ui/GiftCodePanel';
import { makeSim } from './helpers';

const ENV = { url: 'https://proj.supabase.co', key: 'sb_publishable_test' };
const ME = 'aaaaaaaa-0000-0000-0000-000000000001';
const NOW = 1_000_000;

function token(sub: string): string {
  const b = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');
  return `${b({ alg: 'HS256' })}.${b({ sub, exp: NOW / 1000 + 3600 })}.sig`;
}

interface Code {
  sigils: number;
  crystals: number;
  keys: number;
  maxUses: number | null;
  uses: number;
  expired?: boolean;
  note?: string;
}

/** A stand-in for redeem_gift_code with the same rules as the SQL function. */
function service(codes: Record<string, Code>, signedIn = true) {
  const redeemed = new Set<string>();
  const calls: string[] = [];
  const fetchFn: FetchFn = async (input, init = {}) => {
    const url = new URL(input);
    calls.push(url.pathname);
    const fail = (message: string) => new Response(JSON.stringify({ message }), { status: 400 });
    const p = String((JSON.parse(String(init.body)) as { p_code: string }).p_code);
    const g = codes[p];
    if (!g) return fail('NO_CODE');
    if (g.expired) return fail('EXPIRED');
    if (g.maxUses !== null && g.uses >= g.maxUses) return fail('USED_UP');
    if (redeemed.has(p)) return fail('ALREADY');
    redeemed.add(p);
    g.uses++;
    return new Response(JSON.stringify({ code: p, sigils: g.sigils, crystals: g.crystals, keys: g.keys, note: g.note ?? null }), { status: 200 });
  };
  const storage = new MemoryStorageAdapter();
  if (signedIn) storage.write(SESSION_KEY, JSON.stringify({ accessToken: token(ME), refreshToken: 'r', expiresAt: NOW + 3_600_000, userId: ME, email: null }));
  return { gifts: new GiftCodes(new SupabaseClient(ENV, storage, fetchFn, () => NOW)), calls };
}

describe('gift codes', () => {
  it('redeems a code in any case once, and explains every refusal', async () => {
    const { gifts } = service({
      LAUNCH50: { sigils: 50, crystals: 0, keys: 0, maxUses: null, uses: 0, note: 'Thanks for testing!' },
      OLD: { sigils: 5, crystals: 0, keys: 0, maxUses: null, uses: 0, expired: true },
      ONE: { sigils: 5, crystals: 0, keys: 0, maxUses: 1, uses: 1 },
    });
    const gift = await gifts.redeem('  launch50 ');
    expect(gift).toEqual({ code: 'LAUNCH50', sigils: 50, crystals: 0, keys: 0, note: 'Thanks for testing!' });
    await expect(gifts.redeem('LAUNCH50')).rejects.toThrow(/already redeemed/);
    await expect(gifts.redeem('NOPE')).rejects.toThrow(/does not exist/);
    await expect(gifts.redeem('OLD')).rejects.toThrow(/expired/);
    await expect(gifts.redeem('ONE')).rejects.toThrow(/used up/);
  });

  it('checks the shape and sign-in before asking the server', async () => {
    const { gifts, calls } = service({}, false);
    await expect(gifts.redeem('a!')).rejects.toThrow(/3 to 32/);
    await expect(gifts.redeem('LAUNCH50')).rejects.toThrow(/Sign in/);
    expect(calls).toEqual([]);
  });

  it('pays sigils, crystals and keys into the save', () => {
    const sim = makeSim();
    const crystals = sim.state.realmCrystals;
    const keys = sim.state.keys.reduce((a, b) => a + b, 0);
    sim.grantGift({ sigils: 50, crystals: 10, keys: 2 });
    expect(sim.state.vaultSigils).toBe(50);
    expect(sim.state.realmCrystals.eq(crystals.add(10))).toBe(true);
    expect(sim.state.keys.reduce((a, b) => a + b, 0)).toBe(keys + 2);
  });

  it('describes a gift in words', () => {
    expect(describeGift({ sigils: 50, crystals: 0, keys: 0 })).toBe('50 Vault Sigils');
    expect(describeGift({ sigils: 1, crystals: 10, keys: 2 })).toBe('1 Vault Sigil, 10 Realm Crystals and 2 chest keys');
  });
});
