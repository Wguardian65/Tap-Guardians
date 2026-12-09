import { BALANCE } from '../config/balance';
import type { GameController } from '../game/GameController';
import { decodeSave, savedAtOf } from '../persistence/saveFormat';
import type { StorageAdapter } from '../persistence/storage';
import { CloudSync, type SaveSummary } from './CloudSync';
import { Analytics } from './Analytics';
import { Leaderboard } from './Leaderboard';
import { wireAnalytics } from './telemetry';
import { cloudEnv, SupabaseClient, type RedirectResult } from './supabase';

/** Reads the progress a save holds, for the "which progress do you want?" choice. */
export function summarizeSave(raw: string): SaveSummary | null {
  try {
    const s = decodeSave(raw, BALANCE.guardian.maxLevel, BALANCE.stage.monstersPerStage);
    return { stage: s.highestStage, rebirths: s.rebirths, taps: s.stats.taps, savedAt: savedAtOf(raw) };
  } catch {
    return null;
  }
}

/** The address a sign-in link or Google sends the player back to: this page, without the #fragment. */
export function returnAddress(): string {
  return `${location.origin}${location.pathname}${location.search}`;
}

/**
 * Turns cloud saves on when the build has a Supabase project, finishes a sign-in the page was
 * opened from, and starts syncing. Returns what the sign-in redirect said, for a welcome toast.
 */
export function setupCloud(controller: GameController, storage: StorageAdapter): RedirectResult {
  const env = cloudEnv();
  if (!env) return { kind: 'none' };
  const client = new SupabaseClient(env, storage);
  const redirect = client.consumeRedirect(location.hash);
  if (redirect.kind !== 'none') {
    // Keep the tokens out of the address bar, history and any shared link.
    history.replaceState(null, '', returnAddress());
  }
  const cloud = new CloudSync(client, {
    readLocal: () => controller.saves.readRaw(),
    summarize: summarizeSave,
    adopt: (raw) => controller.adoptSave(raw),
  }, storage);
  controller.cloud = cloud;
  const board = new Leaderboard(client);
  controller.leaderboard = board;
  let lastUser: string | null = client.session?.userId ?? null;
  cloud.onStatus((status) => {
    const user = client.session?.userId ?? null;
    if (user !== lastUser) {
      board.reset();
      lastUser = user;
    }
    if (status.kind === 'synced') {
      const st = controller.sim.state;
      void board.report(st.highestStage, st.rebirths).catch(() => undefined);
    }
  });
  controller.events.on('saved', ({ ok }) => {
    if (ok) void cloud.maybeUpload();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && cloud.signedIn) void cloud.sync();
  });
  if (cloud.signedIn) void cloud.sync();

  // Play analytics, only in builds testers play (not local development or the browser tests).
  if (!import.meta.env.DEV && import.meta.env.MODE !== 'e2e') {
    const analytics = new Analytics(client, storage, __BUILD__);
    controller.analytics = analytics;
    wireAnalytics(controller, analytics);
    if (redirect.kind === 'signedIn') analytics.track('sign_in', { method: 'google' });
  }
  return redirect;
}
