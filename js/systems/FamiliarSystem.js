import { FAMILIARS } from '../data/familiars.js';

export class FamiliarSystem {
  constructor(state) {
    this.state = state;
    this.ensure();
  }

  ensure() {
    const d = this.state.data;
    if (!d.familiars) d.familiars = {};
    for (const f of FAMILIARS) {
      if (!d.familiars[f.id]) d.familiars[f.id] = { unlocked: false, level: 0 };
    }
    if (d.activeFamiliar === undefined) d.activeFamiliar = null;
    if (d.familiarSlots == null) d.familiarSlots = 1;
  }

  tryUnlockByStage() {
    this.ensure();
    const unlocked = [];
    for (const f of FAMILIARS) {
      const row = this.state.data.familiars[f.id];
      if (!row.unlocked && this.state.data.highestStage >= f.unlockStage) {
        row.unlocked = true;
        row.level = 1;
        unlocked.push(f);
        if (!this.state.data.activeFamiliar) this.state.data.activeFamiliar = f.id;
      }
    }
    if (unlocked.length) this.state.notify('familiar');
    return unlocked;
  }

  setActive(id) {
    this.ensure();
    if (!this.state.data.familiars[id]?.unlocked) return false;
    this.state.data.activeFamiliar = id;
    this.state.notify('familiar');
    return true;
  }

  upgrade(id) {
    this.ensure();
    const row = this.state.data.familiars[id];
    if (!row?.unlocked) return false;
    const cost = 50 * row.level * row.level;
    if ((this.state.data.aetherGems || 0) < cost) return false;
    this.state.data.aetherGems -= cost;
    row.level += 1;
    this.state.notify('familiar');
    return true;
  }
}
