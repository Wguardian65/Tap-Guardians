import { computeBonuses } from './Bonuses.js';

export class CombatSystem {
  constructor(state, skillSystem = null) {
    this.state = state;
    this.skills = skillSystem;
  }

  bonuses() {
    const buffs = this.skills?.activeBuffMap?.() || {};
    return computeBonuses(this.state, buffs);
  }

  rollHit() {
    const b = this.bonuses();
    const crit = Math.random() < b.critChance;
    const base = Math.max(1, Math.floor(this.state.data.tapDamage * b.tapMult));
    let damage = crit ? Math.max(1, Math.floor(base * b.critDamage)) : base;
    return { damage, crit, bonuses: b };
  }

  scaleGold(baseGold) {
    const b = this.bonuses();
    return Math.max(1, Math.floor(baseGold * b.goldMult));
  }
}
