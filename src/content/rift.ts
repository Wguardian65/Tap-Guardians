/**
 * Rift Runs: the roguelike mode. Content only (no rules): its balance, its enemies and bosses, the Boons, the
 * Guardian perks, the doors, the shop and the Essence upgrades. Rules live in src/simulation/RiftSimulation.ts.
 *
 * The Rift's enemies are placeholders drawn with existing monster art under a Rift tint; swap `art` and `tint` for
 * real Rift art later without touching any rule.
 */
import { BALANCE, type BalanceConfig } from '../config/balance';
import type { StatKey } from './stats';

/** Stages in a full run; a Rift Boss closes every tenth. */
export const RIFT_STAGES = 100;
export const RIFT_BOSS_EVERY = 10;

/** Tunables for the Rift. The run itself uses a copy of BALANCE with `riftConfig()`'s changes. */
export const RIFT = {
  /** Main-game requirement to open the Rift. */
  unlockRebirths: 1,
  monstersPerStage: 10,
  /** Monster health grows this much per Rift stage (the main game uses 1.14). */
  hpGrowthPerStage: 1.2,
  /** Extra health step after every Rift Boss: each section starts with a wall. */
  sectionHpStep: 1.7,
  /** From `lateFrom`, monsters gain this much extra health per stage (gold does not follow): late stages need a build. */
  lateRamp: 1.05,
  lateFrom: 30,
  /** Gold per point of monster health (the main game uses 0.305): power has to come from Boons. */
  goldPerHp: 0.07,
  /** Seconds before an ordinary stage collapses, before Boons. */
  stageSeconds: 42,
  /** Seconds to beat a Rift Boss or an Elite. */
  bossSeconds: 48,
  eliteSeconds: 32,
  /** Rift Boss and Elite health, as multiples of the stage's monster health. */
  bossHpMultiplier: 22,
  eliteHpMultiplier: 9,
  /** A Boon pick after every this many stages (and after every Rift Boss). */
  pickEvery: 3,
  choices: 3,
  startRerolls: 1,
  startBanishes: 0,
  /** Chance for each offered Boon to be Rare, and Legendary (rises with stage). */
  rareChance: 0.28,
  legendaryChance: 0.05,
  legendaryPerStage: 0.0012,
  /** Essence: per stage cleared, per Rift Boss, extra for an S grade. */
  essencePerStage: 1,
  essencePerBoss: 10,
  essenceForS: 6,
  /** Rewards to the main game when a run ends. */
  crystalsPer10Stages: 2,
  firstBossCrystals: 5,
  /** Shop prices, in kills' worth of gold at the current stage. */
  shopKills: { reroll: 18, banish: 22, potion: 26, boon: 55, cleanse: 40 },
  potionSeconds: 20,
  /** Collapse timer warning (seconds). */
  urgentSeconds: 6,
} as const;

/** The run's balance: the main game's, made steeper and stripped of keys, specials and Realm Guardians. */
export function riftConfig(base: BalanceConfig = BALANCE): BalanceConfig {
  const cfg = structuredClone(base) as BalanceConfig;
  cfg.stage.monstersPerStage = RIFT.monstersPerStage;
  cfg.stage.stagesPerRealm = RIFT_BOSS_EVERY;
  cfg.stage.realmBossEvery = RIFT_BOSS_EVERY;
  cfg.stage.bossTimerSeconds = RIFT.bossSeconds;
  cfg.monster.hpGrowthPerStage = RIFT.hpGrowthPerStage;
  cfg.monster.hpRealmStep = RIFT.sectionHpStep;
  cfg.gold.goldPerHp = RIFT.goldPerHp;
  cfg.monster.bossHpMultiplier = RIFT.bossHpMultiplier;
  cfg.realmGuardian.every = 1_000_000;
  cfg.keys.regularChance = 0;
  cfg.keys.bossChance = 0;
  cfg.keys.milestoneEvery = 1_000_000;
  cfg.specials.spawnChance = 0;
  cfg.specials.mimicChestChance = 0;
  cfg.bossTells.unlockStage = 1;
  return cfg;
}

export interface RiftEnemyDef {
  id: string;
  name: string;
  /** Monster whose art stands in until the Rift has its own. */
  art: string;
  /** Tint over the stand-in art. */
  tint: number;
}

