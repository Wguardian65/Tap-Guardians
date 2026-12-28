import { wireFirstSteps } from './firstSteps';
import type { MenuPlaceId } from '../content/firstSteps';
import { onlineOpponent, type ArenaTeam, type BotOpponent, type Difficulty, type OnlineArenaPlayer } from '../content/arena';
import { ArenaBattle, type ArenaEvent } from '../simulation/arena/ArenaBattle';
import { AudioEngine } from '../audio/AudioEngine';
import { BALANCE } from '../config/balance';
import { Emitter } from '../core/events';
import type { Slot } from '../content/equipment';
import type { ExclusiveCosmeticKind } from '../content/cosmetics';
import type { BuyMode } from '../economy/formulas';
import type { CloudSync } from '../cloud/CloudSync';
import type { Analytics } from '../cloud/Analytics';
import type { Community } from '../cloud/Community';
import type { RiftBoards } from '../cloud/RiftBoards';
import type { ArenaOnline } from '../cloud/ArenaOnline';
import type { Moderation } from '../cloud/Moderation';
import type { GiftCodes, GiftReward } from '../cloud/GiftCodes';
import type { StoreService } from '../cloud/StoreService';
import type { Leaderboard } from '../cloud/Leaderboard';
import { SaveManager, type LoadResult } from '../persistence/SaveManager';
import type { QuestPeriodId } from '../content/quests';
import { getCharacter } from '../content/characters';
import type { ArcadeKind } from '../content/arcade';
import type { TowerMode } from '../content/tower';
import type { VaultSpinCount } from '../content/vaultCatalog';
import type { StorageAdapter } from '../persistence/storage';
import { GameSimulation, type ArcadeReward, type ArenaFoe, type DailyClaim, type OfflineReport, type RebirthPreview, type TapResult } from '../simulation/GameSimulation';
import { createInitialState, type AutoSalvage, type GameState, type Item, type RiftRunEnd, type RiftRunState, type Settings } from '../simulation/state';
import { RiftSimulation } from '../simulation/RiftSimulation';
import { FUSIONS, HEAT_MODS, RIFT, RIFT_STAGES, codexSets, dailyRift, essenceUpgradeCost, getBoon, getChallenge, masteryLevel, riftConfig, weeklyMutator } from '../content/rift';
import { getTitleDef } from '../content/titles';
import { decodeSave, encodeSave } from '../persistence/saveFormat';
import { bestUpgrades } from '../systems/equipment';

export interface ControllerEvents {
  settingsChanged: { settings: Settings };
  toast: { message: string; tone: 'info' | 'warn' | 'good' };
  saved: { at: number; ok: boolean };
  buyModeChanged: { mode: BuyMode };
  reset: Record<string, never>;
  characterChanged: { id: string };
  /** The screen now shows the other game: the Rift or the main game. */
  modeChanged: { mode: GameMode };
  /** Arena fight events from one step, a tap-cast or the opening (empty `events`). */
  arenaEvents: { events: ArenaEvent[] };
  /** This copy of the game has stopped saving and must be reloaded (see `GameController.blocked`). */
  blocked: { reason: BlockReason };
}

/** Why this copy of the game stopped: the game was opened in another tab or window, or the save is from a newer build. */
export type BlockReason = 'otherTab' | 'newerSave';

export type GameMode = 'main' | 'rift';

/** Where a Rift run in progress is saved, apart from the main save. */
export const RIFT_SAVE_KEY = 'tap-guardians.rift';

/**
 * Owns the simulation and everything that is not rendering: the fixed-step clock, saving,
 * lifecycle handling and audio. The Phaser scene and the DOM UI both talk to the game through here.
 */
export class GameController {
  readonly events = new Emitter<ControllerEvents>();
  readonly audio = new AudioEngine();
  readonly saves: SaveManager;
  /** The game on screen: the main game, or the Rift while a run is open. */
  sim: GameSimulation;
  /** Always the main game, whatever is on screen. Saves, cloud, leaderboard and rewards use this. */
  main: GameSimulation;
  /** The open Rift run, while the Rift is on screen. */
  rift: RiftSimulation | null = null;
  mode: GameMode = 'main';
  /** When the Rift was entered, so the main game is credited offline time on return. */
  private riftEnteredAt = 0;
  private readonly storage: StorageAdapter;
  buyMode: BuyMode = 1;
  loadResult: LoadResult | null = null;
  /** Progress credited for time spent away on the most recent boot. The welcome-back screen reads it once. */
  offlineReport: OfflineReport | null = null;
  private accumulator = 0;
  private autosaveTimer = 0;
  private saveTimeout: number | null = null;
  private lifecycleInstalled = false;
  /** Set while the page reloads onto a different save, so the old game cannot write over it. */
  private frozen = false;
  /** Set when this copy must not play on: it never saves again, and the UI asks for a reload. */
  blocked: BlockReason | null = null;
  private readonly tabId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  /** Cloud saves, when this build has a Supabase project and the player may sign in. */
  cloud: CloudSync | null = null;
  /** The public leaderboard, alongside cloud saves. */
  leaderboard: Leaderboard | null = null;
  /** Anonymous play analytics; null in local development, the browser tests and builds without Supabase. */
  analytics: Analytics | null = null;
  /** Guilds and the weekly Tower race, alongside cloud saves. */
  community: Community | null = null;
  /** Rift boards and the guild Rift race, alongside cloud saves. */
  riftBoards: RiftBoards | null = null;
  arenaOnline: ArenaOnline | null = null;
  /** Reporting and hiding other players' names. */
  moderation: Moderation | null = null;
  /** Bumped when online opponents arrive, so the Arena hall can redraw its offers. */
  arenaPoolVersion = 0;
  giftCodes: GiftCodes | null = null;
  /** The iPhone app's In-App Purchase shop; null on the web and in builds without it. */
  store: StoreService | null = null;

