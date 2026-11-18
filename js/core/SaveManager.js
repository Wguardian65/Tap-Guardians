import { GAME } from '../config.js';
import { GameState } from './GameState.js';

export class SaveManager {
  constructor(state) {
    this.state = state;
    this.timer = null;
  }

  load() {
    try {
      const raw = localStorage.getItem(GAME.saveKey);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      if (!this.validate(parsed)) {
        const backup = localStorage.getItem(GAME.backupKey);
        if (backup) {
          const b = JSON.parse(backup);
          if (this.validate(b)) {
            this.state.data = GameState.fromJSON(b).data;
            return true;
          }
        }
        return false;
      }
      this.state.data = GameState.fromJSON(this.migrate(parsed)).data;
      return true;
    } catch {
      return false;
    }
  }

  validate(data) {
    return data
      && typeof data === 'object'
      && typeof data.saveVersion === 'number'
      && typeof data.gold === 'number'
      && typeof data.stage === 'number'
      && Number.isFinite(data.gold)
      && Number.isFinite(data.stage);
  }

  migrate(data) {
    // Phase 1: only v1. Future phases bump saveVersion here.
    if (data.saveVersion < 1) data.saveVersion = 1;
    return data;
  }

  save() {
    try {
      const payload = JSON.stringify(this.state.toJSON());
      const existing = localStorage.getItem(GAME.saveKey);
      if (existing) localStorage.setItem(GAME.backupKey, existing);
      localStorage.setItem(GAME.saveKey, payload);
      this.state.data.lastSaveAt = Date.now();
      return true;
    } catch {
      return false;
    }
  }

  startAutosave(ms = GAME.autoSaveMs) {
    this.stopAutosave();
    this.timer = setInterval(() => this.save(), ms);
    window.addEventListener('pagehide', () => this.save());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.save();
    });
  }

  stopAutosave() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  exportSave() {
    return JSON.stringify(this.state.toJSON(), null, 2);
  }

  importSave(text) {
    const parsed = JSON.parse(text);
    if (!this.validate(parsed)) throw new Error('Invalid save');
    this.state.data = GameState.fromJSON(this.migrate(parsed)).data;
    this.state.notify('import');
    this.save();
  }
}
