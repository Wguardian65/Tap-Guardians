/**
 * Real-money products, sold only in the iPhone app through Apple's In-App Purchase. The ids must match the products
 * created in App Store Connect (docs/APP_STORE.md, "In-app purchases") and the server's list in
 * supabase/functions/apple-purchase/index.ts. Prices come from Apple (each storefront in its own currency); `usd`
 * is the US price tier, shown nowhere in the game, for docs and tests.
 *
 * Sigil packs are consumables. The Starter and Supporter Packs are non-consumables: Apple sells each once per Apple
 * Account and restores it on a new device.
 */
export type StoreProductKind = 'sigils' | 'starter' | 'supporter';

export interface StoreProductDef {
  id: string;
  kind: StoreProductKind;
  name: string;
  blurb: string;
  usd: number;
  sigils: number;
  crystals: number;
  /** Keys by tier index (0 Wooden ... 3 Golden). */
  keys: { tier: number; count: number }[];
  /** Slash trail added on purchase. */
  trail?: string;
}

export const STORE_PRODUCTS: StoreProductDef[] = [
  { id: 'sigils_50', kind: 'sigils', name: 'Handful of Sigils', blurb: '50 Vault Sigils: one spin.', usd: 1.99, sigils: 50, crystals: 0, keys: [] },
  { id: 'sigils_140', kind: 'sigils', name: 'Pouch of Sigils', blurb: '140 Vault Sigils: a 3-spin pack.', usd: 4.99, sigils: 140, crystals: 0, keys: [] },
  { id: 'sigils_220', kind: 'sigils', name: 'Chest of Sigils', blurb: '220 Vault Sigils: a 5-spin pack.', usd: 7.99, sigils: 220, crystals: 0, keys: [] },
  { id: 'sigils_450', kind: 'sigils', name: 'Hoard of Sigils', blurb: '450 Vault Sigils: two 5-spin packs and change.', usd: 14.99, sigils: 450, crystals: 0, keys: [] },
  { id: 'sigils_950', kind: 'sigils', name: 'Treasury of Sigils', blurb: '950 Vault Sigils: four 5-spin packs and change.', usd: 29.99, sigils: 950, crystals: 0, keys: [] },
  {
    id: 'starter_pack',
    kind: 'starter',
    name: 'Starter Pack',
    blurb: '220 Vault Sigils, 300 Realm Crystals, a Golden Key, 3 Silver Keys and the Trailblazer slash trail. Once per account.',
    usd: 4.99,
    sigils: 220,
    crystals: 300,
    keys: [
      { tier: 3, count: 1 },
      { tier: 2, count: 3 },
    ],
    trail: 'trailblazer',
  },
  {
    id: 'supporter_pack',
    kind: 'supporter',
    name: 'Supporter Pack',
    blurb: 'Forever: +25% gold, double offline earnings time, the Founder title and the Founder Border.',
    usd: 9.99,
    sigils: 0,
    crystals: 0,
    keys: [],
  },
];

export function getStoreProduct(id: string): StoreProductDef | undefined {
  return STORE_PRODUCTS.find((p) => p.id === id);
}

/** The Starter Pack is offered from this stage on (best ever). */
export const STARTER_PACK_STAGE = 25;