  constructor(storage: StorageAdapter) {
    this.saves = new SaveManager(storage);
    this.storage = storage;
    this.sim = new GameSimulation({ state: createInitialState(), bossTells: true, battleFlow: true });
    this.main = this.sim;
  }

  boot(): LoadResult {
    const result = this.saves.load();
    this.loadResult = result;
    if (result.source === 'newer') this.block('newerSave');
    this.sim = new GameSimulation({ state: result.state, bossTells: true, battleFlow: true });
    this.main = this.sim;
    this.wireSimulation();
    this.sim.start();
    // A fight that was running when the page closed counts as a loss, so reloading can't dodge one.
    const abandoned = result.source !== 'newer' && !!this.main.state.arena.pending && !!this.main.finishArenaFight(false);
    this.audio.setVolumes(result.state.settings.sfxVolume, result.state.settings.musicVolume);
    this.audio.setTapSound(result.state.settings.tapSound);
    this.audio.setMusicStyle(result.state.settings.musicStyle);
    this.audio.setMusicTrack(result.state.settings.musicTrack);
    this.offlineReport = result.savedAt !== null ? this.sim.applyOffline((Date.now() - result.savedAt) / 1000) : null;
    if (result.source !== 'primary' || this.offlineReport || abandoned) this.saveNow();
    this.installTabGuard();
    return result;
  }

  /**
   * One copy of the game plays at a time. A newly opened tab or window tells the others, and they stop
   * saving, so two copies can never take turns writing over each other's progress. The older copy already
   * saved when it was hidden, which is what the new one loaded.
   */
  private installTabGuard(): void {
    if (typeof BroadcastChannel === 'undefined') return;
    try {
      const channel = new BroadcastChannel('tap-guardians.tabs');
      channel.onmessage = (e: MessageEvent<{ kind?: string; id?: string }>) => {
        if (e.data?.kind === 'opened' && e.data.id !== this.tabId) this.block('otherTab');
      };
      channel.postMessage({ kind: 'opened', id: this.tabId });
    } catch {
      /* no cross-tab messaging here: carry on as before */
    }
  }

  /** Stops this copy for good: no more saves, no cloud uploads, sound off. The UI shows a reload screen. */
  private block(reason: BlockReason): void {
    if (this.blocked) return;
    this.blocked = reason;
    this.frozen = true;
    if (this.saveTimeout !== null) {
      window.clearTimeout(this.saveTimeout);
      this.saveTimeout = null;
    }
    this.audio.suspend();
    this.events.emit('blocked', { reason });
  }

  private wireSimulation(): void {
    this.sim.events.on('checkpoint', () => this.scheduleSave());
    wireFirstSteps(this.sim);
  }

  /** The player opened a menu place, so it is no longer New. */
  visitMenuPlace(id: MenuPlaceId): void {
    this.main.visitMenuPlace(id);
  }

  get settings(): Settings {
    return this.main.state.settings;
  }

  /** Advances the simulation with a bounded fixed timestep. */
  update(frameSeconds: number): void {
    const cfg = BALANCE.simulation;
    const dt = Math.min(Math.max(0, frameSeconds), cfg.maxFrameSeconds);
    this.accumulator += dt;
    let steps = 0;
    while (this.accumulator >= cfg.fixedStepSeconds && steps < cfg.maxStepsPerFrame) {
      try {
        this.sim.tick(cfg.fixedStepSeconds);
      } catch (error) {
        console.error('Simulation step failed; resetting the battlefield', error);
        this.sim.recoverCombat();
      }
      this.accumulator -= cfg.fixedStepSeconds;
      steps++;
    }
    if (steps === cfg.maxStepsPerFrame) this.accumulator = 0;
    this.stepArena(dt);
    this.autosaveTimer += dt;
    if (this.autosaveTimer >= BALANCE.save.autosaveSeconds) {
      this.autosaveTimer = 0;
      this.saveNow();
    }
  }

  tap(on: { weakPoint?: boolean } = {}): TapResult | null {
    return this.sim.tap(on);
  }

  // ------------------------------------------------------------------ Arena

  /** The Arena fight on screen, if any. Its result is recorded once, when it ends. */
  arena: { battle: ArenaBattle; offer: BotOpponent; recorded: boolean; seed: number; player: ArenaTeam; challenge?: boolean } | null = null;
  /** The last recorded Arena result, for the result card. */
  lastArenaResult: { won: boolean; ratingDelta: number; tokens: number; challenge?: boolean } | null = null;
  private arenaAccumulator = 0;

