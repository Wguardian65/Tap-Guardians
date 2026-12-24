import { BALANCE } from '../config/balance';
import { listenForNativeSignIn, takeNativeSignIn } from './nativeAuth';
import type { GameController } from '../game/GameController';
import { decodeSave, savedAtOf } from '../persistence/saveFormat';
import type { StorageAdapter } from '../persistence/storage';
import { CloudSync, type SaveSummary } from './CloudSync';
import { Analytics } from './Analytics';
import { audienceLabels, readTesterLink } from './audience';
import { Community, type RaidView, type WorldBossView } from './Community';
import { RiftBoards } from './RiftBoards';
import { ArenaOnline } from './ArenaOnline';
import { Moderation } from './Moderation';
import { GiftCodes } from './GiftCodes';
import { Purchases } from './Purchases';
import { StoreService } from './StoreService';
import { nativeApp } from '../platform/native';
import { Leaderboard } from './Leaderboard';
import { wireAnalytics } from './telemetry';
import { cloudEnv, signInMethod, SupabaseClient, type RedirectResult } from './supabase';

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
  let redirect = client.consumeRedirect(location.hash);
  if (redirect.kind !== 'none') {
    // Keep the tokens out of the address bar, history and any shared link.
    history.replaceState(null, '', returnAddress());
  } else {
    // In the iPhone app a sign-in finishes, saves and reloads; report it now.
    redirect = takeNativeSignIn(client.session);
  }
  listenForNativeSignIn(client, () => controller.saveNow());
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
      void board.report(st.highestStage, st.rebirths + st.pastRebirths).catch(() => undefined);
    }
  });
  controller.events.on('saved', ({ ok }) => {
    if (ok) void cloud.maybeUpload();
  });
  document.addEventListener('visibilitychange', () => {
    // A blocked copy (another tab took over) must not sync: adopting or linking here would act for the other tab.
    if (document.visibilityState === 'visible' && cloud.signedIn && !controller.blocked) void cloud.sync();
  });
  setupCommunity(controller, new Community(client, storage), cloud);
  const rift = new RiftBoards(client, storage);
  controller.riftBoards = rift;
  window.setInterval(() => void rift.flush(), 60_000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') void rift.flush();
  });
  controller.arenaOnline = new ArenaOnline(client);
  controller.moderation = new Moderation(client, storage);
  controller.giftCodes = new GiftCodes(client);
  const nativeStore = nativeApp()?.store;
  if (nativeStore) {
    // In-App Purchases (iPhone app): paid into the main save only after the cloud copy has been reconciled.
    let cloudReady = false;
    const store = new StoreService(
      {
        applyPurchase: (t, p) => controller.main.applyPurchase(t, p),
        revokePurchase: (t, p) => controller.main.revokePurchase(t, p),
        syncEntitlements: (owned) => controller.main.syncEntitlements(owned),
        saveNow: () => controller.saveNow(),
        cloudReady: () => cloudReady && !controller.blocked,
        notify: (message, tone) => controller.events.emit('toast', { message, tone }),
      },
      new Purchases(client),
      nativeStore,
    );
    controller.store = store;
    void store.loadPrices();
    cloud.onStatus((status) => {
      if (status.kind === 'synced') {
        cloudReady = true;
        void store.collect().catch(() => undefined);
      } else if (status.kind === 'signedOut' || status.kind === 'conflict') {
        cloudReady = false;
      }
    });
  }
  if (cloud.signedIn && !controller.blocked) void cloud.sync();

  // Play analytics, only in builds testers play (not local development or the browser tests).
  if (!import.meta.env.DEV && import.meta.env.MODE !== 'e2e') {
    const analytics = new Analytics(client, storage, __BUILD__);
    readTesterLink(location.search);
    const app = nativeApp();
    let virtualDevice = false;
    // Answers long before the first batch is sent (half a minute in).
    void app?.virtualDevice?.().then((v) => (virtualDevice = v)).catch(() => undefined);
    analytics.labels = () =>
      audienceLabels({
        native: app?.platform ?? null,
        standalone: window.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true,
        host: location.hostname,
        webdriver: navigator.webdriver === true,
        virtualDevice,
      });
    controller.analytics = analytics;
    wireAnalytics(controller, analytics);
    if (redirect.kind === 'signedIn') analytics.track('sign_in', { method: signInMethod(redirect.session) });
  }
  return redirect;
}

/**
 * Guild Raids and the weekly race: sends each finished raid attempt's score, pays raid tier rewards (this week's
 * and last week's, once each), reports Mythic floors reached in climbs from floor 1, and pays last week's race
 * placing (the database confirms every race payout once). The old passive guild boss no longer collects hits;
 * any left on the device are still sent.
 */
function setupCommunity(controller: GameController, community: Community, cloud: CloudSync): void {
  controller.community = community;
  const bind = () => {
    const ev = controller.main.events;
    ev.on('raidEnded', ({ attemptId, points }) => {
      if (!attemptId) return;
      if (attemptId.startsWith('wb:')) {
        void community
          .finishWorldBossAttempt(attemptId, points)
          .then((view) => payWorldBoss(controller, view))
          .catch(() => undefined); // kept on the device; flushWorldBoss sends it later
        return;
      }
      void community
        .finishRaidAttempt(attemptId, points)
        .then((view) => payRaid(controller, view))
        .catch(() => undefined); // kept on the device; flushRaid sends it later
    });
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
      await community.flushRaid();
      if (community.inGuild) payRaid(controller, await community.myRaid());
      await community.flushWorldBoss();
      payWorldBoss(controller, await community.myWorldBoss().catch(() => null));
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

/** Pays raid tiers this save has not been paid yet: last week's and this week's, for weeks the player attacked. */
export function payRaid(controller: GameController, view: RaidView | null): void {
  if (!view) return;
  const sim = controller.main;
  let paid = 0;
  if (view.prev.attacked) paid += sim.payRaidTiers(view.prev.week, view.prev.cleared);
  if (view.myAttempts > 0) paid += sim.payRaidTiers(view.week, view.tier - 1);
  if (paid <= 0) return;
  controller.saveNow();
  controller.audio.play('discovery');
  controller.events.emit('toast', { message: `Guild Raid: rewards for ${paid} cleared tier${paid === 1 ? '' : 's'} added.`, tone: 'good' });
}

/** Pays the last finished World Boss weekend's cleared tiers, once, to players who attacked it. */
export function payWorldBoss(controller: GameController, view: WorldBossView | null): void {
  if (!view || !view.prev.attacked) return;
  const paid = controller.main.payWorldBossTiers(view.prev.weekend, view.prev.cleared);
  if (paid <= 0) return;
  controller.saveNow();
  controller.audio.play('discovery');
  controller.events.emit('toast', { message: `World Boss: the world cleared ${view.prev.cleared} tier${view.prev.cleared === 1 ? '' : 's'}. Your rewards were added.`, tone: 'good' });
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