/** Placeholder Rift enemies: borrowed art under a Rift tint, new names. */
export const RIFT_ENEMIES: RiftEnemyDef[] = [
  { id: 'rift-shade', name: 'Rift Shade', art: 'forest-wraith', tint: 0xc9a7ff },
  { id: 'void-hound', name: 'Void Hound', art: 'hollow-wolf', tint: 0xb48cff },
  { id: 'prism-leech', name: 'Prism Leech', art: 'prism-serpent', tint: 0xd8b4ff },
  { id: 'frost-echo', name: 'Frost Echo', art: 'frost-wraith', tint: 0xa9c8ff },
  { id: 'ember-husk', name: 'Ember Husk', art: 'ash-demon', tint: 0xff9bd2 },
  { id: 'drowned-echo', name: 'Drowned Echo', art: 'deep-wraith', tint: 0x9fe6ff },
  { id: 'null-stalker', name: 'Null Stalker', art: 'void-stalker', tint: 0xe0c2ff },
  { id: 'shard-mite', name: 'Shard Mite', art: 'shardling', tint: 0xf0b8ff },
  { id: 'hollow-knight', name: 'Hollow Knight', art: 'frozen-knight', tint: 0xbfa6ff },
  { id: 'rift-maw', name: 'Rift Maw', art: 'nightmare-beast', tint: 0xff8fd6 },
];

/** Interactive mechanics a Rift Boss can use. */
export type RiftMechanic = 'glyph' | 'twins' | 'storm';

export interface RiftBossDef {
  id: string;
  name: string;
  title: string;
  stage: number;
  mechanic: RiftMechanic;
  /** 1 for the first meeting; higher tiers are faster and stricter remixes. */
  tier: number;
  art: string;
  tint: number;
  /** Shown before the fight: what to do. */
  howTo: string;
}

/**
 * Stage 1 ships three bosses; stages 40 to 100 bring them back as harder remixes until their own bosses arrive.
 */
export const RIFT_BOSSES: RiftBossDef[] = [
  { id: 'glyph-warden', name: 'Glyph Warden', title: 'Keeper of the First Seal', stage: 10, mechanic: 'glyph', tier: 1, art: 'shard-colossus', tint: 0xc4a3ff, howTo: 'Numbered glyphs glow on its armour. Tap them in order, 1 to 4, before they fade, to crack its shell.' },
  { id: 'mirror-twins', name: 'Mirror Twins', title: 'The One and the Other', stage: 20, mechanic: 'twins', tier: 1, art: 'frozen-sovereign', tint: 0xa8d4ff, howTo: 'Two twins, one real. Tap the real one; the fake flickers. Hitting the fake heals the real one.' },
  { id: 'storm-herald', name: 'Storm Herald', title: 'Voice of the Tempest', stage: 30, mechanic: 'storm', tier: 1, art: 'thunder-wyrm', tint: 0xb0e0ff, howTo: 'Rings close in on the beat. Tap the ring as it lands: a perfect beat stuns it, a miss heals it.' },
  { id: 'glyph-warden-ii', name: 'Glyph Warden, Ascended', title: 'Remix', stage: 40, mechanic: 'glyph', tier: 2, art: 'shard-colossus', tint: 0xff9be0, howTo: 'Five glyphs now, and they fade faster.' },
  { id: 'mirror-twins-ii', name: 'Mirror Twins, Ascended', title: 'Remix', stage: 50, mechanic: 'twins', tier: 2, art: 'frozen-sovereign', tint: 0xff9be0, howTo: 'They swap more often, and the fake flickers less.' },
  { id: 'storm-herald-ii', name: 'Storm Herald, Ascended', title: 'Remix', stage: 60, mechanic: 'storm', tier: 2, art: 'thunder-wyrm', tint: 0xff9be0, howTo: 'A faster beat and a tighter window.' },
  { id: 'glyph-warden-iii', name: 'Glyph Warden, Unbound', title: 'Remix', stage: 70, mechanic: 'glyph', tier: 3, art: 'shard-colossus', tint: 0xffd27a, howTo: 'Six glyphs, little time.' },
  { id: 'mirror-twins-iii', name: 'Mirror Twins, Unbound', title: 'Remix', stage: 80, mechanic: 'twins', tier: 3, art: 'frozen-sovereign', tint: 0xffd27a, howTo: 'Fast swaps and a faint flicker.' },
  { id: 'storm-herald-iii', name: 'Storm Herald, Unbound', title: 'Remix', stage: 90, mechanic: 'storm', tier: 3, art: 'thunder-wyrm', tint: 0xffd27a, howTo: 'The fastest beat in the Rift.' },
  { id: 'rift-sovereign', name: 'Rift Sovereign', title: 'Heart of the Rift', stage: 100, mechanic: 'glyph', tier: 4, art: 'void-god', tint: 0xff7ad0, howTo: 'The heart of the Rift: seven glyphs, no mercy. (Its full five-phase fight arrives in build stage 2.)' },
];

