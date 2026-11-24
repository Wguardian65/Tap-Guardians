import { BALANCE, type BalanceConfig } from '../config/balance';
import { getAbilityDef, type AbilityEffect } from '../content/abilities';
import { COMPANIONS } from '../content/companions';
import { getFamiliarDef } from '../content/familiars';
import { PATH_NODES } from '../content/paths';
import { RELICS } from '../content/relics';
import { getSetDef, type Slot } from '../content/equipment';
import { emptyBonuses, type Bonuses } from '../content/stats';
import { Decimal } from '../core/bignum';
import { neutralModifiers, type StatModifiers } from '../economy/formulas';
import type { AbilityRuntime, Item } from '../simulation/state';
import { companionPassive } from './companions';
import { effectiveLevel } from './progression';
import { isSetComplete } from './equipment';

/** Level beyond which mana formulas stop growing, so very high guardian levels do not dominate combat. */
const MANA_LEVEL_CAP = 200;

export interface BonusSources {
  equipped: Partial<Record<Slot, Item>>;
  companions: Record<string, number>;
  familiars: Record<string, number>;
  equippedFamiliar: string | null;
  relics: Record<string, number>;
  paths: Record<string, number>;
  rebirths: number;
}

export function computeBonuses(src: BonusSources, cfg: BalanceConfig = BALANCE): Bonuses {
  const out = emptyBonuses();
  const add = (stat: keyof Bonuses, value: number) => {
    out[stat] += value;
  };

  for (const item of Object.values(src.equipped)) {
    if (!item) continue;
    add(item.primary.stat, item.primary.value);
    for (const s of item.secondaries) add(s.stat, s.value);
  }

  const setIds = new Set(Object.values(src.equipped).map((i) => i?.setId).filter((id): id is string => !!id));
  for (const setId of setIds) {
    if (!isSetComplete(setId, src.equipped)) continue;
    for (const bonus of getSetDef(setId)?.bonuses ?? []) add(bonus.stat, bonus.value);
  }

  for (const def of COMPANIONS) {
    const level = src.companions[def.id];
    if (!level) continue;
    const passive = companionPassive(def, level);
    add(passive.stat, passive.value);
  }

  for (const [id, level] of Object.entries(src.familiars)) {
    const def = getFamiliarDef(id);
    if (!def || level <= 0) continue;
    add(def.passiveStat, def.passivePerLevel * effectiveLevel(level, cfg.familiars.milestoneEvery));
  }
  const equippedFamiliar = src.equippedFamiliar ? getFamiliarDef(src.equippedFamiliar) : undefined;
  const equippedLevel = equippedFamiliar ? src.familiars[equippedFamiliar.id] ?? 0 : 0;
  if (equippedFamiliar && equippedLevel > 0) {
    add(equippedFamiliar.activeStat, equippedFamiliar.activePerLevel * effectiveLevel(equippedLevel, cfg.familiars.milestoneEvery));
  }

  for (const node of PATH_NODES) {
    const level = src.paths[node.id] ?? 0;
    if (level > 0) add(node.stat, node.perLevel * level);
  }

  add('allDamage', cfg.rebirth.allDamagePerRebirth * src.rebirths);
  add('goldGain', cfg.rebirth.goldPerRebirth * src.rebirths);

  const relicPower = out.relicPower;
  for (const def of RELICS) {
    const level = src.relics[def.id] ?? 0;
    if (level > 0) add(def.stat, def.perLevel * level * (1 + relicPower));
  }

  return out;
}

export function activeEffects(abilities: Record<string, AbilityRuntime>): AbilityEffect[] {
  const effects: AbilityEffect[] = [];
  for (const [id, runtime] of Object.entries(abilities)) {
    if (runtime.active <= 0) continue;
    const def = getAbilityDef(id);
    if (def) effects.push(def.effect);
  }
  return effects;
}

/** Converts raw bonuses and running ability effects into the multipliers the combat formulas read. */
export function computeModifiers(bonuses: Bonuses, effects: readonly AbilityEffect[]): StatModifiers {
  let tap = 1 + bonuses.tapDamage;
  let companion = (1 + bonuses.companionDamage) * (1 + bonuses.allDamage);
  let guaranteedCrits = false;
  const power = 1 + bonuses.abilityPower;
  for (const effect of effects) {
    if (effect.kind === 'tapMultiplier') tap *= 1 + (effect.value - 1) * power;
    if (effect.kind === 'companionMultiplier') companion *= 1 + (effect.value - 1) * power;
    if (effect.kind === 'guaranteedCrits') guaranteedCrits = true;
  }
  return {
    ...neutralModifiers(),
    tapDamageMultiplier: new Decimal(tap),
    allDamageMultiplier: new Decimal(1 + bonuses.allDamage),
    goldMultiplier: new Decimal(1 + bonuses.goldGain),
    critChanceBonus: bonuses.critChance,
    critMultiplierBonus: bonuses.critDamage,
    guaranteedCrits,
    companionMultiplier: new Decimal(companion),
    attackSpeedMultiplier: 1 + bonuses.attackSpeed,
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