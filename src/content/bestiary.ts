import { BALANCE, type BalanceConfig } from '../config/balance';
import { getMonsterDef } from './monsters';
import { REALMS } from './realms';

/**
 * The Monster Bestiary: one page per realm monster and realm boss. Kills raise a page's rank; ranks above
 * Discovered make the Guardian and companions hit that realm's monsters harder, and each new rank pays
 * Realm Crystals once claimed. Seasonal, Tower, Raid and Rift monsters are not part of it.
 */

export const BESTIARY_RANKS = ['Discovered', 'Bronze', 'Silver', 'Gold', 'Mythic'] as const;
export const MAX_BESTIARY_RANK = BESTIARY_RANKS.length;

export interface BestiaryEntry {
  id: string;
  realmId: string;
  realmIndex: number;
  isBoss: boolean;
}

export interface BestiaryRecord {
  kills: number;
  /** Highest rank whose crystals have been claimed (0 = none). */
  claimed: number;
}

export const BESTIARY_ENTRIES: BestiaryEntry[] = REALMS.flatMap((realm) => [
  ...realm.monsters.map((id) => ({ id, realmId: realm.id, realmIndex: realm.index, isBoss: false })),
  { id: realm.boss, realmId: realm.id, realmIndex: realm.index, isBoss: true },
]);

const BY_ID = new Map(BESTIARY_ENTRIES.map((e) => [e.id, e]));

export function getBestiaryEntry(id: string): BestiaryEntry | undefined {
  return BY_ID.get(id);
}

/** Battle ids can carry a prefix (champion:, guardian:); the Bestiary uses the plain monster id. */
export function bestiaryIdOf(defId: string): string {
  return defId.replace(/^(champion|guardian):/, '');
}

export function bestiaryThresholds(entry: BestiaryEntry, cfg: BalanceConfig = BALANCE): number[] {
  return entry.isBoss ? cfg.bestiary.bossKills : cfg.bestiary.kills;
}

/** 0 when never defeated, then 1 (Discovered) up to 5 (Mythic). */
export function bestiaryRank(entry: BestiaryEntry, kills: number, cfg: BalanceConfig = BALANCE): number {
  const t = bestiaryThresholds(entry, cfg);
  let rank = 0;
  while (rank < t.length && kills >= t[rank]!) rank++;
  return rank;
}

/** Kills still needed for the next rank, or null at Mythic. */
export function bestiaryNext(entry: BestiaryEntry, kills: number, cfg: BalanceConfig = BALANCE): { rank: number; at: number } | null {
  const rank = bestiaryRank(entry, kills, cfg);
  const t = bestiaryThresholds(entry, cfg);
  return rank < t.length ? { rank: rank + 1, at: t[rank]! } : null;
}

/** Ranks above Discovered across one realm's pages: each adds `damagePerRank` there. */
export function realmBestiaryRanks(bestiary: Record<string, BestiaryRecord>, realmId: string, cfg: BalanceConfig = BALANCE): number {
  let ranks = 0;
  for (const e of BESTIARY_ENTRIES) {
    if (e.realmId !== realmId) continue;
    ranks += Math.max(0, bestiaryRank(e, bestiary[e.id]?.kills ?? 0, cfg) - 1);
  }
  return ranks;
}

/** Damage multiplier against monsters of a realm (1 when nothing is ranked there). */
export function realmBestiaryMultiplier(bestiary: Record<string, BestiaryRecord>, realmId: string, cfg: BalanceConfig = BALANCE): number {
  return 1 + realmBestiaryRanks(bestiary, realmId, cfg) * cfg.bestiary.damagePerRank;
}

/** Crystals waiting to be claimed on one page. */
export function bestiaryUnclaimed(entry: BestiaryEntry, record: BestiaryRecord | undefined, cfg: BalanceConfig = BALANCE): number {
  if (!record) return 0;
  const rank = bestiaryRank(entry, record.kills, cfg);
  let crystals = 0;
  for (let r = record.claimed + 1; r <= rank; r++) crystals += cfg.bestiary.crystals[r - 1] ?? 0;
  return crystals;
}

/** True once a page has reached a rank that has not been claimed yet (even a rank that pays nothing). */
export function bestiaryClaimable(entry: BestiaryEntry, record: BestiaryRecord | undefined, cfg: BalanceConfig = BALANCE): boolean {
  return !!record && bestiaryRank(entry, record.kills, cfg) > record.claimed && bestiaryUnclaimed(entry, record, cfg) > 0;
}

export function bestiaryName(entry: BestiaryEntry): string {
  return getMonsterDef(entry.id).name;
}
