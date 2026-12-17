import type { ArenaRole, ArenaTargeting } from './arena';

/**
 * Every Guardian's own Arena kit, as data. The battle engine (`ArenaBattle`) runs these steps, and the kit sheet's
 * text is written from the same data (`describeGuardianPassive`, `describeGuardianUlt`), so the words always match
 * the numbers. `power` scales an ultimate's damage, burns, heals and shields; it is set by the balance sweep
 * (`scripts/balance/guardianKits.ts`) so every Guardian wins about half its fights.
 */

/** Who a step reaches. `target` is the caster's usual target, picked once per ultimate. */
export type GuardianWho = 'target' | 'all' | 'front' | 'lowest' | 'carry' | 'random';
export type GuardianAllyWho = 'self' | 'allies' | 'weakestAlly';

export type GuardianUltStep =
  /** A hit of `mult` × attack. `times` repeats it, picking again each time. Riders land on whoever is hit. */
  | {
      do: 'hit';
      who: GuardianWho;
      mult: number;
      times?: number;
      crit?: true;
      /** Heals the caster for this share of the damage. */
      lifesteal?: number;
      stun?: number;
      /** Chance of the stun landing (1 when left out). */
      stunChance?: number;
      /** Burn for this × attack over 3 seconds. */
      burn?: number;
      /** The enemy's attack becomes this share for 5 seconds. */
      weaken?: number;
      /** Extra damage against enemies below 35% health. */
      execute?: number;
    }
  | { do: 'shield'; who: GuardianAllyWho; pct: number; sec: number }
  | { do: 'heal'; who: GuardianAllyWho; pct: number }
  | { do: 'buff'; who: 'self' | 'allies'; atk?: number; taken?: number; sec: number }
  | { do: 'taunt'; sec: number }
  /** Takes energy from the enemy with the most (`loudest`) or from all of them; can silence too. */
  | { do: 'drain'; who: 'loudest' | 'all'; energy: number; silence?: number }
  | { do: 'energy'; amount: number }
  /** Brings back the first ally to fall at this share of health; with nobody down, shields everyone for 20%. */
  | { do: 'revive'; pct: number };

export interface GuardianStats {
  /** Multipliers. */
  hp?: number;
  atk?: number;
  /** Below 1 attacks faster. */
  speed?: number;
  /** Added. */
  crit?: number;
  critDamage?: number;
  def?: number;
  /** Share of enemy armour ignored. */
  pierce?: number;
  /** Starting energy. */
  energy?: number;
}

export type GuardianEffect =
  /** Every `n`th basic attack: a bounce to another enemy, a stun, a burn, energy for an ally or a weakening blow. */
  | { kind: 'everyN'; n: number; bounce?: number; stun?: number; burn?: number; allyEnergy?: number; weaken?: number }
  | { kind: 'lifesteal'; share: number }
  /** Heals itself `pct` of its health every `interval` seconds (only below `below` health when set). */
  | { kind: 'regen'; pct: number; interval: number; below?: number }
  /** Heals the most hurt ally `pct` every `interval` seconds. */
  | { kind: 'allyRegen'; pct: number; interval: number }
  /** Survives the first killing blow at 1 health with a shield of `shield` × health. */
  | { kind: 'undying'; shield: number }
  | { kind: 'firstStrike'; mult: number }
  /** When any enemy falls: energy, and a heal of `heal` × health. */
  | { kind: 'onKill'; energy: number; heal?: number }
  | { kind: 'auraCrit'; crit: number }
  /** Allies (itself included) take this share of damage. */
  | { kind: 'auraTaken'; mul: number }
  | { kind: 'execute'; below: number; mult: number }
  /** Sends back this share of basic-attack damage it takes. */
  | { kind: 'thorns'; share: number }
  /** +`per` attack for every 10% of health missing. */
  | { kind: 'rage'; per: number };

export interface GuardianKitDef {
  role: ArenaRole;
  targeting: ArenaTargeting;
  passive: { name: string; stats?: GuardianStats; effect?: GuardianEffect };
  ult: { name: string; steps: GuardianUltStep[] };
  /** Balance scale for the ultimate (from the sweep). */
  power: number;
}

type Def = Omit<GuardianKitDef, 'power'> & { power?: number };
const k = (d: Def): GuardianKitDef => ({ power: 1, ...d });

