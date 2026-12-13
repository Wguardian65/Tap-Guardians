/** Small glyphs for the Skills screen: one per stat a skill can raise, and one emblem per Guardian Path (24x24 grid). */
import type { PathId } from '../content/paths';
import type { StatKey } from '../content/stats';

const svg = (body: string) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${body}</svg>`;
const fill = (d: string) => `<path fill="currentColor" d="${d}"/>`;
const line = (d: string, w = 2.2) => `<path fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>`;

export const STAT_GLYPH: Record<StatKey, string> = {
  tapDamage: svg(fill('M14.5 2.5 21.5 9.5 12 19l-3 1-1.6-1.6L6 19.8 4.2 18 5.6 16.6 4 15l1-3z') + line('M3 21l3-3', 2)),
  allDamage: svg(fill('M12 2l2.4 6.2L21 9l-5 4.3L17.6 20 12 16.6 6.4 20 8 13.3 3 9l6.6-.8z')),
  critChance: svg(line('M12 3v4M12 17v4M3 12h4M17 12h4') + `<circle cx="12" cy="12" r="5.2" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/>`),
  critDamage: svg(fill('M13 2 4 14h6l-1 8 9-12h-6z')),
  goldGain: svg(`<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2.2"/>` + fill('M11 7h2v1.2c1.4.3 2.4 1.2 2.5 2.5h-2c-.1-.5-.6-.9-1.5-.9-1 0-1.5.4-1.5.9 0 .6.6.8 1.9 1.1 1.8.4 3.2 1 3.2 2.8 0 1.3-1 2.2-2.6 2.5V18h-2v-1c-1.6-.3-2.7-1.3-2.8-2.8h2c.1.7.7 1.1 1.8 1.1s1.6-.4 1.6-1c0-.6-.6-.8-2-1.1-1.7-.4-3.1-1-3.1-2.7 0-1.2.9-2.1 2.5-2.4z')),
  companionDamage: svg(fill('M8.5 11a3 3 0 1 1 0-6 3 3 0 0 1 0 6Zm7 0a3 3 0 1 1 0-6 3 3 0 0 1 0 6ZM2 19c0-3.3 2.9-5.5 6.5-5.5 1.3 0 2.5.3 3.5.8 1-.5 2.2-.8 3.5-.8 3.6 0 6.5 2.2 6.5 5.5V20H2z')),
  attackSpeed: svg(line('M4 6l6 6-6 6M12 6l6 6-6 6', 2.6)),
  manaRegen: svg(fill('M12 2.5c3 4 6 7.4 6 11a6 6 0 0 1-12 0c0-3.6 3-7 6-11Z') + `<path fill="none" stroke="#0b0716" stroke-width="1.6" stroke-linecap="round" d="M9.2 14a2.8 2.8 0 0 0 2.8 2.8"/>`),
  maxMana: svg(fill('M12 2.5c3 4 6 7.4 6 11a6 6 0 0 1-12 0c0-3.6 3-7 6-11Z') + `<path fill="#0b0716" d="M11 10h2v2.5h2.5v2H13V17h-2v-2.5H8.5v-2H11z"/>`),
  abilityPower: svg(fill('M12 2l1.8 5.4L19 9.2l-5.2 1.8L12 16.5l-1.8-5.5L5 9.2l5.2-1.8zM18.5 14.5l.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9z')),
  abilityDuration: svg(line('M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9', 2)),
  offlineHours: svg(fill('M14.5 3.2A8.5 8.5 0 1 0 20.8 15 7 7 0 0 1 14.5 3.2Z')),
  startStage: svg(line('M6 21V4') + fill('M6 4h11l-2.5 4L17 12H6z')),
  starPower: svg(fill('M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z')),
  starWealth: svg(`<circle cx="10" cy="13" r="6.5" fill="none" stroke="currentColor" stroke-width="2.2"/>` + fill('M18.5 2l.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9z')),
};

export const PATH_EMBLEM: Record<PathId, string> = {
  vanguard: svg(fill('M12 2.5 20 5.5v6c0 4.6-3.3 8.3-8 10-4.7-1.7-8-5.4-8-10v-6z') + `<path fill="#160d24" d="M11 6h2v7h2.5l-3.5 4.5L8.5 13H11z"/>`),
  soulbinder: svg(fill('M12 2c3.2 2.8 6 6.2 6 10.2 0 4-2.7 7.3-6 9.8-3.3-2.5-6-5.8-6-9.8C6 8.2 8.8 4.8 12 2Z') + `<circle cx="10" cy="11.5" r="1.3" fill="#160d24"/><circle cx="14" cy="11.5" r="1.3" fill="#160d24"/>`),
  arcanist: svg(`<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/>` + fill('M12 5.5l1.7 4.8 4.8 1.7-4.8 1.7L12 18.5l-1.7-4.8L5.5 12l4.8-1.7z')),
  beastwarden: svg(fill('M12 12c3 0 5.5 2.6 5.5 5.2 0 1.8-1.4 2.8-3 2.8-1 0-1.7-.5-2.5-.5s-1.5.5-2.5.5c-1.6 0-3-1-3-2.8C6.5 14.6 9 12 12 12ZM5.5 7.5a2 2.4 0 1 1 0 4.8 2 2.4 0 0 1 0-4.8Zm13 0a2 2.4 0 1 1 0 4.8 2 2.4 0 0 1 0-4.8ZM9 3.5a2 2.5 0 1 1 0 5 2 2.5 0 0 1 0-5Zm6 0a2 2.5 0 1 1 0 5 2 2.5 0 0 1 0-5Z')),
  nightblade: svg(fill('M15.5 2.5a9 9 0 1 0 6 13.6A7.5 7.5 0 0 1 15.5 2.5Z') + line('M7 17 17 7', 2.4)),
  artificer: svg(fill('M10.5 2h3l.5 2.6 1.8.8 2.2-1.5 2.1 2.1-1.5 2.2.8 1.8 2.6.5v3l-2.6.5-.8 1.8 1.5 2.2-2.1 2.1-2.2-1.5-1.8.8-.5 2.6h-3l-.5-2.6-1.8-.8-2.2 1.5-2.1-2.1 1.5-2.2-.8-1.8L2 13.5v-3l2.6-.5.8-1.8-1.5-2.2 2.1-2.1 2.2 1.5 1.8-.8z') + `<circle cx="12" cy="12" r="3.2" fill="#160d24"/>`),
};

/** The Constellation glyph on the Ascension card: a four-point star with a small companion star. */
export const STAR_SVG = svg(fill('M10 2l1.9 6.1L18 10l-6.1 1.9L10 18l-1.9-6.1L2 10l6.1-1.9z') + fill('M18.5 14l.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9z'));
