import { BALANCE, type BalanceConfig } from '../config/balance';
import { abilityEffectsAt, getAbilityDef, type AbilityEffect } from '../content/abilities';
import { CONSTELLATIONS, constellationValue } from '../content/ascension';
import { COMPANIONS } from '../content/companions';
import { PATH_NODES } from '../content/paths';
import { getItemBase, getSetDef, type Slot } from '../content/equipment';
import { emptyBonuses, type Bonuses } from '../content/stats';
import { Decimal } from '../core/bignum';
import { neutralModifiers, type StatModifiers } from '../economy/formulas';
import type { AbilityRuntime, Item } from '../simulation/state';
import { companionPassive } from './companions';
import { isSetComplete } from './equipment';

/** Level beyond which mana formulas stop growing, so very high guardian levels do not dominate combat. */
const MANA_LEVEL_CAP = 200;

export interface BonusSources {
  equipped: Partial<Record<Slot, Item>>;
  companions: Record<string, number>;
  paths: Record<string, number>;
  rebirths: number;
  /** Highest floor cleared in each Tower mode. */
  towerFloors?: Record<'normal' | 'hard' | 'mythic', number>;
  /** Companion Evolutions (2 or 3) by companion id. */
  evolutions?: Record<string, number>;
  /** Constellation levels (Ascension). */
  constellations?: Record<string, number>;
}

/** The all-damage multiplier from `rebirths` Rebirths: the larger of the early straight line and the compounding curve. */
export function rebirthDamageFactor(rebirths: number, cfg: BalanceConfig = BALANCE): number {
  const n = Math.max(0, rebirths);
  return Math.max(1 + cfg.rebirth.earlyDamagePerRebirth * n, Math.pow(cfg.rebirth.damageMultiplierPerRebirth, n));
}

/** The same, rounded for display (1.55, 2.1, ..., 38, 1.1K...). */
export function rebirthDamageMultiplier(rebirths: number, cfg: BalanceConfig = BALANCE): string {
  const v = rebirthDamageFactor(rebirths, cfg);
  if (v < 10) return String(Math.round(v * 100) / 100);
  if (v < 1000) return String(Math.round(v));
  const units = ['K', 'M', 'B', 'T'];
  let x = v;
  let i = -1;
  while (x >= 1000 && i < units.length - 1) {
    x /= 1000;
    i++;
  }
  return x >= 1000 ? v.toExponential(1).replace('+', '') : `${Math.round(x * 10) / 10}${units[i]}`;
}

export function computeBonuses(src: BonusSources, cfg: BalanceConfig = BALANCE): Bonuses {
  const out = emptyBonuses();
  const add = (stat: keyof Bonuses, value: number) => {
    out[stat] += value;
  };

  for (const item of Object.values(src.equipped)) {
    if (!item) continue;
    // Vault / lootbox pieces are cosmetic-only and never contribute combat power.
    if (getItemBase(item.baseId)?.lootbox) continue;
    add(item.primary.stat, item.primary.value);
    for (const s of item.secondaries) add(s.stat, s.value);
  }

  const setIds = new Set(Object.values(src.equipped).map((i) => i?.setId).filter((id): id is string => !!id));
  for (const setId of setIds) {
    if (!isSetComplete(setId, src.equipped)) continue;
    const def = getSetDef(setId);
    if (!def || def.vault) continue;
    for (const bonus of def.bonuses) add(bonus.stat, bonus.value);
  }

  for (const def of COMPANIONS) {
    const level = src.companions[def.id];
    if (!level) continue;
    const passive = companionPassive(def, level, src.evolutions?.[def.id] ?? 1);
    add(passive.stat, passive.value);
  }

  for (const node of PATH_NODES) {
    const level = src.paths[node.id] ?? 0;
    if (level > 0) add(node.stat, node.perLevel * level);
  }

  // Rebirths multiply damage like Star Power does (counted in doublings), so each one keeps mattering late on.
  if (src.rebirths > 0) add('starPower', Math.log2(rebirthDamageFactor(src.rebirths, cfg)));
  if (src.towerFloors) {
    add('allDamage', src.towerFloors.normal * cfg.tower.damagePerFloor.normal);
    add('allDamage', src.towerFloors.hard * cfg.tower.damagePerFloor.hard);
    add('allDamage', src.towerFloors.mythic * cfg.tower.damagePerFloor.mythic);
  }
  add('goldGain', cfg.rebirth.goldPerRebirth * src.rebirths);
  for (const def of CONSTELLATIONS) {
    if (def.effect.kind !== 'stat') continue;
    const level = src.constellations?.[def.id] ?? 0;
    if (level > 0) add(def.effect.stat, constellationValue(def, level));
  }

  return out;
}

