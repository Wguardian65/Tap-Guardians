import type { Props } from './Analytics';

/**
 * Who a session belongs to, so real players can be told apart from test runs in the `events` table. Every event carries
 * `platform` and `test`: a session is a test when an automated browser, a preview or local address, the iPhone simulator
 * or a device marked as a tester's (Settings → More → build number, five taps, or `?tester=1`) is playing.
 */
export type Platform = 'ios' | 'android' | 'web_installed' | 'web';

/** The published website. Any other web address (previews, local builds) counts as testing. */
export const LIVE_HOST = 'tapguardians.vercel.app';
export const TESTER_KEY = 'tap-guardians.tester';

export interface AudienceSignals {
  native: 'ios' | 'android' | null;
  standalone: boolean;
  host: string;
  webdriver: boolean;
  virtualDevice: boolean;
  tester: boolean;
}

export function audienceOf(s: AudienceSignals): { platform: Platform; test: boolean } {
  const platform: Platform = s.native ?? (s.standalone ? 'web_installed' : 'web');
  return { platform, test: s.webdriver || s.virtualDevice || s.tester || (!s.native && s.host !== LIVE_HOST) };
}

export function isTester(): boolean {
  try {
    return localStorage.getItem(TESTER_KEY) === '1';
  } catch {
    return false;
  }
}

export function setTester(on: boolean): void {
  try {
    if (on) localStorage.setItem(TESTER_KEY, '1');
    else localStorage.removeItem(TESTER_KEY);
  } catch {
    /* storage blocked: this visit only counts as it did */
  }
}

/** Reads `?tester=1` (or 0) from the address, for marking a browser without opening Settings. */
export function readTesterLink(search: string): void {
  const v = new URLSearchParams(search).get('tester');
  if (v === '1' || v === '0') setTester(v === '1');
}

export function audienceLabels(signals: Omit<AudienceSignals, 'tester'>): Props {
  return { ...audienceOf({ ...signals, tester: isTester() }) };
}
