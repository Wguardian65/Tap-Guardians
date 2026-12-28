import { isRealmGuardianStage } from '../economy/formulas';
import { BALANCE } from '../config/balance';
import type { GameController } from '../game/GameController';
import type { Analytics } from './Analytics';

/**
 * Which moments of play are recorded. Kept to what answers "where do testers get stuck or stop?":
 * sessions and how long they last, new best stages, boss wins and losses (and parries), Rebirths,
 * Tower climbs, daily rewards, sign-ins and script errors. Nothing typed by the player is recorded.
 */
export function wireAnalytics(controller: GameController, analytics: Analytics): void {
  let started = Date.now();
  let base = { taps: 0, kills: 0 };
  let parries = 0;
  let missedTells = 0;
  let furies = 0;
  let weakPoints = 0;
  let tricksBeaten = 0;
  let tricksMissed = 0;
  let errors = 0;

  const snapshot = () => {
    const s = controller.main.state;
    return { stage: s.stage, best: s.highestStage, rebirths: s.rebirths };
  };

  const beginSession = (kind: 'start' | 'resume') => {
    const s = controller.main.state;
    started = Date.now();
    base = { taps: s.stats.taps, kills: s.stats.kills };
    parries = 0;
    missedTells = 0;
    analytics.track(kind === 'start' ? 'session_start' : 'session_resume', {
      ...snapshot(),
      returning: s.stats.taps > 0,
      installed: window.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true,
      signed_in: controller.cloud?.signedIn ?? false,
      offline_s: controller.offlineReport ? Math.round(controller.offlineReport.elapsedSeconds) : 0,
      width: window.innerWidth,
      height: window.innerHeight,
    });
  };

  const endSession = () => {
    const s = controller.main.state;
    analytics.track('session_end', {
      ...snapshot(),
      seconds: Math.round((Date.now() - started) / 1000),
      taps: s.stats.taps - base.taps,
      kills: s.stats.kills - base.kills,
      parries,
      missed_tells: missedTells,
      furies,
      weak_points: weakPoints,
      tricks_beaten: tricksBeaten,
      tricks_missed: tricksMissed,
    });
  };

  const bind = () => {
    const ev = controller.main.events;
    ev.on('stageAdvanced', ({ to, newHighest }) => {
      if (newHighest && (to <= 10 || to % 10 === 0)) analytics.track('stage_best', { stage: to, rebirths: controller.main.state.rebirths });
    });
    ev.on('monsterKilled', ({ monster }) => {
      if (monster.isBoss && !monster.tower) {
        analytics.track('boss_defeated', { stage: monster.stage, realm_guardian: isRealmGuardianStage(monster.stage, BALANCE) });
      }
    });
    ev.on('bossFailed', ({ reason }) => analytics.track('boss_failed', { stage: controller.main.state.stage, reason }));
    ev.on('bossParried', () => parries++);
    ev.on('furyStarted', () => furies++);
    ev.on('weakPointHit', () => weakPoints++);
    ev.on('bossTrickEnded', ({ beaten }) => (beaten ? tricksBeaten++ : tricksMissed++));
    ev.on('bossTellMissed', () => missedTells++);
    ev.on('rebirthed', ({ rebirths, stage }) => analytics.track('rebirth', { rebirths, stage }));
    ev.on('ascended', ({ ascensions, stars }) => analytics.track('ascend', { ascensions, stars }));
    ev.on('towerEnded', (r) => analytics.track('tower_end', { mode: r.mode, floor: r.floor, reason: r.reason, new_floors: r.newFloors }));
    ev.on('dailyClaimed', ({ day, streak }) => analytics.track('daily_claim', { day, streak }));
    // A new player's first time doing each core thing, with minutes since this device first played: where the first
    // half hour goes, and where players stop.
    ev.on('companionChanged', ({ recruited }) => {
      if (recruited) first('first_companion');
    });
    ev.on('abilityLevelled', () => first('first_ability'));
    ev.on('chestOpened', () => first('first_chest'));
    ev.on('monsterKilled', ({ monster }) => {
      if (monster.isBoss && !monster.tower) first('first_boss');
    });
    ev.on('bossFailed', () => first('first_boss_failed'));
    ev.on('rebirthed', () => first('first_rebirth'));
  };
  const FIRSTS_KEY = 'tap-guardians.firsts';
  const FIRST_SEEN_KEY = 'tap-guardians.first-seen';
  let firsts: string[] = [];
  let firstSeen = Date.now();
  try {
    firsts = JSON.parse(localStorage.getItem(FIRSTS_KEY) ?? '[]') as string[];
    const seen = Number(localStorage.getItem(FIRST_SEEN_KEY));
    if (seen > 0) firstSeen = seen;
    else localStorage.setItem(FIRST_SEEN_KEY, String(firstSeen));
  } catch {
    /* storage blocked: firsts may repeat */
  }
  const first = (name: string) => {
    if (!Array.isArray(firsts) || firsts.includes(name)) return;
    // Players who were already playing before these events existed are not new players: skip their "firsts".
    if (controller.main.state.highestStage > 25 && name !== 'first_rebirth') return;
    firsts.push(name);
    try {
      localStorage.setItem(FIRSTS_KEY, JSON.stringify(firsts));
    } catch {
      /* kept for this visit */
    }
    analytics.track(name, { ...snapshot(), minutes: Math.round((Date.now() - firstSeen) / 60000) });
  };
  bind();
  controller.events.on('reset', () => {
    analytics.track('account_reset', snapshot());
    bind();
  });

  const onError = (message: string) => {
    if (errors++ >= 5) return;
    analytics.track('error', { message: message.slice(0, 200), ...snapshot() });
  };
  window.addEventListener('error', (e) => onError(e.message || 'Script error'));
  window.addEventListener('unhandledrejection', (e) => onError(String((e.reason as { message?: string })?.message ?? e.reason)));

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      endSession();
      void analytics.flush(true);
    } else {
      beginSession('resume');
    }
  });
  window.addEventListener('pagehide', () => void analytics.flush(true));

  beginSession('start');
  analytics.start();
}
