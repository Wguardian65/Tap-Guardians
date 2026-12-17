/**
 * Rift Runs: the roguelike mode. Content only (no rules): its balance, its enemies and bosses, the Boons, the
 * Guardian perks, the doors, the shop and the Essence upgrades. Rules live in src/simulation/RiftSimulation.ts.
 *
 * Rift enemies and bosses use their own HD art ids (`art`) with no tint (`0xffffff`).
 */
import { BALANCE, type BalanceConfig } from '../config/balance';
import { CHARACTERS } from './characters';
import type { StatKey } from './stats';

/** Stages in a full run; a Rift Boss closes every tenth. */
export const RIFT_STAGES = 100;
export const RIFT_BOSS_EVERY = 10;

/** Tunables for the Rift. The run itself uses a copy of BALANCE with `riftConfig()`'s changes. */
export const RIFT = {
  /** Main-game requirement to open the Rift. */
  unlockRebirths: 1,
  monstersPerStage: 15,
  /** Monster health grows this much per Rift stage (the main game uses 1.14). */
  hpGrowthPerStage: 1.2,
  /** Extra health step after every Rift Boss: each section starts with a wall. */
  sectionHpStep: 1.7,
  /** From `lateFrom`, monsters gain this much extra health per stage (gold does not follow): late stages need a build. */
  lateRamp: 1.04,
  lateFrom: 30,
  /**
   * Past stage 100 (the Deep Rift) health climbs `deepRamp` more per stage, and the climb itself speeds up
   * (`deepCurve` to the power of depth squared), so even a run holding every Boon meets its end.
   */
  deepRamp: 1.15,
  deepCurve: 1.002,
  /** Gold per point of monster health (the main game uses 0.305): power has to come from Boons. */
  goldPerHp: 0.07,
  /** Seconds before an ordinary stage collapses, before Boons. */
  stageSeconds: 60,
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
  shopKills: { reroll: 18, banish: 22, potion: 26, boon: 55, cleanse: 40, relic: 30 },
  /** Chance that a shop also carries a Cursed Relic. */
  relicChance: 0.35,
  /** A Rift Boss beaten with this many seconds or fewer left is a last-second save. */
  clutchSeconds: 2,
  /** Boon damage multiplier that stamps BUILD COMPLETE. */
  buildComplete: 100,
  potionSeconds: 20,
  /** Share of damage a Rift Boss takes with its guard up, and with it down (mechanic played): raw power alone is not enough. */
  guardUp: 0.04,
  guardDown: 2,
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
  /** HD monster art id (layouts.hd.json / public/assets/monsters/hd). */
  art: string;
  /** Tint over the sprite; white means no tint. */
  tint: number;
}

/** Rift stage enemies: painted HD art, no tint. */
export const RIFT_ENEMIES: RiftEnemyDef[] = [
  { id: 'rift-shade', name: 'Rift Shade', art: 'rift-shade', tint: 0xffffff },
  { id: 'void-hound', name: 'Void Hound', art: 'void-hound', tint: 0xffffff },
  { id: 'prism-leech', name: 'Prism Leech', art: 'prism-leech', tint: 0xffffff },
  { id: 'frost-echo', name: 'Frost Echo', art: 'frost-echo', tint: 0xffffff },
  { id: 'ember-husk', name: 'Ember Husk', art: 'ember-husk', tint: 0xffffff },
  { id: 'drowned-echo', name: 'Drowned Echo', art: 'drowned-echo', tint: 0xffffff },
  { id: 'null-stalker', name: 'Null Stalker', art: 'null-stalker', tint: 0xffffff },
  { id: 'shard-mite', name: 'Shard Mite', art: 'shard-mite', tint: 0xffffff },
  { id: 'riven-knight', name: 'Riven Knight', art: 'riven-knight', tint: 0xffffff },
  { id: 'rift-maw', name: 'Rift Maw', art: 'rift-maw', tint: 0xffffff },
];

/** Interactive mechanics a Rift Boss can use. */
export type RiftMechanic = 'glyph' | 'twins' | 'storm' | 'hive' | 'gears' | 'rune' | 'frost' | 'choir' | 'serpent' | 'sovereign';

export interface RiftBossDef {
  id: string;
  name: string;
  title: string;
  stage: number;
  mechanic: RiftMechanic;
  /** 1 for the first meeting; higher tiers are faster and stricter. */
  tier: number;
  art: string;
  tint: number;
  /** Shown before the fight: what to do. */
  howTo: string;
  /** Unlocked in the Bestiary after losing to it: how to beat it. */
  hint: string;
}

