import { NATIVE_AUTH_REDIRECT, nativeApp, type NativeBridge } from '../platform/native';
import type { RedirectResult, Session, SupabaseClient } from './supabase';

/**
 * Sign-in inside the iPhone app. Google (and the email link) open in the system browser sheet and come back to the
 * app through the tapguardians link (NATIVE_AUTH_REDIRECT) with the tokens in its #fragment, like the web redirect.
 * Sign in with Apple uses Apple's own sheet and trades its token with Supabase. After either, the game saves and
 * reloads once, so every part of it (cloud save, guilds, the Arena) starts up signed in, exactly as on the web.
 */

const DONE_KEY = 'tap-guardians.native-signin';

/** How a sign-in the app finished just before reloading went, for the welcome toast; read once. */
export function takeNativeSignIn(session: Session | null): RedirectResult {
  try {
    const raw = sessionStorage.getItem(DONE_KEY);
    if (!raw) return { kind: 'none' };
    sessionStorage.removeItem(DONE_KEY);
    const r = JSON.parse(raw) as { kind: string; message?: string };
    if (r.kind === 'error') return { kind: 'error', message: r.message ?? 'Sign-in did not work.' };
    if (r.kind === 'signedIn' && session) return { kind: 'signedIn', session };
  } catch {
    /* nothing to report */
  }
  return { kind: 'none' };
}

function finish(result: RedirectResult, beforeReload: () => void): void {
  try {
    sessionStorage.setItem(DONE_KEY, JSON.stringify(result.kind === 'error' ? { kind: 'error', message: result.message } : { kind: result.kind }));
  } catch {
    /* the toast is lost; the sign-in itself is kept */
  }
  beforeReload();
  location.reload();
}

const USED_KEY = 'tap-guardians.native-signin-used';

/** A short fingerprint of a returning sign-in link, so the link itself (it holds tokens) is never stored. */
export function linkFingerprint(url: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < url.length; i++) {
    h ^= url.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return `${url.length}:${h.toString(16)}`;
}

/** Remembers which returning sign-in link was already used. */
export interface UsedLinkStore {
  get(): string | null;
  set(value: string): void;
}

const localUsedLinks: UsedLinkStore = {
  get: () => {
    try {
      return localStorage.getItem(USED_KEY);
    } catch {
      return null;
    }
  },
  set: (value) => {
    try {
      localStorage.setItem(USED_KEY, value);
    } catch {
      /* without storage a reload may repeat the sign-in once more; nothing else breaks */
    }
  },
};

/**
 * Listens for the app being opened by a returning sign-in page. iOS hands the app the last link it was opened with
 * again after every reload (Capacitor's launch URL), so a link is used once only: otherwise the game signs in,
 * reloads, sees the same link, signs in again and reloads forever, and a later sign-out would be undone.
 */
export function listenForNativeSignIn(
  client: SupabaseClient,
  beforeReload: () => void,
  n: NativeBridge | null = nativeApp(),
  used: UsedLinkStore = localUsedLinks,
): void {
  if (!n) return;
  n.onUrl((url) => {
    if (!url.startsWith(NATIVE_AUTH_REDIRECT)) return;
    const print = linkFingerprint(url);
    if (used.get() === print) return;
    used.set(print);
    void n.closeAuth();
    const hashAt = url.indexOf('#');
    const queryAt = url.indexOf('?');
    // Supabase puts tokens in the #fragment; an error can come back in either part.
    const part = hashAt >= 0 ? url.slice(hashAt) : queryAt >= 0 ? `#${url.slice(queryAt + 1)}` : '';
    const result = client.consumeRedirect(part);
    if (result.kind === 'none') return;
    finish(result, beforeReload);
  });
}

export function openGoogleSignIn(client: SupabaseClient, n: NativeBridge): Promise<void> {
  return n.openAuth(client.googleSignInUrl(NATIVE_AUTH_REDIRECT));
}

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Runs Sign in with Apple. Resolves false when the player closed Apple's sheet; throws on a real failure. */
export async function appleSignIn(client: SupabaseClient, n: NativeBridge, beforeReload: () => void): Promise<boolean> {
  if (!n.appleSignIn) throw new Error('Sign in with Apple is not available on this device.');
  const raw = Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => b.toString(16).padStart(2, '0')).join('');
  let idToken: string;
  try {
    ({ idToken } = await n.appleSignIn(await sha256Hex(raw)));
  } catch (e) {
    // Closing Apple's sheet is not an error worth showing.
    if (/cancel|1001/i.test(String((e as { message?: string; code?: string })?.message ?? e))) return false;
    throw e;
  }
  const session = await client.signInWithIdToken('apple', idToken, raw);
  finish({ kind: 'signedIn', session }, beforeReload);
  return true;
}
