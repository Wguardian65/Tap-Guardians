import { BALANCE } from '../config/balance';
import { secondsUntilReset } from '../content/quests';
import { weekendBoundary } from '../content/weekend';
import { worldBossFor, worldBossWeekend } from '../content/worldBoss';
import { nativeApp, type NativeReminder } from '../platform/native';
import type { GameController } from './GameController';

/** Reminder ids, one per kind, so each new set replaces the last. */
const ID = { offline: 1, daily: 2, arcade: 3, weekend: 4 } as const;

/** Reminders are never sent at night: anything due between 22:00 and 08:00 local time waits until 08:00. */
function daytime(at: number): number {
  const d = new Date(at);
  const hour = d.getHours();
  if (hour >= 8 && hour < 22) return at;
  const next = new Date(d);
  if (hour >= 22) next.setDate(next.getDate() + 1);
  next.setHours(8, 0, 0, 0);
  return next.getTime();
}

/**
 * The reminders to leave on the phone when the game goes to the background, worked out from the main run: offline
 * gold full, the next daily reward (and event present), Arcade energy full, and the weekend's World Boss.
 */
export function plannedReminders(controller: GameController, now = Date.now()): NativeReminder[] {
  const sim = controller.main;
  const s = sim.state;
  const out: NativeReminder[] = [];
  // Tower climbs and raids pause offline earnings, so the offline reminder would be wrong then.
  if (!s.tower && !s.raid) {
    out.push({ id: ID.offline, at: now + sim.offlineCapNow() * 1000, title: 'Your gold is piling up', body: 'Offline earnings are full. Come back to collect them and keep climbing.' });
  }
  const nextDay = now + secondsUntilReset('daily', now) * 1000;
  const daily = sim.dailyStatus();
  const season = sim.seasonEvent;
  const dailyAt = daily.available ? now + 4 * 3600_000 : nextDay;
  out.push({
    id: ID.daily,
    at: dailyAt,
    title: daily.available ? 'Your daily reward is waiting' : 'A new daily reward is ready',
    body: season ? `Claim it, and open today's ${season.name} ${season.event.gift.one}.` : 'Claim it to keep your streak and fill your calendar.',
  });
  const energy = sim.arcadeEnergy;
  const max = BALANCE.arcade.maxEnergy;
  if (energy < max) {
    out.push({ id: ID.arcade, at: now + (max - energy) * BALANCE.arcade.energySeconds * 1000, title: 'Arcade energy is full', body: `${max} plays are ready. Win gold, keys and crystals.` });
  }
  if (!sim.weekendActive) {
    const boss = worldBossFor(worldBossWeekend(weekendBoundary(now))).name;
    out.push({ id: ID.weekend, at: weekendBoundary(now), title: `${boss} has appeared`, body: `The World Boss is here and gold is doubled all weekend.` });
  }
  return out.map((r) => ({ ...r, at: daytime(r.at) })).filter((r) => r.at > now + 60_000);
}

/**
 * Keeps reminders in step with the game: the set is replaced whenever the game goes to the background and cleared
 * when it comes back. Does nothing outside the iPhone app or while the player has reminders off.
 */
export function startReminders(controller: GameController): void {
  const notify = nativeApp()?.notify;
  if (!notify) return;
  const sync = (hidden: boolean) => {
    if (!controller.main.state.settings.reminders) {
      void notify.clear().catch(() => undefined);
      return;
    }
    void (hidden ? notify.schedule(plannedReminders(controller)) : notify.clear()).catch(() => undefined);
  };
  document.addEventListener('visibilitychange', () => sync(document.visibilityState === 'hidden'));
  window.addEventListener('pagehide', () => sync(true));
  sync(false);
}

/** Turns reminders on (asking iOS first) or off. Resolves whether they are on afterwards. */
export async function setReminders(controller: GameController, on: boolean): Promise<boolean> {
  const notify = nativeApp()?.notify;
  if (!notify) return false;
  if (on) {
    const allowed = (await notify.permission().catch(() => 'denied')) === 'granted' || (await notify.request().catch(() => false));
    controller.updateSettings({ reminders: allowed });
    return allowed;
  }
  controller.updateSettings({ reminders: false });
  await notify.clear().catch(() => undefined);
  return false;
}
