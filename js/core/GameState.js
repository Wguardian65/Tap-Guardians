import { BALANCE, GAME } from '../config.js';

/** Central mutable state for Shatterborn. Systems mutate this; UI reads it. */
export function createInitialState() {
  return {
    saveVersion: 1,
    gameVersion: GAME.version,
    playerName: BALANCE.playerName,
    playerLevel: BALANCE.playerLevel,
    tapDamage: BALANCE.tapDamage,
    gold: BALANCE.startingGold,
    aetherGems: BALANCE.startingAether,
    soulShards: BALANCE.startingSoulShards,
    stage: 1,
    highestStage: 1,
    monstersDefeatedOnStage: 0,
    totalMonstersDefeated: 0,
    totalBossesDefeated: 0,
    totalTaps: 0,
    totalGoldEarned: 0,
    pendingBossStage: null,
    upgradeQtyMode: 1,
    regionId: 'forgotten_forest',
    settings: {
      screenShake: true,
      damageNumbers: true,
      particles: true,
      musicVolume: 0.6,
      sfxVolume: 0.8,
    },
    lastSaveAt: Date.now(),
  };
}

export class GameState {
  constructor(data = createInitialState()) {
    const base = createInitialState();
    this.data = {
      ...base,
      ...data,
      settings: { ...base.settings, ...(data.settings || {}) },
    };
    // Migrate older Phase 1 saves
    if (this.data.pendingBossStage === undefined) this.data.pendingBossStage = null;
    if (this.data.upgradeQtyMode === undefined) this.data.upgradeQtyMode = 1;
    if (this.data.totalBossesDefeated === undefined) this.data.totalBossesDefeated = 0;
    this.listeners = new Set();
  }

  get raw() {
    return this.data;
  }

  onChange(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  notify(reason = 'update') {
    for (const fn of this.listeners) fn(this.data, reason);
  }

  patch(partial, reason = 'update') {
    Object.assign(this.data, partial);
    this.notify(reason);
  }

  addGold(amount) {
    const gained = Math.max(0, Math.floor(amount));
    this.data.gold += gained;
    this.data.totalGoldEarned += gained;
    this.notify('gold');
    return gained;
  }

  spendGold(amount) {
    const cost = Math.floor(amount);
    if (this.data.gold < cost) return false;
    this.data.gold -= cost;
    this.notify('gold');
    return true;
  }

  recordTap() {
    this.data.totalTaps += 1;
    this.notify('tap');
  }

  toJSON() {
    return {
      ...this.data,
      lastSaveAt: Date.now(),
      gameVersion: GAME.version,
    };
  }

  static fromJSON(json) {
    if (!json || typeof json !== 'object') return new GameState();
    return new GameState(json);
  }
}