/** The ten Rift Bosses, one every tenth stage. Past stage 100 (the Deep Rift) the first nine return remixed. */
export const RIFT_BOSSES: RiftBossDef[] = [
  { id: 'glyph-warden', name: 'Glyph Warden', title: 'Keeper of the First Seal', stage: 10, mechanic: 'glyph', tier: 1, art: 'rift-glyph-warden', tint: 0xffffff, howTo: 'Numbered glyphs glow on its armour. Tap them in order before they fade, to crack its shell.', hint: 'Look at all the numbers first, then tap. A wrong glyph shields it for two seconds, so slow and right beats fast and wrong.' },
  { id: 'mirror-twins', name: 'Mirror Twins', title: 'The One and the Other', stage: 20, mechanic: 'twins', tier: 1, art: 'rift-mirror-twins', tint: 0xffffff, howTo: 'Two twins, one real. Tap the real one; the fake flickers. Hitting the fake heals the real one.', hint: 'Watch one twin for a full second before you strike. After they shuffle, wait for the flicker again; True Sight makes it obvious.' },
  { id: 'storm-herald', name: 'Storm Herald', title: 'Voice of the Tempest', stage: 30, mechanic: 'storm', tier: 1, art: 'rift-storm-herald', tint: 0xffffff, howTo: 'Rings close in on the beat. Strike as the ring lands: a perfect beat stuns it, a miss heals it.', hint: 'Count the beat out loud and tap on the count, not on the flash. Between beats, tap the boss itself while it is stunned.' },
  { id: 'hive-mother', name: 'Hive Mother', title: 'Queen of the Brood', stage: 40, mechanic: 'hive', tier: 1, art: 'rift-hive-mother', tint: 0xffffff, howTo: 'Eggs appear around her. Pop them before they hatch: each hatch heals her. She is open only while no eggs are left.', hint: 'Pop the egg closest to hatching first (the one whose ring is nearly gone), then sweep the rest. Quick Hands halves the work late on.' },
  { id: 'clockwork-titan', name: 'Clockwork Titan', title: 'The Turning Engine', stage: 50, mechanic: 'gears', tier: 2, art: 'rift-clockwork-titan', tint: 0xffffff, howTo: 'Four gears light up in a pattern. Repeat it to open its core, then burst it down before the plates close.', hint: 'Say the pattern to yourself as it plays: "top, left, top, right". Memory Palace plays it twice.' },
  { id: 'void-weaver', name: 'Void Weaver', title: 'She Who Writes the Dark', stage: 60, mechanic: 'rune', tier: 2, art: 'rift-void-weaver', tint: 0xffffff, howTo: 'She draws a rune in the air. Swipe the same shape (or use the arrows) to break her shield.', hint: 'Each stroke is one straight line: up, down, left or right. Make each one long and clear, and turn sharply between them.' },
  { id: 'frost-colossus', name: 'Frost Colossus', title: 'The Long Winter', stage: 70, mechanic: 'frost', tier: 2, art: 'rift-frost-colossus', tint: 0xffffff, howTo: 'Tap heat orbs to melt its three armour plates. When it freezes you, mash to break free. Parry its slam.', hint: 'Mash first, always: frozen time heals it. Then go back to orbs. With no plates left, everything you have lands.' },
  { id: 'bone-choir', name: 'Bone Choir', title: 'Four Who Sing as One', stage: 80, mechanic: 'choir', tier: 2, art: 'rift-bone-choir', tint: 0xffffff, howTo: 'Four skulls sing a sequence; repeat it. It grows longer every time. Three misses and the run ends.', hint: 'The new note is always the last one: remember the old song and listen for the end. Grace forgives one slip per song.' },
  { id: 'eclipse-serpent', name: 'Eclipse Serpent', title: 'The Swallowed Sun', stage: 90, mechanic: 'serpent', tier: 2, art: 'rift-eclipse-serpent', tint: 0xffffff, howTo: 'One side of the screen lights up before it strikes. Tap the safe side to dodge and counter. Glyphs return between strikes.', hint: 'Tap the dark side, not the bright one. A dodge opens it for a few seconds; spend them tapping.' },
  { id: 'rift-sovereign', name: 'Rift Sovereign', title: 'Heart of the Rift', stage: 100, mechanic: 'sovereign', tier: 4, art: 'rift-sovereign', tint: 0xffffff, howTo: 'Five phases, each a twisted earlier boss: glyphs, twins, storm, brood and choir. The phase changes every fifth of its health.', hint: 'Every phase is a boss you have beaten, only faster. Practise them in the Bestiary, and keep a save Boon for the choir.' },
];

/** The Rift Boss on `stage`, including Deep Rift remixes past stage 100. */
export function riftBossForStage(stage: number): RiftBossDef | undefined {
  if (stage % RIFT_BOSS_EVERY !== 0) return undefined;
  if (stage <= RIFT_STAGES) return RIFT_BOSSES.find((b) => b.stage === stage);
  const n = stage / RIFT_BOSS_EVERY - RIFT_STAGES / RIFT_BOSS_EVERY - 1;
  const base = RIFT_BOSSES[n % 9];
  const tier = 3 + Math.floor(n / 9);
  return { ...base, id: `${base.id}-deep`, name: `${base.name}, Deep`, title: 'Deep Rift', stage, tier, tint: 0xff8fd6, howTo: `${base.howTo} Faster and stricter in the Deep Rift.` };
}

/** Bosses for Practice: the ten, plus their Deep versions once met. */
export function getRiftBoss(id: string): RiftBossDef | undefined {
  const base = RIFT_BOSSES.find((b) => b.id === id || `${b.id}-deep` === id);
  if (!base) return undefined;
  if (base.id === id) return base;
  const i = RIFT_BOSSES.indexOf(base);
  return riftBossForStage(RIFT_STAGES + RIFT_BOSS_EVERY * (i + 1));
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
  /** Offered only while this Boon is held. */
  requires?: string;
}

export interface FusionDef {
  id: string;
  name: string;
  /** Holding both makes the fusion. */
  parts: [string, string];
  text: string;
}

/** Fusions: two Boons held together become something more. Found by holding both; recorded in the Rift record. */
export const FUSIONS: FusionDef[] = [
  { id: 'thunderclap', name: 'Thunderclap', parts: ['crit-surge', 'echo-strike'], text: 'Every crit echoes for its full damage again' },
  { id: 'inferno', name: 'Inferno', parts: ['kindling', 'wildfire'], text: 'Burn never runs out and stacks up to 5 times' },
  { id: 'glacier', name: 'Glacier', parts: ['frostbite', 'shatter'], text: 'Every 10th hit freezes the monster: ×4 damage for 2 seconds' },
  { id: 'war-band', name: 'War Band', parts: ['formation', 'pack-hunt'], text: 'Every companion strike counts as the third of a pack (×5 on every third)' },
  { id: 'executioner', name: 'Executioner', parts: ['finisher', 'reaper'], text: 'The instant-kill line rises to 20%' },
  { id: 'chrono-blade', name: 'Chrono Blade', parts: ['hourglass', 'momentum'], text: 'Each kill adds +1% tap damage and 0.5 more seconds, stacking through the stage' },
  { id: 'golden-fist', name: 'Golden Fist', parts: ['golden-touch', 'heavy-hand'], text: 'Taps also deal 0.1% of your unspent gold' },
  { id: 'battle-mage', name: 'Battle Mage', parts: ['spellblade', 'free-opening'], text: 'Abilities cost half the mana while you tap 4 or more times a second' },
  { id: 'iron-riposte', name: 'Iron Riposte', parts: ['stunning-parry', 'riposte'], text: 'A parry also resets every ability cooldown' },
  { id: 'perfect-rhythm', name: 'Perfect Rhythm', parts: ['steady-hand', 'perfect-form'], text: "Storm beats have a Perfect zone that deals 1% of the boss's health" },
  { id: 'hunters-mark', name: "Hunter's Mark", parts: ['deathmark', 'lucky-seven'], text: 'Marked hits always crit for ×7 more' },
  { id: 'avalanche-combo', name: 'Avalanche Combo', parts: ['combo', 'overkill'], text: 'Combo stacks carry over between stages' },
  { id: 'elemental-storm', name: 'Elemental Storm', parts: ['static', 'elemental-mastery'], text: 'Shocks also burn and chill' },
  { id: 'treasure-king', name: 'Treasure King', parts: ['interest', 'bounty-hunter'], text: 'Interest rises to 12%, and Rift Bosses refill your rerolls' },
  { id: 'undying', name: 'Undying', parts: ['second-wind', 'borrowed-time'], text: 'Survive two fails a run, each one granting +50% damage' },
];

