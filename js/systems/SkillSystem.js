import { ABILITIES, SKILL_TREE } from '../data/skills.js';

export class SkillSystem {
  constructor(state) {
    this.state = state;
    this.ensure();
    this.cooldowns = {}; // id -> remaining sec
    this.buffs = {}; // active temporary effects
    this.dot = null;
  }

  ensure() {
    const d = this.state.data;
    if (!d.skills) d.skills = {};
    if (!d.abilityLevels) d.abilityLevels = {};
    for (const n of SKILL_TREE) {
      if (d.skills[n.id] == null) d.skills[n.id] = 0;
    }
    for (const a of ABILITIES) {
      if (d.abilityLevels[a.id] == null) d.abilityLevels[a.id] = 0;
    }
  }

  skillPoints() {
    return Math.max(0, (this.state.data.soulShards || 0) + (this.state.data.bonusSkillPoints || 0)
      - this.spentPoints());
  }

  spentPoints() {
    return SKILL_TREE.reduce((sum, n) => sum + (this.state.data.skills[n.id] || 0) * n.cost, 0);
  }

  canBuy(nodeId) {
    this.ensure();
    const node = SKILL_TREE.find((n) => n.id === nodeId);
    if (!node) return false;
    const lvl = this.state.data.skills[nodeId] || 0;
    if (lvl >= node.max) return false;
    if (node.req && !(this.state.data.skills[node.req] > 0)) return false;
    return this.skillPoints() >= node.cost;
  }

  buy(nodeId) {
    if (!this.canBuy(nodeId)) return false;
    const node = SKILL_TREE.find((n) => n.id === nodeId);
    // spend by tracking levels; points derived from shards - spent
    // Actually skillPoints = shards - spent, so just increment level
    this.state.data.skills[nodeId] = (this.state.data.skills[nodeId] || 0) + 1;
    this.state.notify('skill');
    return true;
  }

  abilityUnlocked(id) {
    const a = ABILITIES.find((x) => x.id === id);
    if (!a) return false;
    return this.state.data.highestStage >= a.unlockStage || (this.state.data.abilityLevels[id] || 0) > 0;
  }

  activate(id) {
    const a = ABILITIES.find((x) => x.id === id);
    if (!a || !this.abilityUnlocked(id)) return { ok: false };
    if ((this.cooldowns[id] || 0) > 0) return { ok: false, reason: 'cd' };
    const lvl = Math.max(1, this.state.data.abilityLevels[id] || 1);
    this.state.data.abilityLevels[id] = lvl;
    this.cooldowns[id] = a.cooldown;

    if (a.kind === 'burst') {
      return { ok: true, burst: a.mult * lvl };
    }
    if (a.kind === 'tapMult') this.buffs.tapMult = { mult: a.mult, t: a.duration };
    if (a.kind === 'critChance') this.buffs.critChance = { mult: a.mult, t: a.duration };
    if (a.kind === 'goldMult') this.buffs.goldMult = { mult: a.mult, t: a.duration };
    if (a.kind === 'heroMult') this.buffs.heroMult = { mult: a.mult, t: a.duration };
    if (a.kind === 'dot') this.dot = { dps: a.mult * lvl * this.state.data.tapDamage, t: a.duration };
    this.state.notify('ability');
    return { ok: true };
  }

  activeBuffMap() {
    const out = {};
    if (this.buffs.tapMult) out.tapMult = this.buffs.tapMult.mult;
    if (this.buffs.heroMult) out.heroMult = this.buffs.heroMult.mult;
    if (this.buffs.goldMult) out.goldMult = this.buffs.goldMult.mult;
    if (this.buffs.critChance) out.critChance = this.buffs.critChance.mult;
    return out;
  }

  tick(dtSec) {
    for (const id of Object.keys(this.cooldowns)) {
      this.cooldowns[id] = Math.max(0, this.cooldowns[id] - dtSec);
    }
    for (const [k, v] of Object.entries(this.buffs)) {
      v.t -= dtSec;
      if (v.t <= 0) delete this.buffs[k];
    }
    let dotDmg = 0;
    if (this.dot) {
      dotDmg = this.dot.dps * dtSec;
      this.dot.t -= dtSec;
      if (this.dot.t <= 0) this.dot = null;
    }
    return { dotDmg };
  }
}
