import { BALANCE } from '../config/balance';
import type { VaultRarityId } from './equipment';
import type { TowerMode } from './tower';

/**
 * The Guardians the player can play as. Each one is a complete look: a painted body with its own five attack poses
 * (`public/assets/guardian/hd/guardian-<body>.webp`). Gear never changes how a Guardian looks, only its numbers.
 *
 * Adding a Guardian: drop its sheet in `art-src/guardians/incoming`, run `build_guardian.py`, and add an entry here.
 */
export type AttackStyle = 'axe' | 'staff' | 'spear' | 'daggers' | 'bow';

/** How a Guardian is earned. */
export type GuardianUnlock =
  /** One of the three the player picks from on day one. The other two join later (`BALANCE.guardians.startersJoinStage`). */
  | { kind: 'starter' }
  | { kind: 'stage'; stage: number }
  | { kind: 'rebirth'; count: number }
  /** Clear the hundredth floor of this Tower once. */
  | { kind: 'tower'; mode: TowerMode }
  | { kind: 'bosses'; count: number }
  /** Only from the Relic Vault. */
  | { kind: 'vault'; rarity: VaultRarityId };

export interface CharacterDef {
  id: string;
  name: string;
  title: string;
  description: string;
  /** Painted body atlas id: `guardian-<body>.webp`. */
  body: string;
  /**
   * Gear art held in the painted fist, for bodies painted empty-handed (it follows each pose through
   * `GUARDIAN_GRIPS`). Bodies that paint their own weapon leave this out.
   */
  signatureWeapon?: string;
  style: AttackStyle;
  /** Hex colour of their slash trails, magic and glows. */
  accent: number;
  /**
   * Head-and-shoulders crop for portraits, as fractions of the standing frame: the centre (x, y) and the side of the
   * square (size, a share of the frame height).
   */
  portrait: { x: number; y: number; size: number };
  unlock: GuardianUnlock;
}

const G = BALANCE.guardians;

