import { BALANCE } from '../config.js';
import { HEROES, HERO_MILESTONES } from '../data/heroes.js';

export class HeroSystem {
  constructor(state) {
    this.state = state;
    this.ensure();
  }

  ensure() {
    if (!this.state.data.heroes) this.state.data.heroes = {};
    for (const h of HEROES) {
      if (!this.state.data.heroes[h.id]) {
        this.state.data.heroes[h.id] = { unlocked: false, level: 0 };
      }
    }
  }

  def(id) {
    return HEROES.find((h) => h.id === id);
  }

  unlockCost(id) {
    return this.def(id)?.unlockCost ?? Infinity;
  }

  upgradeCost(id) {
    const h = this.state.data.heroes[id];
    const def = this.def(id);
    if (!h?.unlocked || !def) return Infinity;
    return Math.floor(def.unlockCost * 0.25 * Math.pow(BALANCE.heroUpgradeGrowth, h.level));
  }

  dps(id, heroMult = 1) {
    const h = this.state.data.heroes[id];
    const def = this.def(id);
    if (!h?.unlocked || !def) return 0;
    let dps = def.baseDps * Math.pow(1.15, Math.max(0, h.level - 1));
    // milestones
    for (const m of HERO_MILESTONES) {
      if (h.level >= m) dps *= 1.25;
    }
    return dps * heroMult;
  }

  totalDps(heroMult = 1) {
    return HEROES.reduce((sum, h) => sum + this.dps(h.id, heroMult), 0);
  }

  unlock(id) {
    this.ensure();
    const h = this.state.data.heroes[id];
    const def = this.def(id);
    if (!def || h.unlocked) return { ok: false };
    const cost = def.unlockCost;
    if (!this.state.spendGold(cost)) return { ok: false, reason: 'gold' };
    h.unlocked = true;
    h.level = 1;
    this.state.notify('hero');
    return { ok: true };
  }

  upgrade(id, qty = 1) {
    this.ensure();
    const h = this.state.data.heroes[id];
    if (!h?.unlocked) return { ok: false };
    let spent = 0;
    for (let i = 0; i < qty; i++) {
      const cost = this.upgradeCost(id);
      if (!this.state.spendGold(cost)) break;
      h.level += 1;
      spent += 1;
    }
    if (!spent) return { ok: false, reason: 'gold' };
    this.state.notify('hero');
    return { ok: true, qty: spent };
  }

  /** Damage dealt this tick for a hero (interval-based). */
  tickDamage(id, dtMs, heroMult = 1) {
    const def = this.def(id);
    const h = this.state.data.heroes[id];
    if (!def || !h?.unlocked) return 0;
    const dps = this.dps(id, heroMult);
    return dps * (dtMs / 1000);
  }
}
