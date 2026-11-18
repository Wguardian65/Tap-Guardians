import { monsterStatsForStage } from '../data/monsters.js';
import { isBossStage } from './StageSystem.js';

export class MonsterSystem {
  constructor(state) {
    this.state = state;
    this.current = null;
  }

  spawnForCurrentStage() {
    const stage = this.state.data.stage;
    const stats = monsterStatsForStage(stage, {
      forceBoss: isBossStage(stage),
      corruption: this.state.data.corruptionLevel || 0,
    });
    this.current = {
      ...stats,
      maxHealth: stats.health,
      health: stats.health,
      dying: false,
    };
    return this.current;
  }

  applyDamage(amount, { goldScaler } = {}) {
    if (!this.current || this.current.dying || this.current.health <= 0) {
      return { killed: false, overkill: 0 };
    }
    const dealt = Math.max(0, Math.floor(amount));
    this.current.health = Math.max(0, this.current.health - dealt);
    if (this.current.health <= 0) {
      this.current.dying = true;
      this.current.health = 0;
      let gold = this.current.gold;
      if (goldScaler) gold = goldScaler(gold);
      const wasBoss = !!this.current.isBoss;
      this.state.addGold(gold);
      this.state.data.totalMonstersDefeated += 1;
      if (!wasBoss) this.state.data.monstersDefeatedOnStage += 1;
      if (wasBoss) this.state.data.totalBossesDefeated += 1;
      this.state.notify('kill');
      return { killed: true, gold, monster: this.current, wasBoss };
    }
    this.state.notify('hit');
    return { killed: false, monster: this.current };
  }

  hpRatio() {
    if (!this.current || this.current.maxHealth <= 0) return 0;
    return this.current.health / this.current.maxHealth;
  }
}
