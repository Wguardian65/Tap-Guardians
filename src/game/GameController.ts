import { AudioEngine } from '../audio/AudioEngine';
import { BALANCE } from '../config/balance';
import { Emitter } from '../core/events';
import type { BuyMode } from '../economy/formulas';
import { SaveManager, type LoadResult } from '../persistence/SaveManager';
import type { StorageAdapter } from '../persistence/storage';
import { GameSimulation, type TapResult } from '../simulation/GameSimulation';
import { createInitialState, type Settings } from '../simulation/state';

export interface ControllerEvents {
  settingsChanged: { settings: Settings };
  toast: { message: string; tone: 'info' | 'warn' | 'good' };
  saved: { at: number; ok: boolean };
  buyModeChanged: { mode: BuyMode };
  reset: Record<string, never>;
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
  private accumulator = 0;
  private autosaveTimer = 0;
  private saveTimeout: number | null = null;
  private lifecycleInstalled = false;

  constructor(storage: StorageAdapter) {
    this.saves = new SaveManager(storage);
    this.sim = new GameSimulation({ state: createInitialState() });
  }

  boot(): LoadResult {
    const result = this.saves.load();
    this.loadResult = result;
    this.sim = new GameSimulation({ state: result.state });
    this.wireSimulation();
    this.sim.start();
    this.audio.setVolumes(result.state.settings.sfxVolume, result.state.settings.musicVolume);
    if (result.source !== 'primary') this.saveNow();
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
      this.sim.tick(cfg.fixedStepSeconds);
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

  updateSettings(patch: Partial<Settings>): void {
    Object.assign(this.sim.state.settings, patch);
    const s = this.sim.state.settings;
    this.audio.setVolumes(s.sfxVolume, s.musicVolume);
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
    if (this.saveTimeout !== null) {
      window.clearTimeout(this.saveTimeout);
      this.saveTimeout = null;
    }
    const ok = this.saves.save(this.sim.state);
    this.events.emit('saved', { at: Date.now(), ok });
    if (!ok) this.events.emit('toast', { message: 'Could not save progress (storage full or blocked).', tone: 'warn' });
    return ok;
  }

  resetProgress(): void {
    const settings = { ...this.sim.state.settings };
    this.saves.wipe();
    this.sim.events.clear();
    const state = createInitialState();
    state.settings = settings;
    this.sim = new GameSimulation({ state });
    this.wireSimulation();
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
        this.audio.suspend();
      } else {
        this.accumulator = 0;
        this.audio.resume();
      }
    });
    window.addEventListener('pagehide', () => this.saveNow());
  }
}
