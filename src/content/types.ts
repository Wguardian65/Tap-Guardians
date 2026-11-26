import type { SongId } from '../audio/songs';
export type Archetype = 'beast' | 'golem' | 'treant' | 'wraith' | 'serpent' | 'elemental' | 'knight' | 'chest';

export type MonsterFeature =
  | 'thorns'
  | 'crystals'
  | 'icicles'
  | 'flames'
  | 'moss'
  | 'coral'
  | 'void'
  | 'horns'
  | 'wings'
  | 'crown'
  | 'antlers'
  | 'fins'
  | 'manyEyes'
  | 'mane'
  | 'shield'
  | 'trident'
  | 'fur'
  | 'lavaCracks'
  | 'barnacles'
  | 'chains'
  | 'tentacles'
  | 'cape'
  | 'rings'
  | 'staff'
  | 'axe';

export interface MonsterPalette {
  primary: string;
  secondary: string;
  dark: string;
  /** Glowing magical accent (cores, runes, crystals). */
  accent: string;
  eye: string;
}

export interface MonsterDef {
  id: string;
  name: string;
  realmId: string;
  isBoss: boolean;
  archetype: Archetype;
  palette: MonsterPalette;
  features: MonsterFeature[];
  /** Visual size multiplier on top of the archetype's base size. */
  scale: number;
  /** Short flavour line, used by the bestiary in later phases. */
  lore: string;
}

export type AmbientKind = 'wisps' | 'shards' | 'snow' | 'embers' | 'bubbles' | 'motes';

export interface RealmDef {
  id: string;
  index: number;
  name: string;
  tagline: string;
  background: { key: string; path: string; /** Fraction of image height where combatants stand. */ groundAt: number };
  palette: {
    /** UI accent used for HUD glows and the battlefield tint. */
    accent: string;
    fog: string;
    shade: string;
  };
  ambient: { kind: AmbientKind; color: string; secondary: string; density: number };
  music: { rootMidi: number; scale: number[]; tempo: number; song: SongId };
  monsters: string[];
  boss: string;
}
