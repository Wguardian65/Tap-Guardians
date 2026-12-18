import { CloudError } from '../cloud/supabase';
import { getStoreProduct } from '../content/storeProducts';
import type { GameController } from '../game/GameController';
import { h, setText, type El } from './dom';

/**
 * Buy cards for In-App Purchases (iPhone app only). Prices come from Apple; buying needs a signed-in player. On the
 * web (no store) nothing here is shown and the callers explain that purchases are in the iPhone app.
 */
export interface StoreCard {
  el: El;
  update(): void;
}

/**
 * `owned` marks a one-time pack as bought; `locked` returns why it cannot be bought yet (shown greyed out), or null.
 */
export function storeCard(
  controller: GameController,
  productId: string,
  toast: (m: string, tone: 'good' | 'warn') => void,
  owned?: () => boolean,
  locked?: () => string | null,
): StoreCard {
  const def = getStoreProduct(productId)!;
  const status = h('span', { class: 'trail-price store-card__status', 'data-testid': `store-status-${productId}` });
  const btn = h('button', { class: 'buy-btn buy-btn--ready store-card__buy', type: 'button', 'data-testid': `store-buy-${productId}` }, ['Buy']) as HTMLButtonElement;
  let busy = false;
  let el: El | undefined;
  const update = (): void => {
    const store = controller.store;
    const price = store?.price(productId) ?? null;
    const has = owned?.() ?? false;
    const lock = has ? null : (locked?.() ?? null);
    btn.disabled = busy || has || !!lock || !store || !store.signedIn || !price;
    setText(btn, has ? 'Owned' : busy ? 'Buying…' : price ? `Buy · ${price}` : 'Buy');
    setText(status, has ? 'Owned' : lock ? lock : !store?.signedIn ? 'Sign in from Settings to buy' : !price ? 'Loading price…' : '');
    el?.classList.toggle('shop-row--locked', !!lock);
  };
  btn.addEventListener('click', () => {
    const store = controller.store;
    if (!store || busy) return;
    busy = true;
    update();
    store
      .buy(productId)
      .then((done) => {
        if (!done) toast('No purchase made.', 'warn');
      })
      .catch((e: unknown) => toast(e instanceof CloudError ? e.message : 'The purchase did not go through. You were not charged twice: try Restore purchases.', 'warn'))
      .finally(() => {
        busy = false;
        update();
      });
  });
  el = h('article', { class: 'companion-card trail-card store-card shop-row', 'data-store-product': productId }, [
    h('span', { class: 'trail-swatch store-card__swatch is-painted', 'aria-hidden': 'true' }, [
      h('img', { src: storeArt(productId), alt: '', loading: 'lazy', decoding: 'async' }),
    ]),
    h('div', { class: 'companion-body' }, [
      h('div', { class: 'companion-head' }, [h('h3', {}, [def.name])]),
      h('p', { class: 'companion-lore' }, [def.blurb]),
      h('div', { class: 'task-meta' }, [status]),
    ]),
    h('div', { class: 'trail-actions' }, [btn]),
  ]);
  update();
  return { el: el!, update };
}

/** The picture on a product's row: the Founder Border, the Trailblazer trail, or a Vault Sigil. */
function storeArt(productId: string): string {
  const base = import.meta.env.BASE_URL;
  if (productId === 'supporter_pack') return `${base}assets/ui/cosmetics/founder-border.webp`;
  if (productId === 'starter_pack') return `${base}assets/fx/trails/trailblazer.webp`;
  return `${base}assets/ui/sigil.webp`;
}

/**
 * "Restore purchases": re-checks what Apple says this Apple Account owns (Apple requires this button). The result
 * is written under the button as well as in a toast, so it is never missed.
 */
export function restoreButton(controller: GameController, toast: (m: string, tone: 'good' | 'warn') => void): El {
  const btn = h('button', { class: 'text-btn store-restore', type: 'button', 'data-testid': 'store-restore' }, ['Restore purchases']) as HTMLButtonElement;
  const note = h('p', { class: 'setting-hint store-restore-note', 'aria-live': 'polite', 'data-testid': 'store-restore-note' });
  const say = (message: string, tone: 'good' | 'warn'): void => {
    setText(note, message);
    toast(message, tone);
  };
  btn.addEventListener('click', () => {
    const store = controller.store;
    if (!store) return;
    btn.disabled = true;
    setText(btn, 'Restoring…');
    setText(note, 'Asking Apple what this Apple Account owns…');
    const timeout = new Promise<never>((_, reject) => window.setTimeout(() => reject(new Error('timeout')), 30_000));
    Promise.race([store.restore(), timeout])
      .then((checked) =>
        say(
          checked > 0
            ? 'Done. Everything bought with this Apple Account is in your game.'
            : 'No purchases found for this Apple Account. Sign in with the account you bought with, then try again.',
          checked > 0 ? 'good' : 'warn',
        ),
      )
      .catch((e: unknown) => say(e instanceof CloudError ? e.message : 'Could not restore right now. Check your connection and try again.', 'warn'))
      .finally(() => {
        btn.disabled = false;
        setText(btn, 'Restore purchases');
      });
  });
  return h('div', { class: 'store-restore-box' }, [btn, note]);
}
