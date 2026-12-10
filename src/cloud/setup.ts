import { BALANCE } from '../config/balance';
import type { GameController } from '../game/GameController';
import { decodeSave, savedAtOf } from '../persistence/saveFormat';
import type { StorageAdapter } from '../persistence/storage';
import { CloudSync, type SaveSummary } from './CloudSync';
import { Analytics } from './Analytics';
import { Community } from './Community';
import { RiftBoards } from './RiftBoards';
import { GiftCodes } from './GiftCodes';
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
      const st = controller.main.state;
      void board.report(st.highestStage, st.rebirths).catch(() => undefined);
    }
  });
  controller.events.on('saved', ({ ok }) => {
    if (ok) void cloud.maybeUpload();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && cloud.signedIn) void cloud.sync();
  });
  setupCommunity(controller, new Community(client, storage), cloud);
  const rift = new RiftBoards(client, storage);
  controller.riftBoards = rift;
  window.setInterval(() => void rift.flush(), 60_000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') void rift.flush();
  });
  controller.giftCodes = new GiftCodes(client);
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

/**
 * Guild boss hits and the weekly race: counts hits as monsters fall, sends them every minute and when
 * the page is hidden, reports Mythic floors reached in climbs from floor 1, and pays last week's race
 * placing and nothing twice (the database confirms every payout once).
 */
function setupCommunity(controller: GameController, community: Community, cloud: CloudSync): void {
  controller.community = community;
  const cfg = BALANCE.community;
  const bind = () => {
    const ev = controller.main.events;
    ev.on('monsterKilled', ({ monster }) => community.addHits(monster.isBoss ? cfg.guildBoss.bossHits : cfg.guildBoss.killHits));
    ev.on('towerFloorCleared', ({ mode, floor }) => {
      if (mode === 'mythic' && controller.main.state.tower?.startFloor === 1) void community.reportRaceFloor(floor);
    });
  };
  bind();
  controller.events.on('reset', bind);

  let checkedFor: string | null = null;
  const onSignedIn = async () => {
    const user = community.client.session?.userId ?? null;
    if (!user || user === checkedFor) return;
    checkedFor = user;
    try {
      await community.myGuild();
      // Kills made by companions while the player was away count too.
      if (controller.offlineReport) community.addHits(controller.offlineReport.kills * cfg.guildBoss.killHits);
      const result = await community.claimRaceReward();
      if (result) payRace(controller, result.rank, result.floor);
    } catch {
      checkedFor = null; // try again after the next sync
    }
  };
  cloud.onStatus((s) => {
    if (s.kind === 'synced') void onSignedIn();
    if (s.kind === 'signedOut') {
      checkedFor = null;
      community.inGuild = false;
    }
  });
  window.setInterval(() => void community.flushHits(), 60_000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') void community.flushHits();
  });
}

function payRace(controller: GameController, rank: number, floor: number): void {
  const race = BALANCE.community.towerRace;
  const crystals = (race.prizes[rank - 1] ?? 0) + race.racerCrystals;
  controller.main.grantReward({ crystals, keys: race.racerKeys, keyMinTier: race.racerKeyMinTier });
  controller.saveNow();
  const place = rank <= race.prizes.length ? `You placed #${rank}` : `You finished #${rank}`;
  controller.events.emit('toast', {
    message: `Last week's Tower race: ${place} (floor ${floor}). +${crystals} Realm Crystals and a key.`,
    tone: 'good',
  });
}