export function fusionsFor(boons: Record<string, number>): FusionDef[] {
  return FUSIONS.filter((f) => (boons[f.parts[0]] ?? 0) > 0 && (boons[f.parts[1]] ?? 0) > 0);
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
  // ---- Build stage 2: the rest of the catalogue
  // Tap
  B({ id: 'chain-tap', name: 'Chain Tap', family: 'tap', rarity: 'rare', maxLevel: 1, text: ['30% of every tap is stored and hits the next monster as it appears'], synergy: ['heavy-hand'] }),
  B({ id: 'guardians-fury', name: "Guardian's Fury", family: 'tap', rarity: 'common', maxLevel: 1, text: ['Tap damage +1% for each Guardian level bought this run, up to +100%'], synergy: ['heavy-hand', 'discount'] }),
  B({ id: 'shockwave', name: 'Shockwave', family: 'tap', rarity: 'rare', maxLevel: 1, text: ['Every 25th tap also deals 5 seconds of companion damage'], synergy: ['rally'] }),
  B({ id: 'thousand-cuts', name: 'One Thousand Cuts', family: 'tap', rarity: 'legendary', maxLevel: 1, text: ['Taps can no longer crit; each tap adds +0.1% tap damage until the stage ends, no cap'], synergy: ['momentum'] }),
  // Crit
  B({ id: 'crit-surge', name: 'Crit Surge', family: 'crit', rarity: 'rare', maxLevel: 1, text: ['After a crit, the next 3 taps are sure crits (once every 5 seconds)'], synergy: ['echo-strike', 'keen-edge'] }),
  B({ id: 'overflow', name: 'Overflow', family: 'crit', rarity: 'rare', maxLevel: 1, text: ['Each 1% of crit chance above 100% adds +3% crit damage'], synergy: ['keen-edge', 'always-crit'] }),
  B({ id: 'executioners-crit', name: "Executioner's Crit", family: 'crit', rarity: 'legendary', maxLevel: 1, text: ['Crits on a monster under 25% health kill it outright (not Rift Bosses)'], synergy: ['finisher'] }),
  // Companions
  B({ id: 'echoing-strikes', name: 'Echoing Strikes', family: 'companions', rarity: 'rare', maxLevel: 1, text: ['Companion strikes echo twice for 25% each'], synergy: ['rally'] }),
  B({ id: 'veteran', name: 'Veteran', family: 'companions', rarity: 'rare', maxLevel: 1, text: ['Your highest-level companion deals ×3'], synergy: ['rally'] }),
  B({ id: 'bargain-hire', name: 'Bargain Hire', family: 'companions', rarity: 'common', maxLevel: 1, text: ['Companions cost 30% less to recruit and upgrade'], synergy: ['formation', 'investor'] }),
  B({ id: 'pack-hunt', name: 'Pack Hunt', family: 'companions', rarity: 'rare', maxLevel: 1, text: ['When three companion strikes land within a second, the third deals ×5'], synergy: ['formation', 'swift-orders'] }),
  B({ id: 'commander', name: 'Commander', family: 'companions', rarity: 'legendary', maxLevel: 1, text: ['Each companion level also adds +0.2% tap damage, up to +200%'], synergy: ['rally', 'heavy-hand'] }),
  // Elements
  B({ id: 'wildfire', name: 'Wildfire', family: 'elements', rarity: 'rare', maxLevel: 1, text: ['Burn spreads to the next monster when its host dies'], synergy: ['kindling'] }),
  B({ id: 'shatter', name: 'Shatter', family: 'elements', rarity: 'rare', maxLevel: 1, text: ['Crits on a chilled monster deal ×3'], synergy: ['frostbite', 'keen-edge'] }),
  B({ id: 'overload', name: 'Overload', family: 'elements', rarity: 'rare', maxLevel: 1, text: ['Shocks deal +100% more for each Shock Boon you hold'], synergy: ['static'] }),
  B({ id: 'elemental-mastery', name: 'Elemental Mastery', family: 'elements', rarity: 'rare', maxLevel: 1, text: ['Each element on a monster (burn, chill, shock) adds +20% damage to it'], synergy: ['kindling', 'frostbite', 'static'] }),
  B({ id: 'meltdown', name: 'Meltdown', family: 'elements', rarity: 'legendary', maxLevel: 1, text: ['A monster burning, chilled and shocked at once explodes for 10% of its health (2% on Rift Bosses)'], synergy: ['kindling', 'frostbite', 'static'] }),
  B({ id: 'storm-lord', name: 'Storm Lord', family: 'elements', rarity: 'legendary', maxLevel: 1, text: ['Every 4th hit is a Shock for ×6 (needs Static)'], requires: 'static', synergy: ['static', 'overload'] }),
  // Time
  B({ id: 'overtime', name: 'Overtime', family: 'time', rarity: 'rare', maxLevel: 1, text: ['Each second left when a stage ends adds +1% damage for the next stage'], synergy: ['extra-breath', 'clean-sweep'] }),
  B({ id: 'haste', name: 'Haste', family: 'time', rarity: 'common', maxLevel: 1, text: ['Monsters appear 30% faster after each kill'], synergy: ['combo'] }),
  // Abilities
  B({ id: 'free-opening', name: 'Free Opening', family: 'abilities', rarity: 'rare', maxLevel: 1, text: ['An ability used within 5 seconds of another one ending costs no mana'], synergy: ['spellblade', 'cascade'] }),
  B({ id: 'mana-tap', name: 'Mana Tap', family: 'abilities', rarity: 'common', maxLevel: 1, text: ['Every 20th tap restores 2 mana'], synergy: ['deep-well'] }),
  B({ id: 'spellblade', name: 'Spellblade', family: 'abilities', rarity: 'rare', maxLevel: 1, text: ['While any ability is active, taps deal +50%'], synergy: ['lingering', 'free-opening'] }),
  B({ id: 'cascade', name: 'Cascade', family: 'abilities', rarity: 'rare', maxLevel: 1, text: ['Using an ability cuts every other cooldown by 3 seconds'], synergy: ['quick-study'] }),
  B({ id: 'archmage', name: 'Archmage', family: 'abilities', rarity: 'legendary', maxLevel: 1, text: ['Ability cooldowns −75%, but abilities cost twice the mana'], synergy: ['deep-well', 'quick-study'] }),
  // Gold
  B({ id: 'discount', name: 'Discount', family: 'gold', rarity: 'common', maxLevel: 1, text: ['Guardian levels cost 25% less'], synergy: ['guardians-fury'] }),
  B({ id: 'investor', name: 'Investor', family: 'gold', rarity: 'rare', maxLevel: 1, text: ['Every companion upgrade adds +1% damage for the run, up to +50%'], synergy: ['bargain-hire'] }),
  B({ id: 'tithe', name: 'Tithe', family: 'gold', rarity: 'common', maxLevel: 1, text: ['Shop prices −30%'] }),
  B({ id: 'midas', name: 'Midas', family: 'gold', rarity: 'legendary', maxLevel: 1, text: ["Each stage's worth of gold you hold unspent adds +10% damage, up to +200%"], synergy: ['golden-touch', 'interest'] }),
  // Luck
  B({ id: 'four-leaf', name: 'Four-Leaf', family: 'luck', rarity: 'common', maxLevel: 1, text: ['Boon choices are more likely to be Rare or better'] }),
  B({ id: 'treasure-sense', name: 'Treasure Sense', family: 'luck', rarity: 'common', maxLevel: 1, text: ['Jackpot stages are twice as likely'] }),
  B({ id: 'fortunes-favour', name: "Fortune's Favour", family: 'luck', rarity: 'legendary', maxLevel: 1, text: ['Every Boon pick has one Legendary choice, but you can no longer reroll'] }),
  // Parry
  B({ id: 'steady-guard', name: 'Steady Guard', family: 'parry', rarity: 'common', maxLevel: 3, text: ['Parry windows +40%', 'Parry windows +70%', 'Parry windows +100%'], synergy: ['stunning-parry', 'perfect-form'] }),
  B({ id: 'riposte', name: 'Riposte', family: 'parry', rarity: 'rare', maxLevel: 1, text: ['A parry also deals 10 seconds of companion damage'], synergy: ['stunning-parry'] }),
  B({ id: 'perfect-form', name: 'Perfect Form', family: 'parry', rarity: 'rare', maxLevel: 1, text: ['A parry in the first third of its window is Perfect: ×3 damage for 5 seconds'], synergy: ['steady-guard', 'steady-hand'] }),
  B({ id: 'iron-will', name: 'Iron Will', family: 'parry', rarity: 'legendary', maxLevel: 1, text: ['Missed parries no longer heal the boss'] }),
  // Boss mechanics
  B({ id: 'memory-palace', name: 'Memory Palace', family: 'boss', rarity: 'rare', maxLevel: 1, text: ['Gear and skull patterns play twice before you repeat them'] }),
  B({ id: 'quick-hands', name: 'Quick Hands', family: 'boss', rarity: 'common', maxLevel: 1, text: ['Mash and pop mechanics need 25% fewer taps'] }),
  B({ id: 'grace', name: 'Grace', family: 'boss', rarity: 'rare', maxLevel: 1, text: ['One wrong input per boss sequence is forgiven'] }),
  // Streaks
  B({ id: 'clean-sweep', name: 'Clean Sweep', family: 'streaks', rarity: 'rare', maxLevel: 1, text: ['Clearing a stage with over half its time left adds +10% damage, stacking to +100% until a stage is slower'], synergy: ['overtime'] }),
  B({ id: 'no-mercy', name: 'No Mercy', family: 'streaks', rarity: 'rare', maxLevel: 1, text: ['Kills while your combo is over +50% drop double gold'], synergy: ['combo'] }),
  B({ id: 'flawless', name: 'Flawless', family: 'streaks', rarity: 'rare', maxLevel: 1, text: ['An S grade on a Rift Boss gives an extra Boon pick'] }),
  B({ id: 'rampage', name: 'Rampage', family: 'streaks', rarity: 'legendary', maxLevel: 1, text: ['Combo has no cap, but any miss in a boss mechanic resets it'], synergy: ['combo'] }),
  B({ id: 'hot-streak', name: 'Hot Streak', family: 'streaks', rarity: 'common', maxLevel: 1, text: ['Each stage cleared without using an ability adds +4% damage; using one resets it'] }),
  // Execute
  B({ id: 'overkill', name: 'Overkill', family: 'execute', rarity: 'rare', maxLevel: 1, text: ['Damage past a kill carries over to the next monster'], synergy: ['combo', 'cleave'] }),
  B({ id: 'cleave', name: 'Cleave', family: 'execute', rarity: 'common', maxLevel: 1, text: ["20% of a kill's extra damage hits the next monster"], synergy: ['overkill'] }),
  B({ id: 'deathmark', name: 'Deathmark', family: 'execute', rarity: 'legendary', maxLevel: 1, text: ["Every 5 seconds a boss or Elite is marked: the next hit deals 3% of its health"], synergy: ['lucky-seven'] }),
  // Cursed
  B({ id: 'blood-pact', name: 'Blood Pact', family: 'cursed', rarity: 'cursed', maxLevel: 1, text: ['Damage +100%. Curse: monsters regenerate 2% health a second'] }),
  B({ id: 'glass-edge', name: 'Glass Edge', family: 'cursed', rarity: 'cursed', maxLevel: 1, text: ['Crit damage +3×. Curse: stage timers −25%'] }),
  B({ id: 'silence', name: 'Silence', family: 'cursed', rarity: 'cursed', maxLevel: 1, text: ['Tap damage ×3. Curse: abilities cannot be used'] }),
  B({ id: 'greed', name: 'Greed', family: 'cursed', rarity: 'cursed', maxLevel: 1, text: ['Gold ×3. Curse: stage timers −15%'] }),
  B({ id: 'two-for-one', name: 'Two for One', family: 'cursed', rarity: 'cursed', maxLevel: 1, text: ['Pick 2 more Boons now. Curse: no new companions for the rest of the run'] }),
  B({ id: 'hollow-crown', name: 'Hollow Crown', family: 'cursed', rarity: 'cursed', maxLevel: 1, text: ['Gold ×4. Curse: Guardian levels cost twice as much'] }),
  B({ id: 'blindfold', name: 'Blindfold', family: 'cursed', rarity: 'cursed', maxLevel: 1, text: ['Rift Bosses take ×2 damage. Curse: boss warnings and windows 40% shorter'] }),
  B({ id: 'haunted', name: 'Haunted', family: 'cursed', rarity: 'cursed', maxLevel: 1, text: ['Every Boon pick is Rare or better. Curse: an extra monster on every stage'] }),
  B({ id: 'last-stand', name: 'Last Stand', family: 'cursed', rarity: 'cursed', maxLevel: 1, text: ['+10% damage per second under 10 on the stage timer. Curse: stage timers −20%'] }),
  // Legendary build-definers
  B({ id: 'hands-off', name: 'Hands Off', family: 'legendary', rarity: 'legendary', maxLevel: 1, text: ['You cannot tap. Companions deal ×10'] }),
  B({ id: 'always-crit', name: 'Always Crit', family: 'legendary', rarity: 'legendary', maxLevel: 1, text: ['Every tap is a crit, but crits deal half their extra damage'] }),
  B({ id: 'avalanche', name: 'Avalanche', family: 'legendary', rarity: 'legendary', maxLevel: 1, text: ['Each kill makes the next take +10% damage, stacking until the stage ends'] }),
  B({ id: 'mirror-soul', name: 'Mirror Soul', family: 'legendary', rarity: 'legendary', maxLevel: 1, text: ['Every Boon you pick from now on counts twice'] }),
  B({ id: 'phoenix', name: 'Phoenix', family: 'legendary', rarity: 'legendary', maxLevel: 1, text: ['Once, when the run would end, restart this ten-stage section with all your Boons'] }),
  B({ id: 'lone-guardian', name: 'Lone Guardian', family: 'legendary', rarity: 'legendary', maxLevel: 1, text: ['Companions leave. Tap damage ×8, and every 10 stages the Guardian gains 10 free levels'] }),
  B({ id: 'living-clock', name: 'Living Clock', family: 'legendary', rarity: 'legendary', maxLevel: 1, text: ['Stage timers are four times longer, but boss timers are halved and the run ends at stage 100 (no Deep Rift)'] }),
  B({ id: 'mana-engine', name: 'Mana Engine', family: 'legendary', rarity: 'legendary', maxLevel: 1, text: ['Mana keeps building past full; every 100 stored adds +10% damage, up to +200%'], synergy: ['deep-well', 'quick-study'] }),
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
  'skyreach-huntress': { name: 'Gale Shot', boon: 'chain-tap' },
  'dragonspine-lancer': { name: 'Drake Lance', boon: 'cleave' },
  'crimson-gladiator': { name: 'Crowd Favourite', boon: 'rampage' },
  'sandstorm-sharpshooter': { name: 'Dead Eye', boon: 'crit-surge' },
  'colossus-battlemage': { name: 'Thunder Roar', boon: 'storm-lord' },
  'spirewatch-archer': { name: 'Battlements', boon: 'steady-guard' },
  'stormspire-archon': { name: 'Rune Crown', boon: 'overload' },
  'riftwalker-seer': { name: 'Every Door', boon: 'second-look' },
  'shardlance-reaver': { name: 'Rift Glass', boon: 'shatter' },
  'voidstep-stalker': { name: 'Tear Shot', boon: 'deathmark' },
  'starweaver-sage': { name: 'Star Map', boon: 'archmage' },
  'emberwing-archer': { name: 'Phoenix Fire', boon: 'wildfire' },
  'astral-empress': { name: 'Captive Sun', boon: 'elemental-mastery' },
  'phoenix-sovereign': { name: 'Rebirth Flame', boon: 'second-wind' },
  'celestial-valkyrie': { name: 'Worthy', boon: 'perfect-form' },
  'obsidian-oracle': { name: 'Foreseen', boon: 'fourth-option' },
  'eclipse-paladin': { name: 'Dark Sun', boon: 'heavy-hand' },
  'kingslayer-huntress': { name: 'Kingslayer', boon: 'bounty-hunter' },
  'bladedancer-gladiatrix': { name: 'Blade Dance', boon: 'double-tap' },
  'undying-champion': { name: 'Undying', boon: 'extra-breath' },
  'ironspire-halberdier': { name: 'Hold the Stair', boon: 'stunning-parry' },
  'clockwork-arbalist': { name: 'Wound Tight', boon: 'steady-hand' },
  'paradox-duelist': { name: 'Paradox', boon: 'rewind' },
  'fracture-witch': { name: 'Fracture', boon: 'meltdown' },
  'blightbane-templar': { name: 'Purge', boon: 'glyph-breaker' },
  'fangwild-tracker': { name: 'Pack Leader', boon: 'pack-hunt' },
  'sakura-blademistress': { name: 'Petal Storm', boon: 'echo-strike' },
  'dawnfire-archangel': { name: 'First Light', boon: 'mana-spark' },
  'eclipse-seraph': { name: "Eclipse Halo", boon: 'archmage' },
  'worldserpent-sovereign': { name: "Serpent Crown", boon: 'iron-will' },
  'chronarch': { name: "Stopped Clock", boon: 'rewind' },
  'abyssal-queen': { name: "Pearl Tide", boon: 'cascade' },
  'phoenix-empress': { name: "Rising Ash", boon: 'phoenix' },
  'thunderjarl': { name: "Rune Storm", boon: 'storm-lord' },
  'prismatic-archon': { name: "Prism Eye", boon: 'true-sight' },
  'voidwyrm-knight': { name: "Void Hunger", boon: 'deathmark' },
  'kitsune-sage': { name: "Fox Trick", boon: 'lucky-seven' },
  'frostcrown-lich': { name: "Frost Crown", boon: 'frostbite' },
  'azure-dragon-monk': { name: "Dragon Form", boon: 'combo' },
  'solar-lion-paladin': { name: "Lion Heart", boon: 'last-stand' },
  'moonveil-huntress': { name: "Owl Sight", boon: 'keen-edge' },
  'thornqueen': { name: "Briar Crown", boon: 'thousand-cuts' },
  'sandstorm-pharaoh': { name: "Golden Sands", boon: 'midas' },
  'comet-lancer': { name: "Comet Tail", boon: 'free-opening' },
  'inferno-warden': { name: "Molten Core", boon: 'meltdown' },
  'coral-duelist': { name: "Riptide", boon: 'quick-hands' },
  'aurora-wolf-ranger': { name: "Wolf Pack", boon: 'pack-hunt' },
  'emberforge-smith': { name: "Hot Iron", boon: 'brutal' },
  'glacier-spearmaiden': { name: "Glacier Guard", boon: 'frostbite' },
  'lantern-wanderer': { name: "Guiding Lights", boon: 'treasure-sense' },
  'sky-pirate-captain': { name: "Plunder", boon: 'greed' },
  'blossom-archer': { name: "Petal Wind", boon: 'grace' },
  'runestone-sentinel': { name: "Rune Ward", boon: 'steady-guard' },
};