export const GUARDIAN_KIT_DEFS: Record<string, GuardianKitDef> = {
  // ---------------------------------------------------------------- starters and campaign
  'ironheart-vanguard': k({
    role: 'tank',
    targeting: 'front',
    passive: { name: 'Shield of the First Gate', stats: { hp: 1.1 }, effect: { kind: 'auraTaken', mul: 0.9 } },
    ult: { name: 'Hold the Line', steps: [{ do: 'taunt', sec: 4 }, { do: 'shield', who: 'allies', pct: 0.18, sec: 6 }, { do: 'hit', who: 'target', mult: 1.6 }] },
    power: 0.6,
  }),
  stormcaller: k({
    role: 'mage',
    targeting: 'random',
    passive: { name: 'Static Charge', effect: { kind: 'everyN', n: 3, bounce: 0.8 } },
    ult: { name: 'Chain Lightning', steps: [{ do: 'hit', who: 'random', mult: 1.2, times: 5, stunChance: 0.3, stun: 0.6 }] },
    power: 2.27,
  }),
  'grave-reaper': k({
    role: 'bruiser',
    targeting: 'lowest',
    passive: { name: 'Harvester', effect: { kind: 'onKill', energy: 35, heal: 0.15 } },
    ult: { name: 'Reaping Sweep', steps: [{ do: 'hit', who: 'all', mult: 1.5, lifesteal: 0.4, execute: 1.0 }] },
    power: 1.01,
  }),
  'dawnforged-knight': k({
    role: 'bruiser',
    targeting: 'front',
    passive: { name: 'River-Quenched', stats: { hp: 1.1 }, effect: { kind: 'regen', pct: 0.03, interval: 1, below: 0.5 } },
    ult: { name: 'Dawnbreak', steps: [{ do: 'hit', who: 'front', mult: 2.0 }, { do: 'buff', who: 'allies', atk: 1.15, sec: 5 }] },
    power: 1.21,
  }),
  'moonwoven-warden': k({
    role: 'assassin',
    targeting: 'lowest',
    passive: { name: 'Drinks the Light', stats: { crit: 0.12 } },
    ult: { name: 'Moonlit Cut', steps: [{ do: 'hit', who: 'lowest', mult: 1.3, times: 3 }, { do: 'shield', who: 'self', pct: 0.2, sec: 5 }] },
    power: 0.83,
  }),
  emberlord: k({
    role: 'bruiser',
    targeting: 'front',
    passive: { name: 'Warm Brand', effect: { kind: 'everyN', n: 1, burn: 0.35 } },
    ult: { name: 'Firestorm', steps: [{ do: 'hit', who: 'all', mult: 1.4, burn: 1.4 }] },
    power: 1.2,
  }),
  'watch-captain': k({
    role: 'tank',
    targeting: 'front',
    passive: { name: 'Night Watch', stats: { hp: 1.15, def: 0.05 } },
    ult: { name: 'Rally the Watch', steps: [{ do: 'taunt', sec: 3 }, { do: 'heal', who: 'allies', pct: 0.12 }, { do: 'buff', who: 'allies', taken: 0.9, sec: 4 }] },
    power: 0.66,
  }),
  'ancient-champion': k({
    role: 'bruiser',
    targeting: 'front',
    passive: { name: 'Reborn', effect: { kind: 'undying', shield: 0.25 } },
    ult: { name: 'Old Fury', steps: [{ do: 'hit', who: 'target', mult: 3.4 }, { do: 'buff', who: 'self', atk: 1.3, sec: 6 }] },
    power: 1.18,
  }),
  'duskwind-ranger': k({
    role: 'striker',
    targeting: 'carry',
    passive: { name: 'Emerald Wind', stats: { speed: 0.82 } },
    ult: { name: 'Gale Volley', steps: [{ do: 'hit', who: 'random', mult: 1.1, times: 7 }] },
    power: 1.18,
  }),
  'ironfist-monk': k({
    role: 'bruiser',
    targeting: 'front',
    passive: { name: 'Flowing Fists', stats: { speed: 0.75, atk: 0.85 } },
    ult: { name: 'Hundred Fists', steps: [{ do: 'hit', who: 'target', mult: 0.55, times: 8 }, { do: 'hit', who: 'target', mult: 1, stun: 1 }] },
    power: 1.38,
  }),
  'ashfang-rogue': k({
    role: 'assassin',
    targeting: 'lowest',
    passive: { name: 'Ember Daggers', effect: { kind: 'execute', below: 0.35, mult: 1.4 } },
    ult: { name: 'Smoke and Embers', steps: [{ do: 'hit', who: 'lowest', mult: 1.2, times: 3, burn: 0.6 }] },
    power: 0.86,
  }),
  'tidecaller-lancer': k({
    role: 'striker',
    targeting: 'carry',
    passive: { name: 'Weight of the Tide', stats: { pierce: 0.5 } },
    ult: { name: 'Riptide', steps: [{ do: 'hit', who: 'carry', mult: 3.2, weaken: 0.7 }, { do: 'drain', who: 'loudest', energy: 30 }] },
    power: 1,
  }),
  'frostvein-sentinel': k({
    role: 'tank',
    targeting: 'front',
    passive: { name: 'Never Thaws', effect: { kind: 'everyN', n: 4, stun: 0.6 } },
    ult: { name: 'Glacier', steps: [{ do: 'hit', who: 'front', mult: 1.4, stun: 1.5 }, { do: 'shield', who: 'self', pct: 0.25, sec: 6 }] },
    power: 1.13,
  }),
  'thunderwake-breaker': k({
    role: 'bruiser',
    targeting: 'front',
    passive: { name: 'Thunderclap', effect: { kind: 'everyN', n: 5, bounce: 1.0, stun: 0.5 } },
    ult: { name: 'Earthshatter', steps: [{ do: 'hit', who: 'front', mult: 2.0, stun: 1 }] },
    power: 1.76,
  }),
  'bonechoir-cantor': k({
    role: 'support',
    targeting: 'lowest',
    passive: { name: 'Dirge', effect: { kind: 'allyRegen', pct: 0.04, interval: 3 } },
    ult: { name: 'Ossuary Hymn', steps: [{ do: 'heal', who: 'allies', pct: 0.14 }, { do: 'drain', who: 'all', energy: 15 }] },
    power: 1.99,
  }),
  'skyreach-huntress': k({
    role: 'striker',
    targeting: 'random',
    passive: { name: 'Falcon’s Eye', stats: { crit: 0.08, speed: 0.9 } },
    ult: { name: 'Stoop', steps: [{ do: 'hit', who: 'carry', mult: 2.4, crit: true }, { do: 'hit', who: 'random', mult: 0.9, times: 3 }] },
    power: 1.35,
  }),
  'dragonspine-lancer': k({
    role: 'striker',
    targeting: 'carry',
    passive: { name: 'Drake Blood', stats: { hp: 1.1 }, effect: { kind: 'everyN', n: 3, burn: 0.8 } },
    ult: { name: 'Dragonbreath', steps: [{ do: 'hit', who: 'front', mult: 1.6, burn: 1.6 }] },
    power: 1.43,
  }),
  'obsidian-oracle': k({
    role: 'support',
    targeting: 'random',
    passive: { name: 'Foreseen', stats: { energy: 35 }, effect: { kind: 'auraCrit', crit: 0.08 } },
    ult: { name: 'Thousand Stages Ahead', steps: [{ do: 'energy', amount: 30 }, { do: 'shield', who: 'allies', pct: 0.15, sec: 6 }] },
    power: 2.22,
  }),
  'eclipse-paladin': k({
    role: 'tank',
    targeting: 'front',
    passive: { name: 'Dark Sun', stats: { hp: 1.1 }, effect: { kind: 'thorns', share: 0.3 } },
    ult: { name: 'Eclipse', steps: [{ do: 'taunt', sec: 3 }, { do: 'hit', who: 'all', mult: 1.2, weaken: 0.8 }] },
    power: 1.13,
  }),
  'kingslayer-huntress': k({
    role: 'striker',
    targeting: 'carry',
    passive: { name: 'A Thousand Crowns', effect: { kind: 'execute', below: 0.35, mult: 1.5 } },
    ult: { name: 'Kingslayer', steps: [{ do: 'hit', who: 'carry', mult: 3.0, execute: 1.5 }] },
    power: 1.33,
  }),

  // ---------------------------------------------------------------- Arena gladiators
  'crimson-gladiator': k({
    role: 'tank',
    targeting: 'front',
    passive: { name: 'Round Shield', stats: { def: 0.08 }, effect: { kind: 'thorns', share: 0.25 } },
    ult: { name: 'Crowd Favourite', steps: [{ do: 'taunt', sec: 3 }, { do: 'hit', who: 'target', mult: 2.4, stun: 1 }, { do: 'buff', who: 'self', taken: 0.7, sec: 5 }] },
    power: 1.05,
  }),
  'sandstorm-sharpshooter': k({
    role: 'striker',
    targeting: 'carry',
    passive: { name: 'Never Misses Twice', stats: { crit: 0.1, critDamage: 0.3 } },
    ult: { name: 'Sand Veil', steps: [{ do: 'hit', who: 'carry', mult: 2.6, crit: true }, { do: 'buff', who: 'allies', taken: 0.85, sec: 4 }] },
    power: 0.56,
  }),
  'bladedancer-gladiatrix': k({
    role: 'assassin',
    targeting: 'lowest',
    passive: { name: 'Blade Dance', stats: { speed: 0.8 }, effect: { kind: 'lifesteal', share: 0.15 } },
    ult: { name: 'Whirling Silk', steps: [{ do: 'hit', who: 'all', mult: 0.8, times: 2, lifesteal: 0.3 }] },
    power: 1.11,
  }),
  'colossus-battlemage': k({
    role: 'mage',
    targeting: 'random',
    passive: { name: 'Crowd’s Roar', effect: { kind: 'onKill', energy: 40 } },
    ult: { name: 'Thunder Roar', steps: [{ do: 'hit', who: 'all', mult: 2.0, stunChance: 0.4, stun: 0.8 }] },
    power: 1.65,
  }),
  'undying-champion': k({
    role: 'bruiser',
    targeting: 'front',
    passive: { name: 'Never Yielded', effect: { kind: 'undying', shield: 0.35 } },
    ult: { name: 'Champion’s Cleave', steps: [{ do: 'hit', who: 'front', mult: 2.2, lifesteal: 0.3 }, { do: 'buff', who: 'self', atk: 1.25, sec: 6 }] },
    power: 1.01,
  }),

  // ---------------------------------------------------------------- Towers
  'spirewatch-archer': k({
    role: 'striker',
    targeting: 'random',
    passive: { name: 'Battlements', stats: { def: 0.08, speed: 0.9 } },
    ult: { name: 'Arrow Storm', steps: [{ do: 'hit', who: 'random', mult: 1.0, times: 8 }] },
    power: 1.61,
  }),
  'ironspire-halberdier': k({
    role: 'tank',
    targeting: 'front',
    passive: { name: 'Holds the Stair', stats: { hp: 1.25 }, effect: { kind: 'thorns', share: 0.25 } },
    ult: { name: 'Halberd Sweep', steps: [{ do: 'taunt', sec: 4 }, { do: 'hit', who: 'front', mult: 1.5, stun: 0.8 }] },
    power: 2.19,
  }),
  'clockwork-arbalist': k({
    role: 'striker',
    targeting: 'carry',
    passive: { name: 'Wound Tight', stats: { pierce: 0.4 }, effect: { kind: 'everyN', n: 4, bounce: 1.2 } },
    ult: { name: 'Overwound', steps: [{ do: 'hit', who: 'carry', mult: 1.0, times: 4 }] },
    power: 1.06,
  }),
  'stormspire-archon': k({
    role: 'mage',
    targeting: 'random',
    passive: { name: 'Rune Crown', stats: { energy: 30 } },
    ult: { name: 'Spire Storm', steps: [{ do: 'hit', who: 'all', mult: 1.6 }, { do: 'drain', who: 'loudest', energy: 50, silence: 2 }] },
    power: 1.39,
  }),

  // ---------------------------------------------------------------- Rift Runs
  'riftwalker-seer': k({
    role: 'mage',
    targeting: 'random',
    passive: { name: 'Every Door', effect: { kind: 'everyN', n: 2, allyEnergy: 8 } },
    ult: { name: 'Open the Rift', steps: [{ do: 'hit', who: 'random', mult: 1.2, times: 4 }, { do: 'energy', amount: 30 }] },
    power: 2.4,
  }),
  'shardlance-reaver': k({
    role: 'striker',
    targeting: 'carry',
    passive: { name: 'Rift Glass', stats: { critDamage: 0.4 } },
    ult: { name: 'Shatter Lance', steps: [{ do: 'hit', who: 'target', mult: 3.0 }, { do: 'hit', who: 'all', mult: 0.8 }] },
    power: 1.31,
  }),
  'paradox-duelist': k({
    role: 'assassin',
    targeting: 'lowest',
    passive: { name: 'A Step Ahead', effect: { kind: 'firstStrike', mult: 3 } },
    ult: { name: 'Afterimages', steps: [{ do: 'hit', who: 'random', mult: 1.0, times: 5 }, { do: 'buff', who: 'self', taken: 0.6, sec: 3 }] },
    power: 1.25,
  }),
  'voidstep-stalker': k({
    role: 'assassin',
    targeting: 'carry',
    passive: { name: 'Hunts Between', stats: { crit: 0.1 } },
    ult: { name: 'Tear Shot', steps: [{ do: 'hit', who: 'carry', mult: 2.8 }, { do: 'drain', who: 'loudest', energy: 60, silence: 1 }] },
    power: 0.6,
  }),
  'fracture-witch': k({
    role: 'mage',
    targeting: 'random',
    passive: { name: 'Glass Robes', effect: { kind: 'everyN', n: 3, weaken: 0.8 } },
    ult: { name: 'Fracture', steps: [{ do: 'hit', who: 'all', mult: 1.7, weaken: 0.75 }] },
    power: 1.74,
  }),

  // ---------------------------------------------------------------- Corruption and Bestiary
  'starweaver-sage': k({
    role: 'mage',
    targeting: 'random',
    passive: { name: 'Star Map', stats: { crit: 0.08 } },
    ult: { name: 'Falling Stars', steps: [{ do: 'hit', who: 'random', mult: 1.6, times: 4, stunChance: 0.25, stun: 0.8 }] },
    power: 2.03,
  }),
  'blightbane-templar': k({
    role: 'tank',
    targeting: 'front',
    passive: { name: 'Purge', stats: { hp: 1.1 }, effect: { kind: 'regen', pct: 0.02, interval: 1 } },
    ult: { name: 'Holy Spear', steps: [{ do: 'hit', who: 'target', mult: 2.0 }, { do: 'heal', who: 'allies', pct: 0.1 }, { do: 'drain', who: 'all', energy: 10 }] },
    power: 0.51,
  }),
  'emberwing-archer': k({
    role: 'striker',
    targeting: 'random',
    passive: { name: 'Phoenix Fire', effect: { kind: 'everyN', n: 2, burn: 0.7 } },
    ult: { name: 'Feather Blaze', steps: [{ do: 'hit', who: 'random', mult: 0.9, times: 6, burn: 0.4 }] },
    power: 1.89,
  }),
  'fangwild-tracker': k({
    role: 'assassin',
    targeting: 'lowest',
    passive: { name: 'Blood Scent', effect: { kind: 'rage', per: 0.06 } },
    ult: { name: 'Pack Hunt', steps: [{ do: 'hit', who: 'lowest', mult: 1.1, times: 4, lifesteal: 0.3 }] },
    power: 0.64,
  }),

  // ---------------------------------------------------------------- Relic Vault
  'nightbloom-duelist': k({
    role: 'assassin',
    targeting: 'lowest',
    passive: { name: 'Riposte', stats: { crit: 0.1 }, effect: { kind: 'thorns', share: 0.3 } },
    ult: { name: 'Petal Flurry', steps: [{ do: 'hit', who: 'lowest', mult: 1.2, times: 4 }] },
    power: 0.72,
  }),
  'hollow-sun-king': k({
    role: 'bruiser',
    targeting: 'front',
    passive: { name: 'Sun That Will Not Rise', effect: { kind: 'rage', per: 0.03 } },
    ult: { name: 'Black Noon', steps: [{ do: 'hit', who: 'all', mult: 1.6, weaken: 0.8 }, { do: 'buff', who: 'self', taken: 0.75, sec: 5 }] },
    power: 0.43,
  }),
  'aurora-priestess': k({
    role: 'support',
    targeting: 'random',
    passive: { name: 'Dawn Well', effect: { kind: 'allyRegen', pct: 0.05, interval: 3 } },
    ult: { name: 'Aurora', steps: [{ do: 'heal', who: 'allies', pct: 0.18 }, { do: 'shield', who: 'allies', pct: 0.1, sec: 5 }] },
    power: 1.81,
  }),
  'meteorwake-titan': k({
    role: 'bruiser',
    targeting: 'front',
    passive: { name: 'Star-Scarred', stats: { hp: 1.1, speed: 1.15, atk: 1.15 } },
    ult: { name: 'Meteor Fall', steps: [{ do: 'hit', who: 'all', mult: 2.0, stun: 0.8 }] },
    power: 0.66,
  }),
  'bloodmoon-berserker': k({
    role: 'bruiser',
    targeting: 'front',
    passive: { name: 'Bloodrush', effect: { kind: 'rage', per: 0.07 } },
    ult: { name: 'Red Shockwave', steps: [{ do: 'hit', who: 'front', mult: 2.2, lifesteal: 0.5 }] },
    power: 1.16,
  }),
  voidbound: k({
    role: 'bruiser',
    targeting: 'carry',
    passive: { name: 'Hoarder', effect: { kind: 'onKill', energy: 50 } },
    ult: { name: 'Tear the Air', steps: [{ do: 'hit', who: 'carry', mult: 3.0 }, { do: 'drain', who: 'loudest', energy: 40, silence: 1 }] },
    power: 0.54,
  }),
  'solar-seraph': k({
    role: 'striker',
    targeting: 'carry',
    passive: { name: 'Radiance', effect: { kind: 'auraCrit', crit: 0.1 } },
    ult: { name: 'Sunburst', steps: [{ do: 'hit', who: 'carry', mult: 2.6, burn: 1.0 }, { do: 'buff', who: 'allies', atk: 1.15, sec: 5 }] },
    power: 0.73,
  }),
  'astral-empress': k({
    role: 'mage',
    targeting: 'random',
    passive: { name: 'Captive Sun', stats: { energy: 40, hp: 1.1 } },
    ult: { name: 'Constellation', steps: [{ do: 'hit', who: 'all', mult: 1.9, burn: 0.8 }, { do: 'shield', who: 'self', pct: 0.2, sec: 5 }] },
    power: 1.06,
  }),
  'phoenix-sovereign': k({
    role: 'bruiser',
    targeting: 'front',
    passive: { name: 'Rebirth Flame', effect: { kind: 'undying', shield: 0.3 } },
    ult: { name: 'Phoenix Dive', steps: [{ do: 'hit', who: 'front', mult: 1.8, burn: 1.2 }, { do: 'heal', who: 'self', pct: 0.2 }] },
    power: 0.78,
  }),
  'celestial-valkyrie': k({
    role: 'support',
    targeting: 'carry',
    passive: { name: 'Chooser of the Worthy', effect: { kind: 'auraTaken', mul: 0.9 } },
    ult: { name: 'Valhalla', steps: [{ do: 'revive', pct: 0.4 }, { do: 'hit', who: 'carry', mult: 1.8 }] },
    power: 1.14,
  }),
  'sakura-blademistress': k({
    role: 'assassin',
    targeting: 'lowest',
    passive: { name: 'Petals Before the Storm', stats: { crit: 0.12, speed: 0.9 } },
    ult: { name: 'Blossom Storm', steps: [{ do: 'hit', who: 'all', mult: 1.0, times: 2, crit: true }] },
    power: 0.83,
  }),
  'dawnfire-archangel': k({
    role: 'striker',
    targeting: 'carry',
    passive: { name: 'First Light', stats: { energy: 30 }, effect: { kind: 'lifesteal', share: 0.15 } },
    ult: { name: 'Dawnfire Lance', steps: [{ do: 'hit', who: 'carry', mult: 2.8, burn: 1.0 }, { do: 'heal', who: 'allies', pct: 0.08 }] },
    power: 0.75,
  }),
  // Vault wave 2
  'eclipse-seraph': k({ role: 'mage', targeting: 'random', passive: { name: 'Split Halo', stats: { atk: 1.08, energy: 30 } }, ult: { name: 'Total Eclipse', steps: [{ do: 'hit', who: 'all', mult: 1.8, burn: 0.8 }, { do: 'heal', who: 'allies', pct: 0.12 }] } }),
  'worldserpent-sovereign': k({ role: 'bruiser', targeting: 'front', passive: { name: 'Serpent Coil', stats: { hp: 1.12 }, effect: { kind: 'thorns', share: 0.15 } }, ult: { name: 'World Bite', steps: [{ do: 'hit', who: 'front', mult: 2.0, weaken: 0.25 }, { do: 'shield', who: 'self', pct: 0.25, sec: 5 }] } }),
  'chronarch': k({ role: 'support', targeting: 'random', passive: { name: 'Borrowed Seconds', stats: { speed: 1.12, energy: 25 } }, ult: { name: 'Hourbreak', steps: [{ do: 'drain', who: 'all', energy: 30, silence: 2 }, { do: 'energy', amount: 40 }, { do: 'hit', who: 'all', mult: 1.2 }] } }),
  'abyssal-queen': k({ role: 'mage', targeting: 'lowest', passive: { name: 'Tidal Grace', effect: { kind: 'allyRegen', pct: 0.02, interval: 3 } }, ult: { name: 'Abyssal Wave', steps: [{ do: 'hit', who: 'all', mult: 1.6, stunChance: 0.35, stun: 1.2 }, { do: 'shield', who: 'allies', pct: 0.12, sec: 5 }] } }),
  'phoenix-empress': k({ role: 'assassin', targeting: 'carry', passive: { name: 'Ashen Wings', effect: { kind: 'undying', shield: 0.25 } }, ult: { name: 'Phoenix Rush', steps: [{ do: 'hit', who: 'carry', mult: 1.5, times: 2, burn: 1.0 }] } }),
  'thunderjarl': k({ role: 'bruiser', targeting: 'front', passive: { name: 'Storm Runes', effect: { kind: 'everyN', n: 4, bounce: 2 } }, ult: { name: 'Thunderfall', steps: [{ do: 'hit', who: 'front', mult: 2.1, stunChance: 0.5, stun: 1.5 }] } }),
  'prismatic-archon': k({ role: 'striker', targeting: 'random', passive: { name: 'Refraction', stats: { crit: 0.08, critDamage: 1.15 } }, ult: { name: 'Prism Volley', steps: [{ do: 'hit', who: 'random', mult: 0.9, times: 4, crit: true }] } }),
  'voidwyrm-knight': k({ role: 'assassin', targeting: 'lowest', passive: { name: 'Void Hunger', effect: { kind: 'execute', below: 0.25, mult: 1.6 } }, ult: { name: 'Wyrm Tear', steps: [{ do: 'hit', who: 'lowest', mult: 2.2, execute: 0.2, lifesteal: 0.3 }] } }),
  'kitsune-sage': k({ role: 'support', targeting: 'random', passive: { name: 'Nine Tails', stats: { speed: 1.08 }, effect: { kind: 'auraCrit', crit: 0.06 } }, ult: { name: 'Fox-Fire Dance', steps: [{ do: 'buff', who: 'allies', atk: 1.25, sec: 6 }, { do: 'hit', who: 'random', mult: 0.8, times: 3, burn: 0.5 }] } }),
  'frostcrown-lich': k({ role: 'tank', targeting: 'front', passive: { name: 'Frozen Heart', stats: { hp: 1.15, def: 1.1 }, effect: { kind: 'regen', pct: 0.03, interval: 3, below: 0.5 } }, ult: { name: 'Glacier Crown', steps: [{ do: 'taunt', sec: 3 }, { do: 'hit', who: 'all', mult: 1.2, stunChance: 0.4, stun: 1.2 }, { do: 'shield', who: 'self', pct: 0.3, sec: 5 }] } }),
  'azure-dragon-monk': k({ role: 'striker', targeting: 'front', passive: { name: 'Dragon Breath', effect: { kind: 'everyN', n: 3, burn: 0.6 } }, ult: { name: 'Azure Dragon', steps: [{ do: 'hit', who: 'front', mult: 1.1, times: 3 }] } }),
  'solar-lion-paladin': k({ role: 'tank', targeting: 'front', passive: { name: 'Lion Heart', stats: { hp: 1.12 }, effect: { kind: 'auraTaken', mul: 0.92 } }, ult: { name: 'Sunburst Hammer', steps: [{ do: 'hit', who: 'front', mult: 1.6, stun: 1.0 }, { do: 'heal', who: 'allies', pct: 0.1 }] } }),
  'moonveil-huntress': k({ role: 'striker', targeting: 'carry', passive: { name: 'Owl Sight', stats: { crit: 0.1 } }, ult: { name: 'Moonfall Arrow', steps: [{ do: 'hit', who: 'carry', mult: 2.2, crit: true }] } }),
  'thornqueen': k({ role: 'assassin', targeting: 'lowest', passive: { name: 'Briar Skin', effect: { kind: 'thorns', share: 0.2 } }, ult: { name: 'Rose Storm', steps: [{ do: 'hit', who: 'all', mult: 0.9, times: 2, weaken: 0.15 }] } }),
  'sandstorm-pharaoh': k({ role: 'bruiser', targeting: 'random', passive: { name: 'Desert King', stats: { atk: 1.08, hp: 1.06 } }, ult: { name: 'Sandstorm', steps: [{ do: 'hit', who: 'all', mult: 1.3 }, { do: 'drain', who: 'loudest', energy: 40 }] } }),
  'comet-lancer': k({ role: 'striker', targeting: 'front', passive: { name: 'Comet Charge', effect: { kind: 'firstStrike', mult: 2.0 } }, ult: { name: 'Starfall Lance', steps: [{ do: 'hit', who: 'front', mult: 2.4 }] } }),
  'inferno-warden': k({ role: 'tank', targeting: 'front', passive: { name: 'Molten Core', stats: { hp: 1.2, def: 1.08 } }, ult: { name: 'Eruption', steps: [{ do: 'taunt', sec: 3 }, { do: 'hit', who: 'all', mult: 1.1, burn: 1.0 }] } }),
  'coral-duelist': k({ role: 'assassin', targeting: 'carry', passive: { name: 'Riptide', stats: { speed: 1.1 } }, ult: { name: 'Coral Flurry', steps: [{ do: 'hit', who: 'carry', mult: 0.8, times: 3 }] } }),
  'aurora-wolf-ranger': k({ role: 'striker', targeting: 'lowest', passive: { name: 'Pack Instinct', effect: { kind: 'onKill', energy: 30 } }, ult: { name: 'Aurora Arrow', steps: [{ do: 'hit', who: 'lowest', mult: 1.9, execute: 0.15 }] } }),
  'emberforge-smith': k({ role: 'bruiser', targeting: 'front', passive: { name: 'Anvil Strength', stats: { atk: 1.06, def: 1.08 } }, ult: { name: 'Forge Strike', steps: [{ do: 'hit', who: 'front', mult: 1.8, burn: 0.6 }, { do: 'buff', who: 'allies', atk: 1.15, sec: 5 }] } }),
  'glacier-spearmaiden': k({ role: 'tank', targeting: 'front', passive: { name: 'Glacier Guard', stats: { hp: 1.1, def: 1.1 } }, ult: { name: 'Frost Burst', steps: [{ do: 'hit', who: 'front', mult: 1.4, stunChance: 0.5, stun: 1.2 }, { do: 'shield', who: 'self', pct: 0.2, sec: 5 }] } }),
  'lantern-wanderer': k({ role: 'support', targeting: 'random', passive: { name: 'Guiding Lights', effect: { kind: 'allyRegen', pct: 0.015, interval: 3 } }, ult: { name: 'Lantern Swirl', steps: [{ do: 'heal', who: 'allies', pct: 0.15 }, { do: 'hit', who: 'random', mult: 0.7, times: 3 }] } }),
  'sky-pirate-captain': k({ role: 'assassin', targeting: 'carry', passive: { name: 'Plunder', effect: { kind: 'onKill', energy: 25, heal: 0.1 } }, ult: { name: 'Broadside Slash', steps: [{ do: 'hit', who: 'carry', mult: 1.7 }, { do: 'drain', who: 'loudest', energy: 30 }] } }),
  'blossom-archer': k({ role: 'striker', targeting: 'random', passive: { name: 'Petal Wind', stats: { speed: 1.08, crit: 0.05 } }, ult: { name: 'Blossom Rain', steps: [{ do: 'hit', who: 'all', mult: 0.9, times: 2 }] } }),
  'runestone-sentinel': k({ role: 'tank', targeting: 'front', passive: { name: 'Rune Ward', stats: { def: 1.15 }, effect: { kind: 'auraTaken', mul: 0.94 } }, ult: { name: 'Rune Shockwave', steps: [{ do: 'taunt', sec: 3 }, { do: 'shield', who: 'allies', pct: 0.15, sec: 6 }, { do: 'hit', who: 'front', mult: 1.3 }] } }),
};

