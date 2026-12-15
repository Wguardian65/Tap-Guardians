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
  /** Fallback art, drawn with the monster rig, used when a painted atlas is missing. */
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
  {
    id: 'brannoc-stormhound',
    name: 'Brannoc Stormhound',
    title: 'Hound of the Thunder Pass',
    attack: 'melee',
    tier: 6,
    passive: { stat: 'attackSpeed', perMilestone: 0.02, label: 'Attack speed' },
    milestones: COMPANION_MILESTONES,
    lore: 'He runs ahead of storms and waits at the ridge until the thunder catches up.',
    art: { archetype: 'beast', palette: { primary: '#5a4a3a', secondary: '#d6c3a0', dark: '#241b12', accent: '#8fd8ff', eye: '#e8fbff' }, features: ['mane'] },
  },
  {
    id: 'sylvara-thornwarden',
    name: 'Sylvara Thornwarden',
    title: 'Heart of the Old Grove',
    attack: 'magic',
    tier: 7,
    passive: { stat: 'manaRegen', perMilestone: 0.03, label: 'Mana regeneration' },
    milestones: COMPANION_MILESTONES,
    lore: 'The grove remembers every hand that ever cut it, and she has not forgiven them.',
    art: { archetype: 'treant', palette: { primary: '#3d5b2a', secondary: '#8fbf5a', dark: '#152410', accent: '#c8ff7a', eye: '#f2ffd6' }, features: ['antlers'] },
  },
  {
    id: 'nerith-tidecaller',
    name: 'Nerith the Tidecaller',
    title: 'Voice beneath the Drowned Gate',
    attack: 'magic',
    tier: 8,
    passive: { stat: 'goldGain', perMilestone: 0.02, label: 'Gold gain' },
    milestones: COMPANION_MILESTONES,
    lore: 'Sunken coins sing to her, and she sings back until the tide gives them up.',
    art: { archetype: 'serpent', palette: { primary: '#1d4a5c', secondary: '#7fd0d8', dark: '#0a2129', accent: '#ffd66b', eye: '#fff6d0' }, features: ['fins'] },
  },
  {
    id: 'ysolde-glassmaiden',
    name: 'Ysolde the Glassmaiden',
    title: 'Mirror of the Crystal Expanse',
    attack: 'ranged',
    tier: 9,
    passive: { stat: 'critDamage', perMilestone: 0.03, label: 'Critical damage' },
    milestones: COMPANION_MILESTONES,
    lore: 'Every crystal she shatters sings a note, and every note finds a weak point.',
    art: { archetype: 'elemental', palette: { primary: '#3a6fa0', secondary: '#bfeaff', dark: '#10283d', accent: '#ffffff', eye: '#d8f7ff' }, features: ['crystals'] },
  },
  {
    id: 'orin-the-unbroken',
    name: 'Orin the Unbroken',
    title: 'Last Oath-Breaker',
    attack: 'melee',
    tier: 10,
    passive: { stat: 'companionDamage', perMilestone: 0.02, label: 'Companion damage' },
    milestones: COMPANION_MILESTONES,
    lore: 'He broke every oath but the last, and that one chains him to the field forever.',
    art: { archetype: 'golem', palette: { primary: '#4a4a52', secondary: '#8c8c9a', dark: '#1c1c22', accent: '#ff7a5a', eye: '#ffc2a8' }, features: ['chains'] },
  },
  {
    id: 'morrigan-void-regent',
    name: 'Morrigan, Regent of the Void',
    title: 'She Who Waits Beyond the Rift',
    attack: 'magic',
    tier: 11,
    passive: { stat: 'abilityPower', perMilestone: 0.03, label: 'Ability power' },
    milestones: COMPANION_MILESTONES,
    lore: 'Nothing that falls into the void stays lost. She keeps every fragment as a promise.',
    art: { archetype: 'wraith', palette: { primary: '#2a1a45', secondary: '#7a4fb8', dark: '#07040f', accent: '#ff7bff', eye: '#ffd6ff' }, features: ['void'] },
  },
  {
    id: 'aurelion-sunforged',
    name: 'Aurelion the Sunforged',
    title: 'Hammer of the Fallen Star',
    attack: 'melee',
    tier: 12,
    passive: { stat: 'abilityDuration', perMilestone: 0.03, label: 'Ability duration' },
    milestones: COMPANION_MILESTONES,
    lore: 'He caught a falling star on his anvil and has been beating it into a hammer ever since.',
    art: { archetype: 'knight', palette: { primary: '#a8741c', secondary: '#ffe08a', dark: '#3a2408', accent: '#ffcf4a', eye: '#fff6c8' }, features: ['cape'] },
  },
  {
    id: 'veyra-stormcaller',
    name: 'Veyra the Stormcaller',
    title: 'Rider of the Shattered Sky',
    attack: 'ranged',
    tier: 13,
    passive: { stat: 'maxMana', perMilestone: 0.04, label: 'Maximum mana' },
    milestones: COMPANION_MILESTONES,
    lore: 'Her arrows are borrowed from the lightning, and the storm has never asked for one back.',
    art: { archetype: 'knight', palette: { primary: '#24406e', secondary: '#9fd0ff', dark: '#0a1426', accent: '#7fe0ff', eye: '#e8fbff' }, features: ['cape'] },
  },
  {
    id: 'malachar-bonewarden',
    name: 'Malachar the Bonewarden',
    title: 'Keeper of the Ossuary Gate',
    attack: 'magic',
    tier: 14,
    passive: { stat: 'offlineHours', perMilestone: 0.5, label: 'Offline cap' },
    milestones: COMPANION_MILESTONES,
    lore: 'Every soul that passes his gate leaves him a bone, and he remembers each of their names.',
    art: { archetype: 'wraith', palette: { primary: '#2c3a2a', secondary: '#c8e8b0', dark: '#0c140c', accent: '#8dffb0', eye: '#e8ffe0' }, features: ['horns'] },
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

export function companionPortraitUrl(id: string): string {
  return `${import.meta.env.BASE_URL}assets/companions/${id}-card.jpg`;
}
