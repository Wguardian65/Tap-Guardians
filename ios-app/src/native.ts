/**
 * Runs inside the iPhone app before the game: hands the game the few phone features it uses, through
 * `window.__tgNative` (see src/platform/native.ts in the game). Bundled to www/native.js by scripts/prepare.mjs.
 */
import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { Capacitor } from '@capacitor/core';
import { Device } from '@capacitor/device';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { LocalNotifications } from '@capacitor/local-notifications';
import { InAppReview } from '@capacitor-community/in-app-review';
import { SignInWithApple } from '@capacitor-community/apple-sign-in';
import { NativePurchases, PURCHASE_TYPE, type Transaction } from '@capgo/native-purchases';

type HapticKind = 'light' | 'medium' | 'heavy' | 'success' | 'warning';

const pending: string[] = [];
let handler: ((url: string) => void) | null = null;
const deliver = (url: string) => {
  if (handler) handler(url);
  else pending.push(url);
};

void App.addListener('appUrlOpen', (e) => deliver(e.url));
void App.getLaunchUrl()
  .then((r) => {
    if (r?.url) deliver(r.url);
  })
  .catch(() => undefined);

// In-App Purchase: transactions stay unfinished until the game has had the server record them, so a crash or a
// lost connection never loses a purchase (StoreKit delivers it again at the next launch).
type StoreTx = { transactionId: string; productId: string; jws: string };
function toNative(t: Transaction): StoreTx | null {
  return t.jwsRepresentation && !t.revocationDate ? { transactionId: t.transactionId, productId: t.productIdentifier, jws: t.jwsRepresentation } : null;
}
const storeQueue: StoreTx[] = [];
let storeHandler: ((t: StoreTx) => void) | null = null;
if (Capacitor.getPlatform() === 'ios') {
  void NativePurchases.configure({ autoFinishTransactions: false }).catch(() => undefined);
  void NativePurchases.addListener('transactionUpdated', (t) => {
    const n = toNative(t);
    if (!n) return;
    if (storeHandler) storeHandler(n);
    else storeQueue.push(n);
  }).catch(() => undefined);
}

(window as unknown as { __tgNative: unknown }).__tgNative = {
  platform: Capacitor.getPlatform() === 'android' ? 'android' : 'ios',
  openAuth: (url: string) => Browser.open({ url, presentationStyle: 'fullscreen' }),
  closeAuth: () => Browser.close().catch(() => undefined),
  onUrl(cb: (url: string) => void) {
    handler = cb;
    for (const url of pending.splice(0)) cb(url);
  },
  haptic(kind: HapticKind) {
    if (kind === 'success') void Haptics.notification({ type: NotificationType.Success });
    else if (kind === 'warning') void Haptics.notification({ type: NotificationType.Warning });
    else void Haptics.impact({ style: kind === 'heavy' ? ImpactStyle.Heavy : kind === 'medium' ? ImpactStyle.Medium : ImpactStyle.Light });
  },
  store: {
    async products(ids: string[]) {
      const { products } = await NativePurchases.getProducts({ productIdentifiers: ids, productType: PURCHASE_TYPE.INAPP });
      return products.map((p) => ({ id: p.identifier, price: p.priceString }));
    },
    async buy(productId: string, account: string, consumable: boolean) {
      try {
        const t = await NativePurchases.purchaseProduct({
          productIdentifier: productId,
          productType: PURCHASE_TYPE.INAPP,
          quantity: 1,
          appAccountToken: account,
          isConsumable: consumable,
        });
        return toNative(t);
      } catch (e) {
        if (/cancel|pending|deferred/i.test(String((e as { message?: string })?.message ?? e))) return null;
        throw e;
      }
    },
    async finish(transactionId: string) {
      await NativePurchases.finishTransaction({ transactionId });
    },
    async owned() {
      const { purchases } = await NativePurchases.getPurchases({ productType: PURCHASE_TYPE.INAPP });
      return purchases.map(toNative).filter((t): t is NonNullable<typeof t> => t !== null);
    },
    onTransaction(cb: (t: { transactionId: string; productId: string; jws: string }) => void) {
      storeHandler = cb;
      for (const t of storeQueue.splice(0)) cb(t);
    },
  },
  // Reminders: notifications scheduled on the phone itself (no server, no push). The game replaces the whole set
  // each time it goes to the background and clears it when it comes back.
  notify: {
    async permission(): Promise<'granted' | 'denied' | 'prompt'> {
      const p = await LocalNotifications.checkPermissions();
      return p.display === 'granted' ? 'granted' : p.display === 'denied' ? 'denied' : 'prompt';
    },
    async request(): Promise<boolean> {
      const p = await LocalNotifications.requestPermissions();
      return p.display === 'granted';
    },
    async schedule(list: { id: number; at: number; title: string; body: string }[]) {
      const pending = await LocalNotifications.getPending();
      if (pending.notifications.length) await LocalNotifications.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) });
      if (!list.length) return;
      await LocalNotifications.schedule({
        notifications: list.map((n) => ({ id: n.id, title: n.title, body: n.body, schedule: { at: new Date(n.at), allowWhileIdle: true } })),
      });
    },
    async clear() {
      const pending = await LocalNotifications.getPending();
      if (pending.notifications.length) await LocalNotifications.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) });
      await LocalNotifications.removeAllDeliveredNotifications().catch(() => undefined);
    },
  },
  // Apple's own rating prompt. Apple limits how often it appears and never says whether it did.
  requestReview: () => InAppReview.requestReview(),
  virtualDevice: async () => (await Device.getInfo()).isVirtual,
  async appleSignIn(nonce: string) {
    // clientId and redirectURI are only used on the web; on iPhone Apple's own sheet is shown.
    const r = await SignInWithApple.authorize({ clientId: 'com.evravynstudios.tapguardians', redirectURI: '', scopes: 'email', nonce });
    return { idToken: r.response.identityToken };
  },
};
