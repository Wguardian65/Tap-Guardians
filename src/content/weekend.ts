import { BALANCE, type BalanceConfig } from '../config/balance';

const DAY_MS = 86_400_000;

/**
 * Weekend boosts run all of Saturday and Sunday in UTC, so every player worldwide shares the same weekend (the
 * same clock the daily and weekly resets use).
 */
export function isWeekend(now: number): boolean {
  const day = new Date(now).getUTCDay();
  return day === 0 || day === 6;
}

/** When the current weekend ends (Monday 00:00 UTC), or the next one starts (Saturday 00:00 UTC). */
export function weekendBoundary(now: number): number {
  const day = new Date(now).getUTCDay();
  const midnight = Math.floor(now / DAY_MS) * DAY_MS;
  if (day === 6) return midnight + 2 * DAY_MS;
  if (day === 0) return midnight + DAY_MS;
  return midnight + (6 - day) * DAY_MS;
}

export function weekendGold(now: number, cfg: BalanceConfig = BALANCE): number {
  return isWeekend(now) ? cfg.weekend.goldMultiplier : 1;
}

export function weekendKeys(now: number, cfg: BalanceConfig = BALANCE): number {
  return isWeekend(now) ? cfg.weekend.keyChanceMultiplier : 1;
}