  /** Spends a fight and sets the battle up. The Arena screen then drives it with taps and casts. */
  /**
   * When the online Arena is available: posts the player's team and rating, then fetches other players' teams
   * near their rating for the offers. Quietly does nothing offline or before the server is set up.
   */
  async refreshArenaOnline(): Promise<void> {
    const online = this.arenaOnline;
    if (!online || online.missing || this.blocked) return;
    const a = this.main.state.arena;
    try {
      if (online.signedIn && !this.main.arenaLockReason()) await online.publish(a.rating, a.best, this.main.arenaTeam().fighters);
      const hidden = this.moderation;
      this.main.setArenaPool((await online.opponents(a.rating)).filter((p) => !hidden?.isHidden(p.id)));
      this.arenaPoolVersion++;
    } catch {
      /* offline or not set up: bots fill every offer */
    }
  }

  startArena(difficulty: Difficulty): ArenaBattle | null {
    const offer = this.main.startArenaFight(difficulty);
    if (!offer) return null;
    const seed = (Date.now() ^ (offer.seed * 2654435761)) >>> 0;
    const player = this.main.arenaTeam();
    const battle = new ArenaBattle(player, offer.team, { seed, bot: offer.skill });
    this.arena = { battle, offer, recorded: false, seed, player };
    this.arenaAccumulator = 0;
    this.saveNow();
    return battle;
  }

  /** Starts a practice challenge against one player's posted team: no rating, tokens or daily fight. */
  startArenaChallenge(p: OnlineArenaPlayer): ArenaBattle | null {
    if (this.arena && !this.arena.recorded) return null;
    const offer = onlineOpponent(p, 'fair', (Date.now() & 0x7fffffff) >>> 0);
    const seed = (Date.now() ^ (offer.seed * 2654435761)) >>> 0;
    const player = this.main.arenaTeam();
    const battle = new ArenaBattle(player, offer.team, { seed, bot: offer.skill });
    this.arena = { battle, offer, recorded: false, seed, player, challenge: true };
    this.arenaAccumulator = 0;
    return battle;
  }

  private foeOf(offer: BotOpponent): ArenaFoe {
    return { name: offer.team.name, guardian: offer.team.fighters[0]?.id ?? '', player: !!offer.online, ...(offer.online ? { id: offer.online.id } : {}) };
  }

  /** Records how a fight ended: a challenge only goes in the history; a ranked fight changes rating and tokens. */
  private recordArena(won: boolean): void {
    const a = this.arena;
    if (!a) return;
    if (a.challenge) {
      this.main.recordArenaChallenge(won, { ...this.foeOf(a.offer), rating: a.offer.rating });
      this.lastArenaResult = { won, ratingDelta: 0, tokens: 0, challenge: true };
      this.saveNow();
      return;
    }
    const r = this.main.finishArenaFight(won, this.foeOf(a.offer));
    this.lastArenaResult = r ? { won, ...r } : null;
    this.saveNow();
    this.afterOnlineFight(a.offer.online?.id, won);
  }

  private stepArena(dt: number): void {
    const a = this.arena;
    if (!a || a.recorded) return;
    const step = BALANCE.arena.stepSeconds;
    this.arenaAccumulator = Math.min(this.arenaAccumulator + dt, step * 10);
    const events: ArenaEvent[] = [];
    while (this.arenaAccumulator >= step && !a.battle.over) {
      events.push(...a.battle.step());
      this.arenaAccumulator -= step;
    }
    this.afterArena(events);
  }

  private afterArena(events: ArenaEvent[]): void {
    const a = this.arena;
    if (!a) return;
    if (events.length) this.events.emit('arenaEvents', { events });
    if (a.battle.over && !a.recorded) {
      a.recorded = true;
      const won = a.battle.winner === 0;
      if (won && !a.challenge) {
        this.main.keepArenaReplay({
          at: Date.now(),
          opponent: a.offer.team.name,
          rating: a.offer.rating,
          seed: a.seed,
          player: a.player,
          enemy: a.offer.team,
          bot: a.offer.skill,
          inputs: [...a.battle.inputs],
        });
      }
      this.recordArena(won);
    }
  }

  /** Tells the server how an attack on another player's team went, then posts the new rating and refreshes. */
  private afterOnlineFight(defender: string | undefined, attackerWon: boolean): void {
    const online = this.arenaOnline;
    if (!online) return;
    const report = defender ? online.report(defender, attackerWon).catch(() => undefined) : Promise.resolve();
    void report.then(() => this.refreshArenaOnline());
  }

  arenaTap(): void {
    this.arena?.battle.tap();
  }

  arenaCast(index: number): boolean {
    const a = this.arena;
    if (!a || a.recorded) return false;
    const events = a.battle.cast(index);
    if (!events.length) return false;
    this.afterArena(events);
    return true;
  }

  /** Leaves the Arena fight; one still running is forfeited. */
  leaveArena(): void {
    const a = this.arena;
    if (a && !a.recorded) {
      a.recorded = true;
      this.recordArena(false);
    }
  }

  /**
   * Redeems a gift code with the server, then adds what it gives to the save and saves at once, so a reload
   * cannot lose it. Throws a CloudError with a sentence for the player when the code is refused.
   */
  async redeemGiftCode(code: string): Promise<GiftReward> {
    if (!this.giftCodes) throw new Error('Gift codes need the online services.');
    const gift = await this.giftCodes.redeem(code);
    this.main.grantGift(gift);
    this.audio.play('discovery');
    this.saveNow();
    return gift;
  }

