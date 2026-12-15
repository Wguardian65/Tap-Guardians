/**
 * Companion Evolutions. A companion that reaches a high enough level can evolve into a stronger form, for gold.
 * Evolutions are permanent: they survive Rebirth and Ascension, like a collection. Each form multiplies the
 * companion's damage, strengthens its milestone passive and adds a perk (a flat bonus to its passive stat).
 *
 * Form 1 is the companion as recruited; forms 2 and 3 are the two evolutions (Awakened and Transcendent).
 */

export type EvolutionTier = 1 | 2 | 3;

export interface EvolvedForm {
  name: string;
  title: string;
}

export interface EvolutionTierDef {
  tier: 2 | 3;
  label: string;
  /** Companion level needed to evolve into this tier. */
  level: number;
  /** Multiplies the companion's damage, compared with an unevolved companion. */
  damage: number;
  /** Multiplies the companion's milestone passive. */
  passive: number;
  /** Flat perk: this many milestones' worth of the companion's passive stat, on top of the milestones. */
  perkMilestones: number;
  /** Gold cost: this many times the cost of the companion's next level at the required level. */
  costLevels: number;
  /**
   * Evolution Essence it also costs. Gold alone stops mattering once the player is far past the level gate
   * (everything gold buys grows exponentially with stage), so Essence, which comes in at a steady rate from bosses,
   * chests and raids, sets the pace.
   */
  essence: number;
}

export const EVOLUTION_TIERS: EvolutionTierDef[] = [
  { tier: 2, label: 'Awakened', level: 500, damage: 2, passive: 1.5, perkMilestones: 3, costLevels: 30, essence: 20 },
  { tier: 3, label: 'Transcendent', level: 1500, damage: 5, passive: 2, perkMilestones: 8, costLevels: 60, essence: 60 },
];

/** The two evolved forms of every companion: [Awakened, Transcendent]. */
export const EVOLVED_FORMS: Record<string, [EvolvedForm, EvolvedForm]> = {
  'kael-bladeborn': [
    { name: 'Kael, Dawnblade', title: 'Sworn Sun of the Dawn Guard' },
    { name: 'Kael, the Undying Dawn', title: 'The Oath that Rose Again' },
  ],
  'lyra-moonweaver': [
    { name: 'Lyra, Silver Tide', title: 'Weaver of Whole Moons' },
    { name: 'Lyra, Moonborn Empress', title: 'She Who Mended the Sky' },
  ],
  'thorne-iron-sentinel': [
    { name: 'Thorne, Bastion Reborn', title: 'The Gate that Walks' },
    { name: 'Thorne, the Eternal Rampart', title: 'Wall of the Last Dawn' },
  ],
  'seraphina-flamecaller': [
    { name: 'Seraphina, Emberqueen', title: 'Crowned by the Ashen Choir' },
    { name: 'Seraphina, Phoenix Ascendant', title: 'The Flame that Sings Forever' },
  ],
  'vex-shadow-archer': [
    { name: 'Vex, Nightfletch', title: 'Arrow Between Heartbeats' },
    { name: 'Vex, the Unseen Star', title: 'The Shot No One Saw' },
  ],
  'darius-soul-knight': [
    { name: 'Darius, Oathbound Wraith', title: 'Keeper of a Thousand Vows' },
    { name: 'Darius, Soulsworn Paladin', title: 'The Oath Made Whole' },
  ],
  'brannoc-stormhound': [
    { name: 'Brannoc, Thunderfang', title: 'Alpha of the Storm Pass' },
    { name: 'Brannoc, Tempest Wolf', title: 'The Storm Given Teeth' },
  ],
  'sylvara-thornwarden': [
    { name: 'Sylvara, Bloomwarden', title: 'Voice of the Waking Grove' },
    { name: 'Sylvara, Worldroot', title: 'Heart of Every Forest' },
  ],
  'nerith-tidecaller': [
    { name: 'Nerith, Stormtide', title: 'Lord of the Drowned Gate' },
    { name: 'Nerith, Abyssal Sovereign', title: 'The Deep that Answers' },
  ],
  'ysolde-glassmaiden': [
    { name: 'Ysolde, Prism Maiden', title: 'Light Bent to Her Will' },
    { name: 'Ysolde, the Diamond Saint', title: 'Mirror of All Realms' },
  ],
  'orin-the-unbroken': [
    { name: 'Orin, Forgeheart', title: 'The Chain that Held' },
    { name: 'Orin, the Unending', title: 'Iron that Outlived Time' },
  ],
  'morrigan-void-regent': [
    { name: 'Morrigan, Voidcrowned', title: 'Queen Beyond the Rift' },
    { name: 'Morrigan, Empress of Nothing', title: 'The Silence After All Things' },
  ],
  'aurelion-sunforged': [
    { name: 'Aurelion, Starhammer', title: 'The Anvil Remembers' },
    { name: 'Aurelion, the Second Sun', title: 'Light that Will Not Set' },
  ],
  'veyra-stormcaller': [
    { name: 'Veyra, Thunderwing', title: 'The Storm Takes Her Side' },
    { name: 'Veyra, Queen of Tempests', title: 'Every Sky Is Hers' },
  ],
  'malachar-bonewarden': [
    { name: 'Malachar, Ossuary Lord', title: 'Warden of Ten Thousand Names' },
    { name: 'Malachar, the Last Gate', title: 'Where Every Road Ends' },
  ],
};

export function evolutionTierDef(tier: number): EvolutionTierDef | undefined {
  return EVOLUTION_TIERS.find((t) => t.tier === tier);
}

/** The next evolution for a companion at `current` form, or undefined when it is fully evolved. */
export function nextEvolution(current: number): EvolutionTierDef | undefined {
  return evolutionTierDef(Math.max(1, current) + 1);
}

/** Damage multiplier for a companion at this form. */
export function evolutionDamage(tier: number): number {
  return evolutionTierDef(tier)?.damage ?? 1;
}

export function evolutionPassive(tier: number): number {
  return evolutionTierDef(tier)?.passive ?? 1;
}

export function evolutionPerkMilestones(tier: number): number {
  return evolutionTierDef(tier)?.perkMilestones ?? 0;
}

/** The companion's name and title at a form (form 1 is the recruited companion and returns null). */
export function evolvedForm(id: string, tier: number): EvolvedForm | null {
  if (tier < 2) return null;
  return EVOLVED_FORMS[id]?.[tier - 2] ?? null;
}