export type RiftDoorKind = 'treasure' | 'elite' | 'shrine' | 'mystery' | 'shop';

export const RIFT_DOORS: Record<RiftDoorKind, { name: string; text: string }> = {
  treasure: { name: 'Treasure', text: 'Gold ×2 for the next nine stages, and a free reroll.' },
  elite: { name: 'Elite', text: 'An Elite guards the fifth stage. Beat it for a Legendary choice.' },
  shrine: { name: 'Shrine', text: 'A free Rare-or-better Boon now, but the next nine stages have −10% time.' },
  mystery: { name: 'Mystery', text: 'Something waits behind this door. It could be anything.' },
  shop: { name: 'Bazaar', text: 'The Merchant again, right now, at 30% off.' },
};

/** Events behind Mystery doors: each is a choice between two outcomes (the second is always "walk away" or similar). */
export interface RiftEventDef {
  id: string;
  name: string;
  text: string;
  options: { id: string; label: string; text: string }[];
}

export const RIFT_EVENTS: RiftEventDef[] = [
  { id: 'altar', name: 'Hungry Altar', text: 'An altar asks for half your gold.', options: [{ id: 'pay', label: 'Pay', text: 'Lose half your gold, choose a Legendary Boon' }, { id: 'leave', label: 'Walk away', text: 'Nothing happens' }] },
  { id: 'wounded', name: 'Wounded Companion', text: 'A companion lies hurt by the path.', options: [{ id: 'recruit', label: 'Help them', text: 'Recruit your next companion free' }, { id: 'rob', label: 'Take their purse', text: 'Gain 25 kills of gold; your next Boon pick has one less choice' }] },
  { id: 'gambler', name: 'The Gambler', text: 'A grinning figure shuffles three cards.', options: [{ id: 'bet', label: 'Bet a third of your gold', text: 'Half the time double it, otherwise lose it' }, { id: 'pass', label: 'Pass', text: 'Nothing happens' }] },
  { id: 'well', name: 'Wishing Well', text: 'Coins glitter at the bottom of a deep well.', options: [{ id: 'wish', label: 'Toss a coin', text: 'Spend 10 kills of gold for a free Rare Boon' }, { id: 'drink', label: 'Drink', text: '+20 seconds on the next stage' }] },
  { id: 'mirror', name: 'Cracked Mirror', text: 'Your reflection offers to trade.', options: [{ id: 'swap', label: 'Trade', text: 'Lose a random Boon, gain two random ones' }, { id: 'smash', label: 'Smash it', text: '+2 rerolls' }] },
  { id: 'forge', name: 'Rift Forge', text: 'A forge burns with violet fire.', options: [{ id: 'temper', label: 'Temper a Boon', text: 'One of your Boons that can evolve goes up a level' }, { id: 'melt', label: 'Melt your gold', text: 'Lose all gold, +1 banish and +1 reroll' }] },
  { id: 'hourglass', name: 'Broken Hourglass', text: 'Sand floats upward around a shattered hourglass.', options: [{ id: 'take', label: 'Take the sand', text: 'Every stage this section has +15% time' }, { id: 'break', label: 'Break it further', text: 'Next stage −10 seconds, gain a Legendary choice' }] },
  { id: 'curse', name: 'Whispering Skull', text: 'A skull whispers of power, for a price.', options: [{ id: 'accept', label: 'Listen', text: 'Gain a random Cursed Boon and 3 rerolls' }, { id: 'refuse', label: 'Refuse', text: 'Nothing happens' }] },
  { id: 'cache', name: 'Old Cache', text: 'A chest half buried in rift-glass.', options: [{ id: 'open', label: 'Open it', text: '70%: 40 kills of gold. 30%: a mimic Elite fight right now' }, { id: 'leave', label: 'Leave it', text: 'Nothing happens' }] },
  { id: 'shrine', name: 'Forgotten Shrine', text: 'A small shrine to a forgotten Guardian.', options: [{ id: 'pray', label: 'Pray', text: 'Remove the curse from a Cursed Boon' }, { id: 'loot', label: 'Loot it', text: '30 kills of gold, but the next stage has −15% time' }] },
  { id: 'echo', name: 'Echo of a Past Run', text: 'A ghost of yourself, from another run, offers its strength.', options: [{ id: 'accept', label: 'Accept', text: 'Gain a Boon from your best run (or a random Rare)' }, { id: 'refuse', label: 'Refuse', text: '+15 Essence' }] },
  { id: 'trainer', name: 'Rift Trainer', text: 'A hooded trainer offers lessons.', options: [{ id: 'train', label: 'Train', text: '+10 Guardian levels' }, { id: 'spar', label: 'Spar', text: 'All companions +5 levels' }] },
];

