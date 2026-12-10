/** SVG fallbacks for optional painted WebP slots (manifest empty until art ships). */
import type { BoonFamily } from '../content/rift';
import type { TowerMode } from '../content/tower';
import { ICONS } from './icons';
import { STAT_GLYPH } from './skillIcons';

const svg = (body: string) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${body}</svg>`;
const fill = (d: string) => `<path fill="currentColor" d="${d}"/>`;
const line = (d: string, w = 2.2) => `<path fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>`;

const FUSION_DEFAULT = svg(
  fill('M12 2.5l2.2 4.8L19.5 8l-3.8 3.4 1 5.2L12 14.8 7.3 16.6l1-5.2L4.5 8l5.3-.7z') +
    `<circle cx="8" cy="8" r="2.2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="16" cy="16" r="2.2" fill="none" stroke="currentColor" stroke-width="1.8"/>` +
    line('M9.8 9.2l4.4 4.4', 2),
);

const BOSS_GLYPH = svg(line('M8 20V10M16 20V10M5 10h14') + fill('M12 3l6 4v3H6V7z'));
const STREAK_GLYPH = svg(line('M4 18c4-8 7-10 16-8') + fill('M18 6l2 4-4-1 1-3z'));
const ELEMENT_GLYPH = svg(
  fill('M12 2.8c2.2 3.2 4.5 5.8 4.5 9.2a4.5 4.5 0 1 1-9 0c0-3.4 2.3-6 4.5-9.2z') +
    line('M7.5 15.5h9', 1.8),
);
const TIME_GLYPH = svg(
  `<circle cx="12" cy="12" r="8.2" fill="none" stroke="currentColor" stroke-width="2.2"/>` + line('M12 7v5.2l3.2 2', 2.4),
);
const EXECUTE_GLYPH = svg(fill('M14 2.5 20.5 9 12 21 3.5 9z') + fill('M12 8.5l1.4 3.6 3.9.3-3 2.3.9 3.8L12 15.6l-3.2 2.7.9-3.8-3-2.3 3.9-.3z'));
const CURSED_GLYPH = ICONS.skull;
const LEGENDARY_GLYPH = ICONS.crit;

export const BOON_FAMILY_GLYPH: Record<BoonFamily, string> = {
  tap: STAT_GLYPH.tapDamage,
  crit: STAT_GLYPH.critChance,
  companions: STAT_GLYPH.companionDamage,
  elements: ELEMENT_GLYPH,
  time: TIME_GLYPH,
  abilities: STAT_GLYPH.abilityPower,
  gold: STAT_GLYPH.goldGain,
  luck: ICONS.fortune,
  parry: ICONS.shield,
  boss: BOSS_GLYPH,
  streaks: STREAK_GLYPH,
  execute: EXECUTE_GLYPH,
  cursed: CURSED_GLYPH,
  legendary: LEGENDARY_GLYPH,
};

export function boonFamilySvg(family: BoonFamily): string {
  return BOON_FAMILY_GLYPH[family];
}

export function fusionSvg(_id: string): string {
  return FUSION_DEFAULT;
}

const TOWER_MODE_GLYPH: Record<TowerMode, string> = {
  normal: svg(fill('M12 3 20 8v12H4V8z') + fill('M10 11h4v3h-4z')),
  hard: svg(fill('M12 2 21 7v13H3V7z') + line('M7 18h10M9 14h6', 2)),
  mythic: svg(fill('M12 1.5 22 7.5v13H2V7.5z') + fill('M9 10h6l-1.5 5H10.5z')),
};

export function towerModeSvg(mode: TowerMode): string {
  return TOWER_MODE_GLYPH[mode];
}

export function towerCrownSvg(): string {
  return ICONS.flag;
}

const ACHIEVEMENT_GLYPH: Record<string, string> = {
  kills: ICONS.sword,
  taps: STAT_GLYPH.tapDamage,
  bosses: BOSS_GLYPH,
  stage: STAT_GLYPH.startStage,
  companions: STAT_GLYPH.companionDamage,
  legendary: LEGENDARY_GLYPH,
  rebirth: svg(fill('M12 3a7 7 0 1 1 0 14 7 7 0 0 1 0-14z') + line('M12 8v5l3 2', 2.2)),
  specials: ICONS.beast,
  paths: ICONS.paths,
  quests: svg(fill('M6 4h12v3H6z') + fill('M8 9h8v11H8z') + fill('M10 12h4v2h-4z')),
};

export function achievementFamilySvg(key: string): string {
  return ACHIEVEMENT_GLYPH[key] ?? ICONS.fortune;
}

const TITLE_DEFAULT = svg(
  fill('M5 4h14v3H5z') + fill('M6 9h12v11H6z') + line('M9 13h6M9 16h4', 2),
);

export function titleSvg(_id: string): string {
  return TITLE_DEFAULT;
}

const RANK_MEDALS: Record<string, string> = {
  '1': svg(fill('M12 2.2l2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 14.8l-4.8 2.3.9-5.4-3.9-3.8 5.4-.8z')),
  '2': svg(
    fill('M12 3.2l1.8 3.6 4 0.6-2.9 2.8.7 3.9L12 12.8l-3.6 1.7.7-3.9-2.9-2.8 4-.6z'),
  ),
  '3': svg(
    fill('M12 4l1.4 2.8 3.1.5-2.2 2.1.5 3.1L12 11.5l-2.8 1.3.5-3.1-2.2-2.1 3.1-.5z'),
  ),
};

export function rankMedalSvg(rank: number): string {
  return RANK_MEDALS[String(rank)] ?? RANK_MEDALS['3'];
}