import { AudioEngine } from '../audio/AudioEngine';
import { BALANCE } from '../config/balance';
import { Emitter } from '../core/events';
import type { Slot } from '../content/equipment';
import type { ExclusiveCosmeticKind } from '../content/cosmetics';
import type { BuyMode } from '../economy/formulas';
import type { CloudSync } from '../cloud/CloudSync';
import type { Analytics } from '../cloud/Analytics';
import type { Community } from '../cloud/Community';
import type { GiftCodes, GiftReward } from '../cloud/GiftCodes';
import type { Leaderboard } from '../cloud/Leaderboard';
import { SaveManager, type LoadResult } from '../persistence/SaveManager';
import type { QuestPeriodId } from '../content/quests';
import { getCharacter } from '../content/characters';
import type { ArcadeKind } from '../content/arcade';
import type { TowerMode } from '../content/tower';
import type { VaultSpinCount } from '../content/vaultCatalog';
import type { StorageAdapter } from '../persistence/storage';
import { GameSimulation, type ArcadeReward, type DailyClaim, type OfflineReport, type RebirthPreview, type TapResult } from '../simulation/GameSimulation';
import { createInitialState, type AutoSalvage, type Item, type Settings } from '../simulation/state';
import { bestUpgrades } from '../systems/equipment';

export interface ControllerEvents {
  settingsChanged: { settings: Settings };
  toast: { message: string; tone: 'info' | 'warn' | 'good' };
  saved: { at: number; ok: boolean };
  buyModeChanged: { mode: BuyMode };
  reset: Record<string, never>;
  characterChanged: { id: string };
}

/**
 * Owns the simulation and everything that is not rendering: the fixed-step clock, saving,
 * lifecycle handling and audio. The Phaser scene and the DOM UI both talk to the game through here.
 */
export class GameController {
  readonly events = new Emitter<ControllerEvents>();
  readonly audio = new AudioEngine();
  readonly saves: SaveManager;
  sim: GameSimulation;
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
  /** Cloud saves, when this build has a Supabase project and the player may sign in. */
  cloud: CloudSync | null = null;
  /** The public leaderboard, alongside cloud saves. */
  leaderboard: Leaderboard | null = null;
  /** Anonymous play analytics; null in local development, the browser tests and builds without Supabase. */
  analytics: Analytics | null = null;
  /** Guilds and the weekly Tower race, alongside cloud saves. */
  community: Community | null = null;
  giftCodes: GiftCodes | null = null;

  constructor(storage: StorageAdapter) {
    this.saves = new SaveManager(storage);
    this.sim = new GameSimulation({ state: createInitialState(), bossTells: true });
  }

  boot(): LoadResult {
    const result = this.saves.load();
    this.loadResult = result;
    this.sim = new GameSimulation({ state: result.state, bossTells: true });
    this.wireSimulation();
    this.sim.start();
    this.audio.setVolumes(result.state.settings.sfxVolume, result.state.settings.musicVolume);
    this.audio.setTapSound(result.state.settings.tapSound);
    this.audio.setMusicStyle(result.state.settings.musicStyle);
    this.audio.setMusicTrack(result.state.settings.musicTrack);
    this.offlineReport = result.savedAt !== null ? this.sim.applyOffline((Date.now() - result.savedAt) / 1000) : null;
    if (result.source !== 'primary' || this.offlineReport) this.saveNow();
    return result;
  }

  private wireSimulation(): void {
    this.sim.events.on('checkpoint', () => this.scheduleSave());
  }

  get settings(): Settings {
    return this.sim.state.settings;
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
    this.autosaveTimer += dt;
    if (this.autosaveTimer >= BALANCE.save.autosaveSeconds) {
      this.autosaveTimer = 0;
      this.saveNow();
    }
  }

  tap(): TapResult | null {
    return this.sim.tap();
  }

  /**
   * Redeems a gift code with the server, then adds what it gives to the save and saves at once, so a reload
   * cannot lose it. Throws a CloudError with a sentence for the player when the code is refused.
   */
  async redeemGiftCode(code: string): Promise<GiftReward> {
    if (!this.giftCodes) throw new Error('Gift codes need the online services.');
    const gift = await this.giftCodes.redeem(code);
    this.sim.grantGift(gift);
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

  upgradePathNode(id: string): boolean {
    const ok = this.sim.upgradePathNode(id);
    this.audio.play(ok ? 'upgrade' : 'denied');
    return ok;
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

  claimAchievement(id: string): boolean {
    const crystals = this.sim.claimAchievement(id);
    this.audio.play(crystals !== null ? 'discovery' : 'denied');
    return crystals !== null;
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
    Object.assign(this.sim.state.settings, patch);
    const s = this.sim.state.settings;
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
    const ok = this.saves.save(this.sim.state);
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
    const settings = { ...this.sim.state.settings };
    this.saves.wipe();
    this.sim.events.clear();
    const state = createInitialState();
    state.settings = settings;
    this.sim = new GameSimulation({ state, bossTells: true });
    this.wireSimulation();
    this.offlineReport = null;
    this.events.emit('reset', {});
    this.sim.start();
    this.saveNow();
  }

  /** Saves when the page is hidden or closed, and pauses audio in the background. */
  installLifecycle(): void {
    if (this.lifecycleInstalled) return;
    this.lifecycleInstalled = true;
    document.addEventListener('visibilitychange', () => {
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
      this.saveNow();
      void this.cloud?.maybeUpload(true, true);
    });
  }
}
