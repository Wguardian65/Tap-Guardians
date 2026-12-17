import { describe, expect, it } from 'vitest';
import { StoreService, type StoreHost } from '../../src/cloud/StoreService';
import type { Purchases, PendingPurchase } from '../../src/cloud/Purchases';
import { CloudError } from '../../src/cloud/supabase';
import type { NativeStore, NativeTransaction } from '../../src/platform/native';
import { makeSim } from './helpers';

/** A fake server: verify records, pending lists undelivered, ack marks delivered. */
function fakeServer(account = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee') {
  const rows = new Map<string, { productId: string; delivered: boolean; revoked: boolean; revokeDelivered: boolean }>();
  const acks: string[][] = [];
  const server = {
    signedIn: true,
    accountId: account as string | null,
    refuse: null as CloudError | null,
    async verify(jws: string) {
      if (server.refuse) throw server.refuse;
      const [id, productId] = jws.split('|') as [string, string];
      if (!rows.has(id)) rows.set(id, { productId, delivered: false, revoked: false, revokeDelivered: false });
      return { transactionId: id, productId };
    },
    async pending(): Promise<PendingPurchase[]> {
      return [...rows.entries()].flatMap(([id, r]): PendingPurchase[] =>
        !r.revoked && !r.delivered
          ? [{ transactionId: id, productId: r.productId, kind: 'grant' }]
          : r.revoked && r.delivered && !r.revokeDelivered
            ? [{ transactionId: id, productId: r.productId, kind: 'revoke' }]
            : [],
      );
    },
    async ack(grants: string[], revokes: string[]) {
      acks.push([...grants, ...revokes]);
      for (const g of grants) rows.get(g)!.delivered = true;
      for (const r of revokes) rows.get(r)!.revokeDelivered = true;
    },
    async entitlements() {
      const live = [...rows.values()].filter((r) => !r.revoked);
      return { supporter: live.some((r) => r.productId === 'supporter_pack'), starter: live.some((r) => r.productId === 'starter_pack') };
    },
  };
  return { server: server as unknown as Purchases & typeof server, rows, acks };
}

function fakeApple() {
  const finished: string[] = [];
  let next: NativeTransaction | null = null;
  let listener: ((t: NativeTransaction) => void) | null = null;
  const store: NativeStore & { sell(t: NativeTransaction | null): void; later(t: NativeTransaction): void } = {
    async products(ids) {
      return ids.map((id) => ({ id, price: '$1.99' }));
    },
    async buy() {
      return next;
    },
    async finish(id) {
      finished.push(id);
    },
    async owned() {
      return next ? [next] : [];
    },
    onTransaction(cb) {
      listener = cb;
    },
    sell(t) {
      next = t;
    },
    later(t) {
      listener?.(t);
    },
  };
  return { store, finished };
}

function setup(opts: { saves?: boolean } = {}) {
  const sim = makeSim();
  const notes: string[] = [];
  let saves = 0;
  const host: StoreHost = {
    applyPurchase: (t, p) => sim.applyPurchase(t, p),
    revokePurchase: (t, p) => sim.revokePurchase(t, p),
    syncEntitlements: (o) => sim.syncEntitlements(o),
    saveNow: () => {
      saves++;
      return opts.saves ?? true;
    },
    cloudReady: () => true,
    notify: (m) => notes.push(m),
  };
  const { server, rows, acks } = fakeServer();
  const { store, finished } = fakeApple();
  const service = new StoreService(host, server, store);
  return { sim, service, server, rows, acks, store, finished, notes, saves: () => saves };
}

describe('StoreService (In-App Purchases)', () => {
  it('pays a purchase once: verify, finish with Apple, save, then acknowledge', async () => {
    const t = setup();
    t.store.sell({ transactionId: '1001', productId: 'sigils_220', jws: '1001|sigils_220' });
    expect(await t.service.buy('sigils_220')).toBe(true);
    expect(t.sim.state.vaultSigils).toBe(220);
    expect(t.finished).toEqual(['1001']);
    expect(t.acks).toEqual([['1001']]);
    expect(t.rows.get('1001')!.delivered).toBe(true);
    // Delivered again (StoreKit replays it at launch): nothing more is paid.
    t.rows.get('1001')!.delivered = false;
    await t.service.collect();
    expect(t.sim.state.vaultSigils).toBe(220);
  });

  it('never acknowledges what it could not save, so it is delivered again', async () => {
    const t = setup({ saves: false });
    t.store.sell({ transactionId: '2001', productId: 'sigils_50', jws: '2001|sigils_50' });
    await t.service.buy('sigils_50');
    expect(t.acks).toEqual([]);
    expect(t.rows.get('2001')!.delivered).toBe(false);
  });

  it('a cancelled purchase pays nothing', async () => {
    const t = setup();
    t.store.sell(null);
    expect(await t.service.buy('sigils_50')).toBe(false);
    expect(t.sim.state.vaultSigils).toBe(0);
  });

  it('pays purchases that complete later (Ask to Buy) through the listener', async () => {
    const t = setup();
    t.store.later({ transactionId: '3001', productId: 'sigils_140', jws: '3001|sigils_140' });
    await new Promise((r) => setTimeout(r, 0));
    await t.service.collect();
    expect(t.sim.state.vaultSigils).toBe(140);
  });

  it('finishes purchases the server refuses for good, and keeps others for a retry', async () => {
    const t = setup();
    t.server.refuse = new CloudError('other account', 403);
    t.store.sell({ transactionId: '4001', productId: 'sigils_50', jws: '4001|sigils_50' });
    await expect(t.service.buy('sigils_50')).rejects.toThrow();
    expect(t.finished).toEqual(['4001']);
    t.server.refuse = new CloudError('offline', 0);
    t.store.sell({ transactionId: '4002', productId: 'sigils_50', jws: '4002|sigils_50' });
    await expect(t.service.buy('sigils_50')).rejects.toThrow();
    expect(t.finished).toEqual(['4001']);
  });

  it('takes back a refund the server reports', async () => {
    const t = setup();
    t.store.sell({ transactionId: '5001', productId: 'supporter_pack', jws: '5001|supporter_pack' });
    await t.service.buy('supporter_pack');
    expect(t.sim.state.purchases.supporter).toBe(true);
    t.rows.get('5001')!.revoked = true;
    await t.service.collect();
    expect(t.sim.state.purchases.supporter).toBe(false);
    expect(t.notes.some((n) => /refunded/.test(n))).toBe(true);
  });

  it('Restore purchases brings a Supporter Pack back into a fresh save', async () => {
    const t = setup();
    t.rows.set('6001', { productId: 'supporter_pack', delivered: true, revoked: false, revokeDelivered: false });
    t.store.sell({ transactionId: '6001', productId: 'supporter_pack', jws: '6001|supporter_pack' });
    expect(t.sim.state.purchases.supporter).toBe(false);
    await t.service.restore();
    expect(t.sim.state.purchases.supporter).toBe(true);
  });

  it('needs a signed-in player to buy', async () => {
    const t = setup();
    t.server.accountId = null;
    await expect(t.service.buy('sigils_50')).rejects.toThrow(/Sign in/);
  });
});
