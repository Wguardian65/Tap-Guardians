import { monsterStatsForStage } from '../data/monsters.js';

export class MonsterSystem {
  constructor(state) {
    this.state = state;
    this.current = null;
  }

  spawnForCurrentStage() {
    const stats = monsterStatsForStage(this.state.data.stage);
    this.current = {
      ...stats,
      maxHealth: stats.health,
      health: stats.health,
    };
    return this.current;
  }

  applyDamage(amount) {
    if (!this.current) return { killed: false, overkill: 0 };
    this.current.health = Math.max(0, this.current.health - amount);
    if (this.current.health <= 0) {
      const gold = this.current.gold;
      this.state.addGold(gold);
      this.state.data.totalMonstersDefeated += 1;
      this.state.data.monstersDefeatedOnStage += 1;
      this.state.notify('kill');
      return { killed: true, gold, monster: this.current };
    }
    this.state.notify('hit');
    return { killed: false, monster: this.current };
  }

  hpRatio() {
    if (!this.current || this.current.maxHealth <= 0) return 0;
    return this.current.health / this.current.maxHealth;
  }
}
