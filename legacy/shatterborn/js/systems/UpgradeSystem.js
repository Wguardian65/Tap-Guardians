import { BALANCE } from '../config.js';

/** Character tap-damage upgrades and quantity helpers (x1 / x10 / x100 / MAX). */
export class UpgradeSystem {
  constructor(state) {
    this.state = state;
  }

  /** Gold cost to buy the upgrade at the given 0-based purchase index. */
  costAt(purchaseIndex) {
    return Math.max(
      1,
      Math.floor(BALANCE.firstUpgradeCost * Math.pow(BALANCE.upgradeCostGrowth, purchaseIndex)),
    );
  }

  /** Damage gained from one upgrade purchased at the given index. */
  damageAt(purchaseIndex) {
    return Math.max(
      1,
      Math.floor(BALANCE.upgradeDamageBase * Math.pow(BALANCE.upgradeDamageGrowth, purchaseIndex)),
    );
  }

  purchasesDone() {
    return Math.max(0, (this.state.data.playerLevel || 1) - 1);
  }

  costForQuantity(qty) {
    const start = this.purchasesDone();
    let total = 0;
    for (let i = 0; i < qty; i++) total += this.costAt(start + i);
    return total;
  }

  damageForQuantity(qty) {
    const start = this.purchasesDone();
    let total = 0;
    for (let i = 0; i < qty; i++) total += this.damageAt(start + i);
    return total;
  }

  /** How many upgrades the player can afford right now (capped). */
  maxAffordable(cap = 10_000) {
    let n = 0;
    let gold = this.state.data.gold;
    let idx = this.purchasesDone();
    while (n < cap) {
      const c = this.costAt(idx);
      if (gold < c) break;
      gold -= c;
      idx += 1;
      n += 1;
    }
    return n;
  }

  resolveQuantity(mode) {
    if (mode === 'MAX') return Math.max(1, this.maxAffordable());
    if (mode === 10 || mode === '10') return 10;
    if (mode === 100 || mode === '100') return 100;
    return 1;
  }

  preview(mode) {
    const affordable = this.maxAffordable();
    const effectiveQty = mode === 'MAX'
      ? Math.max(1, affordable)
      : this.resolveQuantity(mode);
    const cost = this.costForQuantity(effectiveQty);
    const canAfford = mode === 'MAX'
      ? affordable >= 1
      : this.state.data.gold >= cost;
    return {
      mode,
      qty: effectiveQty,
      cost,
      damageGain: this.damageForQuantity(effectiveQty),
      canAfford,
      nextCost: this.costAt(this.purchasesDone()),
    };
  }

  buy(mode) {
    const qty = mode === 'MAX' ? this.maxAffordable() : this.resolveQuantity(mode);
    if (qty < 1) return { ok: false, reason: 'cannot_afford' };

    const cost = this.costForQuantity(qty);
    if (!this.state.spendGold(cost)) return { ok: false, reason: 'cannot_afford' };

    const gain = this.damageForQuantity(qty);
    this.state.data.tapDamage += gain;
    this.state.data.playerLevel += qty;
    this.state.notify('upgrade');
    return { ok: true, qty, cost, damageGain: gain };
  }
}
