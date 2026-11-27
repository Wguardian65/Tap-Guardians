import type { MonsterDef, MonsterPalette, MonsterFeature, Archetype } from './types';
import type { StatKey } from './stats';

export interface FamiliarDef {
  id: string;
  name: string;
  lore: string;
  /** Name of the special bonus an equipped familiar grants. */
  perk: string;
  /** Bonus granted while this familiar is one of the equipped ones, per familiar level. Every familiar uses a different stat. */
  activeStat: StatKey;
  activePerLevel: number;
  /** Small bonus granted by owning this familiar at all, per familiar level. */
  passiveStat: StatKey;
  passivePerLevel: number;
  /** Procedural look used only when the painted atlas is missing. */
  art: { archetype: Archetype; palette: MonsterPalette; features: MonsterFeature[] };
}

export const FAMILIARS: FamiliarDef[] = [
  {
    id: 'bloomspirit',
    name: 'Bloomspirit',
    lore: 'A young stag of the glade; flowers open wherever it rests.',
    perk: 'Verdant Bloom',
    activeStat: 'allDamage',
    activePerLevel: 0.02,
    passiveStat: 'familiarDamage',
    passivePerLevel: 0.01,
    art: { archetype: 'beast', palette: { primary: '#8a4fc0', secondary: '#f3a6e0', dark: '#2a1238', accent: '#ffd1f0', eye: '#ffffff' }, features: ['horns'] },
  },
  {
    id: 'bulwark-beetle',
    name: 'Bulwark Beetle',
    lore: 'A living gatehouse. Nothing has ever gotten past its shell.',
    perk: 'Warding Shell',
    activeStat: 'maxMana',
    activePerLevel: 0.04,
    passiveStat: 'allDamage',
    passivePerLevel: 0.003,
    art: { archetype: 'golem', palette: { primary: '#6d6a78', secondary: '#c9a44a', dark: '#23212b', accent: '#5fd8ff', eye: '#bff3ff' }, features: [] },
  },
  {
    id: 'chainhorn',
    name: 'Chainhorn',
    lore: 'A chained ram that took the fetters as armour and the grudge as fuel.',
    perk: 'Unbound Fury',
    activeStat: 'critDamage',
    activePerLevel: 0.03,
    passiveStat: 'critChance',
    passivePerLevel: 0.0015,
    art: { archetype: 'beast', palette: { primary: '#4a2a6a', secondary: '#9a5be0', dark: '#160a24', accent: '#c9a8ff', eye: '#f0e0ff' }, features: ['horns', 'chains'] },
  },
  {
    id: 'cinderwing',
    name: 'Cinderwing',
    lore: 'A phoenix chick; every feather it sheds lands as a small fire.',
    perk: 'Cinder Spark',
    activeStat: 'tapDamage',
    activePerLevel: 0.03,
    passiveStat: 'goldGain',
    passivePerLevel: 0.008,
    art: { archetype: 'beast', palette: { primary: '#b8381c', secondary: '#ffb347', dark: '#3a0c06', accent: '#ffe38a', eye: '#fff0b0' }, features: ['wings'] },
  },
  {
    id: 'lunara',
    name: 'Lunara',
    lore: 'A moon-touched cat with wings of dusk. She naps through the worst of it.',
    perk: 'Moonwell',
    activeStat: 'manaRegen',
    activePerLevel: 0.04,
    passiveStat: 'maxMana',
    passivePerLevel: 0.01,
    art: { archetype: 'beast', palette: { primary: '#b8a8e8', secondary: '#f4ecff', dark: '#3a2e5c', accent: '#ffe38a', eye: '#9a6bff' }, features: ['wings', 'crown'] },
  },
  {
    id: 'shadefeather',
    name: 'Shadefeather',
    lore: 'It arrives before the sound of its wings, and leaves nothing behind but green light.',
    perk: "Raven's Eye",
    activeStat: 'critChance',
    activePerLevel: 0.004,
    passiveStat: 'critDamage',
    passivePerLevel: 0.01,
    art: { archetype: 'beast', palette: { primary: '#1c1c2a', secondary: '#4a4a66', dark: '#08080e', accent: '#4dff9a', eye: '#9affc8' }, features: ['wings'] },
  },
  {
    id: 'shardwing',
    name: 'Shardwing',
    lore: 'A drake grown from a shattered crystal. It shines brightest in a fight.',
    perk: 'Prism Edge',
    activeStat: 'abilityPower',
    activePerLevel: 0.04,
    passiveStat: 'manaRegen',
    passivePerLevel: 0.01,
    art: { archetype: 'serpent', palette: { primary: '#5a3a9a', secondary: '#b49aff', dark: '#1a0f33', accent: '#e0c8ff', eye: '#ffffff' }, features: ['wings', 'crystals'] },
  },
  {
    id: 'solpup',
    name: 'Solpup',
    lore: 'A small gold fox who carries a piece of the morning wherever it goes.',
    perk: 'Sunlit Fortune',
    activeStat: 'goldGain',
    activePerLevel: 0.04,
    passiveStat: 'tapDamage',
    passivePerLevel: 0.004,
    art: { archetype: 'beast', palette: { primary: '#e8a43a', secondary: '#fff0b0', dark: '#5a3408', accent: '#ffd35a', eye: '#ffffff' }, features: ['mane'] },
  },
  {
    id: 'stormclaw',
    name: 'Stormclaw',
    lore: 'A wolf that runs ahead of the thunder and arrives with it.',
    perk: 'Stormrush',
    activeStat: 'attackSpeed',
    activePerLevel: 0.025,
    passiveStat: 'abilityDuration',
    passivePerLevel: 0.008,
    art: { archetype: 'beast', palette: { primary: '#1c2f6a', secondary: '#6f9aff', dark: '#080f2a', accent: '#9fe0ff', eye: '#e0f8ff' }, features: ['mane'] },
  },
  {
    id: 'tidefin',
    name: 'Tidefin',
    lore: 'A crowned water dragon, patient the way tides are patient.',
    perk: 'Tidal Patience',
    activeStat: 'abilityDuration',
    activePerLevel: 0.03,
    passiveStat: 'abilityPower',
    passivePerLevel: 0.01,
    art: { archetype: 'serpent', palette: { primary: '#1f7ad8', secondary: '#7fe0ff', dark: '#0a2a52', accent: '#ffe38a', eye: '#ffffff' }, features: ['wings'] },
  },
  {
    id: 'voidling',
    name: 'Voidling',
    lore: 'A scrap of night with eyes. It drinks the dark and gives back hunger.',
    perk: 'Void Hunger',
    activeStat: 'familiarDamage',
    activePerLevel: 0.04,
    passiveStat: 'companionDamage',
    passivePerLevel: 0.008,
    art: { archetype: 'wraith', palette: { primary: '#2a1a48', secondary: '#7a3ad8', dark: '#0c0618', accent: '#c28bff', eye: '#f0e4ff' }, features: ['void'] },
  },
  {
    id: 'wraithfang',
    name: 'Wraithfang',
    lore: 'A pup of cold flame. Its howl still calls the old companions to heel.',
    perk: 'Spectral Pack',
    activeStat: 'companionDamage',
    activePerLevel: 0.04,
    passiveStat: 'attackSpeed',
    passivePerLevel: 0.004,
    art: { archetype: 'beast', palette: { primary: '#8a98c8', secondary: '#9fe7ff', dark: '#2a3452', accent: '#7fe8ff', eye: '#ffffff' }, features: ['mane'] },
  },
];

const BY_ID = new Map(FAMILIARS.map((f) => [f.id, f]));

export function getFamiliarDef(id: string): FamiliarDef | undefined {
  return BY_ID.get(id);
}

/** The ten familiars used before the painted cast, and the new familiar each one became. Levels carry over one to one. */
export const LEGACY_FAMILIAR_IDS: Record<string, string> = {
  emberfang: 'cinderwing',
  frostling: 'tidefin',
  'void-wisp': 'voidling',
  'soul-dragon': 'shardwing',
  'gilded-mimic': 'solpup',
  'crystal-fox': 'lunara',
  'shadow-raven': 'shadefeather',
  'arcane-serpent': 'wraithfang',
  'thunder-cub': 'stormclaw',
  'celestial-owl': 'bloomspirit',
};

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

export function familiarPortraitUrl(id: string): string {
  return `${import.meta.env.BASE_URL}assets/familiars/${id}-card.jpg`;
}
