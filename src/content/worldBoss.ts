import { BALANCE, type BalanceConfig } from '../config/balance';
import type { RaidBossDef } from './raids';

/**
 * World Boss weekends: every Saturday and Sunday (UTC) one giant boss has a single health bar shared by every
 * signed-in player. Attempts are the same 30-second fights as Guild Raids and score points against the attacker's
 * own strength, so everyone counts. Each time the shared bar empties a harder tier begins; after the weekend
 * everyone who attacked is paid for every tier the world cleared. The server (supabase/migrations/0013_world_boss.sql)
 * keeps the shared total, limits attempts and caps each score.
 *
 * Each boss has its own painting (public/assets/monsters/hd/wb-*.webp) and its own abilities.
 */
export const WORLD_BOSSES: RaidBossDef[] = [
  {
    id: 'wb-worldeater',
    name: 'Ruhvaal',
    title: 'The World-Eater',
    lore: 'Older than the realms, it wakes when the stars line up and tries to swallow all fourteen at once.',
    monsterId: 'wb-worldeater',
    realmId: 'endless-void',
    fight: {
      phases: [
        { name: 'Hunger', startsAt: 1, castSeconds: 7, description: 'It drinks your magic.' },
        { name: 'Devour', startsAt: 0.55, castSeconds: 5.5, description: 'Shades shield it while it feeds.' },
      ],
      lastStand: { name: 'Last Supper', startsAt: 0.25, frequencyMultiplier: 1.4, description: 'Below 25% health it casts 40% more often.' },
      abilities: [
        { kind: 'soul-tax', name: 'Star Hunger', fromPhase: 0, description: 'Drains 25% of your current mana.', manaShare: 0.25 },
        { kind: 'echoes-of-oblivion', name: 'Swallowed Shades', fromPhase: 1, description: 'Three shades guard it until they fall.', shadows: 3, hitsPerShadow: 3, drainShare: 0.02, drainSeconds: 3 },
      ],
    },
  },
  {
    id: 'wb-archon',
    name: 'Vaelkrath',
    title: 'Herald of the Broken Sky',
    lore: 'The Citadel sealed him in light. Once a week the seal thins, and every Guardian in the world is needed to close it.',
    monsterId: 'wb-archon',
    realmId: 'celestial-citadel',
    fight: {
      phases: [
        { name: 'Judgement', startsAt: 1, castSeconds: 7, description: 'Holy blows that weaken your taps.' },
        { name: 'Ascension', startsAt: 0.6, castSeconds: 5.5, description: 'Seals of light protect him.' },
      ],
      lastStand: { name: 'Falling Sky', startsAt: 0.25, frequencyMultiplier: 1.4, description: 'Below 25% health he casts 40% more often.' },
      abilities: [
        { kind: 'kings-wrath', name: 'Radiant Rebuke', fromPhase: 0, description: 'Lowers your tap damage by 30% for 6 seconds.', seconds: 6, multiplier: 0.7 },
        { kind: 'primordial-seal', name: 'Seals of Light', fromPhase: 1, description: 'Four seals protect him until they are broken.', seals: 4, hitsPerSeal: 3 },
      ],
    },
  },
  {
    id: 'wb-obsidian',
    name: 'Kharzul',
    title: 'The Obsidian Colossus',
    lore: 'A king who turned to stone rather than die, now so large that his footsteps are earthquakes in every realm.',
    monsterId: 'wb-obsidian',
    realmId: 'obsidian-throne',
    fight: {
      phases: [
        { name: 'Tremor', startsAt: 1, castSeconds: 7, description: 'Heavy blows that blunt your taps.' },
        { name: 'Glass Armour', startsAt: 0.6, castSeconds: 5.5, description: 'Obsidian crystals grow over him.' },
      ],
      lastStand: { name: 'Eruption', startsAt: 0.25, frequencyMultiplier: 1.4, description: 'Below 25% health he casts 40% more often.' },
      abilities: [
        { kind: 'unbroken-will', name: 'Stone Skin', fromPhase: 0, description: 'Gains a shield of 4% of his health once per attempt.', shareOfMaxHp: 0.04 },
        { kind: 'shattered-dominion', name: 'Obsidian Hide', fromPhase: 1, description: 'Three crystals protect him until they are broken.', crystals: 3, hitsPerCrystal: 4 },
      ],
    },
  },
  {
    id: 'wb-nightmare',
    name: "Nhal'Zeroth",
    title: 'The Nightmare Tide',
    lore: 'A dream that escaped its dreamer. It grows with every Guardian who fears it, so the world fights it together.',
    monsterId: 'wb-nightmare',
    realmId: 'dreaming-garden',
    fight: {
      phases: [
        { name: 'Dread', startsAt: 1, castSeconds: 7, description: 'Nightmares that slow your companions.' },
        { name: 'Undertow', startsAt: 0.6, castSeconds: 5.5, description: 'It steals your allies for a moment.' },
      ],
      lastStand: { name: 'Waking Terror', startsAt: 0.25, frequencyMultiplier: 1.4, description: 'Below 25% health it casts 40% more often.' },
      abilities: [
        { kind: 'royal-judgment', name: 'Grasping Dark', fromPhase: 0, description: 'Lowers companion damage by 35% for 6 seconds.', seconds: 6, multiplier: 0.65 },
        { kind: 'companion-banishment', name: 'Sleepwalk', fromPhase: 1, description: 'Takes one companion out of the fight for 6 seconds.', seconds: 6 },
      ],
    },
  },
];