export function riftBossForStage(stage: number): RiftBossDef | undefined {
  return RIFT_BOSSES.find((b) => b.stage === stage);
}

export type BoonRarity = 'common' | 'rare' | 'legendary' | 'cursed';
export type BoonFamily =
  | 'tap'
  | 'crit'
  | 'companions'
  | 'elements'
  | 'time'
  | 'abilities'
  | 'gold'
  | 'luck'
  | 'parry'
  | 'boss'
  | 'streaks'
  | 'execute'
  | 'cursed'
  | 'legendary';

export interface BoonDef {
  id: string;
  name: string;
  family: BoonFamily;
  rarity: BoonRarity;
  /** Times it can be taken; each pick past the first evolves it. */
  maxLevel: number;
  /** One line per level. */
  text: string[];
  /** A plain stat bonus per level, where the Boon is just that. */
  stat?: { key: StatKey; values: number[] };
  /** Boons this one combos with: the card glows when one is held. */
  synergy?: string[];
}

const B = (d: BoonDef) => d;

/** The Boons in build stage 1. The full catalogue is in the Rift plan's Boon catalogue tab. */
export const BOONS: BoonDef[] = [
  // Tap
  B({ id: 'heavy-hand', name: 'Heavy Hand', family: 'tap', rarity: 'common', maxLevel: 3, text: ['Tap damage +40%', 'Tap damage +80%', 'Tap damage +150%'], stat: { key: 'tapDamage', values: [0.4, 0.8, 1.5] }, synergy: ['tenth-strike', 'momentum'] }),
  B({ id: 'tenth-strike', name: 'Tenth Strike', family: 'tap', rarity: 'rare', maxLevel: 1, text: ['Every 10th tap hits for ×25'], synergy: ['heavy-hand', 'double-tap'] }),
  B({ id: 'double-tap', name: 'Double Tap', family: 'tap', rarity: 'rare', maxLevel: 1, text: ['15% chance a tap counts twice'], synergy: ['tenth-strike'] }),
  B({ id: 'momentum', name: 'Momentum', family: 'tap', rarity: 'rare', maxLevel: 1, text: ['Tap damage +3% per tap in the last second, up to +60%'], synergy: ['heavy-hand'] }),
  // Crit
  B({ id: 'keen-edge', name: 'Keen Edge', family: 'crit', rarity: 'common', maxLevel: 3, text: ['Crit chance +5%', 'Crit chance +10%', 'Crit chance +18%'], stat: { key: 'critChance', values: [0.05, 0.1, 0.18] }, synergy: ['lucky-seven', 'echo-strike', 'mana-spark'] }),
  B({ id: 'brutal', name: 'Brutal', family: 'crit', rarity: 'common', maxLevel: 3, text: ['Crit damage +0.5×', 'Crit damage +1×', 'Crit damage +2×'], stat: { key: 'critDamage', values: [0.5, 1, 2] }, synergy: ['keen-edge'] }),
  B({ id: 'lucky-seven', name: 'Lucky Seven', family: 'crit', rarity: 'rare', maxLevel: 1, text: ['Every 7th crit deals ×7'], synergy: ['keen-edge'] }),
  B({ id: 'mana-spark', name: 'Mana Spark', family: 'crit', rarity: 'rare', maxLevel: 1, text: ['Crits restore 1 mana'], synergy: ['keen-edge', 'deep-well'] }),
  B({ id: 'echo-strike', name: 'Echo Strike', family: 'crit', rarity: 'rare', maxLevel: 1, text: ['Crits echo for 50% more damage'], synergy: ['keen-edge', 'brutal'] }),
  // Companions
  B({ id: 'rally', name: 'Rally', family: 'companions', rarity: 'common', maxLevel: 3, text: ['Companion damage +40%', 'Companion damage +80%', 'Companion damage +150%'], stat: { key: 'companionDamage', values: [0.4, 0.8, 1.5] }, synergy: ['formation', 'swift-orders'] }),
  B({ id: 'swift-orders', name: 'Swift Orders', family: 'companions', rarity: 'common', maxLevel: 3, text: ['Companions attack 20% faster', 'Companions attack 35% faster', 'Companions attack 50% faster'], stat: { key: 'attackSpeed', values: [0.2, 0.35, 0.5] }, synergy: ['rally'] }),
  B({ id: 'formation', name: 'Formation', family: 'companions', rarity: 'rare', maxLevel: 1, text: ['Companion damage +10% for each recruited companion'], synergy: ['rally', 'free-recruit'] }),
  B({ id: 'free-recruit', name: 'Free Recruit', family: 'companions', rarity: 'common', maxLevel: 1, text: ['Recruit your next companion for free, right now'], synergy: ['formation'] }),
  // Elements
  B({ id: 'kindling', name: 'Kindling', family: 'elements', rarity: 'common', maxLevel: 3, text: ['Hits burn for 5% of their damage per second, 4 seconds', 'Burn 10% per second', 'Burn 15% per second'], synergy: ['frostbite', 'static'] }),
  B({ id: 'frostbite', name: 'Frostbite', family: 'elements', rarity: 'common', maxLevel: 3, text: ['Chilled monsters take +15% damage', 'Chilled monsters take +25% damage', 'Chilled monsters take +40% damage'], synergy: ['kindling'] }),
  B({ id: 'static', name: 'Static', family: 'elements', rarity: 'common', maxLevel: 3, text: ['Every 8th hit sparks for +200%', 'Every 6th hit sparks for +200%', 'Every 4th hit sparks for +300%'], synergy: ['kindling'] }),
  // Time
  B({ id: 'extra-breath', name: 'Extra Breath', family: 'time', rarity: 'common', maxLevel: 3, text: ['Stage timers +15%', 'Stage timers +25%', 'Stage timers +40%'], synergy: ['hourglass'] }),
  B({ id: 'hourglass', name: 'Hourglass', family: 'time', rarity: 'common', maxLevel: 1, text: ['Each kill adds 0.5 seconds to the stage timer'], synergy: ['extra-breath', 'combo'] }),
  B({ id: 'boss-clock', name: 'Boss Clock', family: 'time', rarity: 'rare', maxLevel: 1, text: ['Rift Boss and Elite timers +20%'] }),
  B({ id: 'rewind', name: 'Rewind', family: 'time', rarity: 'rare', maxLevel: 1, text: ['Once per stage, at 5 seconds left the timer jumps back to 15'] }),
  B({ id: 'borrowed-time', name: 'Borrowed Time', family: 'time', rarity: 'rare', maxLevel: 1, text: ['Once per run, a timer that runs out gets 30 more seconds'] }),
  // Abilities
  B({ id: 'deep-well', name: 'Deep Well', family: 'abilities', rarity: 'common', maxLevel: 3, text: ['Max mana +30%', 'Max mana +60%', 'Max mana +100%'], stat: { key: 'maxMana', values: [0.3, 0.6, 1] }, synergy: ['mana-spark', 'quick-study'] }),
  B({ id: 'quick-study', name: 'Quick Study', family: 'abilities', rarity: 'common', maxLevel: 3, text: ['Mana regeneration +30%', 'Mana regeneration +60%', 'Mana regeneration +100%'], stat: { key: 'manaRegen', values: [0.3, 0.6, 1] }, synergy: ['deep-well', 'lingering'] }),
  B({ id: 'lingering', name: 'Lingering', family: 'abilities', rarity: 'common', maxLevel: 3, text: ['Ability effects last 40% longer', '70% longer', '100% longer'], stat: { key: 'abilityDuration', values: [0.4, 0.7, 1] }, synergy: ['quick-study'] }),
  // Gold
  B({ id: 'golden-touch', name: 'Golden Touch', family: 'gold', rarity: 'common', maxLevel: 3, text: ['Gold +40%', 'Gold +80%', 'Gold +150%'], stat: { key: 'goldGain', values: [0.4, 0.8, 1.5] }, synergy: ['interest', 'bounty-hunter'] }),
  B({ id: 'interest', name: 'Interest', family: 'gold', rarity: 'rare', maxLevel: 1, text: ['At the start of each stage, gain 5% of your unspent gold'], synergy: ['golden-touch'] }),
  B({ id: 'bounty-hunter', name: 'Bounty Hunter', family: 'gold', rarity: 'rare', maxLevel: 1, text: ['Rift Bosses and Elites drop ×5 gold'], synergy: ['golden-touch'] }),
  // Luck
  B({ id: 'second-look', name: 'Second Look', family: 'luck', rarity: 'common', maxLevel: 3, text: ['+1 reroll', '+1 reroll', '+1 reroll'] }),
  B({ id: 'fourth-option', name: 'Fourth Option', family: 'luck', rarity: 'rare', maxLevel: 1, text: ['Boon picks offer 4 choices'] }),
  B({ id: 'collector', name: 'Collector', family: 'luck', rarity: 'rare', maxLevel: 1, text: ['All damage +2% for each Boon level you hold'] }),
  // Parry
  B({ id: 'counter-mana', name: 'Counter Mana', family: 'parry', rarity: 'common', maxLevel: 1, text: ['A parry restores 15 mana'], synergy: ['stunning-parry'] }),
  B({ id: 'stunning-parry', name: 'Stunning Parry', family: 'parry', rarity: 'rare', maxLevel: 1, text: ['A parry staggers for twice as long and the stagger deals ×2 more'], synergy: ['counter-mana'] }),
  // Boss mechanics
  B({ id: 'glyph-breaker', name: 'Glyph Breaker', family: 'boss', rarity: 'rare', maxLevel: 1, text: ['Correct glyph taps deal ×10'] }),
  B({ id: 'steady-hand', name: 'Steady Hand', family: 'boss', rarity: 'rare', maxLevel: 1, text: ['Rhythm and glyph windows 50% wider'] }),
  B({ id: 'true-sight', name: 'True Sight', family: 'boss', rarity: 'rare', maxLevel: 1, text: ['Fakes flicker twice as clearly, and hitting one no longer heals'] }),
  B({ id: 'exposed', name: 'Exposed', family: 'boss', rarity: 'common', maxLevel: 1, text: ['Rift Bosses take +40% damage while their guard is down'] }),
  B({ id: 'second-wind', name: 'Second Wind', family: 'boss', rarity: 'legendary', maxLevel: 1, text: ['Survive one failed stage or boss: it starts over'] }),
  // Streaks
  B({ id: 'combo', name: 'Combo', family: 'streaks', rarity: 'common', maxLevel: 1, text: ['Each kill within 2 seconds of the last adds +5% damage, up to +100%'], synergy: ['hourglass', 'soul-harvest'] }),
  // Execute
  B({ id: 'finisher', name: 'Finisher', family: 'execute', rarity: 'common', maxLevel: 1, text: ['+50% damage to monsters under 30% health'], synergy: ['reaper'] }),
  B({ id: 'reaper', name: 'Reaper', family: 'execute', rarity: 'rare', maxLevel: 1, text: ['Monsters under 10% health die at once (not bosses or Elites)'], synergy: ['finisher'] }),
  B({ id: 'soul-harvest', name: 'Soul Harvest', family: 'execute', rarity: 'rare', maxLevel: 1, text: ['Each kill adds +0.2% damage for the rest of the run'], synergy: ['combo'] }),
  // Cursed
  B({ id: 'blood-pact', name: 'Blood Pact', family: 'cursed', rarity: 'cursed', maxLevel: 1, text: ['Damage +100%. Curse: monsters regenerate 2% health a second'] }),
  B({ id: 'glass-edge', name: 'Glass Edge', family: 'cursed', rarity: 'cursed', maxLevel: 1, text: ['Crit damage +3×. Curse: stage timers −25%'] }),
  B({ id: 'silence', name: 'Silence', family: 'cursed', rarity: 'cursed', maxLevel: 1, text: ['Tap damage ×3. Curse: abilities cannot be used'] }),
  B({ id: 'greed', name: 'Greed', family: 'cursed', rarity: 'cursed', maxLevel: 1, text: ['Gold ×3. Curse: stage timers −15%'] }),
  // Legendary build-definers
  B({ id: 'hands-off', name: 'Hands Off', family: 'legendary', rarity: 'legendary', maxLevel: 1, text: ['You cannot tap. Companions deal ×10'] }),
  B({ id: 'always-crit', name: 'Always Crit', family: 'legendary', rarity: 'legendary', maxLevel: 1, text: ['Every tap is a crit, but crits deal half their extra damage'] }),
  B({ id: 'avalanche', name: 'Avalanche', family: 'legendary', rarity: 'legendary', maxLevel: 1, text: ['Each kill makes the next take +10% damage, stacking until the stage ends'] }),
  B({ id: 'mirror-soul', name: 'Mirror Soul', family: 'legendary', rarity: 'legendary', maxLevel: 1, text: ['Every Boon you pick from now on counts twice'] }),
  B({ id: 'phoenix', name: 'Phoenix', family: 'legendary', rarity: 'legendary', maxLevel: 1, text: ['Once, when the run would end, restart this ten-stage section with all your Boons'] }),
];

