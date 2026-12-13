import { CHEST_TIERS } from './chests';
import type { BossFightDef } from './tower';

/**
 * Guild Raids: each week every guild fights one Raid Boss with a shared health bar. Members get a few
 * timed attempts a day; each attempt scores Raid Points against the attacker's own strength, so every
 * member's attempts count. When the boss falls the next, harder tier begins. The server
 * (supabase/migrations/0007_raids.sql) keeps the shared health, limits attempts and caps each score.
 */

export interface RaidBossDef {
  id: string;
  name: string;
  title: string;
  lore: string;
  /** Monster def whose art the fight uses. */
  monsterId: string;
  /** Realm whose backdrop the fight uses. */
  realmId: string;
  fight: BossFightDef;
}

export interface RaidShopItem {
  id: string;
  name: string;
  description: string;
  cost: number;
  reward:
    | { kind: 'keys'; tier: number; count: number }
    | { kind: 'crystals'; amount: number }
    | { kind: 'cosmetic'; id: string }
    | { kind: 'title'; id: string };
  /** Bought once only (cosmetics and titles). */
  once?: boolean;
}

export const RAID_BOSSES: RaidBossDef[] = [
  {
    id: 'gorrak',
    name: 'Gorrak',
    title: 'The Mountain Maw',
    lore: 'A living mountain that wakes once a generation, hungry, and eats the road that leads to it.',
    monsterId: 'raid-gorrak',
    realmId: 'ashen-wastes',
    fight: {
      phases: [
        { name: 'Stirring', startsAt: 1, castSeconds: 7, description: 'Heavy blows that blunt your taps.' },
        { name: 'Rockslide', startsAt: 0.6, castSeconds: 5.5, description: 'Crystal armour grows over its hide.' },
      ],
      lastStand: { name: 'Avalanche', startsAt: 0.25, frequencyMultiplier: 1.4, description: 'Below 25% health it casts 40% more often.' },
      abilities: [
        { kind: 'kings-wrath', name: 'Crushing Roar', fromPhase: 0, description: 'Lowers your tap damage by 30% for 6 seconds.', seconds: 6, multiplier: 0.7 },
        { kind: 'unbroken-will', name: 'Stone Skin', fromPhase: 0, description: 'Gains a shield of 4% of its health once per attempt.', shareOfMaxHp: 0.04 },
        { kind: 'shattered-dominion', name: 'Crystal Hide', fromPhase: 1, description: 'Three crystals protect it until they are broken.', crystals: 3, hitsPerCrystal: 4 },
      ],
    },
  },
  {
    id: 'sylvanyx',
    name: 'Sylvanyx',
    title: 'Queen of Thorns',
    lore: 'The forest crowned her when the last druid died. Her roots reach every realm, and she counts every footstep.',
    monsterId: 'raid-sylvanyx',
    realmId: 'hollowwood',
    fight: {
      phases: [
        { name: 'Bramble Court', startsAt: 1, castSeconds: 7, description: 'Thorns that slow your companions.' },
        { name: 'Overgrowth', startsAt: 0.6, castSeconds: 5.5, description: 'Living seals and stolen allies.' },
      ],
      lastStand: { name: 'Wild Hunt', startsAt: 0.25, frequencyMultiplier: 1.4, description: 'Below 25% health it casts 40% more often.' },
      abilities: [
        { kind: 'royal-judgment', name: 'Strangling Vines', fromPhase: 0, description: 'Lowers companion damage by 35% for 6 seconds.', seconds: 6, multiplier: 0.65 },
        { kind: 'companion-banishment', name: 'Thorn Prison', fromPhase: 1, description: 'Takes one companion out of the fight for 6 seconds.', seconds: 6 },
        { kind: 'primordial-seal', name: 'Heartwood Seals', fromPhase: 1, description: 'Four seals protect her until they are broken.', seals: 4, hitsPerSeal: 3 },
      ],
    },
  },
  {
    id: 'vyrmathra',
    name: 'Vyrmathra',
    title: 'The Storm Wyrm',
    lore: 'She sleeps inside thunderheads and wakes to the smell of magic. Every spell cast in her sky is a meal.',
    monsterId: 'raid-vyrmathra',
    realmId: 'stormspire',
    fight: {
      phases: [
        { name: 'Gathering Storm', startsAt: 1, castSeconds: 7, description: 'Lightning that eats your mana.' },
        { name: 'Eye of the Storm', startsAt: 0.6, castSeconds: 5.5, description: 'Thunder that stops your companions dead.' },
      ],
      lastStand: { name: 'Tempest', startsAt: 0.25, frequencyMultiplier: 1.4, description: 'Below 25% health it casts 40% more often.' },
      abilities: [
        { kind: 'soul-tax', name: 'Static Hunger', fromPhase: 0, description: 'Drains 25% of your current mana.', manaShare: 0.25 },
        { kind: 'reality-collapse', name: 'Thunderclap', fromPhase: 0, description: 'Lowers all your damage by 25% for 4 seconds.', seconds: 4, multiplier: 0.75 },
        { kind: 'temporal-prison', name: 'Stormlock', fromPhase: 1, description: 'Freezes companion attacks for 3 seconds.', seconds: 3 },
      ],
    },
  },
  {
    id: 'hollow-king',
    name: 'The Hollow King',
    title: 'Crown Without a Kingdom',
    lore: 'He sold his people for one more century of rule. The century ended; the crown did not let him go.',
    monsterId: 'raid-hollow-king',
    realmId: 'endless-void',
    fight: {
      phases: [
        { name: 'Court of Ash', startsAt: 1, castSeconds: 7, description: 'His courtiers rise from the floor.' },
        { name: 'The Last Decree', startsAt: 0.6, castSeconds: 5.5, description: 'He devours magic and will not stay down.' },
      ],
      lastStand: { name: 'Endless Reign', startsAt: 0.25, frequencyMultiplier: 1.4, description: 'Below 25% health he casts 40% more often.' },
      abilities: [
        { kind: 'echoes-of-oblivion', name: 'Hollow Courtiers', fromPhase: 0, description: 'Three shades guard him and drain your mana until they fall.', shadows: 3, hitsPerShadow: 3, drainShare: 0.02, drainSeconds: 3 },
        { kind: 'devourer-of-magic', name: 'Tithe of Souls', fromPhase: 1, description: 'Drains 30% of your current mana.', manaShare: 0.3 },
        { kind: 'eternal-rebirth', name: 'The Crown Endures', fromPhase: 1, description: 'Rises once with 15% health when beaten.', shareOfMaxHp: 0.15 },
      ],
    },
  },
];

