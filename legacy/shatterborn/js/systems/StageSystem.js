import { BALANCE } from '../config.js';

export function isBossStage(stage) {
  return stage > 0 && stage % BALANCE.firstBossStage === 0;
}

/** Stage / boss progression helpers. */
export class StageSystem {
  constructor(state) {
    this.state = state;
  }

  monstersNeeded() {
    return BALANCE.monstersPerStage;
  }

  isBossStage(stage = this.state.data.stage) {
    return isBossStage(stage);
  }

  /** After a normal kill: maybe advance. Returns { advanced, enteredBoss }. */
  onNormalKill() {
    const d = this.state.data;
    if (d.pendingBossStage) {
      // Farming after a failed boss — do not auto-advance into the boss again.
      return { advanced: false, enteredBoss: false };
    }

    if (d.monstersDefeatedOnStage >= this.monstersNeeded()) {
      d.monstersDefeatedOnStage = 0;
      d.stage += 1;
      if (d.stage > d.highestStage) d.highestStage = d.stage;
      this.state.notify('stage');
      return { advanced: true, enteredBoss: this.isBossStage(d.stage) };
    }
    return { advanced: false, enteredBoss: false };
  }

  /** After a boss kill: advance past the boss stage. */
  onBossKill() {
    const d = this.state.data;
    d.monstersDefeatedOnStage = 0;
    d.pendingBossStage = null;
    d.stage += 1;
    if (d.stage > d.highestStage) d.highestStage = d.stage;
    this.state.notify('stage');
    return { advanced: true, enteredBoss: this.isBossStage(d.stage) };
  }

  /** Boss timer expired: retreat to previous stage and unlock retry. */
  onBossFail() {
    const d = this.state.data;
    const failed = d.stage;
    d.pendingBossStage = failed;
    d.stage = Math.max(1, failed - 1);
    d.monstersDefeatedOnStage = 0;
    this.state.notify('boss_fail');
    return { retreatedTo: d.stage, pendingBossStage: failed };
  }

  /** Player chose to re-challenge the failed boss. */
  challengePendingBoss() {
    const d = this.state.data;
    if (!d.pendingBossStage) return false;
    d.stage = d.pendingBossStage;
    d.pendingBossStage = null;
    d.monstersDefeatedOnStage = 0;
    this.state.notify('boss_retry');
    return true;
  }
}