export function getBoon(id: string): BoonDef | undefined {
  return BOONS.find((b) => b.id === id);
}

/** Each Guardian's Rift perk: it starts every run holding one Boon. */
export const GUARDIAN_PERKS: Record<string, { name: string; boon: string }> = {
  'ironheart-vanguard': { name: 'Tactician', boon: 'fourth-option' },
  stormcaller: { name: 'Stormborn', boon: 'static' },
  'grave-reaper': { name: 'Harvester', boon: 'reaper' },
  'dawnforged-knight': { name: 'Forge Arm', boon: 'heavy-hand' },
  'moonwoven-warden': { name: 'Moonsight', boon: 'keen-edge' },
  emberlord: { name: 'Ember Crown', boon: 'kindling' },
  'watch-captain': { name: 'Night Watch', boon: 'extra-breath' },
  'ancient-champion': { name: 'Old Fury', boon: 'brutal' },
  'duskwind-ranger': { name: 'Huntmaster', boon: 'swift-orders' },
  'ironfist-monk': { name: 'Flowing Fists', boon: 'momentum' },
  'ashfang-rogue': { name: 'Loaded Dice', boon: 'lucky-seven' },
  'tidecaller-lancer': { name: 'Tidewatch', boon: 'hourglass' },
  'frostvein-sentinel': { name: 'Frost Veins', boon: 'frostbite' },
  'thunderwake-breaker': { name: 'Breaker', boon: 'tenth-strike' },
  'bonechoir-cantor': { name: 'Dirge', boon: 'soul-harvest' },
  'nightbloom-duelist': { name: 'Riposte', boon: 'echo-strike' },
  'hollow-sun-king': { name: 'Sun Tithe', boon: 'golden-touch' },
  'aurora-priestess': { name: 'Dawn Well', boon: 'deep-well' },
  'meteorwake-titan': { name: 'Impact', boon: 'finisher' },
  'bloodmoon-berserker': { name: 'Bloodrush', boon: 'combo' },
  voidbound: { name: 'Hoarder', boon: 'collector' },
  'solar-seraph': { name: 'Radiance', boon: 'interest' },
};

