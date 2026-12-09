import { REALMS } from './realms';

export const TOWER_MODES = ['normal', 'hard', 'mythic'] as const;
export type TowerMode = (typeof TOWER_MODES)[number];

export const TOWER_FLOORS = 100;
export const TOWER_FINALE_FLOOR = TOWER_FLOORS;
/** The Mythic Tower goes on past its finale: floors keep climbing (and keep getting harder) up to this. */
export const TOWER_ENDLESS_TOP = 9999;

/** Highest floor a mode has: 100 for Normal and Hard, endless for Mythic. */
export function towerTopFloor(mode: TowerMode): number {
  return mode === 'mythic' ? TOWER_ENDLESS_TOP : TOWER_FLOORS;
}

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
    summary: "The same climb at a far deadlier pace, with richer rewards. The hundredth floor holds Nhal'Zeroth.",
  },
  {
    id: 'mythic',
    name: 'Mythic Tower',
    summary:
      "The endgame climb, far beyond Hard, and the weekly Tower race: how high can you get in one climb from floor 1? The hundredth floor holds Nhal'Zeroth Unbound, and the climb never ends: past it the floors keep rising and every tenth one pays crystals and a key.",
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
  | 'soul-tax'
  | 'reality-collapse'
  | 'temporal-prison'
  | 'companion-banishment'
  | 'devourer-of-magic'
  | 'primordial-seal'
  | 'echoes-of-oblivion'
  | 'eternal-rebirth';

interface BossAbilityBase {
  kind: BossAbilityKind;
  name: string;
  description: string;
  /** Earliest phase index in which the boss may cast or, for a passive, arm this ability. */
  fromPhase: number;
}

export type TowerBossAbility =
  | (BossAbilityBase & { kind: 'kings-wrath'; seconds: number; multiplier: number })
  | (BossAbilityBase & { kind: 'royal-judgment'; seconds: number; multiplier: number })
  | (BossAbilityBase & { kind: 'unbroken-will'; shareOfMaxHp: number })
  | (BossAbilityBase & { kind: 'shattered-dominion'; crystals: number; hitsPerCrystal: number })
  | (BossAbilityBase & { kind: 'soul-tax'; manaShare: number })
  | (BossAbilityBase & { kind: 'reality-collapse'; seconds: number; multiplier: number })
  | (BossAbilityBase & { kind: 'temporal-prison'; seconds: number })
  | (BossAbilityBase & { kind: 'companion-banishment'; seconds: number })
  | (BossAbilityBase & { kind: 'devourer-of-magic'; manaShare: number })
  | (BossAbilityBase & { kind: 'primordial-seal'; seals: number; hitsPerSeal: number })
  | (BossAbilityBase & { kind: 'echoes-of-oblivion'; shadows: number; hitsPerShadow: number; drainShare: number; drainSeconds: number })
  | (BossAbilityBase & { kind: 'eternal-rebirth'; shareOfMaxHp: number });

/** Passive abilities are never cast; they work on their own once their phase is reached. */
export const PASSIVE_BOSS_ABILITIES: ReadonlySet<BossAbilityKind> = new Set<BossAbilityKind>(['eternal-rebirth']);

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
  lastStand: { name: string; startsAt: number; frequencyMultiplier: number; description: string };
  abilities: TowerBossAbility[];
}

