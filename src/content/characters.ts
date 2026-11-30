/**
 * Playable heroes. Choosing one is purely cosmetic: it changes how the hero looks and attacks, never the numbers.
 * Every id is also the id of its painted rig (public/assets/companions/<id>.png, built by art-src/companions.py).
 */
export type AttackStyle = 'axe' | 'staff' | 'spear' | 'daggers' | 'bow';

export interface CharacterDef {
  id: string;
  name: string;
  title: string;
  description: string;
  /** What they carry, shown on the selection card. */
  weapon: string;
  style: AttackStyle;
  /** Hex colour of their slash trails and magic. */
  accent: number;
  /** Where the hero is unlocked from. Null means available from the start. */
  unlock: string | null;
}

export const CHARACTERS: CharacterDef[] = [
  {
    id: 'crimson-reaver',
    name: 'Crimson Reaver',
    title: 'Axe of the broken oath',
    description: 'A fur-mantled warrior in black and gold who hews monsters in two with a double-bladed war axe.',
    weapon: 'War axe',
    style: 'axe',
    accent: 0xff4a3a,
    unlock: null,
  },
  {
    id: 'voidcaller',
    name: 'Voidcaller',
    title: 'Keeper of the quiet dark',
    description: 'A horned warlock who gathers the void into the orb of an ornate staff and hurls it at his foes.',
    weapon: 'Void staff',
    style: 'staff',
    accent: 0xb45cff,
    unlock: null,
  },
  {
    id: 'verdant-shade',
    name: 'Verdant Shade',
    title: 'Whisper in the leaves',
    description: 'A hooded forest rogue whose twin glowing daggers leave green light in the air.',
    weapon: 'Twin daggers',
    style: 'daggers',
    accent: 0x3ff0c0,
    unlock: null,
  },
  {
    id: 'nightbow-ranger',
    name: 'Nightbow Ranger',
    title: 'Never misses twice',
    description: 'A silent archer in midnight blue who nocks and looses glowing arrows from a silver longbow.',
    weapon: 'Longbow',
    style: 'bow',
    accent: 0x5aa8ff,
    unlock: null,
  },
  {
    id: 'frostward',
    name: 'Frostward',
    title: 'Warden of the white wastes',
    description: 'A fur-hooded warden in living ice who drives a crystal-tipped spear through anything in the way.',
    weapon: 'Crystal spear',
    style: 'spear',
    accent: 0x7fe8ff,
    unlock: null,
  },
];

export const DEFAULT_CHARACTER = CHARACTERS[0].id;

export function getCharacter(id: string | null | undefined): CharacterDef | undefined {
  return CHARACTERS.find((c) => c.id === id);
}

export function isCharacterId(v: unknown): v is string {
  return typeof v === 'string' && CHARACTERS.some((c) => c.id === v);
}

/** Heroes the player may pick today. Heroes with an unlock rule join this list once that rule is met. */
export function availableCharacters(unlocked: readonly string[] = []): CharacterDef[] {
  return CHARACTERS.filter((c) => c.unlock === null || unlocked.includes(c.id));
}

/** The painted card and portrait set; the earlier pixel-art PNGs stay in place for the switch below. */
export const HD_CHARACTER_ART = true;

export function characterCardUrl(id: string): string {
  const base = `${import.meta.env.BASE_URL}assets/characters`;
  return HD_CHARACTER_ART ? `${base}/hd/${id}-card.webp` : `${base}/${id}-card.png`;
}

export function characterPortraitUrl(id: string): string {
  const base = `${import.meta.env.BASE_URL}assets/characters`;
  return HD_CHARACTER_ART ? `${base}/hd/${id}-portrait.webp` : `${base}/${id}-portrait.png`;
}
