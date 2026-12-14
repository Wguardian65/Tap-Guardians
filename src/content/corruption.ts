import { BALANCE, type BalanceConfig } from '../config/balance';
import { REALMS, realmCycleForStage, realmIndexForStage } from './realms';

/**
 * Corruption: the endgame past the last realm. The realms loop, and every loop after the first is a Corruption
 * tier (stages 1401–2800 are tier I, 2801–4200 tier II, and so on with 14 realms of 100 stages). Each corrupted
 * realm carries a Blight that changes how it plays, rotating every tier. The first win against a corrupted
 * realm's Realm Guardian at each tier earns a Seal: permanent extra damage in the realms.
 */

export interface Blight {
  id: string;
  name: string;
  /** One line for banners and the HUD. */
  summary: string;
  /** Tap (Guardian) damage multiplier. */
  tap?: number;
  /** Companion damage multiplier. */
  ally?: number;
  /** Critical and non-critical hit multipliers. */
  crit?: number;
  nonCrit?: number;
  /** Monster HP multiplier (regulars and bosses). */
  hp?: number;
  /** Extra boss HP multiplier on top of `hp`. */
  bossHp?: number;
  /** Boss timer multiplier. */
  bossTimer?: number;
  /** Gold multiplier. */
  gold?: number;
  /** Monsters heal this fraction of their max HP per second. */
  regen?: number;
  /** Regular monsters can be Elites (BALANCE.corruption.elite*). */
  elites?: boolean;
}

export const BLIGHTS: readonly Blight[] = [
  { id: 'ironhide', name: 'Ironhide', summary: 'Taps deal 35% less damage; companions deal 30% more.', tap: 0.65, ally: 1.3 },
  { id: 'hollow-pact', name: 'Hollow Pact', summary: 'Companions deal 35% less damage; taps deal 30% more.', ally: 0.65, tap: 1.3 },
  { id: 'regrowth', name: 'Regrowth', summary: 'Monsters heal 2% of their health every second.', regen: 0.02 },
  { id: 'hastened-doom', name: 'Hastened Doom', summary: 'Boss timers are 35% shorter, but bosses have 20% less health.', bossTimer: 0.65, bossHp: 0.8 },
  { id: 'elite-horde', name: 'Elite Horde', summary: 'One monster in four is an Elite: three times the health, more gold.', elites: true },
  { id: 'gilded', name: 'Gilded', summary: 'Monsters have 50% more health and drop twice the gold.', hp: 1.5, gold: 2 },
  { id: 'glass', name: 'Glass', summary: 'Critical hits deal 60% more damage; other hits deal 30% less.', crit: 1.6, nonCrit: 0.7 },
  { id: 'colossi', name: 'Colossi', summary: 'Bosses have 60% more health and 25% longer timers.', bossHp: 1.6, bossTimer: 1.25 },
];

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

export function romanTier(tier: number): string {
  return ROMAN[tier] ?? String(tier);
}

/** 0 on the first pass through the realms, then 1, 2, ... */
export function corruptionTier(stage: number, cfg: BalanceConfig = BALANCE): number {
  return realmCycleForStage(stage, cfg.stage.stagesPerRealm) - 1;
}

/** The Blight of a realm at a tier: a fixed rotation, so every player meets the same Blights in the same places. */
export function blightOf(realmIndex: number, tier: number): Blight | null {
  if (tier <= 0) return null;
  return BLIGHTS[(realmIndex * 3 + tier * 5) % BLIGHTS.length]!;
}

/** The Blight at a stage (null outside Corruption). */
export function blightAt(stage: number, cfg: BalanceConfig = BALANCE): Blight | null {
  const tier = corruptionTier(stage, cfg);
  const realmIndex = realmIndexForStage(stage, cfg.stage.stagesPerRealm) % REALMS.length;
  return blightOf(realmIndex, tier);
}

/** A Seal's id: the tier and the realm whose Realm Guardian was beaten. */
export function sealId(tier: number, realmId: string): string {
  return `${tier}:${realmId}`;
}

const SEAL_ID = /^([1-9]\d{0,3}):([a-z-]+)$/;

export function isSealId(id: string): boolean {
  const m = SEAL_ID.exec(id);
  return !!m && REALMS.some((r) => r.id === m[2]);
}

/** Damage multiplier in the realms from Seals. */
export function sealMultiplier(seals: number, cfg: BalanceConfig = BALANCE): number {
  return Math.pow(cfg.corruption.sealDamage, seals);
}

/** First stage of a realm at a tier. */
export function corruptedRealmStart(realmIndex: number, tier: number, cfg: BalanceConfig = BALANCE): number {
  return (tier * REALMS.length + realmIndex) * cfg.stage.stagesPerRealm + 1;
}