const DAY_MS = 86_400_000;

/** The weekend's key: the date of its Saturday (UTC), e.g. "2026-12-19". The server uses the same key. */
export function worldBossWeekend(now: number): string {
  const day = new Date(now).getUTCDay();
  const back = (day + 1) % 7; // Saturday 0, Sunday 1, Monday 2 ...
  return new Date(Math.floor(now / DAY_MS) * DAY_MS - back * DAY_MS).toISOString().slice(0, 10);
}

/** The boss of a weekend: they rotate weekly. */
export function worldBossFor(weekend: string): RaidBossDef {
  const n = Math.floor(Date.parse(`${weekend}T00:00:00Z`) / (7 * DAY_MS));
  return WORLD_BOSSES[((n % WORLD_BOSSES.length) + WORLD_BOSSES.length) % WORLD_BOSSES.length]!;
}

export function getWorldBoss(id: string): RaidBossDef | undefined {
  return WORLD_BOSSES.find((b) => b.id === id);
}

/** Shared points needed to clear `tier` (1 is the first). Must match world_boss_tier_hp in the migration. */
export function worldBossTierHp(tier: number, cfg: BalanceConfig = BALANCE): number {
  return Math.round(cfg.worldBoss.baseHp * Math.pow(cfg.worldBoss.hpGrowth, Math.max(0, tier - 1)));
}

/** Tiers cleared by a shared total, and the progress into the current one. */
export function worldBossTiers(total: number, cfg: BalanceConfig = BALANCE): { cleared: number; into: number; need: number } {
  let left = Math.max(0, total);
  let tier = 1;
  while (tier < 1000) {
    const hp = worldBossTierHp(tier, cfg);
    if (left < hp) return { cleared: tier - 1, into: left, need: hp };
    left -= hp;
    tier++;
  }
  return { cleared: tier - 1, into: 0, need: worldBossTierHp(tier, cfg) };
}

/** Rewards for clearing `tier`: Realm Crystals and a chest key, paid once per tier after the weekend. */
export function worldBossTierReward(tier: number, cfg: BalanceConfig = BALANCE): { crystals: number; keys: number; keyMinTier: number } {
  return { crystals: cfg.worldBoss.tierCrystals * tier, keys: 1, keyMinTier: tier >= 6 ? 3 : tier >= 3 ? 2 : 1 };
}
