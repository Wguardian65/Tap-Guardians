import type { Archetype, MonsterDef, MonsterFeature, MonsterPalette } from './types';
import type { StatKey } from './stats';

export type AttackClass = 'melee' | 'ranged' | 'magic';

export interface CompanionDef {
  id: string;
  name: string;
  title: string;
  attack: AttackClass;
  /** Recruitment order and strength. Higher tiers cost far more and strike harder. */
  tier: number;
  passive: { stat: StatKey; perMilestone: number; label: string };
  /** Companion levels at which the passive grows. */
  milestones: number[];
  lore: string;
  /** Temporary procedural art, drawn with the monster rig. */
  art: { archetype: Archetype; palette: MonsterPalette; features: MonsterFeature[] };
}

export const COMPANION_MILESTONES = [10, 25, 50, 100, 250];

export const COMPANIONS: CompanionDef[] = [
  {
    id: 'kael-bladeborn',
    name: 'Kael the Bladeborn',
    title: 'Last of the Dawn Guard',
    attack: 'melee',
    tier: 0,
    passive: { stat: 'tapDamage', perMilestone: 0.03, label: 'Tap damage' },
    milestones: COMPANION_MILESTONES,
    lore: 'Raised on the oath of a kingdom that no longer exists, he still keeps the watch.',
    art: { archetype: 'knight', palette: { primary: '#3a5a8a', secondary: '#c9d4e8', dark: '#162238', accent: '#f2b632', eye: '#ffe9a8' }, features: ['cape'] },
  },
  {
    id: 'lyra-moonweaver',
    name: 'Lyra the Moonweaver',
    title: 'Keeper of Silver Threads',
    attack: 'magic',
    tier: 1,
    passive: { stat: 'critChance', perMilestone: 0.004, label: 'Critical chance' },
    milestones: COMPANION_MILESTONES,
    lore: 'She stitches the broken moon back together one night at a time.',
    art: { archetype: 'wraith', palette: { primary: '#5a6aa8', secondary: '#c8d8ff', dark: '#18203a', accent: '#9ff3ff', eye: '#ffffff' }, features: ['crown'] },
  },
  {
    id: 'thorne-iron-sentinel',
    name: 'Thorne the Iron Sentinel',
    title: 'Gate of the Last Bastion',
    attack: 'melee',
    tier: 2,
    passive: { stat: 'companionDamage', perMilestone: 0.03, label: 'Companion damage' },
    milestones: COMPANION_MILESTONES,
    lore: 'Forged from the gates of a fallen fortress, he has not yet learned to stop standing.',
    art: { archetype: 'golem', palette: { primary: '#5c6068', secondary: '#9aa4b4', dark: '#23262c', accent: '#ffb347', eye: '#ffd98a' }, features: ['shield'] },
  },
  {
    id: 'seraphina-flamecaller',
    name: 'Seraphina the Flamecaller',
    title: 'Voice of the Ashen Choir',
    attack: 'magic',
    tier: 3,
    passive: { stat: 'abilityPower', perMilestone: 0.03, label: 'Ability power' },
    milestones: COMPANION_MILESTONES,
    lore: 'Every spell she casts leaves an ember that refuses to die.',
    art: { archetype: 'elemental', palette: { primary: '#8a2e1a', secondary: '#ff9a3c', dark: '#2a0e06', accent: '#ffd27a', eye: '#fff3c8' }, features: ['flames'] },
  },
  {
    id: 'vex-shadow-archer',
    name: 'Vex the Shadow Archer',
    title: 'Whisper in the Canopy',
    attack: 'ranged',
    tier: 4,
    passive: { stat: 'critDamage', perMilestone: 0.05, label: 'Critical damage' },
    milestones: COMPANION_MILESTONES,
    lore: 'Nobody has seen Vex miss, and nobody has seen Vex twice in one place.',
    art: { archetype: 'knight', palette: { primary: '#1f3a2c', secondary: '#4f7a5a', dark: '#0b1a12', accent: '#8dffb0', eye: '#e4ffe9' }, features: ['cape'] },
  },
  {
    id: 'darius-soul-knight',
    name: 'Darius the Soul Knight',
    title: 'Bearer of the Unquiet Oath',
    attack: 'melee',
    tier: 5,
    passive: { stat: 'allDamage', perMilestone: 0.02, label: 'All damage' },
    milestones: COMPANION_MILESTONES,
    lore: 'His armour is hollow, and something inside it is still fighting.',
    art: { archetype: 'knight', palette: { primary: '#2c2a52', secondary: '#7a6ad0', dark: '#0e0c1e', accent: '#c7a8ff', eye: '#f0e4ff' }, features: ['horns'] },
  },
];

const BY_ID = new Map(COMPANIONS.map((c) => [c.id, c]));

export function getCompanionDef(id: string): CompanionDef | undefined {
  return BY_ID.get(id);
}

/** Monster-rig definition used to draw a companion. The id is namespaced so the art cache never collides with enemies. */
export function companionArtDef(def: CompanionDef): MonsterDef {
  return {
    id: `companion:${def.id}`,
    name: def.name,
    realmId: 'companion',
    isBoss: false,
    archetype: def.art.archetype,
    palette: def.art.palette,
    features: def.art.features,
    scale: 1,
    lore: def.lore,
  };
}
