/** Original inline SVG glyphs for the interface (24x24 grid). */
const svg = (body: string, extra = '') =>
  `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" ${extra}>${body}</svg>`;

export const ICONS = {
  guardian: svg(
    '<path fill="currentColor" d="M12 2c4.4 0 7 3 7 7v4.5c0 3.6-3 6.9-7 8.5-4-1.6-7-4.9-7-8.5V9c0-4 2.6-7 7-7Z" opacity=".25"/><path fill="currentColor" d="M12 3.5c3.6 0 5.6 2.4 5.6 5.6V12H6.4V9.1c0-3.2 2-5.6 5.6-5.6Zm-5.4 9.8h10.8c-.4 2.8-2.6 5.2-5.4 6.5-2.8-1.3-5-3.7-5.4-6.5ZM9 9.6h6v1.2H9z"/>',
  ),
  companions: svg(
    '<circle cx="8" cy="7.5" r="3" fill="currentColor"/><circle cx="16.5" cy="8.5" r="2.5" fill="currentColor" opacity=".7"/><path fill="currentColor" d="M2.5 19c0-3.3 2.5-5.8 5.5-5.8s5.5 2.5 5.5 5.8z"/><path fill="currentColor" opacity=".7" d="M12.8 19c.1-2.2-.6-3.9-1.8-5 1.2-.8 2.3-1.1 3.6-1.1 2.7 0 4.9 2.3 4.9 5.2V19z"/>',
  ),
  equipment: svg(
    '<path fill="currentColor" d="M8 3h8l1.2 2.2L21 6.5l-1.3 4.6-2.7-.6V20c-1.6.7-3.2 1-5 1s-3.4-.3-5-1v-9.5l-2.7.6L3 6.5l3.8-1.3z" opacity=".9"/><path fill="#0d0912" opacity=".45" d="M10 4.6h4l-2 2.6z"/>',
  ),
  paths: svg(
    '<path stroke="currentColor" stroke-width="2" fill="none" d="M12 20v-6m0 0-5-5m5 5 5-5M7 9V5m10 4V5"/><circle cx="12" cy="20" r="2" fill="currentColor"/><circle cx="7" cy="5" r="2" fill="currentColor"/><circle cx="17" cy="5" r="2" fill="currentColor"/><circle cx="12" cy="13.5" r="2" fill="currentColor"/>',
  ),
  journal: svg(
    '<path fill="currentColor" d="M5 3h11a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H5z" opacity=".85"/><path fill="#0d0912" opacity=".45" d="M8 7.5h7v1.6H8zM8 11.2h7v1.6H8z"/>',
  ),
  guilds: svg(
    '<path fill="currentColor" d="M5 2.5h1.6v19H5z"/><path fill="currentColor" d="M7.4 3.5H19l-2.6 4.1L19 11.7H7.4z" opacity=".9"/>',
  ),
  tower: svg(
    '<path fill="currentColor" d="M7 21V9.5L5.4 8.6V4.5h2.4v1.4h1.7V4.5h2v1.4h1.7V4.5h2.4v4.1L16 9.5V21z" opacity=".9"/><path fill="#0d0912" opacity=".45" d="M10.6 21v-4.2a1.4 1.4 0 0 1 2.8 0V21zM9.6 11h1.6v2H9.6zm3.2 0h1.6v2h-1.6z"/>',
  ),
  shop: svg(
    '<path fill="currentColor" d="M9 4.2c.4-1 1.7-1.7 3-1.7s2.6.7 3 1.7l-1.2 1.6h-3.6z" opacity=".75"/><path fill="currentColor" d="M8.4 6.4h7.2c2.9 2.2 4.9 5.8 4.9 9.3 0 3.2-3.8 5.3-8.5 5.3s-8.5-2.1-8.5-5.3c0-3.5 2-7.1 4.9-9.3Z"/><path fill="#0d0912" opacity=".4" d="M11.2 11h1.6v6h-1.6z"/>',
  ),
  gold: svg(
    '<circle cx="12" cy="12" r="9" fill="#f2b632"/><circle cx="12" cy="12" r="9" fill="none" stroke="#7a4a08" stroke-width="1.4"/><circle cx="12" cy="12" r="5.6" fill="none" stroke="#ffe9a0" stroke-width="1.4"/><path fill="#ffe9a0" d="M8.5 8.4a5 5 0 0 1 4-2.1v1.4a3.7 3.7 0 0 0-3 1.6z"/>',
  ),
  crystal: svg(
    '<path fill="#6ff3ff" d="m12 2 6 6.5L12 22 6 8.5z"/><path fill="#c6fbff" d="M12 2 6 8.5h12z" opacity=".8"/><path fill="#2a8fb0" d="M12 22 18 8.5h-6z" opacity=".6"/><path fill="none" stroke="#0b3a4a" stroke-width="1.1" d="m12 2 6 6.5L12 22 6 8.5z"/>',
  ),
  key: svg(
    '<circle cx="8" cy="8.5" r="4.6" fill="none" stroke="currentColor" stroke-width="2.4"/><path fill="currentColor" d="M11.2 11.6 20.5 21l-1.7 1.7-1.7-1.7-1.3 1.3-1.6-1.6 1.3-1.3-1.2-1.2-1.3 1.3L9.6 13.2z" opacity=".95"/>',
  ),
  settings: svg(
    '<path fill="currentColor" d="m13.8 2 .5 2.4c.7.2 1.3.6 1.9 1l2.3-.8 1.8 3.1-1.8 1.6a7 7 0 0 1 0 2.2l1.8 1.6-1.8 3.1-2.3-.8c-.6.4-1.2.8-1.9 1l-.5 2.6h-3.6l-.5-2.6c-.7-.2-1.3-.6-1.9-1l-2.3.8-1.8-3.1 1.8-1.6a7 7 0 0 1 0-2.2L3.7 7.7l1.8-3.1 2.3.8c.6-.4 1.2-.8 1.9-1L10.2 2Zm-1.8 6.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8Z"/>',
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
  rally: svg('<path fill="currentColor" d="M12 2 14.6 9H22l-6 4.6 2.3 7.4L12 16.6 5.7 21 8 13.6 2 9h7.4z"/>'),
  frenzy: svg('<path fill="currentColor" d="M13 2 4 14h6l-1 8 9-12h-6z"/>'),
  keen: svg(
    '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path fill="currentColor" d="M12 6.5 13.5 12 12 17.5 10.5 12z"/><path fill="currentColor" d="M6.5 12 12 10.5 17.5 12 12 13.5z" opacity=".7"/>',
  ),
  treasure: svg(
    '<path fill="currentColor" d="M3 10c0-2.8 4-5 9-5s9 2.2 9 5v8H3z" opacity=".85"/><path fill="#0d0912" opacity=".4" d="M3 13h18v1.5H3z"/><circle cx="12" cy="13.5" r="1.6" fill="currentColor"/>',
  ),
  meteor: svg(
    '<path fill="currentColor" d="M15.5 8.5a5 5 0 1 1-7 7 5 5 0 0 1 7-7Z"/><path fill="currentColor" opacity=".55" d="M2.5 3.5 11 10 9.6 11.4 3 5z"/><path fill="currentColor" opacity=".4" d="M2.5 9.5 8.6 13.2l-1 1.2L2.5 11.5z"/><path fill="currentColor" opacity=".4" d="M8.5 2.5 12.2 8.6l-1.2 1L8.5 4.5z"/>',
  ),
  haste: svg(
    '<path fill="currentColor" d="M4 5.5 12.5 12 4 18.5V15l4.3-3L4 9z"/><path fill="currentColor" d="M12 5.5 20.5 12 12 18.5V15l4.3-3L12 9z" opacity=".75"/>',
  ),
  beast: svg(
    '<ellipse cx="12" cy="15.4" rx="4.6" ry="4" fill="currentColor"/><ellipse cx="5.8" cy="10" rx="2" ry="2.7" fill="currentColor"/><ellipse cx="18.2" cy="10" rx="2" ry="2.7" fill="currentColor"/><ellipse cx="9.4" cy="6.2" rx="1.8" ry="2.4" fill="currentColor"/><ellipse cx="14.6" cy="6.2" rx="1.8" ry="2.4" fill="currentColor"/>',
  ),
  executioner: svg(
    '<path fill="currentColor" d="M4 4h9.5c3.6 0 6.5 2.6 6.5 6.2 0 1-.2 1.9-.7 2.8L11 7.2V20H8.6V7.2L4 9.6z" opacity=".9"/><path fill="currentColor" d="M13 10.5 20 14l-1 2.2-6-3z"/>',
  ),
  fortune: svg(
    '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path fill="currentColor" d="m12 5.8 1.6 4.2 4.4.2-3.5 2.7 1.2 4.3L12 14.8 8.3 17.2l1.2-4.3L6 10.2 10.4 10z"/>',
  ),
  titan: svg(
    '<path fill="currentColor" d="M3.5 18.5 9 6l3 5 3-5 5.5 12.5z" opacity=".9"/><path fill="#0d0912" opacity=".35" d="M9 6 7.8 9.6l4.2 4.2 4.2-4.2L15 6l-3 5z"/><path fill="currentColor" d="M3.5 19.5h17V21h-17z"/>',
  ),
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
  chevronDown: svg('<path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="m6 9 6 6 6-6"/>'),
  chevronUp: svg('<path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="m6 15 6-6 6 6"/>'),
  close: svg('<path stroke="currentColor" stroke-width="2.4" stroke-linecap="round" d="M6 6l12 12M18 6 6 18"/>'),
  flag: svg('<path fill="currentColor" d="M5 2.5h1.6v19H5z"/><path fill="currentColor" d="M7.4 3.5H19l-2.6 4.1L19 11.7H7.4z"/>'),
  arcade: svg(
    '<path fill="currentColor" d="M7 8h10a5 5 0 0 1 4.9 6l-.6 3a2.6 2.6 0 0 1-4.5 1.2L15 16H9l-1.8 2.2a2.6 2.6 0 0 1-4.5-1.2l-.6-3A5 5 0 0 1 7 8z"/><path fill="#0d0912" d="M7.2 10.4h1.4v1.5H10v1.4H8.6v1.5H7.2v-1.5H5.8v-1.4h1.4z"/><circle cx="15.6" cy="11.2" r="1.1" fill="#0d0912"/><circle cx="18" cy="13" r="1.1" fill="#0d0912"/>',
  ),
  menu: svg('<g fill="currentColor"><rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6"/></g>'),
  retreat: svg('<path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M10 6 4 12l6 6M4 12h12a4 4 0 0 1 4 4"/>'),
} as const;

export type IconName = keyof typeof ICONS;
