import { REALMS } from './realms';

export const TOWER_MODES = ['normal', 'hard'] as const;
export type TowerMode = (typeof TOWER_MODES)[number];

export const TOWER_FLOORS = 100;
export const TOWER_FINALE_FLOOR = TOWER_FLOORS;

/** Monsters per realm in the climb: its five regulars followed by its own boss. */
const MONSTERS_PER_REALM = 6;
const DISTINCT_FLOORS = REALMS.length * MONSTERS_PER_REALM;

export interface TowerModeDef {
  id: TowerMode;
  name: string;
  summary: string;
}

export const TOWER_MODE_DEFS: TowerModeDef[] = [
  {
    id: 'normal',
    name: 'Normal Tower',
    summary: 'One hundred floors, one enemy each, drawn from every realm. The hundredth floor holds Vaelkrath, The Thronebreaker.',
  },
  {
    id: 'hard',
    name: 'Hard Tower',
    summary: 'The same climb at a far deadlier pace, with richer rewards. The hundredth floor holds the Tower Sovereign.',
  },
];

export function getTowerModeDef(id: string): TowerModeDef | undefined {
  return TOWER_MODE_DEFS.find((m) => m.id === id);
}

export type BossAbilityKind =
  | 'kings-wrath'
  | 'royal-judgment'
  | 'unbroken-will'
  | 'shattered-dominion'
  | 'soul-tax';

interface BossAbilityBase {
  kind: BossAbilityKind;
  name: string;
  description: string;
  /** Earliest phase index in which the boss may cast this ability. */
  fromPhase: number;
}

export type TowerBossAbility =
  | (BossAbilityBase & { kind: 'kings-wrath'; seconds: number; multiplier: number })
  | (BossAbilityBase & { kind: 'royal-judgment'; seconds: number; multiplier: number })
  | (BossAbilityBase & { kind: 'unbroken-will'; shareOfMaxHp: number })
  | (BossAbilityBase & { kind: 'shattered-dominion'; crystals: number; hitsPerCrystal: number })
  | (BossAbilityBase & { kind: 'soul-tax'; manaShare: number });

export interface BossPhaseDef {
  name: string;
  description: string;
  /** The phase begins once the boss is at or below this share of its maximum health. */
  startsAt: number;
  /** Seconds between casts while the boss is in this phase. */
  castSeconds: number;
}

export interface BossFightDef {
  phases: BossPhaseDef[];
  lastStand: { startsAt: number; frequencyMultiplier: number; description: string };
  abilities: TowerBossAbility[];
}

export interface TowerFinaleRewards {
  crystals: number;
  eggs: number;
  keys: number;
  artifact: { baseId: string; rarity: string } | null;
  title: string | null;
}

/**
 * The hundredth floor of each mode. Each is a special fight with its own name, story, abilities and
 * rewards. A finale without `fight` is a plain boss fight until its mechanics are designed.
 */
export interface TowerFinaleDef {
  mode: TowerMode;
  name: string;
  title: string;
  lore: string;
  monsterId: string;
  realmId: string;
  hpMultiplier: number;
  seconds: number;
  rewards: TowerFinaleRewards;
  fight: BossFightDef | null;
}

const VAELKRATH_ABILITIES: TowerBossAbility[] = [
  {
    kind: 'kings-wrath', name: "King's Wrath", fromPhase: 0,
    description: "Temporarily reduces player tap damage by 25%.",
    seconds: 8, multiplier: 0.75,
  },
  {
    kind: 'royal-judgment', name: 'Royal Judgment', fromPhase: 0,
    description: 'Temporarily reduces companion damage by 30%.',
    seconds: 8, multiplier: 0.7,
  },
  {
    kind: 'unbroken-will', name: 'Unbroken Will', fromPhase: 0,
    description: 'Gains a shield equal to 5% of his maximum health once per battle.',
    shareOfMaxHp: 0.05,
  },
  {
    kind: 'shattered-dominion', name: 'Shattered Dominion', fromPhase: 1,
    description: 'Summons three floating crystals that must be destroyed before the boss can take damage again.',
    crystals: 3, hitsPerCrystal: 4,
  },
  {
    kind: 'soul-tax', name: 'Soul Tax', fromPhase: 1,
    description: "Drains 20% of the player's current mana.",
    manaShare: 0.2,
  },
];

