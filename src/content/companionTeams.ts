import type { StatKey } from './stats';

/** Two companions who fight better side by side. The bonus applies while both stand on the battlefield. */
export interface CompanionTeam {
  id: string;
  name: string;
  members: readonly [string, string];
  stat: StatKey;
  value: number;
}

/** Four companions fit on the battlefield, so the best picks share a member and the player has to choose. */
export const COMPANION_TEAMS: readonly CompanionTeam[] = [
  { id: 'blade-and-moon', name: 'Blade and Moon', members: ['kael-bladeborn', 'lyra-moonweaver'], stat: 'tapDamage', value: 0.12 },
  { id: 'iron-and-flame', name: 'Iron and Flame', members: ['thorne-iron-sentinel', 'seraphina-flamecaller'], stat: 'companionDamage', value: 0.12 },
  { id: 'night-hunters', name: 'Night Hunters', members: ['lyra-moonweaver', 'vex-shadow-archer'], stat: 'critDamage', value: 0.3 },
  { id: 'shield-wall', name: 'Shield Wall', members: ['thorne-iron-sentinel', 'darius-soul-knight'], stat: 'allDamage', value: 0.08 },
  { id: 'root-and-tide', name: 'Root and Tide', members: ['sylvara-thornwarden', 'nerith-tidecaller'], stat: 'goldGain', value: 0.15 },
  { id: 'glass-and-fire', name: 'Glass and Fire', members: ['seraphina-flamecaller', 'ysolde-glassmaiden'], stat: 'abilityPower', value: 0.15 },
  { id: 'oathkeepers', name: 'Oathkeepers', members: ['darius-soul-knight', 'orin-the-unbroken'], stat: 'companionDamage', value: 0.15 },
  { id: 'eclipse', name: 'Eclipse', members: ['lyra-moonweaver', 'morrigan-void-regent'], stat: 'manaRegen', value: 0.25 },
  { id: 'sun-and-steel', name: 'Sun and Steel', members: ['kael-bladeborn', 'aurelion-sunforged'], stat: 'tapDamage', value: 0.2 },
  { id: 'storm-riders', name: 'Storm Riders', members: ['brannoc-stormhound', 'veyra-stormcaller'], stat: 'attackSpeed', value: 0.1 },
  { id: 'beyond-the-grave', name: 'Beyond the Grave', members: ['morrigan-void-regent', 'malachar-bonewarden'], stat: 'allDamage', value: 0.12 },
];

export const getCompanionTeam = (id: string): CompanionTeam | undefined => COMPANION_TEAMS.find((t) => t.id === id);

/** Teams with both members among these companions. */
export function teamsAmong(ids: readonly string[]): CompanionTeam[] {
  return COMPANION_TEAMS.filter((t) => t.members.every((id) => ids.includes(id)));
}
