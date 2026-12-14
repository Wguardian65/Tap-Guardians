import { BALANCE, type BalanceConfig } from '../config/balance';
import { createInitialState, type GameState } from '../simulation/state';
import { decodeSave, encodeSave, SaveError, savedAtOf } from './saveFormat';
import type { StorageAdapter } from './storage';

export const SAVE_KEYS = {
  primary: 'tap-guardians.save',
  backup: 'tap-guardians.save.backup',
  corruptPrefix: 'tap-guardians.save.corrupt.',
} as const;

/** 'newer': the save was written by a newer build. It is left untouched and this build must not play over it. */
export type LoadSource = 'primary' | 'backup' | 'new' | 'newer';

export interface LoadResult {
  state: GameState;
  source: LoadSource;
  /** When the loaded save was written, used to credit offline progress. Null for a new game. */
  savedAt: number | null;
  /** Human readable reason when the primary save could not be used. */
  problem: string | null;
}

/**
 * Versioned local saves with a rolling backup. Every successful write first copies the previous
 * good save into the backup slot, so a corrupted or half-written primary can be recovered.
 */
export class SaveManager {
  private readonly storage: StorageAdapter;
  private readonly cfg: BalanceConfig;
  lastSavedAt = 0;
  lastError: string | null = null;

  constructor(storage: StorageAdapter, cfg: BalanceConfig = BALANCE) {
    this.storage = storage;
    this.cfg = cfg;
  }

  private decode(raw: string): GameState {
    return decodeSave(raw, this.cfg.guardian.maxLevel, this.cfg.stage.monstersPerStage);
  }

  load(): LoadResult {
    const primary = this.storage.read(SAVE_KEYS.primary);
    let problem: string | null = null;
    if (primary !== null) {
      try {
        return { state: this.decode(primary), source: 'primary', savedAt: savedAtOf(primary), problem: null };
      } catch (err) {
        if (isNewerSaveError(err)) {
          // Opened in an older cached copy of the game. The save is fine: leave it exactly where it is.
          return { state: createInitialState(), source: 'newer', savedAt: null, problem: (err as Error).message };
        }
        problem = err instanceof Error ? err.message : 'Unreadable save';
        this.quarantine(primary);
      }
    }
    const backup = this.storage.read(SAVE_KEYS.backup);
    if (backup !== null) {
      try {
        const state = this.decode(backup);
        return { state, source: 'backup', savedAt: savedAtOf(backup), problem: problem ?? 'Primary save missing' };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unreadable backup';
        problem = problem ? `${problem}; backup: ${msg}` : `Backup: ${msg}`;
        this.quarantine(backup);
      }
    }
    return { state: createInitialState(), source: 'new', savedAt: null, problem };
  }

  /** Keeps unreadable saves under a separate key so they are never silently destroyed. */
  private quarantine(raw: string): void {
    try {
      const existing = this.storage.keys().filter((k) => k.startsWith(SAVE_KEYS.corruptPrefix)).sort();
      while (existing.length >= 3) {
        const oldest = existing.shift();
        if (oldest) this.storage.remove(oldest);
      }
      this.storage.write(`${SAVE_KEYS.corruptPrefix}${Date.now()}`, raw);
    } catch {
      /* storage full: nothing more we can do */
    }
  }

  save(state: GameState, now = Date.now()): boolean {
    try {
      const encoded = encodeSave(state, now);
      const previous = this.storage.read(SAVE_KEYS.primary);
      if (previous !== null && previous !== encoded) {
        try {
          this.decode(previous);
          this.storage.write(SAVE_KEYS.backup, previous);
        } catch {
          /* never promote a bad primary into the backup slot */
        }
      }
      this.storage.write(SAVE_KEYS.primary, encoded);
      this.lastSavedAt = now;
      this.lastError = null;
      return true;
    } catch (err) {
      this.lastError = err instanceof Error ? err.message : 'Save failed';
      return false;
    }
  }

  /** The current save exactly as stored, or null before the first save. */
  readRaw(): string | null {
    return this.storage.read(SAVE_KEYS.primary);
  }

  /**
   * Replaces the save with another one (a cloud save). The current save moves to the backup slot.
   * False, and nothing changes, when the new save cannot be read by this build.
   */
  replaceWith(raw: string): boolean {
    try {
      this.decode(raw);
    } catch {
      return false;
    }
    try {
      const previous = this.storage.read(SAVE_KEYS.primary);
      if (previous !== null && previous !== raw) this.storage.write(SAVE_KEYS.backup, previous);
      this.storage.write(SAVE_KEYS.primary, raw);
      return true;
    } catch (err) {
      this.lastError = err instanceof Error ? err.message : 'Save failed';
      return false;
    }
  }

  wipe(): void {
    this.storage.remove(SAVE_KEYS.primary);
    this.storage.remove(SAVE_KEYS.backup);
  }
}

/** True for the error a save from a newer build raises; such a save is valid and must never be set aside. */
export function isNewerSaveError(err: unknown): boolean {
  return err instanceof SaveError && / is newer than this build$/.test(err.message);
}
