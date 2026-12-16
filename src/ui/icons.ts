/** The interface's icons: painted images for tabs, menu tiles, currencies and abilities, and small inline SVG glyphs (24x24 grid) for the rest. */
const svg = (body: string, extra = '') =>
  `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" ${extra}>${body}</svg>`;

/** Painted icons under public/assets/ui (cut by art-src/ui/build_ui.py). */
const uiImg = (file: string) =>
  `<img src="${import.meta.env.BASE_URL}assets/ui/${file}.webp" alt="" width="24" height="24" draggable="false" decoding="async" />`;

export const ICONS = {
  guardian: uiImg('tab-guardian'),
  companions: uiImg('tab-companions'),
  equipment: uiImg('tab-equipment'),
  paths: uiImg('tab-skills'),
  journal: uiImg('menu-journal'),
  bestiary: uiImg('menu-bestiary'),
  corruption: uiImg('menu-corruption'),
  arena: uiImg('menu-arena'),
  guilds: uiImg('menu-guilds'),
  tower: uiImg('tab-tower'),
  shop: uiImg('menu-shop'),
  gold: uiImg('gold'),
  crystal: uiImg('crystal'),
  key: uiImg('key'),
  sigil: uiImg('sigil'),
  mana: uiImg('mana'),
  skillPoint: uiImg('skill-point'),
  daily: uiImg('menu-daily'),
  settings: uiImg('menu-settings'),
  snowflake: svg(
    '<g fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M12 2.5v19M3.8 7.25l16.4 9.5M3.8 16.75l16.4-9.5"/><path d="M9.6 4.2 12 6.4l2.4-2.2M9.6 19.8 12 17.6l2.4 2.2M4.6 10.6l3.1-1-0.7-3.2M19.4 13.4l-3.1 1 .7 3.2M4.6 13.4l3.1 1-.7 3.2M19.4 10.6l-3.1-1 .7-3.2"/></g>',
  ),
  gift: svg(
    '<path fill="currentColor" d="M3.5 9.5h17v3h-17zM5 12.5h14V21H5z" opacity=".95"/><path fill="#0d0912" opacity=".35" d="M10.8 9.5h2.4V21h-2.4z"/><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="M12 9.5C10.5 6 7 5.2 7 7.3c0 1.6 2.6 2.2 5 2.2 2.4 0 5-.6 5-2.2C17 5.2 13.5 6 12 9.5z"/>',
  ),
  // A paper lantern: cap, ribbed body and tassel (Moonrise Festival currency until its painting lands).
  lantern: svg(
    '<path fill="currentColor" d="M9 3.5h6v1.6H9zM8.6 18.9h6.8v1.6H8.6z"/><path fill="currentColor" d="M12 5.1c-4 0-6.2 3-6.2 6.9s2.2 6.9 6.2 6.9 6.2-3 6.2-6.9-2.2-6.9-6.2-6.9z"/><path fill="none" stroke="#0d0912" stroke-opacity=".35" stroke-width="1.1" d="M12 5.4v13.2M9 6.2c-1.4 1.6-1.9 3.6-1.9 5.8s.5 4.2 1.9 5.8M15 6.2c1.4 1.6 1.9 3.6 1.9 5.8s-.5 4.2-1.9 5.8"/><path fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" d="M12 20.5v2"/>',
  ),
  // A sealed envelope with a round seal (the Moonrise Festival's daily Lucky Envelope).
  envelope: svg(
    '<path fill="currentColor" d="M5 3.5h14c.6 0 1 .4 1 1v15c0 .6-.4 1-1 1H5c-.6 0-1-.4-1-1v-15c0-.6.4-1 1-1z"/><path fill="none" stroke="#0d0912" stroke-opacity=".35" stroke-width="1.2" d="M4.3 4.5 12 11l7.7-6.5"/><circle cx="12" cy="11.2" r="2.4" fill="#0d0912" fill-opacity=".35"/>',
  ),
  lock: svg(
    '<path fill="currentColor" d="M7.5 10V7.6a4.5 4.5 0 0 1 9 0V10h1.2c.7 0 1.3.6 1.3 1.3v8.4c0 .7-.6 1.3-1.3 1.3H6.3c-.7 0-1.3-.6-1.3-1.3v-8.4c0-.7.6-1.3 1.3-1.3Zm2 0h5V7.6a2.5 2.5 0 0 0-5 0Z"/>',
  ),
  shield: svg('<path fill="currentColor" d="M12 2.5 20 5.5v6c0 4.6-3.3 8.3-8 10-4.7-1.7-8-5.4-8-10v-6z"/>'),
  armor: svg(
    '<path fill="currentColor" d="M7 3 3 5.5v4.5l3 1.5V20h12v-8.5l3-1.5V5.5L17 3l-2 2.5h-6z"/>',
  ),
  aura: svg(
    '<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3.5" fill="currentColor"/>',
  ),
  trail: svg(
    '<path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" d="M3 17c4-7 8-9 18-9M5 20c4-5 8-6 15-6"/>',
  ),
  rally: uiImg('ability-rally'),
  frenzy: uiImg('ability-frenzy'),
  keen: svg(
    '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path fill="currentColor" d="M12 6.5 13.5 12 12 17.5 10.5 12z"/><path fill="currentColor" d="M6.5 12 12 10.5 17.5 12 12 13.5z" opacity=".7"/>',
  ),
  treasure: uiImg('ability-treasure'),
  meteor: uiImg('ability-meteor'),
  haste: uiImg('ability-spirits'),
  beast: svg(
    '<ellipse cx="12" cy="15.4" rx="4.6" ry="4" fill="currentColor"/><ellipse cx="5.8" cy="10" rx="2" ry="2.7" fill="currentColor"/><ellipse cx="18.2" cy="10" rx="2" ry="2.7" fill="currentColor"/><ellipse cx="9.4" cy="6.2" rx="1.8" ry="2.4" fill="currentColor"/><ellipse cx="14.6" cy="6.2" rx="1.8" ry="2.4" fill="currentColor"/>',
  ),
  executioner: svg(
    '<path fill="currentColor" d="M4 4h9.5c3.6 0 6.5 2.6 6.5 6.2 0 1-.2 1.9-.7 2.8L11 7.2V20H8.6V7.2L4 9.6z" opacity=".9"/><path fill="currentColor" d="M13 10.5 20 14l-1 2.2-6-3z"/>',
  ),
  fortune: svg(
    '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path fill="currentColor" d="m12 5.8 1.6 4.2 4.4.2-3.5 2.7 1.2 4.3L12 14.8 8.3 17.2l1.2-4.3L6 10.2 10.4 10z"/>',
  ),
  titan: uiImg('ability-titan'),
  fragment: svg('<path fill="currentColor" d="M12 2 20 9l-8 13L4 9z" opacity=".9"/><path fill="#0d0912" opacity=".35" d="M12 2 8 9h8z"/>'),
  sword: svg(
    '<path fill="currentColor" d="M19.5 2.5 21.5 4.5 11 15l-2-2z"/><path fill="currentColor" opacity=".7" d="m6.2 12.6 5.2 5.2-1.4 1.4-1.6-1.6-2.6 2.6.2 1.3-1.3.6-2.5-2.5.6-1.3 1.3.2 2.6-2.6-1.6-1.6z"/>',
  ),
  crit: svg(
    '<path fill="currentColor" d="m12 1.8 2.2 6.4 6.8.2-5.4 4.1 2 6.5L12 15l-5.6 4 2-6.5-5.4-4.1 6.8-.2z"/>',
  ),
  skull: svg(
    '<path fill="currentColor" d="M12 2.5c4.7 0 8 3.2 8 7.6 0 2.6-1.3 4.5-3 5.6V19c0 .8-.7 1.5-1.5 1.5h-7C7.7 20.5 7 19.8 7 19v-3.3c-1.7-1.1-3-3-3-5.6 0-4.4 3.3-7.6 8-7.6Z"/><circle cx="8.8" cy="11" r="2.1" fill="#0d0912"/><circle cx="15.2" cy="11" r="2.1" fill="#0d0912"/><path fill="#0d0912" d="M11 14.5h2l-1 2z"/>',
  ),
  heart: svg(
    '<path fill="currentColor" d="M12 21s-8-5.2-8-11a4.6 4.6 0 0 1 8-3 4.6 4.6 0 0 1 8 3c0 5.8-8 11-8 11z"/>',
  ),
  chevronDown: svg('<path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="m6 9 6 6 6-6"/>'),
  chevronUp: svg('<path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="m6 15 6-6 6 6"/>'),
  close: svg('<path stroke="currentColor" stroke-width="2.4" stroke-linecap="round" d="M6 6l12 12M18 6 6 18"/>'),
  flag: uiImg('menu-ranks'),
  arcade: uiImg('menu-arcade'),
  menu: svg('<g fill="currentColor"><rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6"/></g>'),
  retreat: svg('<path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M10 6 4 12l6 6M4 12h12a4 4 0 0 1 4 4"/>'),
} as const;

export type IconName = keyof typeof ICONS;