  /** Parry the boss's wind-up. True when it landed in time. */
  parryBoss(): boolean {
    return this.sim.parryBoss();
  }

  /** The Guardian the player plays as, or null before a starter is picked. */
  get character(): string | null {
    return getCharacter(this.sim.state.cosmetics.character)?.id ?? null;
  }

  /** Switches to another owned Guardian. */
  chooseCharacter(id: string): boolean {
    const ok = this.sim.chooseCharacter(id);
    if (ok) {
      this.audio.play('ui');
      this.events.emit('characterChanged', { id });
      this.saveNow();
    }
    return ok;
  }

  /** Day one: the first Guardian. */
  chooseStarter(id: string): boolean {
    const ok = this.sim.chooseStarter(id);
    if (ok) {
      this.audio.play('discovery');
      this.analytics?.track('starter_picked', { guardian: id });
      this.events.emit('characterChanged', { id });
      this.saveNow();
    }
    return ok;
  }

  setBuyMode(mode: BuyMode): void {
    this.buyMode = mode;
    this.events.emit('buyModeChanged', { mode });
  }

  buyGuardian(): boolean {
    const result = this.sim.buyGuardianLevels(this.buyMode);
    this.audio.play(result ? 'upgrade' : 'denied');
    return result !== null;
  }

  challengeBoss(): boolean {
    const ok = this.sim.challengeBoss();
    if (ok) this.audio.play('ui');
    return ok;
  }

  retreatFromBoss(): boolean {
    return this.sim.retreatFromBoss();
  }

  recruitCompanion(id: string): boolean {
    const ok = this.sim.recruitCompanion(id);
    this.audio.play(ok ? 'upgrade' : 'denied');
    return ok;
  }

  toggleCompanionShown(id: string): boolean {
    const ok = this.sim.toggleCompanionShown(id);
    this.audio.play(ok ? 'ui' : 'denied');
    if (ok) this.saveNow();
    return ok;
  }

  /** Puts a companion team on the battlefield. */
  fieldTeam(id: string): boolean {
    const ok = this.sim.fieldTeam(id);
    this.audio.play(ok ? 'ui' : 'denied');
    if (ok) this.saveNow();
    return ok;
  }

  upgradeCompanion(id: string): boolean {
    const ok = this.sim.upgradeCompanion(id, this.buyMode);
    this.audio.play(ok ? 'upgrade' : 'denied');
    return ok;
  }

  rebirthPreview(): RebirthPreview {
    return this.sim.rebirthPreview();
  }

  rebirth(): boolean {
    const ok = this.sim.rebirth();
    this.audio.play(ok ? 'discovery' : 'denied');
    return ok;
  }

  evolveCompanion(id: string): boolean {
    const ok = this.sim.evolveCompanion(id);
    this.audio.play(ok ? 'discovery' : 'denied');
    return ok;
  }

  ascend(): boolean {
    const ok = this.sim.ascend();
    this.audio.play(ok ? 'discovery' : 'denied');
    return ok;
  }

  buyConstellation(id: string): boolean {
    const ok = this.sim.buyConstellation(id);
    this.audio.play(ok ? 'upgrade' : 'denied');
    return ok;
  }

  upgradePathNode(id: string): boolean {
    const ok = this.sim.upgradePathNode(id);
    this.audio.play(ok ? 'upgrade' : 'denied');
    return ok;
  }

  /** Learns as many levels of a skill as the available points buy; returns how many were learned. */
  upgradePathNodeMax(id: string): number {
    let levels = 0;
    while (levels < 100 && this.sim.upgradePathNode(id)) levels++;
    this.audio.play(levels > 0 ? 'upgrade' : 'denied');
    return levels;
  }

  claimQuest(period: QuestPeriodId, id: string): boolean {
    const crystals = this.sim.claimQuest(period, id);
    this.audio.play(crystals !== null ? 'discovery' : 'denied');
    return crystals !== null;
  }

  /** Claims today's login reward. Saves straight away so a reload cannot pay it twice. */
  claimDaily(): DailyClaim | null {
    const claim = this.sim.claimDaily();
    this.audio.play(claim ? 'discovery' : 'denied');
    if (claim) this.saveNow();
    return claim;
  }

  /** Opens today's seasonal present. Saves straight away so a reload cannot open it twice. */
  openSeasonPresent(): boolean {
    const ok = this.sim.openSeasonPresent();
    this.audio.play(ok ? 'discovery' : 'denied');
    if (ok) this.saveNow();
    return ok;
  }

  claimSeasonMilestone(index: number): boolean {
    const ok = this.sim.claimSeasonMilestone(index);
    this.audio.play(ok ? 'discovery' : 'denied');
    if (ok) this.saveNow();
    return ok;
  }

  claimSeasonBonus(): boolean {
    const ok = this.sim.claimSeasonBonus();
    this.audio.play(ok ? 'discovery' : 'denied');
    if (ok) this.saveNow();
    return ok;
  }

  /** Claims a Bestiary page's crystals (main game). Returns the crystals paid. */
  claimBestiary(id: string): number {
    const crystals = this.main.claimBestiary(id);
    this.audio.play(crystals > 0 ? 'discovery' : 'denied');
    return crystals;
  }

