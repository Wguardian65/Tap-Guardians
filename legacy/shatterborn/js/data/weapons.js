import { RARITY } from '../config.js';

export const WEAPON_TYPES = [
  { id: 'sword', name: 'Swords', focus: 'Balanced damage' },
  { id: 'greatsword', name: 'Greatswords', focus: 'Heavy tap damage' },
  { id: 'daggers', name: 'Dual Daggers', focus: 'Rapid combos' },
  { id: 'staff', name: 'Magic Staffs', focus: 'Elemental damage' },
  { id: 'scythe', name: 'Scythes', focus: 'Bleed / soul' },
  { id: 'bow', name: 'Bows', focus: 'Critical strikes' },
  { id: 'warhammer', name: 'Warhammers', focus: 'Armor break' },
  { id: 'gauntlets', name: 'Gauntlets', focus: 'Combo bonuses' },
  { id: 'grimoire', name: 'Grimoires', focus: 'Summons' },
  { id: 'chainblade', name: 'Chainblades', focus: 'Chain attacks' },
];

export const RELIC_SLOTS = [
  'weapon', 'helmet', 'chestplate', 'gloves', 'boots', 'ring', 'amulet', 'artifact',
];

export const RELIC_STAT_POOL = [
  { key: 'tapDamage', label: 'Tap Damage', weight: 3 },
  { key: 'heroDamage', label: 'Realmwalker Damage', weight: 3 },
  { key: 'goldFind', label: 'Gold Find', weight: 2 },
  { key: 'critChance', label: 'Crit Chance', weight: 2 },
  { key: 'critDamage', label: 'Crit Damage', weight: 2 },
  { key: 'bossDamage', label: 'Boss Damage', weight: 2 },
  { key: 'skillDamage', label: 'Skill Damage', weight: 1 },
  { key: 'offlineGold', label: 'Offline Gold', weight: 1 },
];

export const LEGENDARY_WEAPONS = [
  { id: 'ashbringer', name: 'Ashbringer', type: 'greatsword', rarity: 'legendary' },
  { id: 'frost_reaver', name: 'Frost Reaver', type: 'scythe', rarity: 'legendary' },
  { id: 'soulpiercer', name: 'Soulpiercer', type: 'bow', rarity: 'legendary' },
  { id: 'voidfang', name: 'Voidfang', type: 'daggers', rarity: 'legendary' },
  { id: 'worldbreaker', name: 'Worldbreaker', type: 'warhammer', rarity: 'legendary' },
  { id: 'eclipse', name: 'Eclipse', type: 'staff', rarity: 'legendary' },
  { id: 'blood_oath', name: 'Blood Oath', type: 'sword', rarity: 'legendary' },
  { id: 'eternitys_grasp', name: "Eternity's Grasp", type: 'gauntlets', rarity: 'legendary' },
  { id: 'tome_of_oblivion', name: 'Tome of Oblivion', type: 'grimoire', rarity: 'legendary' },
  { id: 'chains_of_ruin', name: 'Chains of Ruin', type: 'chainblade', rarity: 'corrupted' },
];

export const RARITY_ORDER = Object.keys(RARITY);
