import { BALANCE } from '../config/balance';
import { nativeApp } from './native';

const KEY = 'tap-guardians.review-asked';

/** Whether enough time has passed since the last ask (`last` 0: never asked). */
export function reviewDue(last: number, now: number, minDays = BALANCE.review.minDaysBetween): boolean {
  return !(last > 0) || now - last >= minDays * 86_400_000;
}

/**
 * Asks Apple to show its own rating prompt, after a happy moment only. Apple decides whether it appears (at most three
 * times a year per player, never on TestFlight) and tells the game nothing. Does nothing on the web, or in app builds
 * made before it. Returns whether Apple was asked.
 */
export function askForReview(now = Date.now()): boolean {
  const app = nativeApp();
  if (!app?.requestReview) return false;
  try {
    if (!reviewDue(Number(localStorage.getItem(KEY) ?? 0), now)) return false;
    localStorage.setItem(KEY, String(now));
  } catch {
    return false;
  }
  void app.requestReview().catch(() => undefined);
  return true;
}
