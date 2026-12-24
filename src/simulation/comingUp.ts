import { MENU_PLACES, MENU_PLACE_LABEL } from '../content/firstSteps';
import type { Decimal } from '../core/bignum';
import type { DailyReward, GameSimulation } from './GameSimulation';

/** What will be waiting when the player comes back: a reason to return, and an honest one. */
export interface ComingUp {
  /** The next daily reward: `ready` when today's is still unclaimed, else tomorrow's. */
  daily: { ready: boolean; day: number; reward: DailyReward };
  /** Gold earned by staying away for the whole offline allowance; null while a Tower climb or raid pauses it. */
  offline: { gold: Decimal; seconds: number } | null;
  /** The next menu place to open, if any is left. */
  unlock: { label: string; stage: number; stagesLeft: number } | null;
}

export function comingUp(sim: GameSimulation): ComingUp {
  const s = sim.state;
  const status = sim.dailyStatus();
  const days = sim.cfg.dailyLogin.days.length;
  const day = status.available ? status.day : (status.day % days) + 1;
  const seconds = sim.offlineCapNow();
  const gold = sim.offlineGold(seconds).floor();
  // The Christmas page only opens during its event, so it is never promised here.
  const next = MENU_PLACES.filter((id) => id !== 'event' && !s.onboarding.menuOpen.includes(id)).sort((a, b) => sim.cfg.menuStages[a] - sim.cfg.menuStages[b])[0];
  return {
    daily: { ready: status.available, day, reward: sim.dailyReward(day) },
    offline: s.tower || s.raid || gold.lte(0) ? null : { gold, seconds },
    unlock: next ? { label: MENU_PLACE_LABEL[next], stage: sim.cfg.menuStages[next], stagesLeft: Math.max(1, sim.cfg.menuStages[next] - s.highestStage) } : null,
  };
}

/** Whether to say this is a good place to stop: well into a visit, stuck on a boss, and not already said today. */
export function restHintDue(p: { visitSeconds: number; stalledSeconds: number; shownToday: boolean }, cfg: { visitMinutes: number; stallMinutes: number }): boolean {
  return !p.shownToday && p.visitSeconds >= cfg.visitMinutes * 60 && p.stalledSeconds >= cfg.stallMinutes * 60;
}
