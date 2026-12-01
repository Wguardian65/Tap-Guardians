/**
 * The player Guardian. There is one hero for now: gear changes how they look and attack, never the numbers.
 * Extra heroes can be added later without changing the equipment doll.
 */
export type AttackStyle = 'axe' | 'staff' | 'spear' | 'daggers' | 'bow';

export interface CharacterDef {
  id: string;
  name: string;
  title: string;
  description: string;
  /** What they carry when nothing is equipped. */
  weapon: string;
  style: AttackStyle;
  /** Hex colour of their slash trails and magic when no attack-effect gear is worn. */
  accent: number;
  /** Where the hero is unlocked from. Null means available from the start. */
  unlock: string | null;
}

export const CHARACTERS: CharacterDef[] = [
  {
    id: 'guardian',
    name: 'Guardian',
    title: 'Warden of the broken gate',
    description: 'A plain-clothed warden. Equip weapons, armour, helms and auras to dress them for war.',
    weapon: 'Unarmed',
    style: 'axe',
    accent: 0x6ff3ff,
    unlock: null,
  },
];

export const DEFAULT_CHARACTER = CHARACTERS[0].id;

/** Older saves named a painted hero; those ids now resolve to the single Guardian. */
const LEGACY_HEROES = new Set(['crimson-reaver', 'voidcaller', 'verdant-shade', 'nightbow-ranger', 'frostward']);

export function getCharacter(id: string | null | undefined): CharacterDef | undefined {
  if (!id) return undefined;
  if (LEGACY_HEROES.has(id)) return CHARACTERS[0];
  return CHARACTERS.find((c) => c.id === id);
}

export function isCharacterId(v: unknown): v is string {
  return typeof v === 'string' && (CHARACTERS.some((c) => c.id === v) || LEGACY_HEROES.has(v));
}

/** Heroes the player may pick today. */
export function availableCharacters(unlocked: readonly string[] = []): CharacterDef[] {
  void unlocked;
  return CHARACTERS.filter((c) => c.unlock === null);
}

/** Portrait is drawn from the live loadout; this URL is only a fallback favicon-sized mark. */
export function characterPortraitUrl(_id: string): string {
  return `${import.meta.env.BASE_URL}assets/guardian-portrait.png`;
}

export function characterCardUrl(_id: string): string {
  return `${import.meta.env.BASE_URL}assets/guardian-portrait.png`;
}