/** Jackpot stage: a rare golden stage with double gold and a free Boon at the end. */
export const RIFT_JACKPOT = { chance: 0.035, goldMultiplier: 2 } as const;

export type RiftShopItem = 'reroll' | 'banish' | 'potion' | 'boon' | 'cleanse' | 'relic';

export const RIFT_SHOP: Record<RiftShopItem, { name: string; text: string }> = {
  reroll: { name: 'Reroll token', text: '+1 reroll for Boon picks.' },
  banish: { name: 'Banish token', text: '+1 banish: remove a Boon from the pool for this run.' },
  potion: { name: 'Time potion', text: `+${RIFT.potionSeconds} seconds on the next stage.` },
  boon: { name: 'Sealed Boon', text: 'A random Rare Boon.' },
  cleanse: { name: 'Cleanse', text: 'Remove the curse from one Cursed Boon, keeping its power.' },
  relic: { name: 'Cursed Relic', text: 'A Cursed Boon at a bargain: all of its power, all of its cost.' },
};

/** Chest keys for the main game per Rift Boss beaten: tier index (0 wooden … 4 celestial) by stage. */
export function riftBossKeyTier(stage: number): number {
  if (stage >= 100) return 4;
  if (stage >= 70) return 3;
  if (stage >= 40) return 2;
  if (stage >= 20) return 1;
  return 0;
}