  claimAllBestiary(): number {
    const crystals = this.main.claimAllBestiary();
    this.audio.play(crystals > 0 ? 'discovery' : 'denied');
    return crystals;
  }

  claimAchievement(id: string): boolean {
    const crystals = this.sim.claimAchievement(id);
    this.audio.play(crystals !== null ? 'discovery' : 'denied');
    return crystals !== null;
  }

  claimAllAchievements(): number {
    const crystals = this.sim.claimAllAchievements();
    this.audio.play(crystals > 0 ? 'discovery' : 'denied');
    return crystals;
  }

  startArcade(kind: ArcadeKind): boolean {
    const started = this.sim.startArcade(kind);
    this.audio.play(started ? 'ui' : 'denied');
    return started;
  }

  finishArcade(kind: ArcadeKind, perf: number): ArcadeReward {
    const reward = this.sim.finishArcade(kind, perf);
    this.audio.play(reward.crystals > 0 ? 'discovery' : 'coin');
    return reward;
  }

  startTower(mode: TowerMode, floor?: number): boolean {
    const started = this.sim.startTower(mode, floor);
    this.audio.play(started ? 'ui' : 'denied');
    return started;
  }

  leaveTower(): boolean {
    const left = this.sim.leaveTower();
    this.audio.play(left ? 'ui' : 'denied');
    return left;
  }

  buySlashTrail(id: string): boolean {
    const bought = this.sim.buySlashTrail(id);
    this.audio.play(bought ? 'discovery' : 'denied');
    return bought;
  }

  buyCrystalOffer(id: string): boolean {
    const bought = this.sim.buyCrystalOffer(id);
    this.audio.play(bought ? 'upgrade' : 'denied');
    return bought;
  }

  buyVaultSpins(spins: VaultSpinCount) {
    const items = this.sim.buyVaultSpins(spins);
    this.audio.play(items ? 'discovery' : 'denied');
    return items;
  }

  equipSlashTrail(id: string): boolean {
    const equipped = this.sim.equipSlashTrail(id);
    this.audio.play(equipped ? 'ui' : 'denied');
    return equipped;
  }

  equipExclusiveCosmetic(id: string): boolean {
    const equipped = this.sim.equipExclusiveCosmetic(id);
    this.audio.play(equipped ? 'ui' : 'denied');
    return equipped;
  }

  unequipExclusiveCosmetic(kind: ExclusiveCosmeticKind): boolean {
    const removed = this.sim.unequipExclusiveCosmetic(kind);
    this.audio.play(removed ? 'ui' : 'denied');
    return removed;
  }

  dismissOfflineReport(): void {
    this.offlineReport = null;
  }

  useAbility(id: string): boolean {
    const ok = this.sim.useAbility(id);
    this.audio.play(ok ? 'ability' : 'denied');
    return ok;
  }

  buyAbility(id: string): boolean {
    const ok = this.sim.buyAbility(id);
    this.audio.play(ok ? 'ui' : 'denied');
    return ok;
  }

  equipItem(uid: number): boolean {
    const ok = this.sim.equipItem(uid);
    this.audio.play(ok ? 'ui' : 'denied');
    return ok;
  }

  unequipSlot(slot: Slot): boolean {
    const ok = this.sim.unequipSlot(slot);
    this.audio.play(ok ? 'ui' : 'denied');
    return ok;
  }

  sellItem(uid: number): boolean {
    const gold = this.sim.sellItem(uid);
    this.audio.play(gold ? 'coin' : 'denied');
    return gold !== null;
  }

  sellUnlocked(maxRarity: number): number {
    const { count } = this.sim.sellUnlocked(maxRarity);
    this.audio.play(count > 0 ? 'coin' : 'denied');
    return count;
  }

  toggleLock(uid: number): boolean {
    return this.sim.toggleLock(uid);
  }

  openChest(tier: number, count = 1): Item[] {
    const items = this.sim.openChest(tier, count);
    if (items.length === 0) {
      this.audio.play('denied');
      return items;
    }
    this.audio.play(items.some((i) => i.rarity >= 4) ? 'discovery' : 'coin');
    return items;
  }

  /** Opens every chest the held keys allow, best tier first, as one reveal. */
  openAllChests(): Item[] {
    const items = this.sim.openAllChests();
    this.audio.play(items.length === 0 ? 'denied' : items.some((i) => i.rarity >= 4) ? 'discovery' : 'coin');
    return items;
  }

  /** Equips the best upgrade waiting in the pack for each slot. Returns the items equipped. */
  equipBestUpgrades(): Item[] {
    const picks = bestUpgrades(this.sim.state.inventory, this.sim.state.equipped);
    const done = picks.filter((item) => this.sim.equipItem(item.uid));
    this.audio.play(done.length ? 'ui' : 'denied');
    return done;
  }

  salvageItem(uid: number): number | null {
    const dust = this.sim.salvageItem(uid);
    this.audio.play(dust === null ? 'denied' : 'coin');
    return dust;
  }

  salvageUnlocked(maxRarity: number): { count: number; dust: number } {
    const out = this.sim.salvageUnlocked(maxRarity);
    this.audio.play(out.count > 0 ? 'coin' : 'denied');
    return out;
  }

