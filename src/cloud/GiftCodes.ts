import { CloudError, type SupabaseClient } from './supabase';

/** What a gift code gives, as the database returned it. */
export interface GiftReward {
  code: string;
  sigils: number;
  crystals: number;
  keys: number;
  note: string | null;
}

const MESSAGES: Record<string, string> = {
  SIGN_IN: 'Sign in with Google first (Account, just above).',
  NO_CODE: 'That code does not exist or is no longer active.',
  EXPIRED: 'That code has expired.',
  USED_UP: 'That code has been used up.',
  ALREADY: 'You have already redeemed that code.',
};

/** Letters, numbers and dashes, 3 to 32 of them, any case. */
export const GIFT_CODE_RE = /^[A-Za-z0-9-]{3,32}$/;

/**
 * Gift codes, through the checked database function in supabase/migrations/0004_gift_codes.sql. The database decides
 * whether a code is good and pays each account once; this class only asks and turns its answers into sentences.
 */
export class GiftCodes {
  private readonly client: SupabaseClient;

  constructor(client: SupabaseClient) {
    this.client = client;
  }

  get signedIn(): boolean {
    return this.client.session !== null;
  }

  async redeem(raw: string): Promise<GiftReward> {
    const code = raw.trim().toUpperCase();
    if (!GIFT_CODE_RE.test(code)) throw new CloudError('Codes are 3 to 32 letters, numbers or dashes.', 400);
    if (!this.signedIn) throw new CloudError(MESSAGES.SIGN_IN!, 401);
    await this.client.ensureFresh();
    const res = await this.client.rest('rpc/redeem_gift_code', { method: 'POST', body: JSON.stringify({ p_code: code }) });
    if (!res.ok) {
      let body: { message?: string } = {};
      try {
        body = (await res.json()) as typeof body;
      } catch {
        /* no body */
      }
      const known = MESSAGES[body.message ?? ''];
      throw new CloudError(known ?? 'The gift service did not answer. Try again in a moment.', res.status);
    }
    const r = (await res.json()) as Partial<GiftReward>;
    const n = (v: unknown, max: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0);
    return {
      code: typeof r.code === 'string' ? r.code : code,
      sigils: n(r.sigils, 100_000),
      crystals: n(r.crystals, 100_000),
      keys: n(r.keys, 100),
      note: typeof r.note === 'string' && r.note ? r.note : null,
    };
  }
}