/** Each Guardian's second Rift perk, unlocked at mastery level 2: another starting Boon. */
export const GUARDIAN_SECOND_PERKS: Record<string, { name: string; boon: string }> = {
  'ironheart-vanguard': { name: 'Bulwark', boon: 'steady-guard' },
  stormcaller: { name: 'Overcharge', boon: 'overload' },
  'grave-reaper': { name: 'Soul Toll', boon: 'soul-harvest' },
  'dawnforged-knight': { name: 'Dawn Oath', boon: 'guardians-fury' },
  'moonwoven-warden': { name: 'Moon Shards', boon: 'shatter' },
  emberlord: { name: 'Wildfire Crown', boon: 'wildfire' },
  'watch-captain': { name: 'Last Watch', boon: 'rewind' },
  'ancient-champion': { name: 'Veteran', boon: 'veteran' },
  'duskwind-ranger': { name: 'Pack Leader', boon: 'pack-hunt' },
  'ironfist-monk': { name: 'Hundred Fists', boon: 'chain-tap' },
  'ashfang-rogue': { name: 'Marked Prey', boon: 'crit-surge' },
  'tidecaller-lancer': { name: 'Riptide', boon: 'haste' },
  'frostvein-sentinel': { name: 'Glacial Guard', boon: 'iron-will' },
  'thunderwake-breaker': { name: 'Shockwave', boon: 'shockwave' },
  'bonechoir-cantor': { name: 'Choirmaster', boon: 'memory-palace' },
  'nightbloom-duelist': { name: 'Perfect Form', boon: 'perfect-form' },
  'hollow-sun-king': { name: 'Midas Rule', boon: 'investor' },
  'aurora-priestess': { name: 'Aurora', boon: 'mana-tap' },
  'meteorwake-titan': { name: 'Overkill', boon: 'overkill' },
  'bloodmoon-berserker': { name: 'No Mercy', boon: 'no-mercy' },
  voidbound: { name: 'Void Grace', boon: 'grace' },
  'solar-seraph': { name: 'Sun Tithe', boon: 'tithe' },
  'skyreach-huntress': { name: 'Tailwind', boon: 'haste' },
  'dragonspine-lancer': { name: 'Dragonfire', boon: 'hot-streak' },
  'crimson-gladiator': { name: 'Shield Bash', boon: 'riposte' },
  'sandstorm-sharpshooter': { name: 'Sand Veil', boon: 'thousand-cuts' },
  'colossus-battlemage': { name: 'Grand Finale', boon: 'cascade' },
  'spirewatch-archer': { name: 'Hundred Floors', boon: 'iron-will' },
  'stormspire-archon': { name: 'Spire Storm', boon: 'static' },
  'riftwalker-seer': { name: 'Foresight', boon: 'true-sight' },
  'shardlance-reaver': { name: 'Glass Edge', boon: 'overkill' },
  'voidstep-stalker': { name: 'No Escape', boon: 'no-mercy' },
  'starweaver-sage': { name: 'Falling Star', boon: 'echoing-strikes' },
  'emberwing-archer': { name: 'Ash Trail', boon: 'kindling' },
  'astral-empress': { name: 'Night Court', boon: 'memory-palace' },
  'phoenix-sovereign': { name: 'Golden Wings', boon: 'midas' },
  'celestial-valkyrie': { name: 'Valhalla', boon: 'flawless' },
  'obsidian-oracle': { name: 'Black Throne', boon: 'quick-study' },
  'eclipse-paladin': { name: 'Eclipse Halo', boon: 'brutal' },
  'kingslayer-huntress': { name: 'Trophy Furs', boon: 'finisher' },
  'bladedancer-gladiatrix': { name: 'Crowd Roar', boon: 'combo' },
  'undying-champion': { name: 'Champion', boon: 'veteran' },
  'ironspire-halberdier': { name: 'Iron Plate', boon: 'grace' },
  'clockwork-arbalist': { name: 'Clockwork', boon: 'overtime' },
  'paradox-duelist': { name: 'Afterimage', boon: 'quick-hands' },
  'fracture-witch': { name: 'Glass Robes', boon: 'spellblade' },
  'blightbane-templar': { name: 'Holy Spear', boon: 'exposed' },
  'fangwild-tracker': { name: 'Fang Knives', boon: 'keen-edge' },
  'sakura-blademistress': { name: 'Blossom Blades', boon: 'lucky-seven' },
  'dawnfire-archangel': { name: 'Six Wings', boon: 'lingering' },
  'eclipse-seraph': { name: "Twin Lights", boon: 'elemental-mastery' },
  'worldserpent-sovereign': { name: "Coiled Strike", boon: 'momentum' },
  'chronarch': { name: "Borrowed Hours", boon: 'borrowed-time' },
  'abyssal-queen': { name: "Deep Current", boon: 'deep-well' },
  'phoenix-empress': { name: "Burning Feathers", boon: 'kindling' },
  'thunderjarl': { name: "Jarl Fury", boon: 'static' },
  'prismatic-archon': { name: "Split Light", boon: 'echo-strike' },
  'voidwyrm-knight': { name: "Wyrm Pact", boon: 'blood-pact' },
  'kitsune-sage': { name: "Spirit Lanterns", boon: 'mana-spark' },
  'frostcrown-lich': { name: "Cold Throne", boon: 'steady-guard' },
  'azure-dragon-monk': { name: "Flowing Water", boon: 'haste' },
  'solar-lion-paladin': { name: "Noon Oath", boon: 'rally' },
  'moonveil-huntress': { name: "Silver Moon", boon: 'finisher' },
  'thornqueen': { name: "Rose Blades", boon: 'double-tap' },
  'sandstorm-pharaoh': { name: "Desert Crown", boon: 'golden-touch' },
  'comet-lancer': { name: "Starfall", boon: 'shockwave' },
  'inferno-warden': { name: "Magma Skin", boon: 'iron-will' },
  'coral-duelist': { name: "Coral Edge", boon: 'keen-edge' },
  'aurora-wolf-ranger': { name: "Northern Lights", boon: 'echoing-strikes' },
  'emberforge-smith': { name: "Master Smith", boon: 'discount' },
  'glacier-spearmaiden': { name: "Ice Wall", boon: 'riposte' },
  'lantern-wanderer': { name: "Lost Souls", boon: 'soul-harvest' },
  'sky-pirate-captain': { name: "Sky Legs", boon: 'bounty-hunter' },
  'blossom-archer': { name: "First Bloom", boon: 'four-leaf' },
  'runestone-sentinel': { name: "Old Stone", boon: 'glyph-breaker' },
};

