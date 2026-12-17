import { VAULT_SET_SPECS } from './vaultCatalog';

export interface SlashTrailDef {
  id: string;
  name: string;
  description: string;
  /** Tint applied to the Guardian's slash effect. */
  color: number;
  /** Realm Crystals. Zero means owned from the start. */
  cost: number;
  /** Season id when the trail is only sold during that season. */
  season: string | null;
  /** Earned from a season's reward track instead of sold. */
  reward?: boolean;
  /** Only from the Relic Vault (one of a Vault set's three pieces). */
  vault?: true;
  /** Only from a real-money pack (iPhone app); listed once owned. */
  packOnly?: true;
}

export const DEFAULT_SLASH_TRAIL = 'steel-arc';

export const SLASH_TRAILS: SlashTrailDef[] = [
  {
    id: DEFAULT_SLASH_TRAIL,
    name: 'Steel Arc',
    description: 'The plain silver arc every Guardian starts with.',
    color: 0xe8fbff,
    cost: 0,
    season: null,
  },
  {
    id: 'ember-arc',
    name: 'Ember Arc',
    description: 'A trail of sparks left by a blade still hot from the forge.',
    color: 0xff7a2e,
    cost: 25,
    season: null,
  },
  {
    id: 'frost-arc',
    name: 'Frost Arc',
    description: 'Cold light that hangs in the air for a moment after each swing.',
    color: 0x7fd6ff,
    cost: 45,
    season: null,
  },
  {
    id: 'void-arc',
    name: 'Void Arc',
    description: 'A dark violet crescent edged with a thin ring of light.',
    color: 0xb38cff,
    cost: 75,
    season: null,
  },
  {
    id: 'gilded-arc',
    name: 'Gilded Arc',
    description: 'Gold leaf that scatters with every strike.',
    color: 0xffd76a,
    cost: 120,
    season: null,
  },
  {
    id: 'lantern-arc',
    name: 'Lantern Arc',
    description: 'A warm lantern glow, sold only during the Lantern Festival.',
    color: 0xffb347,
    cost: 40,
    season: 'lantern-festival',
  },
  {
    id: 'candy-cane-arc',
    name: 'Candy Cane Arc',
    description: 'A red-and-white striped arc with a dusting of sugar snow. Frostfall Christmas reward.',
    color: 0xff4d5e,
    cost: 0,
    season: 'frostfall-christmas',
    reward: true,
  },
  {
    id: 'firework-arc',
    name: 'Firework Arc',
    description: 'A red-gold arc that bursts into a spray of sparks. Moonrise Festival reward.',
    color: 0xffb02e,
    cost: 0,
    season: 'moonrise-festival',
    reward: true,
  },
  {
    id: 'trailblazer',
    name: 'Trailblazer',
    description: 'A blazing white-gold arc that burns out into orange flame. Starter Pack exclusive.',
    color: 0xffb040,
    cost: 0,
    season: null,
    reward: true,
    packOnly: true,
  },
  // Relic Vault: each Vault set's attack effect, painted as a full trail (Cursor, Dec 2026).
  ...VAULT_SET_SPECS.map((set) => ({
    id: set.pieces.attackEffect.id,
    name: set.pieces.attackEffect.name,
    description: `${set.pieces.attackEffect.lore} Part of the ${set.name} set.`,
    color: set.accent,
    cost: 0,
    season: null,
    reward: true,
    vault: true as const,
  })),
];

export function getSlashTrail(id: string): SlashTrailDef | undefined {
  return SLASH_TRAILS.find((t) => t.id === id);
}

/**
 * `weaponSkin` repaints the slash; `heldWeapon` is a weapon drawn in the hand of Guardians painted empty-handed (the
 * Relic Vault's set weapons).
 */
export type ExclusiveCosmeticKind = 'guardianAura' | 'profileBorder' | 'weaponSkin' | 'heldWeapon';

/** Cosmetics that are never sold. The Hard Tower's first clear is the only way to earn them. */
export interface ExclusiveCosmeticDef {
  id: string;
  kind: ExclusiveCosmeticKind;
  name: string;
  description: string;
  /** Colour of the effect. Borders are drawn in CSS and do not use it. */
  color: number;
  /** Where it is earned, shown while it is locked. */
  source: string;
  /** Only from the Relic Vault (one of a Vault set's three pieces). */
  vault?: true;
  /** Only from a real-money pack (iPhone app); listed once owned. */
  packOnly?: true;
}

