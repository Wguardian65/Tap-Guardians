import { BALANCE } from '../config.js';

export class OfflineSystem {
  constructor(state) {
    this.state = state;
  }

  /** Call on boot after load. Returns reward summary or null. */
  claim(totalHeroDps, offlineMult = 1) {
    const d = this.state.data;
    const last = d.lastSaveAt || Date.now();
    let elapsedMs = Date.now() - last;
    if (elapsedMs < 0) elapsedMs = 0;
    const capMs = BALANCE.offlineCapHours * 3600_000;
    const ms = Math.min(elapsedMs, capMs);
    if (ms < 15_000) return null; // ignore tiny gaps

    // Do not auto-clear bosses; gold only from hero DPS estimate
    const hours = ms / 3600_000;
    const gold = Math.floor(totalHeroDps * 3600 * hours * 0.35 * offlineMult);
    if (gold < 1) {
      d.lastOfflineClaimAt = Date.now();
      return null;
    }

    // Prevent double-claim of same interval
    if (d.lastOfflineClaimAt && d.lastOfflineClaimAt >= last) return null;

    this.state.addGold(gold);
    d.lastOfflineClaimAt = Date.now();
    d.lastSaveAt = Date.now();
    this.state.notify('offline');
    return { gold, hours: Math.round(hours * 100) / 100, capped: elapsedMs > capMs };
  }
}