  upgradeItem(uid: number): boolean {
    const ok = this.sim.upgradeItem(uid);
    this.audio.play(ok ? 'discovery' : 'denied');
    return ok;
  }

  setAutoSalvage(rule: AutoSalvage): void {
    this.sim.setAutoSalvage(rule);
  }

  markSeen(uid?: number): void {
    this.sim.markSeen(uid);
  }

  saveLoadout(index: number): boolean {
    const ok = this.sim.saveLoadout(index);
    this.audio.play(ok ? 'ui' : 'denied');
    return ok;
  }

  equipLoadout(index: number): number {
    const count = this.sim.equipLoadout(index);
    this.audio.play('ui');
    return count;
  }

  clearLoadout(index: number): void {
    this.sim.clearLoadout(index);
  }

  equipSetPieces(setId: string): number {
    const count = this.sim.equipSetPieces(setId);
    this.audio.play(count ? 'ui' : 'denied');
    return count;
  }

  claimCodexMilestone(index: number): boolean {
    const ok = this.sim.claimCodexMilestone(index);
    this.audio.play(ok ? 'discovery' : 'denied');
    return ok;
  }

  updateSettings(patch: Partial<Settings>): void {
    Object.assign(this.main.state.settings, patch);
    if (this.rift) Object.assign(this.rift.state.settings, patch, { autoBoss: true });
    const s = this.main.state.settings;
    this.audio.setVolumes(s.sfxVolume, s.musicVolume);
    this.audio.setTapSound(s.tapSound);
    this.audio.setMusicStyle(s.musicStyle);
    this.audio.setMusicTrack(s.musicTrack);
    this.events.emit('settingsChanged', { settings: s });
    this.scheduleSave();
  }

  scheduleSave(): void {
    if (this.saveTimeout !== null) return;
    this.saveTimeout = window.setTimeout(() => {
      this.saveTimeout = null;
      this.saveNow();
    }, BALANCE.save.debounceMs);
  }

  saveNow(): boolean {
    if (this.frozen) return false;
    if (this.saveTimeout !== null) {
      window.clearTimeout(this.saveTimeout);
      this.saveTimeout = null;
    }
    // While the Rift is open the main save keeps the moment it was left, so a reload credits the time away.
    const ok = this.saves.save(this.main.state, this.mode === 'rift' ? this.riftEnteredAt : Date.now());
    if (this.rift && !this.rift.state.rift?.practice) {
      try {
        this.storage.write(RIFT_SAVE_KEY, encodeSave(this.rift.state));
      } catch {
        /* the main save above is what matters most */
      }
    }
    this.events.emit('saved', { at: Date.now(), ok });
    if (!ok) this.events.emit('toast', { message: 'Could not save progress (storage full or blocked).', tone: 'warn' });
    return ok;
  }

  /** Replaces this device's progress with another save (from the cloud) and restarts on it. */
  adoptSave(raw: string): boolean {
    if (this.frozen) return true;
    if (this.saveTimeout !== null) {
      window.clearTimeout(this.saveTimeout);
      this.saveTimeout = null;
    }
    if (!this.saves.replaceWith(raw)) {
      this.events.emit('toast', { message: 'The cloud save could not be loaded on this device.', tone: 'warn' });
      return false;
    }
    this.frozen = true;
    window.location.reload();
    return true;
  }

  resetProgress(): void {
    const settings = { ...this.main.state.settings };
    this.saves.wipe();
    this.storage.remove(RIFT_SAVE_KEY);
    this.rift?.events.clear();
    this.rift = null;
    this.mode = 'main';
    this.main.events.clear();
    const state = createInitialState();
    state.settings = settings;
    this.sim = new GameSimulation({ state, bossTells: true, battleFlow: true });
    this.main = this.sim;
    this.wireSimulation();
    this.offlineReport = null;
    this.events.emit('reset', {});
    this.sim.start();
    this.saveNow();
  }

  // ---------------------------------------------------------------- Rift Runs

  /** The Rift opens after the main game's first Rebirth. */
  get riftUnlocked(): boolean {
    return this.main.state.rebirths >= RIFT.unlockRebirths || this.main.state.ascensions > 0;
  }

  /** The Rift run saved on this device, if any (finished runs wait here until their summary is closed). */
  savedRiftRun(): GameState | null {
    const raw = this.storage.read(RIFT_SAVE_KEY);
    if (!raw) return null;
    try {
      const state = decodeSave(raw, riftConfig().guardian.maxLevel, riftConfig().stage.monstersPerStage);
      return state.rift ? state : null;
    } catch {
      this.storage.remove(RIFT_SAVE_KEY);
      return null;
    }
  }

  /** Forgets a finished run left on this device (its rewards were paid when it ended). */
  discardRiftRun(): void {
    this.storage.remove(RIFT_SAVE_KEY);
  }

  /** Gives up the saved run without opening it. Essence for the stages cleared is still paid. */
  abandonRiftRun(): void {
    const state = this.savedRiftRun();
    if (state?.rift && !state.rift.over) {
      const sim = new RiftSimulation({ state, profile: this.main.state.riftProfile });
      sim.events.on('riftEnded', ({ end }) => this.bankRift(end));
      sim.abandon();
    }
    this.storage.remove(RIFT_SAVE_KEY);
    this.saveNow();
  }

