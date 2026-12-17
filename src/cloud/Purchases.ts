import { CloudError, type SupabaseClient } from './supabase';

/** A purchase the game still has to pay (`grant`) or take back after a refund (`revoke`). */
export interface PendingPurchase {
  transactionId: string;
  productId: string;
  kind: 'grant' | 'revoke';
}

const VERIFY_ERRORS: Record<string, string> = {
  SIGN_IN: 'Sign in to buy, so your purchases follow your account.',
  NOT_VERIFIED: 'Apple could not confirm that purchase. If you were charged, use Restore purchases.',
  OTHER_ACCOUNT: 'That purchase belongs to a different Tap Guardians account. Sign in with that account to use it.',
  REFUNDED: 'That purchase was refunded.',
  UNKNOWN_PRODUCT: 'That item is not sold any more.',
};

/**
 * In-App Purchases on the server (supabase/migrations/0011_purchases.sql and supabase/functions/apple-purchase):
 * the server checks each Apple purchase and records it; the game collects pending ones, pays them into the save,
 * saves, and then acknowledges them. Everything needs a signed-in player.
 */
export class Purchases {
  private readonly client: SupabaseClient;

  constructor(client: SupabaseClient) {
    this.client = client;
  }

  get signedIn(): boolean {
    return this.client.session !== null;
  }

  /** The signed-in player's account id: StoreKit's appAccountToken, tying each purchase to this account. */
  get accountId(): string | null {
    return this.client.session?.userId ?? null;
  }

  /** Sends Apple's signed transaction for checking. Resolves when the server has recorded it. */
  async verify(jws: string): Promise<{ transactionId: string; productId: string }> {
    const res = await this.client.edgeFunction('apple-purchase', { method: 'POST', body: JSON.stringify({ jws }) });
    let body: { ok?: boolean; error?: string; transactionId?: string; productId?: string } = {};
    try {
      body = (await res.json()) as typeof body;
    } catch {
      /* no body */
    }
    if (!res.ok || !body.ok) {
      throw new CloudError(VERIFY_ERRORS[body.error ?? ''] ?? 'The purchase could not be checked right now. It is safe: try Restore purchases later.', res.status);
    }
    return { transactionId: String(body.transactionId ?? ''), productId: String(body.productId ?? '') };
  }

  async pending(): Promise<PendingPurchase[]> {
    const rows = await this.client.restJson<unknown>('rpc/pending_purchases', { method: 'POST', body: '{}' }, 'Could not check purchases.');
    if (!Array.isArray(rows)) return [];
    return rows.flatMap((r): PendingPurchase[] => {
      if (!r || typeof r !== 'object') return [];
      const o = r as Record<string, unknown>;
      const transactionId = typeof o.transaction_id === 'string' ? o.transaction_id : '';
      const productId = typeof o.product_id === 'string' ? o.product_id : '';
      const kind = o.kind === 'revoke' ? 'revoke' : o.kind === 'grant' ? 'grant' : null;
      return transactionId && productId && kind ? [{ transactionId, productId, kind }] : [];
    });
  }

  async ack(grants: string[], revokes: string[]): Promise<void> {
    if (!grants.length && !revokes.length) return;
    const res = await this.client.rest('rpc/ack_purchases', { method: 'POST', body: JSON.stringify({ p_grants: grants, p_revokes: revokes }) });
    if (!res.ok) throw new CloudError('Could not confirm purchases.', res.status);
  }

  /** One-time packs the account owns (not refunded). */
  async entitlements(): Promise<{ supporter: boolean; starter: boolean }> {
    const r = await this.client.restJson<Record<string, unknown>>('rpc/my_entitlements', { method: 'POST', body: '{}' }, 'Could not check purchases.');
    return { supporter: r?.supporter === true, starter: r?.starter === true };
  }
}
