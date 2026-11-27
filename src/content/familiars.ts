import type { MonsterDef, MonsterPalette, MonsterFeature, Archetype } from './types';
import type { StatKey } from './stats';

export interface FamiliarDef {
  id: string;
  name: string;
  lore: string;
  /** Bonus granted while this familiar is the equipped one, per familiar level. */
  activeStat: StatKey;
  activePerLevel: number;
  /** Bonus granted by owning this familiar at all, per familiar level. */
  passiveStat: StatKey;
  passivePerLevel: number;
  art: { archetype: Archetype; palette: MonsterPalette; features: MonsterFeature[] };
}

export const FAMILIARS: FamiliarDef[] = [
  {
    id: 'emberfang',
    name: 'Emberfang',
    lore: 'A fox-sized drake that bites where the armour is thinnest.',
    activeStat: 'critDamage',
    activePerLevel: 0.03,
    passiveStat: 'tapDamage',
    passivePerLevel: 0.004,
    art: { archetype: 'beast', palette: { primary: '#8a3a22', secondary: '#f08a4b', dark: '#3a160c', accent: '#ffb347', eye: '#fff0b0' }, features: ['horns'] },
  },
  {
    id: 'frostling',
    name: 'Frostling',
    lore: 'Snow that remembers the shape of a hand.',
    activeStat: 'tapDamage',
    activePerLevel: 0.03,
    passiveStat: 'critChance',
    passivePerLevel: 0.002,
    art: { archetype: 'elemental', palette: { primary: '#7fc8ef', secondary: '#e8f8ff', dark: '#1d3a52', accent: '#9fe7ff', eye: '#ffffff' }, features: ['icicles'] },
  },
  {
    id: 'void-wisp',
    name: 'Void Wisp',
    lore: 'A mote of nothing that drinks light and gives back power.',
    activeStat: 'manaRegen',
    activePerLevel: 0.05,
    passiveStat: 'maxMana',
    passivePerLevel: 0.01,
    art: { archetype: 'wraith', palette: { primary: '#2a1a48', secondary: '#6b4aa8', dark: '#0c0618', accent: '#c28bff', eye: '#f0e4ff' }, features: ['void'] },
  },
  {
    id: 'soul-dragon',
    name: 'Soul Dragon',
    lore: 'It hatched from the last thing a dying guardian said.',
    activeStat: 'allDamage',
    activePerLevel: 0.02,
    passiveStat: 'companionDamage',
    passivePerLevel: 0.01,
    art: { archetype: 'serpent', palette: { primary: '#3d4a7a', secondary: '#9fb4ff', dark: '#161c36', accent: '#ffe38a', eye: '#ffffff' }, features: ['wings', 'horns'] },
  },
  {
    id: 'gilded-mimic',
    name: 'Gilded Mimic',
    lore: 'It is only a chest until it bites.',
    activeStat: 'goldGain',
    activePerLevel: 0.04,
    passiveStat: 'goldGain',
    passivePerLevel: 0.01,
    art: { archetype: 'golem', palette: { primary: '#c9a13a', secondary: '#ffe38a', dark: '#4a3608', accent: '#fff4c2', eye: '#ffffff' }, features: ['chains'] },
  },
  {
    id: 'crystal-fox',
    name: 'Crystal Fox',
    lore: 'Its tail refracts the light of every companion it sees.',
    activeStat: 'companionDamage',
    activePerLevel: 0.04,
    passiveStat: 'offlineHours',
    passivePerLevel: 0.05,
    art: { archetype: 'beast', palette: { primary: '#6ad8d0', secondary: '#c9fff5', dark: '#164a48', accent: '#7fffd4', eye: '#ffffff' }, features: ['crystals'] },
  },
  {
    id: 'shadow-raven',
    name: 'Shadow Raven',
    lore: 'It arrives before the sound of its wings.',
    activeStat: 'attackSpeed',
    activePerLevel: 0.03,
    passiveStat: 'abilityDuration',
    passivePerLevel: 0.01,
    art: { archetype: 'beast', palette: { primary: '#1c1c2a', secondary: '#4a4a66', dark: '#08080e', accent: '#8fd4ff', eye: '#d8f2ff' }, features: ['wings'] },
  },
  {
    id: 'arcane-serpent',
    name: 'Arcane Serpent',
    lore: 'Coiled around the Guardian\'s staff, counting spells.',
    activeStat: 'abilityPower',
    activePerLevel: 0.04,
    passiveStat: 'manaRegen',
    passivePerLevel: 0.01,
    art: { archetype: 'serpent', palette: { primary: '#2f6a5a', secondary: '#7fe0c0', dark: '#0f2a24', accent: '#c9a8ff', eye: '#ffffff' }, features: ['rings', 'staff'] },
  },
  {
    id: 'thunder-cub',
    name: 'Thunder Cub',
    lore: 'Every growl leaves a faint crackle in the air.',
    activeStat: 'critChance',
    activePerLevel: 0.004,
    passiveStat: 'attackSpeed',
    passivePerLevel: 0.005,
    art: { archetype: 'beast', palette: { primary: '#5a5a9a', secondary: '#c8c8ff', dark: '#202040', accent: '#fff27a', eye: '#ffffff' }, features: ['mane'] },
  },
  {
    id: 'celestial-owl',
    name: 'Celestial Owl',
    lore: 'Reads the stars like scripture and lends the Guardian their strength.',
    activeStat: 'abilityPower',
    activePerLevel: 0.04,
    passiveStat: 'goldGain',
    passivePerLevel: 0.01,
    art: { archetype: 'beast', palette: { primary: '#d8c8a0', secondary: '#fff4d8', dark: '#4a3e22', accent: '#ffe38a', eye: '#1a1408' }, features: ['crown', 'wings'] },
  },
];

const BY_ID = new Map(FAMILIARS.map((f) => [f.id, f]));

export function getFamiliarDef(id: string): FamiliarDef | undefined {
  return BY_ID.get(id);
}

/** Monster-rig definition used to draw a familiar. Namespaced so the art cache never collides with enemies or companions. */
export function familiarArtDef(def: FamiliarDef): MonsterDef {
  return {
    id: `familiar:${def.id}`,
    name: def.name,
    realmId: 'familiar',
    isBoss: false,
    archetype: def.art.archetype,
    palette: def.art.palette,
    features: def.art.features,
    scale: 0.6,
    lore: def.lore,
  };
}