export interface TowerFinaleRewards {
  crystals: number;
  keys: number;
  artifact: { baseId: string; rarity: string } | null;
  title: string | null;
  /** Exclusive cosmetics granted on the first clear. */
  cosmetics: string[];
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
  /** Difficulty label shown on the finale card. */
  difficulty: string;
  monsterId: string;
  realmId: string;
  /** Finale health as a multiple of the health of floor 99's monster in the same mode. */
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

const ETERNAL_ABILITIES: TowerBossAbility[] = [
  {
    kind: 'reality-collapse', name: 'Reality Collapse', fromPhase: 0,
    description: 'Reduces all player damage by 30% for 5 seconds.',
    seconds: 5, multiplier: 0.7,
  },
  {
    kind: 'temporal-prison', name: 'Temporal Prison', fromPhase: 2,
    description: 'Freezes companion attacks for 3 seconds.',
    seconds: 3,
  },
  {
    kind: 'companion-banishment', name: 'Companion Banishment', fromPhase: 2,
    description: 'Temporarily banishes one random companion from the fight.',
    seconds: 10,
  },
  {
    kind: 'devourer-of-magic', name: 'Devourer of Magic', fromPhase: 0,
    description: 'Drains 35% of current mana.',
    manaShare: 0.35,
  },
  {
    kind: 'primordial-seal', name: 'Primordial Seal', fromPhase: 1,
    description: 'Summons four cosmic seals that protect the boss until destroyed.',
    seals: 4, hitsPerSeal: 5,
  },
  {
    kind: 'echoes-of-oblivion', name: 'Echoes of Oblivion', fromPhase: 1,
    description: 'Summons shadow entities that must be defeated.',
    shadows: 3, hitsPerShadow: 3, drainShare: 0.02, drainSeconds: 4,
  },
  {
    kind: 'eternal-rebirth', name: 'Eternal Rebirth', fromPhase: 3,
    description: 'Restores 10% maximum health upon reaching zero HP. Activates only once.',
    shareOfMaxHp: 0.1,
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
    difficulty: 'Very Hard',
    hpMultiplier: 5,
    seconds: 120,
    rewards: {
      crystals: 5,
      keys: 5,
      artifact: { baseId: 'thronebreaker-crown', rarity: 'mythic' },
      title: 'the-thronebreaker',
      cosmetics: [],
    },
    fight: {
      phases: [
        {
          name: 'The Fallen King', startsAt: 1, castSeconds: 15,
          description: 'Standard combat with occasional debuffs.',
        },
        {
          name: 'The Shattered Throne', startsAt: 0.7, castSeconds: 12.5,
          description: 'Shield crystals and mana drains.',
        },
        {
          name: 'Wrath of the King', startsAt: 0.3, castSeconds: 10,
          description: 'Faster abilities, glowing armor and an increasingly unstable battlefield.',
        },
      ],
      lastStand: {
        name: 'Last Stand', startsAt: 0.15, frequencyMultiplier: 1.25,
        description: 'Below 15% health, ability frequency increases by 25%.',
      },
      abilities: VAELKRATH_ABILITIES,
    },
  },
  hard: {
    mode: 'hard',
    name: "Nhal'Zeroth",
    title: 'Conqueror of Eternity',
    lore: 'It was here before the first star and will be here after the last. Nothing it has faced has finished it.',
    difficulty: 'Extreme',
    monsterId: 'nhal-zeroth',
    realmId: REALMS[5].id,
    hpMultiplier: 12,
    seconds: 180,
    rewards: {
      crystals: 8,
      keys: 10,
      artifact: { baseId: 'heart-of-eternity', rarity: 'mythic' },
      title: 'conqueror-of-eternity',
      cosmetics: ['eternity-aura', 'eternity-border', 'oblivions-edge'],
    },
    fight: {
      phases: [
        {
          name: 'The Awakening', startsAt: 1, castSeconds: 12,
          description: 'Cosmic attacks and damage reductions.',
        },
        {
          name: 'Beyond Reality', startsAt: 0.75, castSeconds: 10,
          description: 'Introduces cosmic seals and summoned entities.',
        },
        {
          name: 'The Eternal Hunger', startsAt: 0.5, castSeconds: 8.5,
          description: 'Introduces companion banishment and temporal prison.',
        },
        {
          name: 'Oblivion', startsAt: 0.25, castSeconds: 7,
          description: 'The battlefield fractures, the boss becomes increasingly aggressive and activates Eternal Rebirth upon defeat.',
        },
      ],
      lastStand: {
        name: 'The End of All Things', startsAt: 0.1, frequencyMultiplier: 1.5,
        description: 'Below 10% health, ability frequency increases by 50%.',
      },
      abilities: ETERNAL_ABILITIES,
    },
  },
  mythic: {
    mode: 'mythic',
    name: "Nhal'Zeroth Unbound",
    title: 'The Last Dawn',
    lore: 'Defeat did not end it. It came back without the chains that held it, and the Tower bent around it.',
    difficulty: 'Mythic',
    monsterId: 'nhal-zeroth',
    realmId: REALMS[5].id,
    hpMultiplier: 18,
    seconds: 200,
    rewards: {
      crystals: 15,
      keys: 15,
      artifact: null,
      title: 'the-unbound-slayer',
      cosmetics: [],
    },
    fight: {
      phases: [
        { name: 'Unchained', startsAt: 1, castSeconds: 10, description: 'Every ability from the first fall, cast sooner.' },
        { name: 'The Tower Bends', startsAt: 0.75, castSeconds: 8.5, description: 'Seals and summoned shadows from the start of the phase.' },
        { name: 'Starless', startsAt: 0.5, castSeconds: 7, description: 'Banishment and the temporal prison come faster.' },
        { name: 'The Last Dawn', startsAt: 0.25, castSeconds: 6, description: 'Relentless casting, and Eternal Rebirth when it falls.' },
      ],
      lastStand: {
        name: 'No Tomorrow', startsAt: 0.12, frequencyMultiplier: 1.75,
        description: 'Below 12% health, ability frequency increases by 75%.',
      },
      abilities: ETERNAL_ABILITIES,
    },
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
  const f = Math.max(1, Math.min(towerTopFloor(mode), Math.floor(floor)));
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
