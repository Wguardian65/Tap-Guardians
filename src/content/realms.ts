import { BALANCE } from '../config/balance';
import type { RealmDef } from './types';

const MINOR = [0, 2, 3, 5, 7, 8, 10];
const DORIAN = [0, 2, 3, 5, 7, 9, 10];
const PHRYGIAN = [0, 1, 3, 5, 7, 8, 10];
const HARMONIC = [0, 2, 3, 5, 7, 8, 11];
const LYDIAN = [0, 2, 4, 6, 7, 9, 11];

/** Ordered realm cycle. Add a realm by appending an entry and its monsters in monsters.ts. */
export const REALMS: RealmDef[] = [
  {
    id: 'hollowwood', index: 0, name: 'The Hollowwood', tagline: 'An enchanted forest, corrupted at its roots',
    background: { key: 'bg-hollowwood', path: 'assets/backgrounds/hollowwood.jpg', groundAt: 0.7 },
    palette: { accent: '#c45cff', fog: '#3b2a5a', shade: '#120c1c' },
    ambient: { kind: 'wisps', color: '#7af0ff', secondary: '#d68cff', density: 1 },
    music: { rootMidi: 50, scale: DORIAN, tempo: 76, song: 'march' },
    monsters: ['corrupted-treant', 'hollow-wolf', 'thorn-beast', 'forest-wraith', 'moss-golem'],
    boss: 'hollow-king',
  },
  {
    id: 'crystal-expanse', index: 1, name: 'The Crystal Expanse', tagline: 'Floating isles of singing crystal',
    background: { key: 'bg-crystal-expanse', path: 'assets/backgrounds/crystal-expanse.jpg', groundAt: 0.7 },
    palette: { accent: '#6ff3ff', fog: '#2a3a7a', shade: '#0b1030' },
    ambient: { kind: 'shards', color: '#8ff6ff', secondary: '#ff9af2', density: 1 },
    music: { rootMidi: 52, scale: LYDIAN, tempo: 80, song: 'shimmer' },
    monsters: ['crystal-golem', 'shardling', 'prism-serpent', 'geode-beast', 'crystal-elemental'],
    boss: 'shard-colossus',
  },
  {
    id: 'frostveil', index: 2, name: 'The Frostveil', tagline: 'A kingdom frozen mid-breath',
    background: { key: 'bg-frostveil', path: 'assets/backgrounds/frostveil.jpg', groundAt: 0.7 },
    palette: { accent: '#9ff3ff', fog: '#4a6a8a', shade: '#0c1622' },
    ambient: { kind: 'snow', color: '#ffffff', secondary: '#bfefff', density: 1.2 },
    music: { rootMidi: 49, scale: MINOR, tempo: 70, song: 'lullaby' },
    monsters: ['frost-wraith', 'ice-golem', 'glacial-wolf', 'frozen-knight', 'snow-beast'],
    boss: 'frozen-sovereign',
  },
  {
    id: 'ashen-wastes', index: 3, name: 'The Ashen Wastes', tagline: 'Where the world still burns',
    background: { key: 'bg-ashen-wastes', path: 'assets/backgrounds/ashen-wastes.jpg', groundAt: 0.7 },
    palette: { accent: '#ff8a2a', fog: '#5a2214', shade: '#140806' },
    ambient: { kind: 'embers', color: '#ffb44a', secondary: '#ff5a1a', density: 1.2 },
    music: { rootMidi: 45, scale: PHRYGIAN, tempo: 88, song: 'drive' },
    monsters: ['magma-elemental', 'ash-demon', 'infernal-hound', 'lava-golem', 'flame-drake'],
    boss: 'infernal-monarch',
  },
  {
    id: 'drowned-kingdom', index: 4, name: 'The Drowned Kingdom', tagline: 'Temples beneath a forgotten sea',
    background: { key: 'bg-drowned-kingdom', path: 'assets/backgrounds/drowned-kingdom.jpg', groundAt: 0.7 },
    palette: { accent: '#5affd8', fog: '#14485a', shade: '#04121a' },
    ambient: { kind: 'bubbles', color: '#bff8ff', secondary: '#5affd8', density: 1 },
    music: { rootMidi: 47, scale: DORIAN, tempo: 66, song: 'shimmer' },
    monsters: ['abyssal-serpent', 'drowned-knight', 'coral-golem', 'deep-wraith', 'leviathan-spawn'],
    boss: 'abyssal-emperor',
  },
  {
    id: 'endless-void', index: 5, name: 'The Endless Void', tagline: 'Reality, unravelling',
    background: { key: 'bg-endless-void', path: 'assets/backgrounds/endless-void.jpg', groundAt: 0.7 },
    palette: { accent: '#ff4ae0', fog: '#2a1250', shade: '#07040f' },
    ambient: { kind: 'motes', color: '#ff7af0', secondary: '#6af0ff', density: 1.1 },
    music: { rootMidi: 44, scale: PHRYGIAN, tempo: 72, song: 'dirge' },
    monsters: ['void-stalker', 'nightmare-beast', 'rift-demon', 'shadow-colossus', 'astral-horror'],
    boss: 'void-god',
  },
  {
    id: 'gilded-dunes', index: 6, name: 'The Gilded Dunes', tagline: 'A desert that swallowed a golden empire',
    background: { key: 'bg-gilded-dunes', path: 'assets/backgrounds/gilded-dunes.jpg', groundAt: 0.7 },
    palette: { accent: '#ffc24a', fog: '#7a4a2a', shade: '#1a0e08' },
    ambient: { kind: 'motes', color: '#ffd88a', secondary: '#ff9a4a', density: 1.1 },
    music: { rootMidi: 46, scale: HARMONIC, tempo: 84, song: 'bounce' },
    monsters: ['dune-stalker', 'sand-serpent', 'sandstone-sentinel', 'tomb-knight', 'scarab-swarm'],
    boss: 'sun-pharaoh',
  },
  {
    id: 'stormspire', index: 7, name: 'The Stormspire', tagline: 'Towers in the eye of an endless storm',
    background: { key: 'bg-stormspire', path: 'assets/backgrounds/stormspire.jpg', groundAt: 0.7 },
    palette: { accent: '#5ab4ff', fog: '#1a2a4a', shade: '#060a16' },
    ambient: { kind: 'wisps', color: '#9fd8ff', secondary: '#ffffff', density: 1.2 },
    music: { rootMidi: 48, scale: MINOR, tempo: 98, song: 'drive' },
    monsters: ['storm-wraith', 'thunder-hawk', 'tempest-elemental', 'spire-golem', 'storm-knight'],
    boss: 'thunder-wyrm',
  },
  {
    id: 'venom-marsh', index: 8, name: 'The Venom Marsh', tagline: 'A drowned cathedral rotting in green fog',
    background: { key: 'bg-venom-marsh', path: 'assets/backgrounds/venom-marsh.jpg', groundAt: 0.7 },
    palette: { accent: '#9aff3a', fog: '#1c4a1a', shade: '#050f06' },
    ambient: { kind: 'bubbles', color: '#b6ff7a', secondary: '#7aff9a', density: 1 },
    music: { rootMidi: 43, scale: DORIAN, tempo: 62, song: 'dirge' },
    monsters: ['bog-treant', 'fen-stalker', 'marsh-wraith', 'plague-knight', 'mire-serpent'],
    boss: 'blight-queen',
  },
  {
    id: 'celestial-citadel', index: 9, name: 'The Celestial Citadel', tagline: 'The last light at the edge of the heavens',
    background: { key: 'bg-celestial-citadel', path: 'assets/backgrounds/celestial-citadel.jpg', groundAt: 0.7 },
    palette: { accent: '#ffe08a', fog: '#8a6a3a', shade: '#1a1408' },
    ambient: { kind: 'snow', color: '#fff3c0', secondary: '#ffd36a', density: 0.9 },
    music: { rootMidi: 53, scale: LYDIAN, tempo: 74, song: 'march' },
    monsters: ['seraph-guard', 'halo-wraith', 'gilded-golem', 'star-hound', 'radiant-elemental'],
    boss: 'fallen-archon',
  },
  // Late-game realms (stages 1001-1400 on the first pass). Their backdrops and monsters are painted in
  // public/assets/backgrounds/<id>.jpg and public/assets/monsters/hd/<monster>.webp.
  {
    id: 'clockwork-depths', index: 10, name: 'The Clockwork Depths', tagline: 'A buried city, still ticking in the dark',
    background: { key: 'bg-clockwork-depths', path: 'assets/backgrounds/clockwork-depths.jpg', groundAt: 0.7 },
    palette: { accent: '#ffb347', fog: '#4a3420', shade: '#120a04' },
    ambient: { kind: 'embers', color: '#ffcf7a', secondary: '#8affd8', density: 0.9 },
    music: { rootMidi: 47, scale: HARMONIC, tempo: 92, song: 'drive' },
    monsters: ['gear-golem', 'steam-wraith', 'brass-sentinel', 'cog-spider', 'furnace-automaton'],
    boss: 'iron-overseer',
  },
  {
    id: 'bloodmoon-reach', index: 11, name: 'The Bloodmoon Reach', tagline: 'Moors that drink the light of a crimson moon',
    background: { key: 'bg-bloodmoon-reach', path: 'assets/backgrounds/bloodmoon-reach.jpg', groundAt: 0.7 },
    palette: { accent: '#ff3a4a', fog: '#4a0f1a', shade: '#12040a' },
    ambient: { kind: 'motes', color: '#ff6a6a', secondary: '#ffb0a0', density: 1 },
    music: { rootMidi: 45, scale: MINOR, tempo: 68, song: 'dirge' },
    monsters: ['moon-ghoul', 'crimson-wraith', 'gargoyle-sentry', 'blood-hound', 'crimson-knight'],
    boss: 'crimson-countess',
  },
  {
    id: 'dreaming-garden', index: 12, name: 'The Dreaming Garden', tagline: 'Flowers the size of towers, and a sleep that never ends',
    background: { key: 'bg-dreaming-garden', path: 'assets/backgrounds/dreaming-garden.jpg', groundAt: 0.7 },
    palette: { accent: '#ff9af2', fog: '#4a2a5a', shade: '#10081a' },
    ambient: { kind: 'wisps', color: '#ffb8f4', secondary: '#8af6ff', density: 1.1 },
    music: { rootMidi: 55, scale: LYDIAN, tempo: 72, song: 'lullaby' },
    monsters: ['bloom-golem', 'spore-wisp', 'petal-mantis', 'dream-moth', 'vine-hydra'],
    boss: 'somnia',
  },
  {
    id: 'obsidian-throne', index: 13, name: 'The Obsidian Throne', tagline: 'A fortress of black glass above a sea of night',
    background: { key: 'bg-obsidian-throne', path: 'assets/backgrounds/obsidian-throne.jpg', groundAt: 0.7 },
    palette: { accent: '#b36bff', fog: '#1e1030', shade: '#050208' },
    ambient: { kind: 'shards', color: '#c9a0ff', secondary: '#ff6ad8', density: 1 },
    music: { rootMidi: 41, scale: PHRYGIAN, tempo: 80, song: 'march' },
    monsters: ['obsidian-knight', 'glass-wraith', 'throne-guard', 'molten-hound', 'shadow-drake'],
    boss: 'obsidian-king',
  },
];

export function realmIndexForStage(stage: number, stagesPerRealm = BALANCE.stage.stagesPerRealm): number {
  return Math.floor((Math.max(1, stage) - 1) / stagesPerRealm);
}

export function realmForStage(stage: number, stagesPerRealm = BALANCE.stage.stagesPerRealm): RealmDef {
  return REALMS[realmIndexForStage(stage, stagesPerRealm) % REALMS.length];
}

/** 1 for the first pass through all realms, 2 for the second, and so on. */
export function realmCycleForStage(stage: number, stagesPerRealm = BALANCE.stage.stagesPerRealm): number {
  return Math.floor(realmIndexForStage(stage, stagesPerRealm) / REALMS.length) + 1;
}