export type RiftDoorKind = 'treasure' | 'elite' | 'shrine';

export const RIFT_DOORS: Record<RiftDoorKind, { name: string; text: string }> = {
  treasure: { name: 'Treasure', text: 'Gold ×2 for the next nine stages, and a free reroll.' },
  elite: { name: 'Elite', text: 'An Elite guards the fifth stage. Beat it for a Legendary choice.' },
  shrine: { name: 'Shrine', text: 'A free Rare-or-better Boon now, but the next nine stages have −10% time.' },
};

export type RiftShopItem = 'reroll' | 'banish' | 'potion' | 'boon' | 'cleanse';

export const RIFT_SHOP: Record<RiftShopItem, { name: string; text: string }> = {
  reroll: { name: 'Reroll token', text: '+1 reroll for Boon picks.' },
  banish: { name: 'Banish token', text: '+1 banish: remove a Boon from the pool for this run.' },
  potion: { name: 'Time potion', text: `+${RIFT.potionSeconds} seconds on the next stage.` },
  boon: { name: 'Sealed Boon', text: 'A random Rare Boon.' },
  cleanse: { name: 'Cleanse', text: 'Remove the curse from one Cursed Boon, keeping its power.' },
};

/** Permanent Rift upgrades bought with Essence. */
export const ESSENCE_UPGRADES: { id: string; name: string; text: string; costs: number[] }[] = [
  { id: 'reroll', name: 'Spare Reroll', text: '+1 reroll at the start of every run', costs: [30, 70, 140] },
  { id: 'banish', name: 'Banisher', text: '+1 banish at the start of every run', costs: [50, 120] },
  { id: 'patience', name: 'Patience', text: '+5% time on every stage', costs: [40, 90, 160] },
  { id: 'fortune', name: 'Fortune', text: 'Boon choices are more often Rare or better', costs: [45, 100, 180] },
  { id: 'head-start', name: 'Head Start', text: 'Start every run with a free Boon pick', costs: [80] },
];

export function essenceUpgradeCost(id: string, level: number): number | null {
  const def = ESSENCE_UPGRADES.find((u) => u.id === id);
  if (!def || level >= def.costs.length) return null;
  return def.costs[level];
}

export type RiftGrade = 'S' | 'A' | 'B' | 'C';
