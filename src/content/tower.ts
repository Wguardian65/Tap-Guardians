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
    summary: 'One hundred floors, one enemy each, drawn from every realm. The hundredth floor holds the Tower Warden.',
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

/**
 * The hundredth floor of each mode. Each is a special fight with its own name, story and abilities.
 * `abilities` is the hook for those fight mechanics; `stand-in` art reuses an existing monster until
 * the final boss is designed.
 */
export interface TowerFinaleDef {
  mode: TowerMode;
  name: string;
  title: string;
  lore: string;
  /** Existing monster whose art the boss wears for now. */
  standInMonsterId: string;
  hpMultiplier: number;
  seconds: number;
  abilities: TowerBossAbility[];
  placeholder: boolean;
}

export interface TowerBossAbility {
  id: string;
  name: string;
  description: string;
}

export const TOWER_FINALES: Record<TowerMode, TowerFinaleDef> = {
  normal: {
    mode: 'normal',
    name: 'The Tower Warden',
    title: 'Keeper of the hundredth floor',
    lore: 'It has stood at the summit since before the first realm fell, and no one has ever passed it.',
    standInMonsterId: REALMS[9].boss,
    hpMultiplier: 3,
    seconds: 90,
    abilities: [],
    placeholder: true,
  },
  hard: {
    mode: 'hard',
    name: 'The Tower Sovereign',
    title: 'Ruler of the hundredth floor',
    lore: 'The Warden only guards the way. The Sovereign owns everything above it.',
    standInMonsterId: REALMS[5].boss,
    hpMultiplier: 4,
    seconds: 120,
    abilities: [],
    placeholder: true,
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
    const stand = REALMS.find((r) => r.boss === finale.standInMonsterId);
    return {
      floor: f,
      monsterId: finale.standInMonsterId,
      realmId: stand?.id ?? REALMS[REALMS.length - 1].id,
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