export function activeEffects(abilities: Record<string, AbilityRuntime>): AbilityEffect[] {
  const effects: AbilityEffect[] = [];
  for (const [id, runtime] of Object.entries(abilities)) {
    if (runtime.active <= 0) continue;
    const def = getAbilityDef(id);
    if (def) effects.push(...abilityEffectsAt(def, runtime.level || 1));
  }
  return effects;
}

/** Converts raw bonuses and running ability effects into the multipliers the combat formulas read. */
export function computeModifiers(bonuses: Bonuses, effects: readonly AbilityEffect[]): StatModifiers {
  let tap = 1 + bonuses.tapDamage;
  // Star Power (Ascension) multiplies every other damage bonus instead of adding to them.
  const star = Math.pow(2, bonuses.starPower);
  let companion = (1 + bonuses.companionDamage) * (1 + bonuses.allDamage) * star;
  let guaranteedCrits = false;
  let critChance = bonuses.critChance;
  let critDamage = bonuses.critDamage;
  let attackSpeed = 1;
  const power = 1 + bonuses.abilityPower;
  for (const effect of effects) {
    switch (effect.kind) {
      case 'tapMultiplier':
        tap *= 1 + (effect.value - 1) * power;
        break;
      case 'companionMultiplier':
        companion *= 1 + (effect.value - 1) * power;
        break;
      case 'allDamage': {
        const boost = 1 + (effect.value - 1) * power;
        tap *= boost;
        companion *= boost;
        break;
      }
      case 'guaranteedCrits':
        guaranteedCrits = true;
        critDamage += (effect.critDamage ?? 0) * power;
        break;
      case 'critDamage':
        critDamage += effect.value * power;
        break;
      case 'critChance':
        critChance += effect.value * power;
        break;
      case 'attackSpeed':
        attackSpeed *= 1 + effect.value * power;
        break;
      default:
        break;
    }
  }
  return {
    ...neutralModifiers(),
    tapDamageMultiplier: new Decimal(tap),
    allDamageMultiplier: new Decimal((1 + bonuses.allDamage) * star),
    goldMultiplier: new Decimal((1 + bonuses.goldGain) * Math.pow(2, bonuses.starWealth)),
    critChanceBonus: critChance,
    critMultiplierBonus: critDamage,
    guaranteedCrits,
    companionMultiplier: new Decimal(companion),
    attackSpeedMultiplier: (1 + bonuses.attackSpeed) * attackSpeed,
    maxManaMultiplier: 1 + bonuses.maxMana,
    manaRegenMultiplier: 1 + bonuses.manaRegen,
  };
}

/** Gold multiplier from abilities that are currently running (applied on kill, not at spawn). */
export function abilityGoldMultiplier(effects: readonly AbilityEffect[]): Decimal {
  let mult = new Decimal(1);
  for (const effect of effects) if (effect.kind === 'goldMultiplier') mult = mult.mul(effect.value);
  return mult;
}

export function maxManaFor(level: number, mods: StatModifiers, cfg: BalanceConfig = BALANCE): number {
  const capped = Math.min(level, MANA_LEVEL_CAP);
  return (cfg.abilities.manaBase + cfg.abilities.manaPerLevel * capped) * mods.maxManaMultiplier;
}

export function manaRegenFor(level: number, mods: StatModifiers, cfg: BalanceConfig = BALANCE): number {
  const capped = Math.min(level, MANA_LEVEL_CAP);
  return (cfg.abilities.regenBase + cfg.abilities.regenPerLevel * capped) * mods.manaRegenMultiplier;
}

export function isAbilityUnlocked(id: string, guardianLevel: number): boolean {
  const def = getAbilityDef(id);
  return !!def && guardianLevel >= def.unlockLevel;
}