export const TOWER_FINALES: Record<TowerMode, TowerFinaleDef> = {
  normal: {
    mode: 'normal',
    name: 'Vaelkrath',
    title: 'The Thronebreaker',
    lore: 'It crowned itself on the ruins of the Citadel and has never once knelt. Every king who sat that throne is still inside it.',
    monsterId: 'vaelkrath',
    realmId: 'celestial-citadel',
    hpMultiplier: 3,
    seconds: 90,
    rewards: {
      crystals: 250,
      eggs: 1,
      keys: 5,
      artifact: { baseId: 'thronebreaker-crown', rarity: 'mythic' },
      title: 'the-thronebreaker',
    },
    fight: {
      phases: [
        {
          name: 'The Fallen King', startsAt: 1, castSeconds: 9,
          description: 'Standard combat with occasional debuffs.',
        },
        {
          name: 'The Shattered Throne', startsAt: 0.7, castSeconds: 7,
          description: 'Shield crystals and mana drains.',
        },
        {
          name: 'Wrath of the King', startsAt: 0.3, castSeconds: 5,
          description: 'Faster abilities, glowing armor and an increasingly unstable battlefield.',
        },
      ],
      lastStand: {
        startsAt: 0.15, frequencyMultiplier: 1.25,
        description: 'Below 15% health, ability frequency increases by 25%.',
      },
      abilities: VAELKRATH_ABILITIES,
    },
  },
  hard: {
    mode: 'hard',
    name: 'The Tower Sovereign',
    title: 'Ruler of the hundredth floor',
    lore: 'The Warden only guards the way. The Sovereign owns everything above it.',
    monsterId: REALMS[5].boss,
    realmId: REALMS[5].id,
    hpMultiplier: 4,
    seconds: 120,
    rewards: { crystals: 250, eggs: 2, keys: 1, artifact: null, title: null },
    fight: null,
  },
};

export interface TowerFloorDef {
  floor: number;
  /** Monster whose art and name the floor uses. */
  monsterId: string;
  realmId: string;
  /** Realm bosses and the finale are fought as bosses. */
  boss: boolean;
  finale: boolean;
  /** Every tenth floor pays a milestone reward. */
  milestone: boolean;
  /** How many times the climb has gone through every enemy before this floor (0 on the first lap). */
  lap: number;
}

/**
 * Floors walk through the realms in order, five regulars and then that realm's boss, so all sixty distinct
 * enemies appear before any repeats. The hundredth floor is always the mode's finale.
 */
export function towerFloorDef(mode: TowerMode, floor: number): TowerFloorDef {
  const f = Math.max(1, Math.min(TOWER_FLOORS, Math.floor(floor)));
  if (f === TOWER_FINALE_FLOOR) {
    const finale = TOWER_FINALES[mode];
    return {
      floor: f,
      monsterId: finale.monsterId,
      realmId: finale.realmId,
      boss: true,
      finale: true,
      milestone: true,
      lap: Math.floor((f - 1) / DISTINCT_FLOORS),
    };
  }
  const slot = (f - 1) % DISTINCT_FLOORS;
  const realm = REALMS[Math.floor(slot / MONSTERS_PER_REALM)];
  const index = slot % MONSTERS_PER_REALM;
  const boss = index === MONSTERS_PER_REALM - 1;
  return {
    floor: f,
    monsterId: boss ? realm.boss : realm.monsters[index],
    realmId: realm.id,
    boss,
    finale: false,
    milestone: f % 10 === 0,
    lap: Math.floor((f - 1) / DISTINCT_FLOORS),
  };
}

export const TOWER_DISTINCT_FLOORS = DISTINCT_FLOORS;
