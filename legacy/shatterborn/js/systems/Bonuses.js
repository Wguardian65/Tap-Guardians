import { BALANCE } from '../config.js';
import { FAMILIARS } from '../data/familiars.js';
import { SKILL_TREE } from '../data/skills.js';
import { HEROES } from '../data/heroes.js';
import { RIFTS } from '../data/regions.js';

const EMPTY = () => ({
  tapDamage: 1,
  heroDamage: 1,
  goldFind: 1,
  critChance: 0,
  critDamage: 0,
  bossDamage: 1,
  skillDamage: 1,
  offlineGold: 1,
  soulShardGain: 1,
});

/** Aggregate multipliers/adders from relics, skills, familiars, heroes, corruption, buffs. */
export function computeBonuses(state, activeBuffs = {}) {
  const b = EMPTY();
  const d = state.data || state;

  // Soul shard permanent power
  const shards = d.soulShards || 0;
  b.tapDamage += shards * 0.002;
  b.heroDamage += shards * 0.001;

  // Skills
  for (const node of SKILL_TREE) {
    const lvl = d.skills?.[node.id] || 0;
    if (!lvl) continue;
    for (const [k, v] of Object.entries(node.effect)) {
      if (k === 'critChance' || k === 'critDamage') b[k] += v * lvl;
      else b[k] += v * lvl;
    }
  }

  // Equipped relics
  const inv = d.inventory || [];
  const eq = d.equipped || {};
  for (const slot of Object.keys(eq)) {
    const id = eq[slot];
    const item = inv.find((i) => i.id === id);
    if (!item) continue;
    for (const [k, v] of Object.entries(item.stats || {})) {
      if (k === 'critChance' || k === 'critDamage') b[k] += v;
      else b[k] += v;
    }
  }

  // Active familiar
  const famId = d.activeFamiliar;
  if (famId && d.familiars?.[famId]?.unlocked) {
    const def = FAMILIARS.find((f) => f.id === famId);
    const lvl = d.familiars[famId].level || 1;
    if (def) {
      for (const [k, v] of Object.entries(def.bonus)) {
        if (k === 'critChance' || k === 'critDamage') b[k] += v * lvl;
        else b[k] += v * lvl;
      }
    }
  }

  // Hero passives (Aurelia team, Eryndor haste reflected as heroDamage)
  for (const hero of HEROES) {
    const h = d.heroes?.[hero.id];
    if (!h?.unlocked) continue;
    if (hero.specialty === 'team') b.heroDamage += 0.02 * (h.level || 1);
    if (hero.specialty === 'crit') b.critChance += 0.001 * (h.level || 1);
  }

  // Corruption optional difficulty: more rewards
  const corr = d.corruptionLevel || 0;
  if (corr > 0) {
    b.goldFind += corr * 0.08;
  }

  // Active rift modifiers
  if (d.activeRift) {
    const rift = RIFTS.find((r) => r.id === d.activeRift);
    if (rift?.mod) {
      for (const [k, v] of Object.entries(rift.mod)) {
        if (k === 'critChance' || k === 'critDamage') b[k] += v;
        else b[k] += v;
      }
      b.goldFind += (rift.rewardMult - 1) * 0.25;
    }
  }

  // Temporary buffs from abilities
  if (activeBuffs.tapMult) b.tapDamage *= activeBuffs.tapMult;
  if (activeBuffs.heroMult) b.heroDamage *= activeBuffs.heroMult;
  if (activeBuffs.goldMult) b.goldFind *= activeBuffs.goldMult;
  if (activeBuffs.critChance) b.critChance += activeBuffs.critChance;

  // Convert additive % fields that were stored as fractions into multipliers where needed
  // tapDamage/heroDamage/goldFind/bossDamage/skillDamage/offlineGold are multipliers (1 + sum)
  // critChance/critDamage are additive to base
  return {
    tapMult: Math.max(0.01, b.tapDamage),
    heroMult: Math.max(0.01, b.heroDamage),
    goldMult: Math.max(0.01, b.goldFind),
    bossMult: Math.max(0.01, b.bossDamage),
    skillMult: Math.max(0.01, b.skillDamage),
    offlineMult: Math.max(0.01, b.offlineGold),
    soulMult: Math.max(0.01, b.soulShardGain),
    critChance: Math.min(0.85, BALANCE.criticalChance + b.critChance),
    critDamage: Math.max(1.5, BALANCE.criticalDamage + b.critDamage),
  };
}