  /** Whether Heat can be chosen: after the first stage-100 win. */
  get heatUnlocked(): boolean {
    return this.main.state.riftProfile.wins > 0;
  }

  /** Whether today's Daily Rift attempt is still unused. */
  get dailyOpen(): boolean {
    const d = this.main.state.riftProfile.daily;
    return d.day !== dailyRift(Date.now()).day;
  }

  /** Starts today's Daily Rift: one counted attempt, with the day's Guardian (lent if not owned). */
  startDaily(): boolean {
    if (!this.riftUnlocked || !this.dailyOpen || this.mode === 'rift') return false;
    const now = Date.now();
    const state = RiftSimulation.newRun(this.main.state, '', now, { mode: 'daily' });
    const p = this.main.state.riftProfile;
    // The attempt counts from the moment it starts.
    p.daily = { day: dailyRift(now).day, stage: 0, done: false };
    return this.beginRun(state);
  }

  /** Starts a challenge run, once unlocked by the player's best Rift stage. */
  startChallenge(id: string, guardian: string): boolean {
    const def = getChallenge(id);
    if (!def || !this.riftUnlocked || !this.main.ownsGuardian(guardian) || this.main.state.riftProfile.bestStage < def.unlock) return false;
    return this.beginRun(RiftSimulation.newRun(this.main.state, guardian, Date.now(), { mode: 'challenge', challenge: id }));
  }

  /** A run is saved and not finished: only one Rift run at a time (Practice aside). */
  get riftRunActive(): boolean {
    const saved = this.savedRiftRun();
    return !!saved?.rift && !saved.rift.over;
  }

  private beginRun(state: GameState): boolean {
    if (this.riftRunActive) return false;
    this.storage.write(RIFT_SAVE_KEY, encodeSave(state));
    this.main.state.riftProfile.runs++;
    return this.enterRift(state);
  }

  /** Chooses Heat levels for future runs (kept in the Rift record). */
  setHeat(id: string, level: number): void {
    const def = HEAT_MODS.find((m) => m.id === id);
    if (!def || !this.heatUnlocked) return;
    const preset = this.main.state.riftProfile.heatPreset;
    const next = Math.max(0, Math.min(def.max, Math.floor(level)));
    if (next) preset[id] = next;
    else delete preset[id];
    this.scheduleSave();
  }

  setMutator(on: boolean): void {
    this.main.state.riftProfile.mutatorOn = on;
    this.scheduleSave();
  }

  /** Pays a Boon codex set once it is complete. */
  claimCodexSet(id: string): boolean {
    const p = this.main.state.riftProfile;
    const set = codexSets().find((x) => x.id === id);
    if (!set || p.codexClaimed.includes(id)) return false;
    const found = id === 'fusions' ? p.fusions : p.boonsSeen;
    if (!set.ids.every((b) => found.includes(b))) return false;
    p.codexClaimed.push(id);
    p.essence += set.essence;
    p.essenceEarned += set.essence;
    this.audio.play('discovery');
    this.saveNow();
    return true;
  }

  /** Starts a fresh Rift run with `guardian` (any the player owns) and opens it. */
  startRift(guardian: string): boolean {
    if (!this.riftUnlocked || !this.main.ownsGuardian(guardian) || this.riftRunActive) return false;
    const p = this.main.state.riftProfile;
    const now = Date.now();
    const state = RiftSimulation.newRun(this.main.state, guardian, now, {
      heat: this.heatUnlocked ? p.heatPreset : {},
      mutator: p.mutatorOn ? weeklyMutator(now).id : undefined,
    });
    this.storage.write(RIFT_SAVE_KEY, encodeSave(state));
    this.main.state.riftProfile.runs++;
    return this.enterRift(state);
  }

  /** Starts a Practice fight against a Rift Boss the player has reached. Nothing is saved or paid. */
  startPractice(guardian: string, bossId: string): boolean {
    if (!this.riftUnlocked || !this.main.ownsGuardian(guardian)) return false;
    const state = RiftSimulation.newPractice(this.main.state, guardian, bossId);
    return !!state && this.enterRift(state);
  }

  /** Opens the saved Rift run (or `state`) on screen; the main game pauses. */
  enterRift(state: GameState | null = this.savedRiftRun()): boolean {
    if (!state || !this.riftUnlocked) return false;
    if (this.mode === 'rift') return true;
    if (this.main.state.tower) return false;
    this.saveNow();
    state.settings = { ...this.main.state.settings, autoBoss: true };
    const rift = new RiftSimulation({ state, profile: this.main.state.riftProfile });
    rift.events.on('checkpoint', () => this.scheduleSave());
    rift.events.on('riftEnded', ({ end }) => this.bankRift(end));
    rift.events.on('riftNotice', ({ message, tone }) => this.events.emit('toast', { message, tone }));
    if (!state.rift?.practice) rift.events.on('stageAdvanced', () => this.riftBoards?.addStages(1));
    this.rift = rift;
    this.sim = rift;
    this.mode = 'rift';
    this.riftEnteredAt = Date.now();
    this.accumulator = 0;
    rift.start();
    this.events.emit('modeChanged', { mode: 'rift' });
    this.saveNow();
    return true;
  }

