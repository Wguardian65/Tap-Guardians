import { BALANCE } from '../config.js';

export class RebirthSystem {
  constructor(state) {
    this.state = state;
  }

  unlocked() {
    return this.state.data.highestStage >= BALANCE.rebirthStage;
  }

  previewShards(soulMult = 1) {
    const stage = this.state.data.highestStage;
    if (stage < BALANCE.rebirthStage) return 0;
    const base = Math.floor((stage - BALANCE.rebirthStage + 10) ** 1.15);
    return Math.max(1, Math.floor(base * soulMult));
  }

  preview() {
    return {
      unlocked: this.unlocked(),
      shards: this.previewShards(),
      lose: [
        'Current stage progress',
        'Gold',
        'Temporary character levels / tap damage baseline reset',
        'Temporary Realmwalker levels (keep unlocks)',
      ],
      keep: [
        'Equipment & inventory',
        'Familiars',
        'Aether Gems',
        'Permanent skills',
        'Achievements & bestiary',
        'Cosmetics / mastery',
        'Soul Shards already owned',
      ],
    };
  }

  perform(soulMult = 1) {
    if (!this.unlocked()) return { ok: false };
    const shards = this.previewShards(soulMult);
    const d = this.state.data;

    d.soulShards = (d.soulShards || 0) + shards;
    d.rebirthCount = (d.rebirthCount || 0) + 1;
    d.gold = 0;
    d.stage = 1;
    d.monstersDefeatedOnStage = 0;
    d.pendingBossStage = null;
    d.playerLevel = 1;
    d.tapDamage = BALANCE.tapDamage;
    // Keep hero unlocks, reset levels to 1
    if (d.heroes) {
      for (const h of Object.values(d.heroes)) {
        if (h.unlocked) h.level = 1;
      }
    }

    this.state.notify('rebirth');
    return { ok: true, shards };
  }
}
