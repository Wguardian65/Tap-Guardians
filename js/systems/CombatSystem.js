import { BALANCE } from '../config.js';

export class CombatSystem {
  constructor(state) {
    this.state = state;
  }

  rollHit() {
    const crit = Math.random() < BALANCE.criticalChance;
    const base = this.state.data.tapDamage;
    const damage = crit ? Math.max(1, Math.floor(base * BALANCE.criticalDamage)) : base;
    return { damage, crit };
  }
}