export const CHARACTERS: CharacterDef[] = [
  // Starters.
  {
    id: 'ironheart-vanguard',
    name: 'Ironheart Vanguard',
    title: 'Shield of the first gate',
    description: 'A plate-clad knight who meets every monster head-on with a broad sword and a red banner.',
    body: 'ironheart-vanguard',
    style: 'axe',
    accent: 0xffc65a,
    portrait: { x: 0.583, y: 0.133, size: 0.335 },
    unlock: { kind: 'starter' },
  },
  {
    id: 'stormcaller',
    name: 'Stormcaller',
    title: 'Voice of the gathering storm',
    description: 'A silver-haired battlemage whose staff cracks with lightning at the end of every swing.',
    body: 'stormcaller',
    style: 'staff',
    accent: 0x6fd8ff,
    portrait: { x: 0.463, y: 0.131, size: 0.338 },
    unlock: { kind: 'starter' },
  },
  {
    id: 'grave-reaper',
    name: 'Grave Reaper',
    title: 'Harvester of the fallen realms',
    description: 'A hooded reaper in blackened mail who sweeps the field with a long scythe.',
    body: 'grave-reaper',
    style: 'axe',
    accent: 0xb9f7d6,
    portrait: { x: 0.348, y: 0.135, size: 0.335 },
    unlock: { kind: 'starter' },
  },
  // Earned by playing.
  {
    id: 'dawnforged-knight',
    name: 'Dawnforged Knight',
    title: 'Sworn at first light',
    description: 'Sun-gilded plate and a blade quenched in river water.',
    body: 'dawn',
    style: 'axe',
    accent: 0xffd27a,
    portrait: { x: 0.535, y: 0.131, size: 0.339 },
    unlock: { kind: 'stage', stage: G.stageUnlocks['dawnforged-knight'] },
  },
  {
    id: 'moonwoven-warden',
    name: 'Moonwoven Warden',
    title: 'Keeper of the hidden moon',
    description: 'A silver mantle that drinks the light, and a saber that shimmers in the dark.',
    body: 'moon',
    style: 'axe',
    accent: 0xbfd0ff,
    portrait: { x: 0.543, y: 0.13, size: 0.339 },
    unlock: { kind: 'stage', stage: G.stageUnlocks['moonwoven-warden'] },
  },
  {
    id: 'emberlord',
    name: 'Emberlord',
    title: 'The flame that never cools',
    description: 'Scorched plates and a brand that stays warm even in the rain.',
    body: 'ember',
    style: 'axe',
    accent: 0xff8040,
    portrait: { x: 0.55, y: 0.13, size: 0.339 },
    unlock: { kind: 'stage', stage: G.stageUnlocks['emberlord'] },
  },
  {
    id: 'watch-captain',
    name: 'Watch Captain',
    title: 'Last light on the wall',
    description: 'A veteran of the night watch in weathered mail.',
    body: 'watch',
    style: 'axe',
    accent: 0x9fd0ff,
    portrait: { x: 0.535, y: 0.13, size: 0.339 },
    unlock: { kind: 'stage', stage: G.stageUnlocks['watch-captain'] },
  },
  {
    id: 'ancient-champion',
    name: 'Ancient Champion',
    title: 'Returned from the first age',
    description: 'Plate older than the realms themselves, worn by one who has been reborn.',
    body: 'ancient',
    style: 'axe',
    accent: 0xe6cf92,
    portrait: { x: 0.56, y: 0.13, size: 0.339 },
    unlock: { kind: 'rebirth', count: G.rebirthUnlocks['ancient-champion'] },
  },
  {
    id: 'duskwind-ranger',
    name: 'Duskwind Ranger',
    title: 'The arrow you never see',
    description: 'A hooded elven ranger whose pale recurve bow sends arrows riding an emerald wind.',
    body: 'duskwind-ranger',
    style: 'bow',
    accent: 0x5fe39a,
    portrait: { x: 0.42, y: 0.15, size: 0.33 },
    unlock: { kind: 'stage', stage: G.stageUnlocks['duskwind-ranger'] },
  },
  {
    id: 'ironfist-monk',
    name: 'Ironfist Monk',
    title: 'The fist that breaks mountains',
    description: 'A tattooed warrior monk who needs no weapon: every punch lands in a burst of fire.',
    body: 'ironfist-monk',
    style: 'axe',
    accent: 0xffa040,
    portrait: { x: 0.607, y: 0.132, size: 0.336 },
    unlock: { kind: 'stage', stage: G.stageUnlocks['ironfist-monk'] },
  },
  {
    id: 'ashfang-rogue',
    name: 'Ashfang Rogue',
    title: 'Two blades, one heartbeat',
    description: 'A masked assassin with twin ember daggers and a scarf of red smoke.',
    body: 'ashfang-rogue',
    style: 'daggers',
    accent: 0xff4a4a,
    portrait: { x: 0.429, y: 0.133, size: 0.336 },
    unlock: { kind: 'stage', stage: G.stageUnlocks['ashfang-rogue'] },
  },
  {
    id: 'tidecaller-lancer',
    name: 'Tidecaller Lancer',
    title: 'Knight of the drowned crown',
    description: 'A sea knight in coral-trimmed scale whose trident strikes with the weight of the tide.',
    body: 'tidecaller-lancer',
    style: 'spear',
    accent: 0x5fd8ff,
    portrait: { x: 0.38, y: 0.24, size: 0.3 },
    unlock: { kind: 'rebirth', count: G.rebirthUnlocks['tidecaller-lancer'] },
  },
  {
    id: 'frostvein-sentinel',
    name: 'Frostvein Sentinel',
    title: 'Conqueror of the Tower',
    description: 'Rime-veined plate and a cleaver that never thaws.',
    body: 'permafrost-plate',
    signatureWeapon: 'rime-cleaver',
    style: 'axe',
    accent: 0x9be8ff,
    portrait: { x: 0.543, y: 0.131, size: 0.339 },
    unlock: { kind: 'tower', mode: 'normal' },
  },
  {
    id: 'thunderwake-breaker',
    name: 'Thunderwake Breaker',
    title: 'Who broke the Hard Tower',
    description: 'Brass stormplate and a maul that lands like a thunderclap.',
    body: 'brass-stormplate',
    signatureWeapon: 'storm-maul',
    style: 'axe',
    accent: 0xffe27a,
    portrait: { x: 0.512, y: 0.133, size: 0.338 },
    unlock: { kind: 'tower', mode: 'hard' },
  },
  {
    id: 'bonechoir-cantor',
    name: 'Bonechoir Cantor',
    title: 'Hymn of a thousand bosses',
    description: 'Ossuary plate that hums with old songs, and a fluted blade.',
    body: 'ossuary-plate',
    signatureWeapon: 'relic-fluteblade',
    style: 'daggers',
    accent: 0xe8e0c8,
    portrait: { x: 0.56, y: 0.131, size: 0.33 },
    unlock: { kind: 'bosses', count: G.bossesForCantor },
  },
  // Relic Vault.
  {
    id: 'nightbloom-duelist',
    name: 'Nightbloom Duelist',
    title: 'Petals fall where she steps',
    description: 'Night-petal mail and a rapier that scatters blossoms with every thrust.',
    body: 'night-petal-mail',
    signatureWeapon: 'petal-rapier',
    style: 'daggers',
    accent: 0xff8fd0,
    portrait: { x: 0.535, y: 0.131, size: 0.339 },
    unlock: { kind: 'vault', rarity: 'ascendant' },
  },
  {
    id: 'hollow-sun-king',
    name: 'Hollow Sun King',
    title: 'Crowned with an eclipse',
    description: 'Night-forged plates etched with a sun that refuses to rise, and a black-gold greatblade.',
    body: 'umbra-plate',
    signatureWeapon: 'eclipse-brand',
    style: 'axe',
    accent: 0xffc040,
    portrait: { x: 0.55, y: 0.131, size: 0.339 },
    unlock: { kind: 'vault', rarity: 'primordial' },
  },
  {
    id: 'aurora-priestess',
    name: 'Aurora Priestess',
    title: 'Light at the end of the realms',
    description: 'A serene priestess in white and gold whose star-crowned staff bursts with holy light.',
    body: 'aurora-priestess',
    style: 'staff',
    accent: 0xffe7a0,
    portrait: { x: 0.4, y: 0.18, size: 0.3 },
    unlock: { kind: 'vault', rarity: 'primordial' },
  },
  {
    id: 'meteorwake-titan',
    name: 'Meteorwake Titan',
    title: 'Falls like a star',
    description: 'Plate scarred by a falling star and a hammer that lands the same way.',
    body: 'meteor-plate',
    signatureWeapon: 'fall-hammer',
    style: 'axe',
    accent: 0xff9a5a,
    portrait: { x: 0.529, y: 0.131, size: 0.339 },
    unlock: { kind: 'vault', rarity: 'eternal' },
  },
  {
    id: 'bloodmoon-berserker',
    name: 'Bloodmoon Berserker',
    title: 'Rage under a red moon',
    description: 'A towering barbarian whose moon-sigil greataxe splits the ground with a red shockwave.',
    body: 'bloodmoon-berserker',
    style: 'axe',
    accent: 0xff3b3b,
    portrait: { x: 0.479, y: 0.133, size: 0.336 },
    unlock: { kind: 'vault', rarity: 'eternal' },
  },
  {
    id: 'voidbound',
    name: 'Voidbound',
    title: 'Knight of the hungry dark',
    description: 'Horned black plate split by violet fire, and a greatsword that tears the air open.',
    body: 'voidbound',
    style: 'axe',
    accent: 0xb06bff,
    portrait: { x: 0.4, y: 0.14, size: 0.32 },
    unlock: { kind: 'vault', rarity: 'absolute' },
  },
  {
    id: 'solar-seraph',
    name: 'Solar Seraph',
    title: 'Wings of the noon sun',
    description: 'A winged champion in gilded armour whose spear bursts into sunlight.',
    body: 'solar-seraph',
    style: 'spear',
    accent: 0xffe066,
    portrait: { x: 0.5, y: 0.27, size: 0.28 },
    unlock: { kind: 'vault', rarity: 'absolute' },
  },
];

