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
  /** Reach this floor of a Tower (best ever). */
  | { kind: 'towerFloor'; mode: TowerMode; floor: number }
  /** Reach this Arena rating (best ever). */
  | { kind: 'arena'; rating: number; league: string }
  /** Rift Runs: reach a stage, win runs (clear stage 100), or win at this Heat. */
  | { kind: 'rift'; stage?: number; wins?: number; heat?: number }
  /** Earn this many Corruption Seals. */
  | { kind: 'seals'; count: number }
  /** Raise this many Monster Bestiary pages to at least Bronze. */
  | { kind: 'bestiary'; pages: number }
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
  /** Its painting has not arrived yet: kept out of CHARACTERS (and the game) until it does. */
  pendingArt?: true;
}

const G = BALANCE.guardians;

/** Every Guardian, including those whose painting is still on its way. */
export const ALL_GUARDIANS: CharacterDef[] = [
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
    portrait: { x: 0.43, y: 0.36, size: 0.32 },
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
  // Earned all over the game: the campaign, the Arena, the Towers, Rift Runs, Corruption and the Bestiary.
  {
    id: 'skyreach-huntress',
    name: 'Skyreach Huntress',
    title: 'Arrow of the high winds',
    description: 'A falconer-archer in sky-blue leathers whose arrows ride the gale.',
    body: 'skyreach-huntress',
    style: 'bow',
    accent: 0x8fe8ff,
    portrait: { x: 0.51, y: 0.21, size: 0.32 },
    unlock: { kind: 'stage', stage: G.stageUnlocks['skyreach-huntress'] },
  },
  {
    id: 'dragonspine-lancer',
    name: 'Dragonspine Lancer',
    title: 'Rider of the ember drake',
    description: 'A dragon knight in obsidian scale whose spear breathes fire.',
    body: 'dragonspine-lancer',
    style: 'spear',
    accent: 0xff5a3c,
    portrait: { x: 0.35, y: 0.22, size: 0.32 },
    unlock: { kind: 'rebirth', count: G.rebirthUnlocks['dragonspine-lancer'] },
  },
  {
    id: 'crimson-gladiator',
    name: 'Crimson Gladiator',
    title: 'Pride of the sand pits',
    description: 'A plumed arena fighter with a round shield and a blood-red spear.',
    body: 'crimson-gladiator',
    style: 'spear',
    accent: 0xe0453a,
    portrait: { x: 0.52, y: 0.25, size: 0.32 },
    unlock: { kind: 'arena', rating: 1100, league: 'Silver' },
  },
  {
    id: 'sandstorm-sharpshooter',
    name: 'Sandstorm Sharpshooter',
    title: 'Never misses twice',
    description: 'A masked arena archer in bronze and sand-coloured wraps.',
    body: 'sandstorm-sharpshooter',
    style: 'bow',
    accent: 0xe8b860,
    portrait: { x: 0.41, y: 0.13, size: 0.32 },
    unlock: { kind: 'arena', rating: 1250, league: 'Gold' },
  },
  {
    id: 'colossus-battlemage',
    name: 'Colossus Battlemage',
    title: 'Champion of the grand arena',
    description: 'A gladiator-mage in gilded plate whose staff calls lightning on the crowd’s roar.',
    body: 'colossus-battlemage',
    style: 'staff',
    accent: 0x7fb4ff,
    portrait: { x: 0.53, y: 0.33, size: 0.32 },
    unlock: { kind: 'arena', rating: 1600, league: 'Diamond' },
  },
  {
    id: 'spirewatch-archer',
    name: 'Spirewatch Archer',
    title: 'Sentry of the hundred floors',
    description: 'A tower guard in slate and brass who shoots from the battlements.',
    body: 'spirewatch-archer',
    style: 'bow',
    accent: 0xa8c0d8,
    portrait: { x: 0.47, y: 0.13, size: 0.32 },
    unlock: { kind: 'towerFloor', mode: 'normal', floor: 50 },
  },
  {
    id: 'stormspire-archon',
    name: 'Stormspire Archon',
    title: 'Master of the Mythic Tower',
    description: 'A storm-robed archon crowned with floating rune stones.',
    body: 'stormspire-archon',
    style: 'staff',
    accent: 0x9a7dff,
    portrait: { x: 0.31, y: 0.3, size: 0.32 },
    unlock: { kind: 'tower', mode: 'mythic' },
  },
  {
    id: 'riftwalker-seer',
    name: 'Riftwalker Seer',
    title: 'Sees every door',
    description: 'A hooded seer whose staff holds a shard of the Rift.',
    body: 'riftwalker-seer',
    style: 'staff',
    accent: 0x5ff0d0,
    portrait: { x: 0.38, y: 0.24, size: 0.32 },
    unlock: { kind: 'rift', stage: 50 },
  },
  {
    id: 'shardlance-reaver',
    name: 'Shardlance Reaver',
    title: 'Came back from the hundredth stage',
    description: 'A reaver in cracked crystal armour with a lance of Rift glass.',
    body: 'shardlance-reaver',
    style: 'spear',
    accent: 0x46d6ff,
    portrait: { x: 0.43, y: 0.34, size: 0.32 },
    unlock: { kind: 'rift', wins: 1 },
  },
  {
    id: 'voidstep-stalker',
    name: 'Voidstep Stalker',
    title: 'Hunts between the stages',
    description: 'A shadow archer whose arrows open little tears in the air.',
    body: 'voidstep-stalker',
    style: 'bow',
    accent: 0xc070ff,
    portrait: { x: 0.32, y: 0.13, size: 0.32 },
    unlock: { kind: 'rift', heat: 5 },
  },
  {
    id: 'starweaver-sage',
    name: 'Starweaver Sage',
    title: 'Keeper of the night map',
    description: 'An astromancer in midnight robes who pulls falling stars down on his foes.',
    body: 'starweaver-sage',
    style: 'staff',
    accent: 0xb89cff,
    portrait: { x: 0.36, y: 0.19, size: 0.32 },
    unlock: { kind: 'seals', count: 5 },
  },
  {
    id: 'emberwing-archer',
    name: 'Emberwing Archer',
    title: 'Phoenix-feathered marksman',
    description: 'A crimson-cloaked archer whose flaming arrows trail phoenix feathers.',
    body: 'emberwing-archer',
    style: 'bow',
    accent: 0xff8a3c,
    portrait: { x: 0.51, y: 0.34, size: 0.32 },
    unlock: { kind: 'bestiary', pages: 25 },
  },
  {
    id: 'obsidian-oracle',
    name: 'Obsidian Oracle',
    title: 'Voice of the black throne',
    description: 'A veiled oracle in obsidian and gold whose staff sees a thousand stages ahead.',
    body: 'obsidian-oracle',
    style: 'staff',
    accent: 0xffd27a,
    portrait: { x: 0.48, y: 0.24, size: 0.32 },
    unlock: { kind: 'stage', stage: G.stageUnlocks['obsidian-oracle'] },
  },
  {
    id: 'eclipse-paladin',
    name: 'Eclipse Paladin',
    title: 'Sworn at the dark sun',
    description: 'A paladin in black-and-gold plate with an eclipse halo and a sun-spear.',
    body: 'eclipse-paladin',
    style: 'spear',
    accent: 0xffb347,
    portrait: { x: 0.38, y: 0.32, size: 0.32 },
    unlock: { kind: 'rebirth', count: G.rebirthUnlocks['eclipse-paladin'] },
  },
  {
    id: 'kingslayer-huntress',
    name: 'Kingslayer Huntress',
    title: 'A thousand crowns taken',
    description: 'A grim huntress in boss-trophy furs with a black longbow.',
    body: 'kingslayer-huntress',
    style: 'bow',
    accent: 0xd8d0b8,
    portrait: { x: 0.34, y: 0.24, size: 0.32 },
    unlock: { kind: 'bosses', count: G.bossUnlocks['kingslayer-huntress'] },
  },
  {
    id: 'bladedancer-gladiatrix',
    name: 'Bladedancer Gladiatrix',
    title: 'Darling of the arena crowds',
    description: 'A gladiatrix in silk and bronze who spins through fights with twin curved blades.',
    body: 'bladedancer-gladiatrix',
    style: 'daggers',
    accent: 0xff6fa8,
    portrait: { x: 0.57, y: 0.13, size: 0.32 },
    unlock: { kind: 'arena', rating: 1400, league: 'Platinum' },
  },
  {
    id: 'undying-champion',
    name: 'Undying Champion',
    title: 'Never once yielded',
    description: 'A legendary gladiator in a golden war mask and battered champion plate with a great axe.',
    body: 'undying-champion',
    style: 'axe',
    accent: 0xffcc33,
    portrait: { x: 0.52, y: 0.23, size: 0.32 },
    unlock: { kind: 'arena', rating: 1850, league: 'Mythic' },
  },
  {
    id: 'ironspire-halberdier',
    name: 'Ironspire Halberdier',
    title: 'Holds the stair alone',
    description: 'A heavy tower guard in iron plate with a towering halberd.',
    body: 'ironspire-halberdier',
    style: 'spear',
    accent: 0x9fb0c0,
    portrait: { x: 0.55, y: 0.42, size: 0.32 },
    unlock: { kind: 'towerFloor', mode: 'hard', floor: 75 },
  },
  {
    id: 'clockwork-arbalist',
    name: 'Clockwork Arbalist',
    title: 'Wound tight, never misses',
    description: 'A brass-geared marksman with a clockwork bow and a monocle scope.',
    body: 'clockwork-arbalist',
    style: 'bow',
    accent: 0xd9a54a,
    portrait: { x: 0.45, y: 0.18, size: 0.32 },
    unlock: { kind: 'towerFloor', mode: 'mythic', floor: 50 },
  },
  {
    id: 'paradox-duelist',
    name: 'Paradox Duelist',
    title: 'Fights a step ahead of time',
    description: 'A duelist who flickers between moments, twin daggers trailing afterimages.',
    body: 'paradox-duelist',
    style: 'daggers',
    accent: 0x6ff0ff,
    portrait: { x: 0.34, y: 0.19, size: 0.32 },
    unlock: { kind: 'rift', wins: 10 },
  },
  {
    id: 'fracture-witch',
    name: 'Fracture Witch',
    title: 'Breaker of the Rift',
    description: 'A witch in shattered-glass robes whose staff splits the air into cracks.',
    body: 'fracture-witch',
    style: 'staff',
    accent: 0xff5ad8,
    portrait: { x: 0.44, y: 0.22, size: 0.32 },
    unlock: { kind: 'rift', heat: 10 },
  },
  {
    id: 'blightbane-templar',
    name: 'Blightbane Templar',
    title: 'Burns the corruption out',
    description: 'A templar in white-and-silver plate with a holy spear that purges blight.',
    body: 'blightbane-templar',
    style: 'spear',
    accent: 0xe8f4ff,
    portrait: { x: 0.46, y: 0.33, size: 0.32 },
    unlock: { kind: 'seals', count: 20 },
  },
  {
    id: 'fangwild-tracker',
    name: 'Fangwild Tracker',
    title: 'Knows every beast by name',
    description: 'A wild tracker in pelts and bone charms with twin fang knives.',
    body: 'fangwild-tracker',
    style: 'daggers',
    accent: 0x9ad66a,
    portrait: { x: 0.34, y: 0.15, size: 0.32 },
    unlock: { kind: 'bestiary', pages: 60 },
  },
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
    portrait: { x: 0.55, y: 0.27, size: 0.28 },
    unlock: { kind: 'vault', rarity: 'absolute' },
  },
  {
    id: 'astral-empress',
    name: 'Astral Empress',
    title: 'Throne of the constellations',
    description: 'A crowned sorceress in starlit gowns whose staff holds a captive sun.',
    body: 'astral-empress',
    style: 'staff',
    accent: 0xd8b8ff,
    portrait: { x: 0.48, y: 0.24, size: 0.32 },
    unlock: { kind: 'vault', rarity: 'primordial' },
  },
  {
    id: 'phoenix-sovereign',
    name: 'Phoenix Sovereign',
    title: 'Reborn in every flame',
    description: 'A winged king in molten gold whose spear burns like a living phoenix.',
    body: 'phoenix-sovereign',
    style: 'spear',
    accent: 0xffb040,
    portrait: { x: 0.5, y: 0.34, size: 0.3 },
    unlock: { kind: 'vault', rarity: 'eternal' },
  },
  {
    id: 'celestial-valkyrie',
    name: 'Celestial Valkyrie',
    title: 'Chooser of the worthy',
    description: 'A radiant valkyrie with feathered wings and a spear of white light.',
    body: 'celestial-valkyrie',
    style: 'spear',
    accent: 0xf4f0ff,
    portrait: { x: 0.53, y: 0.37, size: 0.32 },
    unlock: { kind: 'vault', rarity: 'absolute' },
  },
  {
    id: 'sakura-blademistress',
    name: 'Sakura Blademistress',
    title: 'Petals before the storm',
    description: 'A swordswoman in flowing pink-and-white battle silks with twin blossom blades.',
    body: 'sakura-blademistress',
    style: 'daggers',
    accent: 0xffb8d8,
    portrait: { x: 0.41, y: 0.14, size: 0.32 },
    unlock: { kind: 'vault', rarity: 'primordial' },
  },
  {
    id: 'dawnfire-archangel',
    name: 'Dawnfire Archangel',
    title: 'First light of the world',
    description: 'A winged archangel in sun-gold armour whose lance blazes with the first light of dawn.',
    body: 'dawnfire-archangel',
    style: 'spear',
    accent: 0xfff0a0,
    portrait: { x: 0.34, y: 0.41, size: 0.32 },
    unlock: { kind: 'vault', rarity: 'absolute' },
  },
  // Vault wave 2 (Dec 2026): 25 Vault-exclusive Guardians, painted by Cursor (art-src/guardians/VAULT_WAVE_2.md).
  {
    id: 'eclipse-seraph',
    name: "Eclipse Seraph",
    title: "Wings of sun and moon",
    description: "A six-winged seraph in white and gold whose staff holds an eclipse; her strikes flare with sunfire and moonlight.",
    body: 'eclipse-seraph',
    style: 'staff',
    accent: 0xffc860,
    portrait: { x: 0.45, y: 0.255, size: 0.28 },
    unlock: { kind: 'vault', rarity: 'absolute' },
  },
  {
    id: 'worldserpent-sovereign',
    name: "Worldserpent Sovereign",
    title: "Coiled around the world",
    description: "An emperor in sapphire serpent-scale armour with a living golden serpent coiled up his spear.",
    body: 'worldserpent-sovereign',
    style: 'spear',
    accent: 0x4a7dff,
    portrait: { x: 0.333, y: 0.218, size: 0.3 },
    unlock: { kind: 'vault', rarity: 'absolute' },
  },
  {
    id: 'chronarch',
    name: "Chronarch, the Hourbreaker",
    title: "The clock obeys him",
    description: "A clockwork time-mage in brass and ivory whose shattered hourglass halo freezes moments in cyan light.",
    body: 'chronarch',
    style: 'staff',
    accent: 0x6ff0ff,
    portrait: { x: 0.37, y: 0.19, size: 0.28 },
    unlock: { kind: 'vault', rarity: 'absolute' },
  },
  {
    id: 'abyssal-queen',
    name: "Abyssal Queen",
    title: "Crowned in the deep",
    description: "A deep-sea queen in pearl and dark blue whose glowing trident calls crashing waves.",
    body: 'abyssal-queen',
    style: 'spear',
    accent: 0x5ab8ff,
    portrait: { x: 0.358, y: 0.232, size: 0.3 },
    unlock: { kind: 'vault', rarity: 'absolute' },
  },
  {
    id: 'phoenix-empress',
    name: "Phoenix Empress",
    title: "Fire that never dies",
    description: "A warrior empress on burning phoenix wings, with twin daggers wreathed in flame.",
    body: 'phoenix-empress',
    style: 'daggers',
    accent: 0xff7a2a,
    portrait: { x: 0.5, y: 0.19, size: 0.28 },
    unlock: { kind: 'vault', rarity: 'eternal' },
  },
  {
    id: 'thunderjarl',
    name: "Thunderjarl",
    title: "The storm wears a crown",
    description: "A giant northern warlord in rune-carved armour whose great axe calls lightning down.",
    body: 'thunderjarl',
    style: 'axe',
    accent: 0x6fb8ff,
    portrait: { x: 0.355, y: 0.311, size: 0.3 },
    unlock: { kind: 'vault', rarity: 'eternal' },
  },
  {
    id: 'prismatic-archon',
    name: "Prismatic Archon",
    title: "Light, broken into colours",
    description: "A radiant being of living crystal whose bow of light shatters into rainbow shards.",
    body: 'prismatic-archon',
    style: 'bow',
    accent: 0xf0d8ff,
    portrait: { x: 0.521, y: 0.221, size: 0.3 },
    unlock: { kind: 'vault', rarity: 'eternal' },
  },
  {
    id: 'voidwyrm-knight',
    name: "Voidwyrm Knight",
    title: "A dragon of the empty dark",
    description: "A black-and-violet knight with a small void dragon on his shoulder and a blade that tears the air.",
    body: 'voidwyrm-knight',
    style: 'axe',
    accent: 0xa060ff,
    portrait: { x: 0.46, y: 0.18, size: 0.28 },
    unlock: { kind: 'vault', rarity: 'eternal' },
  },
  {
    id: 'kitsune-sage',
    name: "Kitsune Sage",
    title: "Nine tails, nine tricks",
    description: "A fox spirit sage with nine glowing tails and a staff of floating blue fox-fire.",
    body: 'kitsune-sage',
    style: 'staff',
    accent: 0x7ab8ff,
    portrait: { x: 0.43, y: 0.22, size: 0.28 },
    unlock: { kind: 'vault', rarity: 'eternal' },
  },
  {
    id: 'frostcrown-lich',
    name: "Frostcrown Lich",
    title: "Winter sits the throne",
    description: "A regal ice king in frost armour and a crown of icicles, swinging a runic ice greataxe.",
    body: 'frostcrown-lich',
    style: 'axe',
    accent: 0x9ad8ff,
    portrait: { x: 0.431, y: 0.158, size: 0.3 },
    unlock: { kind: 'vault', rarity: 'eternal' },
  },
  {
    id: 'azure-dragon-monk',
    name: "Azure Dragon Monk",
    title: "The dragon lives in his fist",
    description: "A martial monk in azure and gold whose dragon glaive unleashes a spectral blue dragon.",
    body: 'azure-dragon-monk',
    style: 'spear',
    accent: 0x4ac8ff,
    portrait: { x: 0.393, y: 0.278, size: 0.3 },
    unlock: { kind: 'vault', rarity: 'primordial' },
  },
  {
    id: 'solar-lion-paladin',
    name: "Solar Lion Paladin",
    title: "Roar of the noon sun",
    description: "A paladin in gleaming gold plate and a lion\u2019s-mane helm whose warhammer bursts like the sun.",
    body: 'solar-lion-paladin',
    style: 'axe',
    accent: 0xffd040,
    portrait: { x: 0.37, y: 0.15, size: 0.3 },
    unlock: { kind: 'vault', rarity: 'primordial' },
  },
  {
    id: 'moonveil-huntress',
    name: "Moonveil Huntress",
    title: "The owl sees what she shoots",
    description: "A huntress in midnight blue with a crescent-moon bow and a white owl on her shoulder.",
    body: 'moonveil-huntress',
    style: 'bow',
    accent: 0xc8d8ff,
    portrait: { x: 0.433, y: 0.104, size: 0.3 },
    unlock: { kind: 'vault', rarity: 'primordial' },
  },
  {
    id: 'thornqueen',
    name: "Thornqueen",
    title: "Every rose is a blade",
    description: "A briar queen in dark crimson thorns and purple roses with rose-blade daggers.",
    body: 'thornqueen',
    style: 'daggers',
    accent: 0xd02050,
    portrait: { x: 0.38, y: 0.17, size: 0.28 },
    unlock: { kind: 'vault', rarity: 'primordial' },
  },
  {
    id: 'sandstorm-pharaoh',
    name: "Sandstorm Pharaoh",
    title: "The desert answers him",
    description: "A pharaoh-king in gold and lapis with twin golden khopesh blades and a storm of sand.",
    body: 'sandstorm-pharaoh',
    style: 'daggers',
    accent: 0xffc050,
    portrait: { x: 0.399, y: 0.154, size: 0.3 },
    unlock: { kind: 'vault', rarity: 'primordial' },
  },
  {
    id: 'comet-lancer',
    name: "Comet Lancer",
    title: "A falling star with a lance",
    description: "A star knight in white armour with a comet-tail cape and a lance that strikes like a comet.",
    body: 'comet-lancer',
    style: 'spear',
    accent: 0x9ac8ff,
    portrait: { x: 0.516, y: 0.303, size: 0.3 },
    unlock: { kind: 'vault', rarity: 'primordial' },
  },
  {
    id: 'inferno-warden',
    name: "Inferno Warden",
    title: "The volcano stands guard",
    description: "A towering golem-knight of black volcanic rock and molten cracks, swinging a magma greataxe.",
    body: 'inferno-warden',
    style: 'axe',
    accent: 0xff6a20,
    portrait: { x: 0.266, y: 0.43, size: 0.3 },
    unlock: { kind: 'vault', rarity: 'primordial' },
  },
  {
    id: 'coral-duelist',
    name: "Coral Duelist",
    title: "The tide fences back",
    description: "A sea duelist in coral-pink and sky-blue armour with two coral daggers and a crashing splash.",
    body: 'coral-duelist',
    style: 'daggers',
    accent: 0xff9a8a,
    portrait: { x: 0.429, y: 0.107, size: 0.3 },
    unlock: { kind: 'vault', rarity: 'ascendant' },
  },
  {
    id: 'aurora-wolf-ranger',
    name: "Aurora Wolf Ranger",
    title: "The northern lights hunt",
    description: "A ranger in a white wolf-pelt cloak shimmering with pink and violet aurora light.",
    body: 'aurora-wolf-ranger',
    style: 'bow',
    accent: 0xd8a0ff,
    portrait: { x: 0.441, y: 0.103, size: 0.3 },
    unlock: { kind: 'vault', rarity: 'ascendant' },
  },
  {
    id: 'emberforge-smith',
    name: "Emberforge Smith",
    title: "Every blow forges something",
    description: "A burly smith in bronze and leather whose glowing forge hammer showers the field in sparks.",
    body: 'emberforge-smith',
    style: 'axe',
    accent: 0xff9a40,
    portrait: { x: 0.369, y: 0.331, size: 0.3 },
    unlock: { kind: 'vault', rarity: 'ascendant' },
  },
  {
    id: 'glacier-spearmaiden',
    name: "Glacier Spearmaiden",
    title: "Cold as the northern sea",
    description: "A spearmaiden in white fur and ice-blue scale with a crystal ice spear.",
    body: 'glacier-spearmaiden',
    style: 'spear',
    accent: 0xb0e8ff,
    portrait: { x: 0.41, y: 0.23, size: 0.28 },
    unlock: { kind: 'vault', rarity: 'ascendant' },
  },
  {
    id: 'lantern-wanderer',
    name: "Lantern Wanderer",
    title: "Lights for the lost",
    description: "A hooded wanderer in a long blue coat, followed by floating paper lanterns and a glowing soul lantern.",
    body: 'lantern-wanderer',
    style: 'staff',
    accent: 0xffc070,
    portrait: { x: 0.38, y: 0.205, size: 0.28 },
    unlock: { kind: 'vault', rarity: 'ascendant' },
  },
  {
    id: 'sky-pirate-captain',
    name: "Sky Pirate Captain",
    title: "Plunder above the clouds",
    description: "A dashing sky pirate in a red longcoat and tricorn with a cutlass and a golden wind slash.",
    body: 'sky-pirate-captain',
    style: 'daggers',
    accent: 0xff6050,
    portrait: { x: 0.372, y: 0.101, size: 0.3 },
    unlock: { kind: 'vault', rarity: 'ascendant' },
  },
  {
    id: 'blossom-archer',
    name: "Blossom Archer",
    title: "Spring arrives on the wind",
    description: "An archer in pink and white with cherry blossoms in her hair and arrows that burst into petals.",
    body: 'blossom-archer',
    style: 'bow',
    accent: 0xffb0d0,
    portrait: { x: 0.39, y: 0.127, size: 0.3 },
    unlock: { kind: 'vault', rarity: 'ascendant' },
  },
  {
    id: 'runestone-sentinel',
    name: "Runestone Sentinel",
    title: "The runes never sleep",
    description: "A stone-armoured sentinel covered in glowing gold runes, with a rune shield and a stone greataxe.",
    body: 'runestone-sentinel',
    style: 'axe',
    accent: 0xffd070,
    portrait: { x: 0.55, y: 0.15, size: 0.3 },
    unlock: { kind: 'vault', rarity: 'ascendant' },
  },
];