/** This week's Raid Boss: they rotate by ISO week. */
export function raidBossForWeek(weekKey: string): RaidBossDef {
  const m = /^(\d{4})-W(\d{2})$/.exec(weekKey);
  const n = m ? Number(m[1]) * 53 + Number(m[2]) : 0;
  return RAID_BOSSES[n % RAID_BOSSES.length];
}

export function getRaidBoss(id: string): RaidBossDef | undefined {
  return RAID_BOSSES.find((b) => b.id === id);
}

export const RAID_SHOP: RaidShopItem[] = [
  { id: 'bronze-key', name: 'Bronze Key', description: 'Opens a Bronze Chest.', cost: 40, reward: { kind: 'keys', tier: 1, count: 1 } },
  { id: 'silver-key', name: 'Silver Key', description: 'Opens a Silver Chest.', cost: 110, reward: { kind: 'keys', tier: 2, count: 1 } },
  { id: 'golden-key', name: 'Golden Key', description: 'Opens a Golden Chest.', cost: 300, reward: { kind: 'keys', tier: 3, count: 1 } },
  { id: 'crystal-cache', name: 'Crystal Cache', description: '40 Realm Crystals.', cost: 160, reward: { kind: 'crystals', amount: 40 } },
  { id: 'raidbreaker', name: 'Title: Raidbreaker', description: 'A title for those who answer every raid call.', cost: 600, reward: { kind: 'title', id: 'raidbreaker' }, once: true },
  { id: 'warlord-aura', name: 'Warlord Aura', description: 'A ring of battle standards and embers around your Guardian.', cost: 1500, reward: { kind: 'cosmetic', id: 'warlord-aura' }, once: true },
];

/** Plain words for a tier reward (paid to every member who made an attempt that week). */
export function raidTierRewardText(tier: number, cfg: { tierCrystals: number; tierMedals: number }): string {
  const key = CHEST_TIERS[raidTierKeyTier(tier)]?.keyName ?? 'Key';
  return `${cfg.tierCrystals * tier} Realm Crystals, ${cfg.tierMedals * tier} Raid Medals and a ${key}`;
}

/** Key tier paid for clearing a raid tier: Bronze for tiers 1–2, Silver for 3–5, Golden for 6 and up. */
export function raidTierKeyTier(tier: number): number {
  return tier >= 6 ? 3 : tier >= 3 ? 2 : 1;
}