export const EXCLUSIVE_COSMETICS: ExclusiveCosmeticDef[] = [
  {
    id: 'eternity-aura',
    kind: 'guardianAura',
    name: 'Eternity Aura',
    description: 'A slow violet ring with motes that drift around your Guardian in every fight.',
    color: 0xb07cff,
    source: 'Hard Tower, floor 100',
  },
  {
    id: 'eternity-border',
    kind: 'profileBorder',
    name: 'Eternity Border',
    description: 'A starlit frame that shifts around your hero portrait.',
    color: 0xb07cff,
    source: 'Hard Tower, floor 100',
  },
  {
    id: 'oblivions-edge',
    kind: 'weaponSkin',
    name: "Oblivion's Edge",
    description: 'The Guardian\'s blade leaves a black-violet arc with a trail of dying light.',
    color: 0x6b2cff,
    source: 'Hard Tower, floor 100',
  },
  {
    id: 'frostfall-aura',
    kind: 'guardianAura',
    name: 'Frostfall Aura',
    description: 'A ring of falling snow and ice crystals circles your Guardian in every fight.',
    color: 0x9fe9ff,
    source: 'Frostfall Christmas, 1000 Snowflakes',
  },
  {
    id: 'frostfall-border',
    kind: 'profileBorder',
    name: 'Frostfall Border',
    description: 'A frosted frame of holly and ice around your hero portrait.',
    color: 0x9fe9ff,
    source: 'Frostfall Christmas, 420 Snowflakes',
  },
  {
    id: 'moonrise-aura',
    kind: 'guardianAura',
    name: 'Moonrise Aura',
    description: 'Paper lanterns and a silver moon halo circle your Guardian in every fight.',
    color: 0xffc04d,
    source: 'Moonrise Festival, 1250 Lanterns',
  },
  {
    id: 'moonrise-border',
    kind: 'profileBorder',
    name: 'Moonrise Border',
    description: 'A red lacquer frame with gold clouds and a crescent moon around your hero portrait.',
    color: 0xe8303a,
    source: 'Moonrise Festival, 490 Lanterns',
  },
  {
    id: 'champions-edge',
    kind: 'weaponSkin',
    name: "Champion's Edge",
    description: 'Your blade leaves a crimson-gold arc, like a champion saluting the crowd.',
    color: 0xff5a3c,
    source: 'Arena shop, 1000 Arena Tokens',
  },
  {
    id: 'colosseum-aura',
    kind: 'guardianAura',
    name: 'Colosseum Aura',
    description: 'A ring of drifting embers and laurel light circles your Guardian in every fight.',
    color: 0xffb347,
    source: 'Arena shop, 1200 Arena Tokens',
  },
  {
    id: 'laurel-border',
    kind: 'profileBorder',
    name: "Champion's Laurel",
    description: 'A golden laurel wreath with a crimson ribbon around your hero portrait, for Arena champions.',
    color: 0xf2c14e,
    source: 'Reach Diamond League in an Arena season',
  },
  {
    id: 'pantheon-border',
    kind: 'profileBorder',
    name: 'Pantheon Border',
    description: 'A radiant frame of tiny crests, one for every Guardian, circling your hero portrait.',
    color: 0xffe08a,
    source: 'Own every Guardian outside the Vault',
  },
  {
    id: 'gladiator-border',
    kind: 'profileBorder',
    name: 'Gladiator Border',
    description: 'A bronze-and-crimson arena frame of crossed blades around your hero portrait.',
    color: 0xd9822b,
    source: 'Arena Shop, 800 Arena Tokens',
  },
  {
    id: 'warlord-aura',
    kind: 'guardianAura',
    name: 'Warlord Aura',
    description: 'A ring of battle standards and drifting embers circles your Guardian.',
    color: 0xff9a3d,
    source: 'Raid Shop, 1500 Raid Medals',
  },
  {
    id: 'founder-border',
    kind: 'profileBorder',
    name: 'Founder Border',
    description: 'A gold and royal-purple frame with a little crown, for those who supported Tap Guardians.',
    color: 0xc89bff,
    source: 'Supporter Pack',
    packOnly: true,
  },
  // Relic Vault: each Vault set's aura and weapon.
  ...VAULT_SET_SPECS.flatMap((set): ExclusiveCosmeticDef[] => [
    {
      id: set.pieces.aura.id,
      kind: 'guardianAura',
      name: set.pieces.aura.name,
      description: `${set.pieces.aura.lore} Part of the ${set.name} set.`,
      color: set.accent,
      source: 'Relic Vault',
      vault: true,
    },
    {
      id: set.pieces.weapon.id,
      kind: 'heldWeapon',
      name: set.pieces.weapon.name,
      description: `${set.pieces.weapon.lore} Held by Guardians painted empty-handed. Part of the ${set.name} set.`,
      color: set.accent,
      source: 'Relic Vault',
      vault: true,
    },
  ]),
];

export function getExclusiveCosmetic(id: string): ExclusiveCosmeticDef | undefined {
  return EXCLUSIVE_COSMETICS.find((c) => c.id === id);
}