  /** Back to the main game. The run (if still going) stays saved; the main game is paid for the time away. */
  leaveRift(): boolean {
    if (this.mode !== 'rift' || !this.rift) return false;
    this.saveNow();
    const run = this.rift.state.rift;
    if (run?.over && !run.practice) this.storage.remove(RIFT_SAVE_KEY);
    this.rift.events.clear();
    this.rift = null;
    this.sim = this.main;
    this.mode = 'main';
    this.accumulator = 0;
    const away = (Date.now() - this.riftEnteredAt) / 1000;
    const report = this.main.applyOffline(away);
    this.main.start();
    this.events.emit('modeChanged', { mode: 'main' });
    if (report && report.gold.gt(0)) this.events.emit('toast', { message: 'Your companions kept fighting while you were in the Rift.', tone: 'good' });
    this.saveNow();
    return true;
  }

  /** After a run's summary: start another with the same Guardian, without leaving the Rift screen. */
  runRiftAgain(): boolean {
    const run = this.rift?.state.rift;
    const guardian = run?.guardian;
    if (!this.rift || !run || !guardian || !run.over) return false;
    this.rift.events.clear();
    this.rift = null;
    this.sim = this.main;
    this.mode = 'main';
    if (run.practice) {
      const again = RiftSimulation.newPractice(this.main.state, guardian, run.practice);
      return !!again && this.enterRift(again);
    }
    this.storage.remove(RIFT_SAVE_KEY);
    // The same kind of run again; after the Daily Rift (one attempt a day), a normal run.
    const own = this.main.ownsGuardian(guardian) ? guardian : (this.main.state.cosmetics.character ?? guardian);
    if (run.mode === 'challenge' && run.challenge) return this.startChallenge(run.challenge, own);
    return this.startRift(own);
  }

  /** A run ended: Essence and crystals go to the main save at once. */
  private bankRift(end: RiftRunEnd): void {
    if (end.practice) {
      this.audio.play(end.reason === 'won' ? 'discovery' : 'denied');
      return;
    }
    const main = this.main.state;
    const p = main.riftProfile;
    p.essence += end.essence;
    p.essenceEarned += end.essence;
    p.bestStage = Math.max(p.bestStage, end.stage);
    if (end.won) p.wins++;
    if (end.crystals > 0) main.realmCrystals = main.realmCrystals.add(end.crystals);
    end.keys?.forEach((n, tier) => {
      if (n > 0 && tier < main.keys.length) main.keys[tier] += n;
    });
    // Titles for the main game.
    const grant = (id: string) => {
      if (!main.titles.includes(id)) {
        main.titles.push(id);
        this.events.emit('toast', { message: `New title: ${getTitleDef(id)?.name ?? id}`, tone: 'good' });
      }
    };
    if (end.won) grant('riftwalker');
    if (end.won && (end.heat ?? 0) >= 10) grant('heatwalker');
    const run = this.rift?.state.rift;
    const challenge = getChallenge(run?.challenge);
    if (end.won && challenge) grant(challenge.title);
    if (run) this.reportRift(run, end);
    if (end.stage >= 150) grant('deep-diver');
    if (Object.values(p.mastery).some((xp) => masteryLevel(xp) >= 5)) grant('riftborn');
    this.audio.play(end.won ? 'discovery' : 'denied');
    this.saveNow();
  }

  /** Posts a finished run to the Rift boards that apply to it (Deep Rift, Heat, Daily, challenge). */
  private reportRift(run: RiftRunState, end: RiftRunEnd): void {
    const boards = this.riftBoards;
    if (!boards?.signedIn) return;
    const build = [...run.fusions.map((id) => FUSIONS.find((f) => f.id === id)?.name ?? id), ...Object.keys(run.boons).map((id) => getBoon(id)?.name ?? id)];
    const post = (board: string) => void boards.report(board, end.stage, end.heat ?? 0, run.guardian, build, run.seconds).catch(() => undefined);
    if (run.mode === 'daily') post('daily');
    else if (run.mode === 'challenge' && run.challenge) post(`ch:${run.challenge}`);
    else {
      if (end.stage > RIFT_STAGES) post('deep');
      if (end.won && (end.heat ?? 0) > 0) post('heat');
    }
    void boards.flush();
  }

  /** Spends Essence on a permanent Rift upgrade. */
  buyRiftUpgrade(id: string): boolean {
    const p = this.main.state.riftProfile;
    const level = p.upgrades[id] ?? 0;
    const cost = essenceUpgradeCost(id, level);
    if (cost === null || p.essence < cost) {
      this.audio.play('denied');
      return false;
    }
    p.essence -= cost;
    p.upgrades[id] = level + 1;
    this.audio.play('ui');
    this.saveNow();
    return true;
  }

  /** Saves when the page is hidden or closed, and pauses audio in the background. */
  installLifecycle(): void {
    if (this.lifecycleInstalled) return;
    this.lifecycleInstalled = true;
    document.addEventListener('visibilitychange', () => {
      if (this.blocked) return;
      if (document.visibilityState === 'hidden') {
        this.saveNow();
        void this.cloud?.maybeUpload(true, true);
        this.audio.suspend();
      } else {
        this.accumulator = 0;
        this.audio.resume();
      }
    });
    window.addEventListener('pagehide', () => {
      if (this.blocked) return;
      this.saveNow();
      void this.cloud?.maybeUpload(true, true);
    });
  }
}
