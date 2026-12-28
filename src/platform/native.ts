/**
 * The bridge to the phone when the game runs inside the iPhone app (ios-app/). The app's own script
 * (ios-app/src/native.ts, built with the Capacitor plugins) sets `window.__tgNative` before the game starts; on the web
 * it is absent and everything here does nothing. The game never imports Capacitor itself, so the web build is unchanged.
 */

export type HapticKind = 'light' | 'medium' | 'heavy' | 'success' | 'warning';

export interface NativeBridge {
  platform: 'ios' | 'android';
  /** Opens a sign-in page in the system browser sheet (Google refuses sign-in inside an app's web view). */
  openAuth(url: string): Promise<void>;
  closeAuth(): Promise<void>;
  /** Calls back with each tapguardians link the app was opened with (sign-in returning), including at launch. */
  onUrl(cb: (url: string) => void): void;
  haptic(kind: HapticKind): void;
  /** Native Sign in with Apple; `nonce` is the SHA-256 (hex) of the raw nonce later sent to Supabase. */
  appleSignIn?(nonce: string): Promise<{ idToken: string }>;
  /** In-App Purchase (StoreKit 2), in the iPhone app only. Absent on builds made before purchases. */
  store?: NativeStore;
  /** Reminders scheduled on the phone. Absent on builds made before reminders. */
  notify?: NativeNotify;
  /** Asks Apple to show its rating prompt (it decides whether to). Absent on builds made before it. */
  requestReview?(): Promise<void>;
  /** True on a simulator, so its sessions are not counted as players. Absent on older builds. */
  virtualDevice?(): Promise<boolean>;
}

export interface NativeReminder {
  /** Stable per kind, so a new set replaces the old one. */
  id: number;
  /** When to show it (ms since epoch). */
  at: number;
  title: string;
  body: string;
}

export interface NativeNotify {
  permission(): Promise<'granted' | 'denied' | 'prompt'>;
  /** Shows iOS's permission prompt (only the first time); true when allowed. */
  request(): Promise<boolean>;
  /** Replaces every pending reminder with this set. */
  schedule(list: NativeReminder[]): Promise<void>;
  /** Cancels pending reminders and clears delivered ones. */
  clear(): Promise<void>;
}

/** A purchase Apple completed: its signed record (JWS) for the server to check, and ids. */
export interface NativeTransaction {
  transactionId: string;
  productId: string;
  jws: string;
}

export interface NativeStore {
  /** Apple's localized prices for these product ids (missing ids are not on sale). */
  products(ids: string[]): Promise<{ id: string; price: string }[]>;
  /**
   * Shows Apple's purchase sheet. `account` is the player's account id (StoreKit's appAccountToken). Resolves null when
   * the player cancelled or the purchase is waiting for approval (Ask to Buy); it then arrives through onTransaction.
   */
  buy(productId: string, account: string, consumable: boolean): Promise<NativeTransaction | null>;
  /** Tells Apple the purchase was delivered; call only after the server recorded it. */
  finish(transactionId: string): Promise<void>;
  /** Purchases Apple still owes this device: unfinished ones and one-time packs (Restore purchases). */
  owned(): Promise<NativeTransaction[]>;
  /** Purchases that complete later (approved Ask to Buy, interrupted purchases, delivered at launch). */
  onTransaction(cb: (t: NativeTransaction) => void): void;
}

/** Where sign-in pages send the player back to inside the app. Must be listed in Supabase's redirect URLs. */
export const NATIVE_AUTH_REDIRECT = 'com.evravynstudios.tapguardians://auth-callback';

export function nativeApp(): NativeBridge | null {
  const n = (globalThis as { __tgNative?: NativeBridge }).__tgNative;
  return n && typeof n.haptic === 'function' ? n : null;
}

const HAPTICS_KEY = 'tap-guardians.haptics';

/** Vibration on taps and big moments, on unless the player turned it off (kept outside the save, per device). */
export function hapticsEnabled(): boolean {
  try {
    return localStorage.getItem(HAPTICS_KEY) !== '0';
  } catch {
    return true;
  }
}

export function setHapticsEnabled(on: boolean): void {
  try {
    localStorage.setItem(HAPTICS_KEY, on ? '1' : '0');
  } catch {
    /* storage blocked: lasts this session */
  }
}

let lastLight = 0;

/** A short vibration in the app; taps are spaced out so fast tapping doesn't turn into a buzz. */
export function haptic(kind: HapticKind): void {
  const n = nativeApp();
  if (!n || !hapticsEnabled()) return;
  if (kind === 'light') {
    const now = performance.now();
    if (now - lastLight < 70) return;
    lastLight = now;
  }
  try {
    n.haptic(kind);
  } catch {
    /* no haptics on this device */
  }
}