// ------------------------------------------------------------------ Text

const pct = (x: number): string => `${Math.round(x * 100)}%`;
const secs = (x: number): string => `${Number.isInteger(x) ? x : x.toFixed(1)} second${x === 1 ? '' : 's'}`;

const WHO: Record<GuardianWho, [string, string]> = {
  // [singular phrase, plural phrase]
  target: ['its target', 'its target'],
  all: ['every enemy', 'every enemy'],
  front: ['every front-line enemy', 'every front-line enemy'],
  lowest: ['the weakest enemy', 'the weakest enemy'],
  carry: ['the hardest-hitting enemy', 'the hardest-hitting enemy'],
  random: ['a random enemy', 'random enemies'],
};
const ALLY: Record<GuardianAllyWho, string> = { self: 'itself', allies: 'every ally', weakestAlly: 'the most hurt ally' };

function stepText(s: GuardianUltStep, power: number): string {
  switch (s.do) {
    case 'hit': {
      const times = s.times ?? 1;
      const who = s.who === 'random' && times > 1 ? `${times} ${WHO.random[1]}` : WHO[s.who][0];
      let t = `Hits ${who} for ${pct(s.mult * power)}${times > 1 && s.who !== 'random' ? ` ${times} times` : ''}`;
      if (s.crit) t += ', always critical';
      const riders: string[] = [];
      if (s.burn) riders.push(`burns for ${pct(s.burn * power)} over 3 seconds`);
      if (s.stun) riders.push(s.stunChance && s.stunChance < 1 ? `has a ${pct(s.stunChance)} chance to stun for ${secs(s.stun)}` : `stuns for ${secs(s.stun)}`);
      if (s.weaken) riders.push(`cuts their attack by ${pct(1 - s.weaken)} for 5 seconds`);
      if (s.execute) riders.push(`deals ${pct(s.execute)} more to enemies below 35% health`);
      if (s.lifesteal) riders.push(`heals for ${pct(s.lifesteal)} of the damage`);
      if (riders.length) t += `, and ${riders.join(', ')}`;
      return `${t}.`;
    }
    case 'shield':
      return `Shields ${ALLY[s.who]} for ${pct(s.pct * power)} of health for ${secs(s.sec)}.`;
    case 'heal':
      return `Heals ${ALLY[s.who]} for ${pct(s.pct * power)} of health.`;
    case 'buff': {
      const who = s.who === 'self' ? 'Gains' : 'Gives every ally';
      const parts: string[] = [];
      if (s.atk) parts.push(`+${pct(s.atk - 1)} attack`);
      if (s.taken) parts.push(`${pct(1 - s.taken)} less damage taken`);
      return `${who} ${parts.join(' and ')} for ${secs(s.sec)}.`;
    }
    case 'taunt':
      return `Taunts every enemy for ${secs(s.sec)}.`;
    case 'drain': {
      const from = s.who === 'loudest' ? 'the enemy with the most energy' : 'every enemy';
      const what = s.energy >= 100 ? 'all the energy of' : `${s.energy} energy from`;
      return `Drains ${what} ${from}${s.silence ? ` and silences ${s.who === 'loudest' ? 'them' : 'them all'} for ${secs(s.silence)}` : ''}.`;
    }
    case 'energy':
      return `Gives every ally ${s.amount} energy.`;
    case 'revive':
      return `Brings back the first ally to fall at ${pct(s.pct * Math.min(1.5, power))} health; with nobody down, shields every ally for ${pct(0.2 * power)}.`;
  }
}

