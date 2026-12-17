import { describe, expect, it } from 'vitest';
import { linkFingerprint, listenForNativeSignIn, type UsedLinkStore } from '../../src/cloud/nativeAuth';
import { NATIVE_AUTH_REDIRECT, type NativeBridge } from '../../src/platform/native';
import type { RedirectResult, SupabaseClient } from '../../src/cloud/supabase';

/** A bridge that hands the game the same link on every "page load", as iOS does with the launch URL. */
function bridge(): NativeBridge & { closed: number } {
  return {
    platform: 'ios',
    closed: 0,
    openAuth: async () => undefined,
    async closeAuth() {
      this.closed++;
    },
    onUrl: () => undefined,
    haptic: () => undefined,
  };
}

function memoryStore(): UsedLinkStore {
  let v: string | null = null;
  return { get: () => v, set: (x) => (v = x) };
}

/** Simulates one page load: listens, then the app delivers `url`. Returns how many sign-ins were consumed. */
function load(url: string, used: UsedLinkStore, consumed: string[]): void {
  const n = bridge();
  let cb: ((u: string) => void) | null = null;
  n.onUrl = (f) => (cb = f);
  const client = {
    consumeRedirect(hash: string): RedirectResult {
      consumed.push(hash);
      return { kind: 'error', message: 'stop before reload' };
    },
  } as unknown as SupabaseClient;
  // finish() reloads the page; in Node there is no location, so stub what it touches.
  const g = globalThis as unknown as { location?: unknown; sessionStorage?: unknown };
  g.location = { reload: () => undefined };
  g.sessionStorage = { setItem: () => undefined, getItem: () => null, removeItem: () => undefined };
  listenForNativeSignIn(client, () => undefined, n, used);
  (cb as unknown as (u: string) => void)(url);
}

describe('native sign-in links', () => {
  const link = `${NATIVE_AUTH_REDIRECT}#access_token=a.b.c&refresh_token=r1&expires_in=3600`;

  it('uses a returning sign-in link once, even when the app hands it over again after each reload', () => {
    const used = memoryStore();
    const consumed: string[] = [];
    load(link, used, consumed);
    load(link, used, consumed);
    load(link, used, consumed);
    expect(consumed).toHaveLength(1);
  });

  it('still uses a new sign-in link afterwards', () => {
    const used = memoryStore();
    const consumed: string[] = [];
    load(link, used, consumed);
    load(`${NATIVE_AUTH_REDIRECT}#access_token=x.y.z&refresh_token=r2&expires_in=3600`, used, consumed);
    expect(consumed).toHaveLength(2);
  });

  it('ignores links that are not sign-in returns', () => {
    const used = memoryStore();
    const consumed: string[] = [];
    load('com.evravynstudios.tapguardians://other', used, consumed);
    expect(consumed).toHaveLength(0);
    expect(used.get()).toBeNull();
  });

  it('fingerprints without keeping the tokens', () => {
    const fp = linkFingerprint(link);
    expect(fp).not.toContain('r1');
    expect(fp).not.toBe(linkFingerprint(link + 'x'));
  });
});