/** The Guardians in the game: every one whose painting has arrived. */
export const CHARACTERS: CharacterDef[] = ALL_GUARDIANS.filter((c) => !c.pendingArt);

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
  /** Best floor reached per Tower. */
  towerBest?: Partial<Record<TowerMode, number>>;
  /** Best Arena rating. */
  arenaBest?: number;
  /** Rift Runs: best stage, runs won, highest Heat won at. */
  riftBest?: number;
  riftWins?: number;
  riftHeat?: number;
  /** Corruption Seals earned. */
  seals?: number;
  /** Bestiary pages at Bronze or better. */
  bestiaryBronze?: number;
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
    case 'towerFloor':
      return (p.towerBest?.[u.mode] ?? 0) >= u.floor;
    case 'arena':
      return (p.arenaBest ?? 0) >= u.rating;
    case 'rift':
      return (p.riftBest ?? 0) >= (u.stage ?? 0) && (p.riftWins ?? 0) >= (u.wins ?? 0) && (p.riftHeat ?? 0) >= (u.heat ?? 0);
    case 'seals':
      return (p.seals ?? 0) >= u.count;
    case 'bestiary':
      return (p.bestiaryBronze ?? 0) >= u.pages;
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
    case 'towerFloor':
      return `Reach floor ${u.floor} of the ${u.mode[0].toUpperCase()}${u.mode.slice(1)} Tower`;
    case 'arena':
      return `Reach ${u.league} League in the Arena`;
    case 'rift':
      if (u.heat) return `Win a Rift Run at Heat ${u.heat}`;
      if (u.wins) return u.wins === 1 ? 'Win a Rift Run' : `Win ${u.wins} Rift Runs`;
      return `Reach stage ${u.stage ?? 1} in a Rift Run`;
    case 'seals':
      return `Earn ${u.count} Corruption Seals`;
    case 'bestiary':
      return `Raise ${u.pages} Bestiary pages to Bronze`;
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