/**
 * Guardian mastery: each Guardian earns mastery from the stages it clears in the Rift. Levels need this much in
 * total; level 2 adds its second perk, level 3 a starting reroll, level 4 +5% time, level 5 the Riftborn title.
 */
export const MASTERY_LEVELS = [0, 40, 120, 260, 500] as const;
export const MASTERY_REWARDS = ['', 'Second Rift perk', '+1 starting reroll', '+5% time on every stage', 'Title: Riftborn'];

export function masteryLevel(xp: number): number {
  let level = 1;
  for (let i = 1; i < MASTERY_LEVELS.length; i++) if (xp >= MASTERY_LEVELS[i]) level = i + 1;
  return level;
}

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

// ---------------------------------------------------------------- Build stage 3: long-term play

/** Heat: difficulty modifiers chosen before a run, open after a first win. Each level adds 1 Heat. */
export interface HeatModDef {
  id: string;
  name: string;
  text: string;
  max: number;
}

export const HEAT_MODS: HeatModDef[] = [
  { id: 'short', name: 'Short Fuse', text: 'Stage timers −12% per level', max: 3 },
  { id: 'armour', name: 'Armoured', text: 'Rift Bosses and Elites +40% health per level', max: 3 },
  { id: 'steep', name: 'Steeper Rift', text: 'Monster health grows +1.5% faster per stage, per level', max: 3 },
  { id: 'lean', name: 'Lean Times', text: 'Gold −20% per level', max: 2 },
  { id: 'narrow', name: 'Narrow Windows', text: 'Boss mechanic windows −15% per level', max: 2 },
  { id: 'scarce', name: 'Scarcity', text: 'Boon picks offer one fewer choice', max: 1 },
  { id: 'no-parry', name: 'No Parry', text: 'Parries do nothing, and missed ones heal twice as much', max: 1 },
];

