import { getStoreProduct, STORE_PRODUCTS } from '../content/storeProducts';
import type { NativeStore, NativeTransaction } from '../platform/native';
import { CloudError } from './supabase';
import type { Purchases } from './Purchases';

/** What the store needs from the game: the main simulation's purchase rules and an immediate save. */
export interface StoreHost {
  applyPurchase(transactionId: string, productId: string): boolean;
  revokePurchase(transactionId: string, productId: string): boolean;
  syncEntitlements(owned: { supporter: boolean; starter: boolean }): boolean;
  /** Saves now; true when the save was written. */
  saveNow(): boolean;
  /** The cloud copy has been reconciled this session (never pay into a save that may be replaced by the cloud's). */
  cloudReady(): boolean;
  notify(message: string, tone: 'good' | 'warn'): void;
}

/**
 * The iPhone app's shop: Apple's purchase sheet (NativeStore), the server check (Purchases) and paying into the save.
 *
 * Order matters so nothing is ever lost or paid twice:
 *   1. Apple completes a purchase (left unfinished);
 *   2. the server checks Apple's signature and records it (`verify`), then the purchase is finished with Apple;
 *   3. `collect` fetches everything recorded but not yet delivered, pays it into the save, saves, and only then
 *      acknowledges it. A crash before the acknowledgement just delivers it again, and the save's list of paid
 *      transaction ids makes the second delivery change nothing.
 */
export class StoreService {
  private readonly host: StoreHost;
  private readonly purchases: Purchases;
  private readonly store: NativeStore;
  private readonly prices = new Map<string, string>();
  private collecting: Promise<void> | null = null;
  private listeners: (() => void)[] = [];

  constructor(host: StoreHost, purchases: Purchases, store: NativeStore) {
    this.host = host;
    this.purchases = purchases;
    this.store = store;
    store.onTransaction((t) => void this.deliver(t).catch(() => undefined));
  }

  get signedIn(): boolean {
    return this.purchases.signedIn;
  }

  /** Apple's price for a product in the player's currency, once loaded. */
  price(productId: string): string | null {
    return this.prices.get(productId) ?? null;
  }

  onChange(cb: () => void): void {
    this.listeners.push(cb);
  }

  private changed(): void {
    for (const cb of this.listeners) cb();
  }

  async loadPrices(): Promise<void> {
    try {
      const list = await this.store.products(STORE_PRODUCTS.map((p) => p.id));
      for (const p of list) this.prices.set(p.id, p.price);
      this.changed();
    } catch {
      /* no prices yet: the buttons stay disabled */
    }
  }

  /** Buys a product. Resolves true when it was paid into the save, false when cancelled or still pending. */
  async buy(productId: string): Promise<boolean> {
    const def = getStoreProduct(productId);
    const account = this.purchases.accountId;
    if (!def) throw new CloudError('That item is not sold any more.', 400);
    if (!account) throw new CloudError('Sign in to buy, so your purchases follow your account.', 401);
    const t = await this.store.buy(productId, account, def.kind === 'sigils');
    if (!t) return false;
    await this.deliver(t);
    return true;
  }

  /** Server check, finish with Apple, then pay. */
  private async deliver(t: NativeTransaction): Promise<void> {
    try {
      await this.purchases.verify(t.jws);
    } catch (e) {
      // Refused for good (another account, refunded, unknown item): finish it so Apple stops offering it again.
      // Anything else (offline, server down) stays unfinished and is retried at the next launch.
      if (e instanceof CloudError && (e.status === 403 || e.status === 409 || e.status === 400)) await this.store.finish(t.transactionId).catch(() => undefined);
      throw e;
    }
    await this.store.finish(t.transactionId).catch(() => undefined);
    await this.collect();
  }

  /** Pays everything the server has recorded and not yet delivered (and takes back refunds). */
  collect(): Promise<void> {
    if (!this.collecting) {
      this.collecting = this.collectOnce().finally(() => {
        this.collecting = null;
      });
    }
    return this.collecting;
  }

  private async collectOnce(): Promise<void> {
    if (!this.purchases.signedIn || !this.host.cloudReady()) return;
    const pending = await this.purchases.pending();
    if (!pending.length) return;
    const grants: string[] = [];
    const revokes: string[] = [];
    let paid = 0;
    for (const p of pending) {
      if (p.kind === 'grant') {
        if (this.host.applyPurchase(p.transactionId, p.productId)) paid++;
        grants.push(p.transactionId);
      } else {
        this.host.revokePurchase(p.transactionId, p.productId);
        revokes.push(p.transactionId);
      }
    }
    if (!this.host.saveNow()) return; // not saved: leave them pending, delivered again next time
    await this.purchases.ack(grants, revokes);
    if (paid) this.host.notify(paid === 1 ? `${getStoreProduct(pending.find((p) => p.kind === 'grant')!.productId)?.name ?? 'Purchase'} added. Thank you!` : `${paid} purchases added. Thank you!`, 'good');
    if (revokes.length) this.host.notify('A refunded purchase was taken back.', 'warn');
    this.changed();
  }

  /** Restore purchases: re-checks what Apple says this device owns, collects, and restores one-time packs. */
  async restore(): Promise<number> {
    if (!this.purchases.signedIn) throw new CloudError('Sign in with the account you bought with, then restore.', 401);
    const owned = await this.store.owned();
    let checked = 0;
    for (const t of owned) {
      try {
        await this.purchases.verify(t.jws);
        await this.store.finish(t.transactionId).catch(() => undefined);
        checked++;
      } catch {
        /* another account's purchase, or offline: skip it */
      }
    }
    await this.collect();
    const restored = this.host.syncEntitlements(await this.purchases.entitlements());
    if (restored) this.host.saveNow();
    this.changed();
    return checked;
  }
}