export function describeGuardianUlt(def: GuardianKitDef): string {
  return def.ult.steps.map((s) => stepText(s, def.power)).join(' ');
}

export function describeGuardianPassive(def: GuardianKitDef): string {
  const out: string[] = [];
  const st = def.passive.stats;
  if (st) {
    const parts: string[] = [];
    if (st.hp && st.hp !== 1) parts.push(`${st.hp > 1 ? '+' : '−'}${pct(Math.abs(st.hp - 1))} health`);
    if (st.atk && st.atk !== 1) parts.push(`${st.atk > 1 ? '+' : '−'}${pct(Math.abs(st.atk - 1))} attack`);
    if (st.speed && st.speed !== 1) parts.push(st.speed < 1 ? `attacks ${pct(1 / st.speed - 1)} faster` : `attacks ${pct(1 - 1 / st.speed)} slower`);
    if (st.crit) parts.push(`+${pct(st.crit)} critical chance`);
    if (st.critDamage) parts.push(`+${pct(st.critDamage)} critical damage`);
    if (st.def) parts.push(`+${pct(st.def)} armour`);
    if (st.pierce) parts.push(`ignores ${pct(st.pierce)} of armour`);
    if (st.energy) parts.push(`starts with ${st.energy} energy`);
    if (parts.length) out.push(`${parts.join(', ')}.`.replace(/^./, (c) => c.toUpperCase()));
  }
  const e = def.passive.effect;
  if (e) {
    switch (e.kind) {
      case 'everyN': {
        const parts: string[] = [];
        if (e.bounce) parts.push(`hits another enemy for ${pct(e.bounce)}`);
        if (e.stun) parts.push(`stuns for ${secs(e.stun)}`);
        if (e.burn) parts.push(`burns for ${pct(e.burn)} over 3 seconds`);
        if (e.weaken) parts.push(`cuts the target's attack by ${pct(1 - e.weaken)} for 3 seconds`);
        if (e.allyEnergy) parts.push(`gives a random ally ${e.allyEnergy} energy`);
        const when = e.n === 1 ? 'Every attack' : e.n === 2 ? 'Every second attack' : e.n === 3 ? 'Every third attack' : `Every ${e.n}th attack`;
        out.push(`${when} ${parts.join(' and ')}.`);
        break;
      }
      case 'lifesteal':
        out.push(`Attacks heal it for ${pct(e.share)} of the damage.`);
        break;
      case 'regen':
        out.push(`Heals ${pct(e.pct)} of its health every ${secs(e.interval)}${e.below ? ` while below ${pct(e.below)} health` : ''}.`);
        break;
      case 'allyRegen':
        out.push(`Heals the most hurt ally for ${pct(e.pct)} every ${secs(e.interval)}.`);
        break;
      case 'undying':
        out.push(`Survives the first killing blow with 1 health and a ${pct(e.shield)} shield.`);
        break;
      case 'firstStrike':
        out.push(`Its first attack deals ${pct(e.mult)} damage.`);
        break;
      case 'onKill':
        out.push(`Whenever an enemy falls, gains ${e.energy} energy${e.heal ? ` and heals ${pct(e.heal)}` : ''}.`);
        break;
      case 'auraCrit':
        out.push(`Every ally gets +${pct(e.crit)} critical chance.`);
        break;
      case 'auraTaken':
        out.push(`Every ally takes ${pct(1 - e.mul)} less damage.`);
        break;
      case 'execute':
        out.push(`Deals ${pct(e.mult - 1)} more to enemies below ${pct(e.below)} health.`);
        break;
      case 'thorns':
        out.push(`Sends back ${pct(e.share)} of the attack damage it takes.`);
        break;
      case 'rage':
        out.push(`+${pct(e.per)} attack for every 10% of health missing.`);
        break;
    }
  }
  return out.join(' ');
}