export const HEAT_MAX = HEAT_MODS.reduce((a, m) => a + m.max, 0);

/** Rewards scale with Heat: Essence and main-game crystals. */
export const HEAT_REWARD = { essencePerHeat: 0.2, crystalsPerHeat: 0.1 } as const;

export function heatOf(mods: Record<string, number> | undefined): number {
  if (!mods) return 0;
  return HEAT_MODS.reduce((a, m) => a + Math.min(m.max, Math.max(0, Math.floor(mods[m.id] ?? 0))), 0);
}

/** The weekly mutator: one rule change each ISO week, opt-in, for extra Essence. */
export interface MutatorDef {
  id: string;
  name: string;
  text: string;
}

export const MUTATORS: MutatorDef[] = [
  { id: 'twin-week', name: 'Mirror Week', text: 'Every Rift Boss is a pair of Mirror Twins.' },
  { id: 'tap-time', name: 'Borrowed Seconds', text: 'Every tap adds 0.03 seconds to the stage timer.' },
  { id: 'glass', name: 'Glass World', text: 'All damage ×3, but stage timers −30%.' },
  { id: 'gold-rush', name: 'Gold Rush', text: 'Gold ×3, but shop prices ×2.' },
  { id: 'legends', name: 'Legends Walk', text: 'Legendary Boons are three times as likely.' },
  { id: 'elite-hunt', name: 'Elite Hunt', text: 'Every section has an Elite on its fifth stage.' },
  { id: 'swarm', name: 'The Swarm', text: 'Twice the monsters on every stage, each with half the health; +20% time.' },
  { id: 'cursed-week', name: 'Cursed Week', text: 'Every Boon pick includes a Cursed Boon.' },
];

export const MUTATOR_ESSENCE = 0.25;

/** ISO week in UTC (Monday to Sunday), as the database writes it: 2026-W50. */
export function isoWeek(now: number): string {
  const day = new Date(now);
  day.setUTCHours(0, 0, 0, 0);
  const weekday = day.getUTCDay() || 7;
  day.setUTCDate(day.getUTCDate() + 4 - weekday);
  const year = day.getUTCFullYear();
  const week = Math.ceil(((day.getTime() - Date.UTC(year, 0, 1)) / 86_400_000 + 1) / 7);
  return `${year}-W${String(week).padStart(2, '0')}`;
}

/** UTC day, e.g. 2026-12-10. */
export function utcDay(now: number): string {
  return new Date(now).toISOString().slice(0, 10);
}

function hashText(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function weeklyMutator(now: number): MutatorDef {
  return MUTATORS[hashText(isoWeek(now)) % MUTATORS.length];
}

/** The Daily Rift: everyone plays the same seed with the same Guardian (lent if not owned). */
export function dailyRift(now: number): { day: string; seed: number; guardian: string } {
  const day = utcDay(now);
  const seed = hashText(`daily-${day}`);
  const guardians = CHARACTERS.map((c) => c.id).filter((id) => id in GUARDIAN_PERKS);
  return { day, seed, guardian: guardians[seed % guardians.length] };
}

export const DAILY_ESSENCE = 0.5;

/** Challenge runs: fixed rule sets with their own records, boards and titles. */
export interface ChallengeDef {
  id: string;
  name: string;
  text: string;
  /** Best Rift stage needed to unlock it. */
  unlock: number;
  /** Title for clearing stage 100 under it. */
  title: string;
}

export const CHALLENGES: ChallengeDef[] = [
  { id: 'pacifist', name: 'Pacifist', text: 'You cannot tap. Companions deal ×6.', unlock: 40, title: 'challenge-pacifist' },
  { id: 'glass-cannon', name: 'Glass Cannon', text: 'All damage ×5, but every timer is halved.', unlock: 40, title: 'challenge-glass-cannon' },
  { id: 'lone-wolf', name: 'Lone Wolf', text: 'No companions. Taps deal ×6.', unlock: 50, title: 'challenge-lone-wolf' },
  { id: 'cursed-path', name: 'Cursed Path', text: 'Every Boon offered is Cursed or Legendary.', unlock: 60, title: 'challenge-cursed-path' },
  { id: 'ascetic', name: 'Ascetic', text: 'No shops, no rerolls and no banishes.', unlock: 70, title: 'challenge-ascetic' },
  { id: 'blitz', name: 'Blitz', text: 'Stage timers −40%, but every kill adds 0.4 seconds.', unlock: 80, title: 'challenge-blitz' },
];

export function getChallenge(id: string | undefined): ChallengeDef | undefined {
  return CHALLENGES.find((c) => c.id === id);
}

/** Boon codex sets: find every Boon of a family (or every fusion) for an Essence reward. */
export const CODEX_SET_ESSENCE = 25;
export const CODEX_FUSION_ESSENCE = 60;

export function codexSets(): { id: string; name: string; ids: string[]; essence: number }[] {
  const families = [...new Set(BOONS.map((b) => b.family))];
  const label = (f: string) => f.charAt(0).toUpperCase() + f.slice(1);
  return [
    ...families.map((f) => ({ id: `family:${f}`, name: label(f), ids: BOONS.filter((b) => b.family === f).map((b) => b.id), essence: CODEX_SET_ESSENCE })),
    { id: 'fusions', name: 'Fusions', ids: FUSIONS.map((f) => f.id), essence: CODEX_FUSION_ESSENCE },
  ];
}
