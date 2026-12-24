import type { BalanceConfig } from '../config/balance';

/**
 * A new player's first time doing each core thing. Each pays a small reward once per save (`onboarding.paid`), whether
 * or not the tutorial is open; the amounts are in `BALANCE.firstSteps`.
 */
export const FIRST_STEP_IDS = ['level', 'hire', 'boss', 'chest', 'rare'] as const;
export type FirstStepId = (typeof FIRST_STEP_IDS)[number];

/** Rarity index (see RARITIES) that counts as the first rare item: Rare or better. */
export const FIRST_RARE_RARITY = 2;

export const isFirstStepId = (v: unknown): v is FirstStepId => (FIRST_STEP_IDS as readonly unknown[]).includes(v);

/** Places in the menu, in the order they open for a new player; the stages are in `BALANCE.menuStages`. */
export const MENU_PLACES = ['today', 'journal', 'shop', 'bestiary', 'event', 'arcade', 'worldboss', 'ranks', 'guilds', 'arena', 'corruption'] as const;
export type MenuPlaceId = (typeof MENU_PLACES)[number];

export const MENU_PLACE_LABEL: Record<MenuPlaceId, string> = {
  today: 'Today',
  journal: 'Journal',
  shop: 'Shop',
  bestiary: 'Bestiary',
  event: 'Christmas',
  arcade: 'Arcade',
  worldboss: 'World Boss',
  ranks: 'Leaderboard',
  guilds: 'Guilds',
  arena: 'Arena',
  corruption: 'Corruption',
};

export const isMenuPlaceId = (v: unknown): v is MenuPlaceId => (MENU_PLACES as readonly unknown[]).includes(v);

/** Whether a menu place is due to open at this progress. A Rebirth (or an Ascension) opens them all. */
export function menuPlaceDue(id: MenuPlaceId, highestStage: number, lifetimeRebirths: number, cfg: BalanceConfig): boolean {
  return lifetimeRebirths > 0 || highestStage >= cfg.menuStages[id];
}
