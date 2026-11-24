import { RARITY, BALANCE } from '../config.js';
import { RELIC_SLOTS, RELIC_STAT_POOL, LEGENDARY_WEAPONS, WEAPON_TYPES, RARITY_ORDER } from '../data/weapons.js';

let _seq = 1;

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function weightedRarity(isBoss, stage) {
  const roll = Math.random();
  const boost = Math.min(0.25, stage / 800);
  if (isBoss) {
    if (roll < 0.01 + boost * 0.05) return 'celestial';
    if (roll < 0.03 + boost) return 'legendary';
    if (roll < 0.12) return 'epic';
    if (roll < 0.35) return 'rare';
    if (roll < 0.65) return 'uncommon';
    return 'common';
  }
  if (roll < 0.002) return 'legendary';
  if (roll < 0.02) return 'epic';
  if (roll < 0.1) return 'rare';
  if (roll < 0.35) return 'uncommon';
  return 'common';
}

export class EquipmentSystem {
  constructor(state) {
    this.state = state;
    this.ensure();
  }

  ensure() {
    const d = this.state.data;
    if (!d.inventory) d.inventory = [];
    if (!d.equipped) d.equipped = {};
    if (!d.weaponMastery) d.weaponMastery = {};
    for (const t of WEAPON_TYPES) {
      if (!d.weaponMastery[t.id]) d.weaponMastery[t.id] = { xp: 0, level: 1 };
    }
  }

  tryDrop({ isBoss, stage }) {
    this.ensure();
    const chance = isBoss ? BALANCE.relicDropBoss : BALANCE.relicDropNormal;
    if (Math.random() > chance) return null;
    const item = this.rollItem({ isBoss, stage });
    this.state.data.inventory.push(item);
    this.state.notify('loot');
    return item;
  }

  rollItem({ isBoss, stage }) {
    const rarity = weightedRarity(isBoss, stage);
    const slot = pick(RELIC_SLOTS);
    let name;
    let type = null;
    if (slot === 'weapon' && (rarity === 'legendary' || rarity === 'corrupted' || Math.random() < 0.15)) {
      const leg = pick(LEGENDARY_WEAPONS);
      name = leg.name;
      type = leg.type;
    } else if (slot === 'weapon') {
      const wt = pick(WEAPON_TYPES);
      name = `${RARITY[rarity].name} ${wt.name.slice(0, -1)}`;
      type = wt.id;
    } else {
      name = `${RARITY[rarity].name} ${slot[0].toUpperCase()}${slot.slice(1)}`;
    }

    const stats = {};
    const statCount = rarity === 'common' ? 1 : rarity === 'uncommon' ? 1 : rarity === 'rare' ? 2 : 2;
    for (let i = 0; i < statCount; i++) {
      const s = pick(RELIC_STAT_POOL);
      const base = (0.03 + stage * 0.0008) * RARITY[rarity].mult;
      stats[s.key] = Math.round(base * 1000) / 1000;
    }

    return {
      id: `relic_${Date.now()}_${_seq++}`,
      name,
      slot,
      type,
      rarity,
      level: 1,
      locked: false,
      stats,
    };
  }

  equip(itemId) {
    this.ensure();
    const item = this.state.data.inventory.find((i) => i.id === itemId);
    if (!item) return false;
    this.state.data.equipped[item.slot] = itemId;
    if (item.slot === 'weapon' && item.type) {
      this.gainMastery(item.type, 5);
    }
    this.state.notify('equip');
    return true;
  }

  unequip(slot) {
    delete this.state.data.equipped[slot];
    this.state.notify('equip');
  }

  salvage(itemId) {
    this.ensure();
    const inv = this.state.data.inventory;
    const idx = inv.findIndex((i) => i.id === itemId);
    if (idx < 0) return false;
    const item = inv[idx];
    if (item.locked) return false;
    // unequip if worn
    for (const [slot, id] of Object.entries(this.state.data.equipped)) {
      if (id === itemId) delete this.state.data.equipped[slot];
    }
    const gold = Math.floor(20 * (RARITY_ORDER.indexOf(item.rarity) + 1) ** 2);
    inv.splice(idx, 1);
    this.state.addGold(gold);
    this.state.notify('salvage');
    return { gold };
  }

  gainMastery(type, amount = 1) {
    this.ensure();
    const m = this.state.data.weaponMastery[type];
    if (!m) return;
    m.xp += amount;
    while (m.xp >= m.level * 20) {
      m.xp -= m.level * 20;
      m.level += 1;
    }
  }
}