export const STARTERS: CharacterDef[] = CHARACTERS.filter((c) => c.unlock.kind === 'starter');
export const VAULT_GUARDIANS: CharacterDef[] = CHARACTERS.filter((c) => c.unlock.kind === 'vault');

/** Shown until the player has picked a starter (and for anything unknown). */
export const DEFAULT_CHARACTER = STARTERS[0].id;

export function getCharacter(id: string | null | undefined): CharacterDef | undefined {
  if (!id) return undefined;
  return CHARACTERS.find((c) => c.id === id);
}

export function isCharacterId(v: unknown): v is string {
  return typeof v === 'string' && CHARACTERS.some((c) => c.id === v);
}

/** Player progress the free unlocks are measured against. */
export interface GuardianProgress {
  /** The starter the player picked, if any. */
  starter?: string;
  highestStage: number;
  rebirths: number;
  bossesDefeated: number;
  towerClears: Partial<Record<TowerMode, number>>;
  /** Guardians won from the Relic Vault. */
  vault: readonly string[];
}

export function ownsGuardian(def: CharacterDef, p: GuardianProgress): boolean {
  const u = def.unlock;
  switch (u.kind) {
    case 'starter':
      return p.starter === def.id || (!!p.starter && p.highestStage >= G.startersJoinStage);
    case 'stage':
      return p.highestStage >= u.stage;
    case 'rebirth':
      return p.rebirths >= u.count;
    case 'tower':
      return (p.towerClears[u.mode] ?? 0) > 0;
    case 'bosses':
      return p.bossesDefeated >= u.count;
    case 'vault':
      return p.vault.includes(def.id);
  }
}

/** One line on how to earn a Guardian, for locked cards. */
export function unlockLabel(def: CharacterDef): string {
  const u = def.unlock;
  switch (u.kind) {
    case 'starter':
      return `Pick on day one, or reach stage ${G.startersJoinStage}`;
    case 'stage':
      return `Reach stage ${u.stage}`;
    case 'rebirth':
      return u.count === 1 ? 'Rebirth once' : `Rebirth ${u.count} times`;
    case 'tower':
      return `Clear the ${u.mode[0].toUpperCase()}${u.mode.slice(1)} Tower`;
    case 'bosses':
      return `Defeat ${u.count} bosses`;
    case 'vault':
      return 'Relic Vault only';
  }
}

export function characterPortraitUrl(_id: string): string {
  return `${import.meta.env.BASE_URL}assets/guardian-portrait.png`;
}

export function characterCardUrl(_id: string): string {
  return `${import.meta.env.BASE_URL}assets/guardian-portrait.png`;
}
