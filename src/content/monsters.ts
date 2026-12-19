import type { MonsterDef } from './types';

type Def = Omit<MonsterDef, 'isBoss' | 'scale'> & { scale?: number };

const regular = (d: Def): MonsterDef => ({ ...d, isBoss: false, scale: d.scale ?? 1 });
const boss = (d: Def): MonsterDef => ({ ...d, isBoss: true, scale: d.scale ?? 1.22 });

export const MONSTERS: MonsterDef[] = [
  // Guild Raid bosses (src/content/raids.ts); fought only in raid attempts
  boss({
    id: 'raid-gorrak', name: 'Gorrak', realmId: 'raid:guild', archetype: 'golem',
    palette: { primary: '#6b5a4a', secondary: '#a89a86', dark: '#2a221c', accent: '#7fd6ff', eye: '#ffb347' },
    features: ['crystals', 'horns'], scale: 1.45, lore: 'A living mountain that eats the road that leads to it.',
  }),
  boss({
    id: 'raid-sylvanyx', name: 'Sylvanyx', realmId: 'raid:guild', archetype: 'treant',
    palette: { primary: '#2f5a32', secondary: '#9bd17a', dark: '#14261a', accent: '#d94f8a', eye: '#f7ff9e' },
    features: ['thorns', 'crown', 'moss'], scale: 1.45, lore: 'The forest crowned her when the last druid died.',
  }),
  boss({
    id: 'raid-vyrmathra', name: 'Vyrmathra', realmId: 'raid:guild', archetype: 'serpent',
    palette: { primary: '#2c3f73', secondary: '#9fc4ff', dark: '#111a33', accent: '#f6f17a', eye: '#ffffff' },
    features: ['wings', 'horns'], scale: 1.45, lore: 'She sleeps inside thunderheads and wakes to the smell of magic.',
  }),
  boss({
    id: 'raid-hollow-king', name: 'The Hollow King', realmId: 'raid:guild', archetype: 'wraith',
    palette: { primary: '#2a2438', secondary: '#8a7fa8', dark: '#0d0a14', accent: '#f2c14e', eye: '#7cf2ff' },
    features: ['crown', 'cape'], scale: 1.45, lore: 'The century ended; the crown did not let him go.',
  }),
  // World Bosses (src/content/worldBoss.ts); fought only in World Boss attempts on weekends
  boss({
    id: 'wb-worldeater', name: 'Ruhvaal', realmId: 'raid:world', archetype: 'serpent',
    palette: { primary: '#2a1240', secondary: '#9a5cff', dark: '#0b0614', accent: '#ff4fd8', eye: '#ffe36b' },
    features: ['void', 'horns'], scale: 1.6, lore: 'Older than the realms, it tries to swallow all fourteen at once.',
  }),
  boss({
    id: 'wb-archon', name: 'Vaelkrath', realmId: 'raid:world', archetype: 'knight',
    palette: { primary: '#d9c27a', secondary: '#fff3c4', dark: '#3a2c12', accent: '#7fe7ff', eye: '#ffffff' },
    features: ['wings', 'crown'], scale: 1.6, lore: 'Sealed in light by the Citadel; the seal thins once a week.',
  }),
  boss({
    id: 'wb-obsidian', name: 'Kharzul', realmId: 'raid:world', archetype: 'golem',
    palette: { primary: '#1c1a24', secondary: '#5a5670', dark: '#07060b', accent: '#ff6a2a', eye: '#ffb347' },
    features: ['crystals', 'crown'], scale: 1.6, lore: 'A king who turned to stone rather than die.',
  }),
  boss({
    id: 'wb-nightmare', name: "Nhal'Zeroth", realmId: 'raid:world', archetype: 'wraith',
    palette: { primary: '#1a2340', secondary: '#7a8cff', dark: '#070a16', accent: '#c46bff', eye: '#d9f7ff' },
    features: ['void', 'cape'], scale: 1.6, lore: 'A dream that escaped its dreamer and grows with every fear.',
  }),
  // Frostfall Christmas (seasonal; they replace some ordinary monsters in every realm while the season runs)
  regular({
    id: 'gingerbread-brute', name: 'Gingerbread Brute', realmId: 'season:frostfall-christmas', archetype: 'golem',
    palette: { primary: '#a0602e', secondary: '#f4e9dc', dark: '#4a2a12', accent: '#ff4d5e', eye: '#ffffff' },
    features: ['crown'], scale: 1.05, lore: 'Baked too long in a giant\'s oven, it guards its sugar buttons jealously.',
  }),
  regular({
    id: 'frost-sprite', name: 'Frost Sprite', realmId: 'season:frostfall-christmas', archetype: 'elemental',
    palette: { primary: '#bfeaff', secondary: '#ffffff', dark: '#3b6f9c', accent: '#9fe9ff', eye: '#e0faff' },
    features: ['icicles', 'wings'], scale: 0.9, lore: 'A giggling flurry that steals warmth from anything it touches.',
  }),
  regular({
    id: 'coal-imp', name: 'Coal Imp', realmId: 'season:frostfall-christmas', archetype: 'wraith',
    palette: { primary: '#2a2326', secondary: '#ff7a3d', dark: '#0e0a0b', accent: '#ffb347', eye: '#ffde7a' },
    features: ['horns', 'flames'], scale: 0.9, lore: 'It hands out lumps of coal and keeps every present it can carry.',
  }),
  regular({
    id: 'snowman-golem', name: 'Snowman Golem', realmId: 'season:frostfall-christmas', archetype: 'golem',
    palette: { primary: '#eef6ff', secondary: '#ff4d5e', dark: '#7d93ad', accent: '#2e7d4f', eye: '#1b1b1b' },
    features: ['icicles'], scale: 1.1, lore: 'Built by children, animated by a stray frost spell, and very proud of its scarf.',
  }),
  boss({
    id: 'krampus', name: 'Krampus', realmId: 'season:frostfall-christmas', archetype: 'beast',
    palette: { primary: '#3a2a26', secondary: '#c9302c', dark: '#140c0a', accent: '#f2c14e', eye: '#ff3b2f' },
    features: ['horns', 'fur', 'mane'], scale: 1.3, lore: 'The winter warden drags a sack of Snowflakes from realm to realm. Beat him and it spills.',
  }),
  // Moonrise Festival (seasonal, Jan 8 to Feb 21 2027)
  regular({
    id: 'lantern-wisp', name: 'Lantern Wisp', realmId: 'season:moonrise-festival', archetype: 'elemental',
    palette: { primary: '#ff5a3c', secondary: '#ffd27a', dark: '#7a1c12', accent: '#ffe9a8', eye: '#fff4c2' },
    features: ['flames', 'wings'], scale: 0.9, lore: 'A paper lantern that drifted too close to the moon and came back alive and giggling.',
  }),
  regular({
    id: 'firecracker-imp', name: 'Firecracker Imp', realmId: 'season:moonrise-festival', archetype: 'wraith',
    palette: { primary: '#c8102e', secondary: '#f2c14e', dark: '#3a0a10', accent: '#ffdd55', eye: '#fff1a8' },
    features: ['horns', 'flames'], scale: 0.9, lore: 'It lights its own tail for luck and bangs off down the road before anyone can stop it.',
  }),
  regular({
    id: 'paper-dragon', name: 'Paper Dragon', realmId: 'season:moonrise-festival', archetype: 'beast',
    palette: { primary: '#e8303a', secondary: '#f6e6c8', dark: '#5a0f14', accent: '#f2c14e', eye: '#2e7d4f' },
    features: ['horns', 'mane'], scale: 1.05, lore: 'A parade dragon whose dancers wandered off. It kept dancing anyway.',
  }),
  regular({
    id: 'jade-lion', name: 'Jade Lion', realmId: 'season:moonrise-festival', archetype: 'golem',
    palette: { primary: '#3fae7a', secondary: '#c9f2dc', dark: '#123d2a', accent: '#f2c14e', eye: '#ffdd55' },
    features: ['mane', 'crystals'], scale: 1.1, lore: 'A temple guardian of carved jade that wakes once a year to chase off bad luck, and anything else nearby.',
  }),
  boss({
    id: 'moon-dragon', name: 'Moon Dragon', realmId: 'season:moonrise-festival', archetype: 'beast',
    palette: { primary: '#f4efe2', secondary: '#c8102e', dark: '#4a3a6a', accent: '#f2c14e', eye: '#7cf2ff' },
    features: ['horns', 'mane', 'wings'], scale: 1.35, lore: 'It rises with the new year\'s first moon, coils hung with Lanterns. Beat it and they scatter like falling stars.',
  }),
  // The Hollowwood
  regular({
    id: 'corrupted-treant', name: 'Corrupted Treant', realmId: 'hollowwood', archetype: 'treant',
    palette: { primary: '#4a3a32', secondary: '#6b2f7a', dark: '#1d1418', accent: '#c45cff', eye: '#e7a6ff' },
    features: ['moss', 'crystals'], lore: 'An elder of the wood, its sap turned to violet poison.',
  }),
  regular({
    id: 'hollow-wolf', name: 'Hollow Wolf', realmId: 'hollowwood', archetype: 'beast',
    palette: { primary: '#3b3550', secondary: '#5d567a', dark: '#15121f', accent: '#7af0ff', eye: '#9ff7ff' },
    features: ['mane'], lore: 'Its ribs glow where a heart used to beat.',
  }),
  regular({
    id: 'thorn-beast', name: 'Thorn Beast', realmId: 'hollowwood', archetype: 'beast',
    palette: { primary: '#3e4a2c', secondary: '#6a7a3a', dark: '#161a10', accent: '#d36bff', eye: '#ffd36b' },
    features: ['thorns', 'horns'], lore: 'Bramble and bone, grown together by spite.',
  }),
  regular({
    id: 'forest-wraith', name: 'Forest Wraith', realmId: 'hollowwood', archetype: 'wraith',
    palette: { primary: '#2b4a4a', secondary: '#4c7a72', dark: '#0d1a1a', accent: '#7dffcf', eye: '#c8fff0' },
    features: ['chains'], lore: 'A lost wanderer, bound to the paths it never left.',
  }),
  regular({
    id: 'moss-golem', name: 'Moss Golem', realmId: 'hollowwood', archetype: 'golem',
    palette: { primary: '#5a5d55', secondary: '#4f7a3a', dark: '#1e211c', accent: '#b56bff', eye: '#e3b8ff' },
    features: ['moss', 'crystals'], lore: 'Ruin-stones that remembered how to walk.',
  }),
  boss({
    id: 'hollow-king', name: 'The Hollow King', realmId: 'hollowwood', archetype: 'knight',
    palette: { primary: '#2c2433', secondary: '#4b2d5c', dark: '#100b14', accent: '#d07bff', eye: '#ffb3ff' },
    features: ['antlers', 'cape', 'staff', 'moss'], lore: 'Once warden of the wood. Now its hunger.',
  }),

  // The Crystal Expanse
  regular({
    id: 'crystal-golem', name: 'Crystal Golem', realmId: 'crystal-expanse', archetype: 'golem',
    palette: { primary: '#3d4a78', secondary: '#5a78c8', dark: '#141a33', accent: '#6ff3ff', eye: '#d6fbff' },
    features: ['crystals'], lore: 'Every step rings like a struck bell.',
  }),
  regular({
    id: 'shardling', name: 'Shardling', realmId: 'crystal-expanse', archetype: 'elemental',
    palette: { primary: '#6a5ad8', secondary: '#9b8cff', dark: '#1d1748', accent: '#ff8af0', eye: '#ffffff' },
    features: ['crystals'], scale: 0.9, lore: 'A splinter of the great crystal, angry and alone.',
  }),
  regular({
    id: 'prism-serpent', name: 'Prism Serpent', realmId: 'crystal-expanse', archetype: 'serpent',
    palette: { primary: '#3c6aa8', secondary: '#7ad0e8', dark: '#132240', accent: '#ff7ee6', eye: '#fff6a8' },
    features: ['crystals', 'fins'], lore: 'Its scales split light into blades.',
  }),
  regular({
    id: 'geode-beast', name: 'Geode Beast', realmId: 'crystal-expanse', archetype: 'beast',
    palette: { primary: '#4d4660', secondary: '#7b6f93', dark: '#1a1624', accent: '#b98bff', eye: '#f2d4ff' },
    features: ['crystals', 'horns'], lore: 'Crack its hide and find a cave of amethyst.',
  }),
  regular({
    id: 'crystal-elemental', name: 'Crystal Elemental', realmId: 'crystal-expanse', archetype: 'elemental',
    palette: { primary: '#2f8fb0', secondary: '#7fe7ff', dark: '#0f2c3a', accent: '#a8fff5', eye: '#ffffff' },
    features: ['crystals', 'rings'], lore: 'Pure resonance given a body.',
  }),
  boss({
    id: 'shard-colossus', name: 'The Shard Colossus', realmId: 'crystal-expanse', archetype: 'golem',
    palette: { primary: '#2e3266', secondary: '#5866d6', dark: '#0e1030', accent: '#ff7cf2', eye: '#ffe6ff' },
    features: ['crystals', 'crown'], scale: 1.25, lore: 'A mountain that decided to stand up.',
  }),

  // The Frostveil
  regular({
    id: 'frost-wraith', name: 'Frost Wraith', realmId: 'frostveil', archetype: 'wraith',
    palette: { primary: '#3d5a7a', secondary: '#9fc8e8', dark: '#0f1c2a', accent: '#b5f2ff', eye: '#ffffff' },
    features: ['icicles'], lore: 'The last breath of the frozen court.',
  }),
  regular({
    id: 'ice-golem', name: 'Ice Golem', realmId: 'frostveil', archetype: 'golem',
    palette: { primary: '#5f87a8', secondary: '#bfe3f5', dark: '#1c2c3a', accent: '#7ff0ff', eye: '#e0ffff' },
    features: ['icicles'], lore: 'A glacier with a grudge.',
  }),
  regular({
    id: 'glacial-wolf', name: 'Glacial Wolf', realmId: 'frostveil', archetype: 'beast',
    palette: { primary: '#8aa8c2', secondary: '#dbeaf5', dark: '#2a3a4a', accent: '#8ff6ff', eye: '#7ff0ff' },
    features: ['icicles', 'mane'], lore: 'It hunts by the warmth of your heartbeat.',
  }),
  regular({
    id: 'frozen-knight', name: 'Frozen Knight', realmId: 'frostveil', archetype: 'knight',
    palette: { primary: '#4a5f78', secondary: '#9ab8d4', dark: '#151f2c', accent: '#8de9ff', eye: '#d8fbff' },
    features: ['icicles', 'shield'], lore: 'Still guarding a king who froze centuries ago.',
  }),
  regular({
    id: 'snow-beast', name: 'Snow Beast', realmId: 'frostveil', archetype: 'golem',
    palette: { primary: '#d6e2ec', secondary: '#a9bccc', dark: '#4a5866', accent: '#7fdcff', eye: '#3fb8ff' },
    features: ['fur', 'horns'], lore: 'Avalanches are just its footsteps.',
  }),
  boss({
    id: 'frozen-sovereign', name: 'The Frozen Sovereign', realmId: 'frostveil', archetype: 'knight',
    palette: { primary: '#33495f', secondary: '#7fa6c9', dark: '#0e1722', accent: '#9ff3ff', eye: '#ffffff' },
    features: ['crown', 'cape', 'icicles', 'staff'], lore: 'She stopped time to keep her throne.',
  }),

  // The Ashen Wastes
  regular({
    id: 'magma-elemental', name: 'Magma Elemental', realmId: 'ashen-wastes', archetype: 'elemental',
    palette: { primary: '#5a2418', secondary: '#c4471c', dark: '#1e0b07', accent: '#ffb43a', eye: '#fff2a8' },
    features: ['flames', 'lavaCracks'], lore: 'The mountain\'s blood, given a temper.',
  }),
  regular({
    id: 'ash-demon', name: 'Ash Demon', realmId: 'ashen-wastes', archetype: 'knight',
    palette: { primary: '#3a2a2a', secondary: '#6e3a2c', dark: '#140c0c', accent: '#ff7a2a', eye: '#ffd76a' },
    features: ['horns', 'wings', 'flames', 'axe'], lore: 'Born where the last city burned.',
  }),
  regular({
    id: 'infernal-hound', name: 'Infernal Hound', realmId: 'ashen-wastes', archetype: 'beast',
    palette: { primary: '#3a2220', secondary: '#7a2e1e', dark: '#140a09', accent: '#ff8a2a', eye: '#ffe36a' },
    features: ['flames', 'mane', 'horns'], lore: 'Its howl leaves scorch marks.',
  }),
  regular({
    id: 'lava-golem', name: 'Lava Golem', realmId: 'ashen-wastes', archetype: 'golem',
    palette: { primary: '#2e2626', secondary: '#4a3a36', dark: '#0f0b0b', accent: '#ff9a2a', eye: '#fff0a0' },
    features: ['lavaCracks', 'flames'], lore: 'Cooling stone over a furnace heart.',
  }),
  regular({
    id: 'flame-drake', name: 'Flame Drake', realmId: 'ashen-wastes', archetype: 'serpent',
    palette: { primary: '#6a2418', secondary: '#d6612a', dark: '#220b07', accent: '#ffc24a', eye: '#fff4b0' },
    features: ['wings', 'horns', 'flames'], lore: 'Small for a dragon. Plenty large for you.',
  }),
  boss({
    id: 'infernal-monarch', name: 'The Infernal Monarch', realmId: 'ashen-wastes', archetype: 'knight',
    palette: { primary: '#2a1614', secondary: '#7a1e14', dark: '#0e0606', accent: '#ff6a1a', eye: '#ffef8a' },
    features: ['crown', 'horns', 'wings', 'flames', 'axe'], scale: 1.28, lore: 'Every ember in the Wastes bows to it.',
  }),

  // The Drowned Kingdom
  regular({
    id: 'abyssal-serpent', name: 'Abyssal Serpent', realmId: 'drowned-kingdom', archetype: 'serpent',
    palette: { primary: '#1d4a5a', secondary: '#2f8a8a', dark: '#08191f', accent: '#5affd8', eye: '#d8fff4' },
    features: ['fins'], lore: 'It circled the sunken towers long before they sank.',
  }),
  regular({
    id: 'drowned-knight', name: 'Drowned Knight', realmId: 'drowned-kingdom', archetype: 'knight',
    palette: { primary: '#2f4a4a', secondary: '#5f7f6a', dark: '#0f1a1a', accent: '#6affd0', eye: '#c8fff0' },
    features: ['barnacles', 'trident', 'cape'], lore: 'His oath was to never leave his post. He didn\'t.',
  }),
  regular({
    id: 'coral-golem', name: 'Coral Golem', realmId: 'drowned-kingdom', archetype: 'golem',
    palette: { primary: '#5a3a4a', secondary: '#e06a7a', dark: '#1e1218', accent: '#7affea', eye: '#e0fff8' },
    features: ['coral', 'barnacles'], lore: 'A reef that learned to clench a fist.',
  }),
  regular({
    id: 'deep-wraith', name: 'Deep Wraith', realmId: 'drowned-kingdom', archetype: 'wraith',
    palette: { primary: '#173a4a', secondary: '#2a6a7a', dark: '#06141a', accent: '#4affe0', eye: '#e0fffa' },
    features: ['tentacles'], lore: 'A drowned voice that still calls for help.',
  }),
  regular({
    id: 'leviathan-spawn', name: 'Leviathan Spawn', realmId: 'drowned-kingdom', archetype: 'serpent',
    palette: { primary: '#2a3a6a', secondary: '#4a6ab0', dark: '#0c1226', accent: '#7af0ff', eye: '#fff6a0' },
    features: ['fins', 'horns'], lore: 'A youngling. Its mother is somewhere below.',
  }),
  boss({
    id: 'abyssal-emperor', name: 'The Abyssal Emperor', realmId: 'drowned-kingdom', archetype: 'serpent',
    palette: { primary: '#14324a', secondary: '#2a7a8a', dark: '#050f18', accent: '#ffd36a', eye: '#fff8c0' },
    features: ['crown', 'fins', 'horns'], scale: 1.3, lore: 'The tide answers to one throne.',
  }),

  // The Endless Void
  regular({
    id: 'void-stalker', name: 'Void Stalker', realmId: 'endless-void', archetype: 'beast',
    palette: { primary: '#1e1630', secondary: '#3a2a5a', dark: '#08060f', accent: '#ff4ae0', eye: '#ff9af0' },
    features: ['void', 'horns'], lore: 'You only see it between blinks.',
  }),
  regular({
    id: 'nightmare-beast', name: 'Nightmare Beast', realmId: 'endless-void', archetype: 'beast',
    palette: { primary: '#2a1a3a', secondary: '#4a2a6a', dark: '#0c0614', accent: '#6af0ff', eye: '#ff5ad6' },
    features: ['manyEyes', 'mane', 'void'], lore: 'Shaped from every fear you never named.',
  }),
  regular({
    id: 'rift-demon', name: 'Rift Demon', realmId: 'endless-void', archetype: 'knight',
    palette: { primary: '#22183a', secondary: '#4a3080', dark: '#0a0716', accent: '#4af6ff', eye: '#ff6af0' },
    features: ['horns', 'void', 'wings', 'axe'], lore: 'It tore its way in. It means to tear its way out.',
  }),
  regular({
    id: 'shadow-colossus', name: 'Shadow Colossus', realmId: 'endless-void', archetype: 'golem',
    palette: { primary: '#1a1626', secondary: '#2e2846', dark: '#06050c', accent: '#b44aff', eye: '#ff7af0' },
    features: ['void', 'horns'], lore: 'A silhouette of a giant that never existed.',
  }),
  regular({
    id: 'astral-horror', name: 'Astral Horror', realmId: 'endless-void', archetype: 'elemental',
    palette: { primary: '#2a1a4a', secondary: '#6a3ab0', dark: '#0a0618', accent: '#ff6ad8', eye: '#ffffff' },
    features: ['tentacles', 'manyEyes', 'void'], lore: 'Stars went out so this could open its eyes.',
  }),
  boss({
    id: 'void-god', name: 'The Void God', realmId: 'endless-void', archetype: 'elemental',
    palette: { primary: '#140c26', secondary: '#4a1e8a', dark: '#05030c', accent: '#ff3ad0', eye: '#ffffff' },
    features: ['crown', 'rings', 'tentacles', 'void'], scale: 1.45, lore: 'The corruption, wearing a face.',
  }),

  // The Gilded Dunes
  regular({
    id: 'dune-stalker', name: 'Dune Stalker', realmId: 'gilded-dunes', archetype: 'beast',
    palette: { primary: '#8a6a3a', secondary: '#c49a52', dark: '#2a1c0e', accent: '#4affd8', eye: '#c8fff0' },
    features: ['horns', 'mane'], lore: 'It swims beneath the sand and surfaces only to feed.',
  }),
  regular({
    id: 'sand-serpent', name: 'Sand Serpent', realmId: 'gilded-dunes', archetype: 'serpent',
    palette: { primary: '#a8782e', secondary: '#e0b45a', dark: '#2e1e08', accent: '#4affd8', eye: '#fff6a0' },
    features: ['fins', 'crown'], lore: 'Its scales are gilded with tomb dust.',
  }),
  regular({
    id: 'sandstone-sentinel', name: 'Sandstone Sentinel', realmId: 'gilded-dunes', archetype: 'golem',
    palette: { primary: '#9a7a52', secondary: '#c9a36a', dark: '#2a1e12', accent: '#4affd8', eye: '#d8fff6' },
    features: ['shield', 'crystals'], lore: 'It has guarded an empty door for ten thousand years.',
  }),
  regular({
    id: 'tomb-knight', name: 'Tomb Knight', realmId: 'gilded-dunes', archetype: 'knight',
    palette: { primary: '#7a6a3a', secondary: '#d6b25a', dark: '#241c0c', accent: '#4affd8', eye: '#e0fff8' },
    features: ['shield', 'cape', 'axe'], lore: 'Sworn to a king who no longer has a kingdom.',
  }),
  regular({
    id: 'scarab-swarm', name: 'Scarab Swarm', realmId: 'gilded-dunes', archetype: 'elemental',
    palette: { primary: '#5a4a1e', secondary: '#c9a030', dark: '#1a1406', accent: '#4affd8', eye: '#ffffff' },
    features: ['rings'], scale: 0.95, lore: 'Ten thousand beetles moving as one hungry mind.',
  }),
  boss({
    id: 'sun-pharaoh', name: 'The Sun Pharaoh', realmId: 'gilded-dunes', archetype: 'knight',
    palette: { primary: '#6a4a14', secondary: '#f0c24a', dark: '#1c1204', accent: '#4affd8', eye: '#ffffff' },
    features: ['crown', 'cape', 'staff'], scale: 1.3, lore: 'The desert is his tomb, and he is not finished ruling it.',
  }),

  // The Stormspire
  regular({
    id: 'storm-wraith', name: 'Storm Wraith', realmId: 'stormspire', archetype: 'wraith',
    palette: { primary: '#2a3a5a', secondary: '#5a7aa8', dark: '#080e1a', accent: '#7ad0ff', eye: '#ffffff' },
    features: ['rings'], lore: 'A scream of thunder that remembered it once had a body.',
  }),
  regular({
    id: 'thunder-hawk', name: 'Thunder Hawk', realmId: 'stormspire', archetype: 'beast',
    palette: { primary: '#3a4a6a', secondary: '#8aa8d8', dark: '#0e1426', accent: '#8ae0ff', eye: '#fff6a0' },
    features: ['wings', 'horns'], lore: 'It hunts along the lightning and never lands.',
  }),
  regular({
    id: 'tempest-elemental', name: 'Tempest Elemental', realmId: 'stormspire', archetype: 'elemental',
    palette: { primary: '#3a5a9a', secondary: '#7ab0ff', dark: '#0c1630', accent: '#c8f0ff', eye: '#ffffff' },
    features: ['rings'], lore: 'A knot of wind and static, tightening.',
  }),
  regular({
    id: 'spire-golem', name: 'Spire Golem', realmId: 'stormspire', archetype: 'golem',
    palette: { primary: '#3a4258', secondary: '#5a6a8a', dark: '#0c101a', accent: '#6ac8ff', eye: '#e0f6ff' },
    features: ['crystals', 'chains'], lore: 'A broken tower that insists on standing.',
  }),
  regular({
    id: 'storm-knight', name: 'Storm Knight', realmId: 'stormspire', archetype: 'knight',
    palette: { primary: '#2a3a5e', secondary: '#6a8ac8', dark: '#080e1c', accent: '#8ae0ff', eye: '#ffffff' },
    features: ['wings', 'shield', 'axe'], lore: 'He rides the gale and is sparked by every strike.',
  }),
  boss({
    id: 'thunder-wyrm', name: 'The Thunder Wyrm', realmId: 'stormspire', archetype: 'serpent',
    palette: { primary: '#1c2a4a', secondary: '#4a7ad8', dark: '#050a18', accent: '#a8e8ff', eye: '#ffffff' },
    features: ['crown', 'fins', 'horns'], scale: 1.35, lore: 'Every storm in the world is its breath.',
  }),

  // The Venom Marsh
  regular({
    id: 'bog-treant', name: 'Bog Treant', realmId: 'venom-marsh', archetype: 'treant',
    palette: { primary: '#3a3a22', secondary: '#6a8a2a', dark: '#12140a', accent: '#a6ff3a', eye: '#e0ff9a' },
    features: ['moss', 'thorns'], lore: 'Its roots drink from the poison and ask for more.',
  }),
  regular({
    id: 'fen-stalker', name: 'Fen Stalker', realmId: 'venom-marsh', archetype: 'beast',
    palette: { primary: '#2e4a2a', secondary: '#5a8a3a', dark: '#0e180c', accent: '#b6ff4a', eye: '#f6ff8a' },
    features: ['thorns', 'horns'], lore: 'It wears the swamp like a second skin.',
  }),
  regular({
    id: 'marsh-wraith', name: 'Marsh Wraith', realmId: 'venom-marsh', archetype: 'wraith',
    palette: { primary: '#2a4a32', secondary: '#4a8a5a', dark: '#0a160e', accent: '#9aff5a', eye: '#e0ffd0' },
    features: ['chains', 'tentacles'], lore: 'A will-o-wisp that learned to drag people under.',
  }),
  regular({
    id: 'plague-knight', name: 'Plague Knight', realmId: 'venom-marsh', archetype: 'knight',
    palette: { primary: '#3a4a2a', secondary: '#7a9a3a', dark: '#10160a', accent: '#a6ff3a', eye: '#f0ff9a' },
    features: ['shield', 'cape', 'axe'], lore: 'Every wound he deals festers by morning.',
  }),
  regular({
    id: 'mire-serpent', name: 'Mire Serpent', realmId: 'venom-marsh', archetype: 'serpent',
    palette: { primary: '#2a4a1e', secondary: '#68a02e', dark: '#0c1608', accent: '#c6ff3a', eye: '#fff6a0' },
    features: ['fins', 'barnacles'], lore: 'Its fangs drip the green that glows in the water.',
  }),
  boss({
    id: 'blight-queen', name: 'The Blight Queen', realmId: 'venom-marsh', archetype: 'treant',
    palette: { primary: '#26301a', secondary: '#5a9a1e', dark: '#080e05', accent: '#b6ff3a', eye: '#f6ffb0' },
    features: ['crown', 'moss', 'thorns', 'crystals'], scale: 1.3, lore: 'The marsh grows wherever she walks.',
  }),

  // The Celestial Citadel
  regular({
    id: 'seraph-guard', name: 'Seraph Guard', realmId: 'celestial-citadel', archetype: 'knight',
    palette: { primary: '#c8b890', secondary: '#f0e0a8', dark: '#4a3e22', accent: '#fff2a8', eye: '#ffffff' },
    features: ['wings', 'shield', 'cape'], lore: 'It still stands watch, though heaven has no one left to guard.',
  }),
  regular({
    id: 'halo-wraith', name: 'Halo Wraith', realmId: 'celestial-citadel', archetype: 'wraith',
    palette: { primary: '#d8d0b8', secondary: '#fff2c8', dark: '#5a4e30', accent: '#ffe27a', eye: '#ffffff' },
    features: ['rings'], lore: 'A choir that sang itself into a ghost.',
  }),
  regular({
    id: 'gilded-golem', name: 'Gilded Golem', realmId: 'celestial-citadel', archetype: 'golem',
    palette: { primary: '#b8a878', secondary: '#f0d070', dark: '#3e3418', accent: '#fff2a8', eye: '#ffffff' },
    features: ['rings', 'crystals'], lore: 'Cast in gold to be worshipped, awake to be feared.',
  }),
  regular({
    id: 'star-hound', name: 'Star Hound', realmId: 'celestial-citadel', archetype: 'beast',
    palette: { primary: '#d0c8b0', secondary: '#f6e8b8', dark: '#4a4228', accent: '#ffe27a', eye: '#ffffff' },
    features: ['mane', 'fur'], lore: 'It was born in the light and cannot be outrun.',
  }),
  regular({
    id: 'radiant-elemental', name: 'Radiant Elemental', realmId: 'celestial-citadel', archetype: 'elemental',
    palette: { primary: '#e8d890', secondary: '#fff6c8', dark: '#5a4a1e', accent: '#ffffff', eye: '#ffffff' },
    features: ['rings', 'crystals'], lore: 'A piece of the sun, still burning mad.',
  }),
  boss({
    id: 'fallen-archon', name: 'The Fallen Archon', realmId: 'celestial-citadel', archetype: 'knight',
    palette: { primary: '#d8c890', secondary: '#fff0b0', dark: '#4a3c18', accent: '#ffd45a', eye: '#ffffff' },
    features: ['crown', 'wings', 'cape', 'staff'], scale: 1.4, lore: 'The last guardian of the heavens, and the first to fall.',
  }),
  boss({
    id: 'vaelkrath', name: 'Vaelkrath', realmId: 'celestial-citadel', archetype: 'knight',
    palette: { primary: '#3a2f4a', secondary: '#6d5a86', dark: '#140f1c', accent: '#e0543c', eye: '#ffb46b' },
    features: ['crown', 'cape'], scale: 1.4,
    lore: 'The Thronebreaker. It crowned itself on the ruins of the Citadel and has never once knelt.',
  }),
  // Placeholder art: drawn in code until the Hard Tower boss sheet is supplied.
  boss({
    id: 'nhal-zeroth', name: "Nhal'Zeroth", realmId: 'celestial-citadel', archetype: 'wraith',
    palette: { primary: '#120a24', secondary: '#4a2a8a', dark: '#05030b', accent: '#c9a8ff', eye: '#ffffff' },
    features: ['wings', 'crown'], scale: 1.5,
    lore: 'It was here before the first star and will be here after the last. Nothing it has faced has finished it.',
  }),

  // The Clockwork Depths
  regular({
    id: 'gear-golem', name: 'Gear Golem', realmId: 'clockwork-depths', archetype: 'golem',
    palette: { primary: '#7a5a2e', secondary: '#c8913a', dark: '#2a1c0c', accent: '#ffcf6a', eye: '#8affd8' },
    features: ['rings', 'chains'], lore: 'Every gear in its chest turns a different way, and all of them toward you.',
  }),
  regular({
    id: 'steam-wraith', name: 'Steam Wraith', realmId: 'clockwork-depths', archetype: 'wraith',
    palette: { primary: '#b8b0a0', secondary: '#e8e0d0', dark: '#4a4234', accent: '#8affd8', eye: '#ffcf6a' },
    features: ['rings'], lore: 'The last breath of a furnace that refused to go cold.',
  }),
  regular({
    id: 'brass-sentinel', name: 'Brass Sentinel', realmId: 'clockwork-depths', archetype: 'knight',
    palette: { primary: '#8a6a30', secondary: '#d0a24a', dark: '#2e2010', accent: '#ffe08a', eye: '#8affd8' },
    features: ['shield', 'staff'], lore: 'Wound up once, a thousand years ago, and never told to stop.',
  }),
  regular({
    id: 'cog-spider', name: 'Cog Spider', realmId: 'clockwork-depths', archetype: 'beast',
    palette: { primary: '#5a4428', secondary: '#a07a40', dark: '#1e140a', accent: '#ffb347', eye: '#ff5a3a' },
    features: ['manyEyes', 'horns'], lore: 'It spins its web from copper wire and waits for the clicking to stop.',
  }),
  regular({
    id: 'furnace-automaton', name: 'Furnace Automaton', realmId: 'clockwork-depths', archetype: 'elemental',
    palette: { primary: '#6a3a1a', secondary: '#c85a20', dark: '#200c04', accent: '#ffb347', eye: '#fff0b0' },
    features: ['flames', 'lavaCracks'], lore: 'A walking boiler with a grudge and no off switch.',
  }),
  boss({
    id: 'iron-overseer', name: 'The Iron Overseer', realmId: 'clockwork-depths', archetype: 'knight',
    palette: { primary: '#4a4a52', secondary: '#9a8a6a', dark: '#16161a', accent: '#ffb347', eye: '#8affd8' },
    features: ['crown', 'chains', 'axe'], scale: 1.4, lore: 'It built the city, then built the city to obey it.',
  }),

  // The Bloodmoon Reach
  regular({
    id: 'moon-ghoul', name: 'Moon Ghoul', realmId: 'bloodmoon-reach', archetype: 'beast',
    palette: { primary: '#5a4a52', secondary: '#8a7280', dark: '#1e161a', accent: '#ff3a4a', eye: '#ff6a6a' },
    features: ['fur', 'horns'], lore: 'It only hunts when the moon is red, and the moon here is always red.',
  }),
  regular({
    id: 'crimson-wraith', name: 'Crimson Wraith', realmId: 'bloodmoon-reach', archetype: 'wraith',
    palette: { primary: '#6a1a24', secondary: '#b02a3a', dark: '#22060c', accent: '#ff6a6a', eye: '#ffd0c0' },
    features: ['chains', 'cape'], lore: 'A noble who swore never to leave the ball. It kept the promise.',
  }),
  regular({
    id: 'gargoyle-sentry', name: 'Gargoyle Sentry', realmId: 'bloodmoon-reach', archetype: 'golem',
    palette: { primary: '#4a4448', secondary: '#7a7076', dark: '#18141a', accent: '#ff3a4a', eye: '#ff8a5a' },
    features: ['wings', 'horns'], lore: 'Stone by day. There has not been a day here in centuries.',
  }),
  regular({
    id: 'blood-hound', name: 'Blood Hound', realmId: 'bloodmoon-reach', archetype: 'beast',
    palette: { primary: '#3a1a1e', secondary: '#7a2a32', dark: '#120608', accent: '#ff3a4a', eye: '#ffe08a' },
    features: ['mane'], lore: 'It can smell a heartbeat through a castle wall.',
  }),
  regular({
    id: 'crimson-knight', name: 'Crimson Knight', realmId: 'bloodmoon-reach', archetype: 'knight',
    palette: { primary: '#4a1418', secondary: '#9a2a30', dark: '#160406', accent: '#ff6a6a', eye: '#ffd0c0' },
    features: ['cape', 'shield'], lore: 'Sworn to the Countess, in a vow written in something other than ink.',
  }),
  boss({
    id: 'crimson-countess', name: 'The Crimson Countess', realmId: 'bloodmoon-reach', archetype: 'wraith',
    palette: { primary: '#2a0a14', secondary: '#8a1a30', dark: '#0c0206', accent: '#ff3a4a', eye: '#fff0e0' },
    features: ['crown', 'cape', 'wings'], scale: 1.4, lore: 'She invited the moon to dinner, and it never left.',
  }),

  // The Dreaming Garden
  regular({
    id: 'bloom-golem', name: 'Bloom Golem', realmId: 'dreaming-garden', archetype: 'golem',
    palette: { primary: '#6a8a5a', secondary: '#b0d08a', dark: '#22301a', accent: '#ff9af2', eye: '#fff6c0' },
    features: ['moss', 'thorns'], lore: 'A hill that fell asleep and dreamed it could walk.',
  }),
  regular({
    id: 'spore-wisp', name: 'Spore Wisp', realmId: 'dreaming-garden', archetype: 'elemental',
    palette: { primary: '#c8a0d8', secondary: '#f0d8ff', dark: '#4a3058', accent: '#8af6ff', eye: '#ffffff' },
    features: ['rings'], lore: 'Breathe it in and you will sleep for a hundred years. Most do.',
  }),
  regular({
    id: 'petal-mantis', name: 'Petal Mantis', realmId: 'dreaming-garden', archetype: 'beast',
    palette: { primary: '#d870b0', secondary: '#ffb0e0', dark: '#4a1a3a', accent: '#b6ff7a', eye: '#fff6c0' },
    features: ['wings', 'thorns'], lore: 'It looks exactly like a flower until it is far too late.',
  }),
  regular({
    id: 'dream-moth', name: 'Dream Moth', realmId: 'dreaming-garden', archetype: 'wraith',
    palette: { primary: '#8a7ab0', secondary: '#d0c0f0', dark: '#2a2240', accent: '#8af6ff', eye: '#ff9af2' },
    features: ['wings', 'manyEyes'], lore: 'Every eye on its wings is a dream it has stolen.',
  }),
  regular({
    id: 'vine-hydra', name: 'Vine Hydra', realmId: 'dreaming-garden', archetype: 'serpent',
    palette: { primary: '#3a7a4a', secondary: '#7ac87a', dark: '#103018', accent: '#ff9af2', eye: '#fff6c0' },
    features: ['thorns', 'moss'], lore: 'Cut one head and two flowers bloom where it was.',
  }),
  boss({
    id: 'somnia', name: 'Somnia, the Dreaming Bloom', realmId: 'dreaming-garden', archetype: 'treant',
    palette: { primary: '#5a3a6a', secondary: '#c87ad8', dark: '#1e1028', accent: '#ff9af2', eye: '#8af6ff' },
    features: ['crown', 'thorns', 'moss'], scale: 1.4, lore: 'The garden is her dream. Wake her, and it all wilts.',
  }),

  // The Obsidian Throne
  regular({
    id: 'obsidian-knight', name: 'Obsidian Knight', realmId: 'obsidian-throne', archetype: 'knight',
    palette: { primary: '#1a1622', secondary: '#4a3a60', dark: '#06040a', accent: '#b36bff', eye: '#ff6ad8' },
    features: ['shield', 'crystals'], lore: 'Armour of black glass, and nothing at all inside it.',
  }),
  regular({
    id: 'glass-wraith', name: 'Glass Wraith', realmId: 'obsidian-throne', archetype: 'wraith',
    palette: { primary: '#2a2238', secondary: '#7a6aa0', dark: '#0a0812', accent: '#c9a0ff', eye: '#ffffff' },
    features: ['crystals'], lore: 'Shatter it and every shard keeps screaming.',
  }),
  regular({
    id: 'throne-guard', name: 'Throne Guard', realmId: 'obsidian-throne', archetype: 'golem',
    palette: { primary: '#221a2c', secondary: '#5a4a70', dark: '#08060c', accent: '#b36bff', eye: '#ff6ad8' },
    features: ['shield', 'horns'], lore: 'Carved from the same stone as the throne, and just as unmoving.',
  }),
  regular({
    id: 'molten-hound', name: 'Molten Hound', realmId: 'obsidian-throne', archetype: 'beast',
    palette: { primary: '#1e1418', secondary: '#5a2a3a', dark: '#080406', accent: '#ff6ad8', eye: '#ffb347' },
    features: ['lavaCracks', 'flames'], lore: 'Glass that never cooled, given legs and a temper.',
  }),
  regular({
    id: 'shadow-drake', name: 'Shadow Drake', realmId: 'obsidian-throne', archetype: 'serpent',
    palette: { primary: '#140e1e', secondary: '#3e2a5a', dark: '#040208', accent: '#c9a0ff', eye: '#ff6ad8' },
    features: ['wings', 'horns'], lore: 'It nests in the throne room and eats the light of torches.',
  }),
  boss({
    id: 'obsidian-king', name: 'The Obsidian King', realmId: 'obsidian-throne', archetype: 'knight',
    palette: { primary: '#120c1a', secondary: '#4a3070', dark: '#040206', accent: '#b36bff', eye: '#ffffff' },
    features: ['crown', 'cape', 'crystals', 'staff'], scale: 1.45, lore: 'He rules a sea of night from a seat no one else could survive.',
  }),

  // Rift Runs stage enemies (own HD art; not in any realm monster list).
  regular({
    id: 'rift-shade', name: 'Rift Shade', realmId: 'endless-void', archetype: 'wraith',
    palette: { primary: '#3a1a5a', secondary: '#7a3ab0', dark: '#12081e', accent: '#ff4ae0', eye: '#ff6af0' },
    features: ['chains', 'crystals'], lore: 'Violet smoke wearing a cracked porcelain face.',
  }),
  regular({
    id: 'void-hound', name: 'Void Hound', realmId: 'endless-void', archetype: 'beast',
    palette: { primary: '#140a22', secondary: '#4a2a6a', dark: '#05030b', accent: '#ff4ae0', eye: '#ff6af0' },
    features: ['mane'], lore: 'A lean night of stars that learned to hunt.',
  }),
  regular({
    id: 'prism-leech', name: 'Prism Leech', realmId: 'endless-void', archetype: 'serpent',
    palette: { primary: '#5a2a8a', secondary: '#c88cff', dark: '#1a0a30', accent: '#6af0ff', eye: '#ffffff' },
    features: ['crystals'], lore: 'A crystal slug whose mouth is a ring of fangs.',
  }),
  regular({
    id: 'frost-echo', name: 'Frost Echo', realmId: 'endless-void', archetype: 'wraith',
    palette: { primary: '#6a7ab0', secondary: '#c8b8ff', dark: '#1a2038', accent: '#a8e0ff', eye: '#e8f0ff' },
    features: ['icicles'], lore: 'An icy afterimage that leaves two ghosts of itself.',
  }),
  regular({
    id: 'ember-husk', name: 'Ember Husk', realmId: 'endless-void', archetype: 'golem',
    palette: { primary: '#2a2428', secondary: '#5a4a48', dark: '#100c0e', accent: '#ff6ab0', eye: '#ff9ad0' },
    features: ['lavaCracks'], lore: 'Cool ash armour with a violet heart still burning.',
  }),
  regular({
    id: 'drowned-echo', name: 'Drowned Echo', realmId: 'endless-void', archetype: 'wraith',
    palette: { primary: '#1a4a4a', secondary: '#3a7a7a', dark: '#061818', accent: '#7ad0ff', eye: '#c8f0ff' },
    features: ['chains'], lore: 'A sailor ghost draped in kelp and iron.',
  }),
  regular({
    id: 'null-stalker', name: 'Null Stalker', realmId: 'endless-void', archetype: 'beast',
    palette: { primary: '#0a0a12', secondary: '#2a2a3a', dark: '#030308', accent: '#6af0ff', eye: '#ffffff' },
    features: ['horns'], lore: 'Blade arms and a blank white face in the dark.',
  }),
  regular({
    id: 'shard-mite', name: 'Shard Mite', realmId: 'endless-void', archetype: 'elemental',
    palette: { primary: '#5a2a8a', secondary: '#9a5ad0', dark: '#1a0a30', accent: '#ff4ae0', eye: '#ff6af0' },
    features: ['crystals'], scale: 0.9, lore: 'A floating knot of rift-glass with one angry eye.',
  }),
  regular({
    id: 'riven-knight', name: 'Riven Knight', realmId: 'endless-void', archetype: 'knight',
    palette: { primary: '#2a1a3a', secondary: '#5a3a6a', dark: '#0c0814', accent: '#ff4ae0', eye: '#ff6af0' },
    features: ['cape'], lore: 'Cracked violet plate with magenta void in the helm.',
  }),
  regular({
    id: 'rift-maw', name: 'Rift Maw', realmId: 'endless-void', archetype: 'beast',
    palette: { primary: '#1a0a28', secondary: '#5a2a6a', dark: '#080410', accent: '#ff4ae0', eye: '#ff6af0' },
    features: ['tentacles'], lore: 'Teeth and tendrils tearing out of a hole in the air.',
  }),

  // Rift Runs bosses (own HD art; not in any realm monster list).
  boss({
    id: 'rift-glyph-warden', name: 'Glyph Warden', realmId: 'endless-void', archetype: 'golem',
    palette: { primary: '#2a2438', secondary: '#5a4a78', dark: '#100c18', accent: '#c4a3ff', eye: '#e8d0ff' },
    features: ['crystals'], scale: 1.25, lore: 'Dark stone plates and numbered violet glyphs.',
  }),
  boss({
    id: 'rift-mirror-twins', name: 'Mirror Twins', realmId: 'endless-void', archetype: 'knight',
    palette: { primary: '#6a7ab0', secondary: '#c8b8ff', dark: '#1a2038', accent: '#a8d4ff', eye: '#ffffff' },
    features: ['cape'], scale: 1.2, lore: 'One solid, one ghost: only one is real.',
  }),
  boss({
    id: 'rift-storm-herald', name: 'Storm Herald', realmId: 'endless-void', archetype: 'serpent',
    palette: { primary: '#2a3a5a', secondary: '#6a90c8', dark: '#0a1220', accent: '#b0e0ff', eye: '#ffffff' },
    features: ['fins', 'horns'], scale: 1.25, lore: 'Lightning rings close on the beat of its horn.',
  }),
  boss({
    id: 'rift-hive-mother', name: 'Hive Mother', realmId: 'endless-void', archetype: 'beast',
    palette: { primary: '#4a2a5a', secondary: '#8a5a9a', dark: '#180c20', accent: '#ff6af0', eye: '#ff9aff' },
    features: ['horns'], scale: 1.25, lore: 'Violet chitin and glowing egg sacs.',
  }),
  boss({
    id: 'rift-clockwork-titan', name: 'Clockwork Titan', realmId: 'endless-void', archetype: 'golem',
    palette: { primary: '#6a4a2a', secondary: '#8a6a4a', dark: '#201408', accent: '#ffc24a', eye: '#ffe08a' },
    features: ['rings'], scale: 1.25, lore: 'Four gears around a caged glowing core.',
  }),
  boss({
    id: 'rift-void-weaver', name: 'Void Weaver', realmId: 'endless-void', archetype: 'wraith',
    palette: { primary: '#1a0a28', secondary: '#5a2a6a', dark: '#080410', accent: '#ff4ae0', eye: '#ff6af0' },
    features: ['tentacles'], scale: 1.2, lore: 'Many arms weaving runes from void light.',
  }),
  boss({
    id: 'rift-frost-colossus', name: 'Frost Colossus', realmId: 'endless-void', archetype: 'golem',
    palette: { primary: '#4a6a8a', secondary: '#9fc8e8', dark: '#0f1c2a', accent: '#ff9a6a', eye: '#ffffff' },
    features: ['icicles'], scale: 1.3, lore: 'Three ice plates over a warm cracked core.',
  }),
  boss({
    id: 'rift-bone-choir', name: 'Bone Choir', realmId: 'endless-void', archetype: 'golem',
    palette: { primary: '#d8c8b0', secondary: '#a09080', dark: '#2a2018', accent: '#ffd27a', eye: '#ffe8b0' },
    features: ['crown'], scale: 1.25, lore: 'Four singing skulls set in a cathedral of bone.',
  }),
  boss({
    id: 'rift-eclipse-serpent', name: 'Eclipse Serpent', realmId: 'endless-void', archetype: 'serpent',
    palette: { primary: '#1a0a18', secondary: '#5a2a28', dark: '#080408', accent: '#ff8a3a', eye: '#ffd27a' },
    features: ['fins'], scale: 1.3, lore: 'Coiled around a black sun, half in fire, half in shadow.',
  }),
  boss({
    id: 'rift-sovereign', name: 'Rift Sovereign', realmId: 'endless-void', archetype: 'elemental',
    palette: { primary: '#2a0a40', secondary: '#7a2a9a', dark: '#0a0414', accent: '#ff4ae0', eye: '#ffffff' },
    features: ['crown', 'rings'], scale: 1.4, lore: 'The heart of the Rift, five shards orbiting its crown.',
  }),
];

const BY_ID = new Map(MONSTERS.map((m) => [m.id, m]));

export function getMonsterDef(id: string): MonsterDef {
  const def = BY_ID.get(id);
  if (!def) throw new Error(`Unknown monster: ${id}`);
  return def;
}

/** A regular realm monster promoted to boss: the same silhouette, larger and drawn with the boss trim. */
export function championArtDef(base: MonsterDef): MonsterDef {
  return { ...base, id: `champion:${base.id}`, isBoss: true, scale: base.scale * 1.3 };
}

/** The Realm Guardian: the realm's boss at a much larger size, drawn with the boss trim. */
export function guardianArtDef(base: MonsterDef, scale: number): MonsterDef {
  return { ...base, id: `guardian:${base.id}`, isBoss: true, scale: base.scale * scale };
}
