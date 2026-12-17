export interface TitleDef {
  id: string;
  name: string;
  description: string;
}

export const TITLES: TitleDef[] = [
  {
    id: 'the-thronebreaker',
    name: 'The Thronebreaker',
    description: 'Defeated Vaelkrath on the hundredth floor of the Normal Tower.',
  },
  {
    id: 'conqueror-of-eternity',
    name: 'Conqueror of Eternity',
    description: 'Defeated The Eternal on the hundredth floor of the Hard Tower.',
  },
  {
    id: 'the-unbound-slayer',
    name: 'Slayer of the Unbound',
    description: "Defeated Nhal'Zeroth Unbound on the hundredth floor of the Mythic Tower.",
  },
  { id: 'riftwalker', name: 'Riftwalker', description: 'Cleared all 100 stages of a Rift run.' },
  { id: 'deep-diver', name: 'Deep Diver', description: 'Reached stage 150 in the Deep Rift.' },
  { id: 'riftborn', name: 'Riftborn', description: 'Raised a Guardian to Rift mastery level 5.' },
  { id: 'heatwalker', name: 'Heatwalker', description: 'Cleared the Rift at Heat 10 or more.' },
  { id: 'challenge-pacifist', name: 'The Untouched', description: 'Cleared the Rift as a Pacifist.' },
  { id: 'challenge-glass-cannon', name: 'Glass Cannon', description: 'Cleared the Rift as a Glass Cannon.' },
  { id: 'challenge-lone-wolf', name: 'Lone Wolf', description: 'Cleared the Rift with no companions.' },
  { id: 'challenge-cursed-path', name: 'The Accursed', description: 'Cleared the Rift on the Cursed Path.' },
  { id: 'challenge-ascetic', name: 'The Ascetic', description: 'Cleared the Rift with no shops, rerolls or banishes.' },
  { id: 'challenge-blitz', name: 'Blitzer', description: 'Cleared the Rift in Blitz.' },
  { id: 'raidbreaker', name: 'Raidbreaker', description: 'Bought with Raid Medals from the Raid Shop.' },
  { id: 'awakener', name: 'The Awakener', description: 'Evolved a companion for the first time.' },
  { id: 'soulforged', name: 'Soulforged', description: 'Evolved all twelve companions to their Transcendent form.' },
  { id: 'the-gladiator', name: 'The Gladiator', description: 'Bought with Arena Tokens.' },
  { id: 'gold-gladiator', name: 'Gold Gladiator', description: 'Ended an Arena season in Gold League.' },
  { id: 'platinum-gladiator', name: 'Platinum Gladiator', description: 'Ended an Arena season in Platinum League.' },
  { id: 'diamond-gladiator', name: 'Diamond Gladiator', description: 'Ended an Arena season in Diamond League.' },
  { id: 'mythic-gladiator', name: 'Mythic Gladiator', description: 'Ended an Arena season in Mythic League.' },
  { id: 'guardian-collector', name: 'Guardian Collector', description: 'Owned 20 Guardians.' },
  { id: 'keeper-of-legends', name: 'Keeper of Legends', description: 'Owned 40 Guardians.' },
  { id: 'master-of-guardians', name: 'Master of Guardians', description: 'Owned 50 Guardians.' },
  { id: 'founder', name: 'Founder', description: 'Supported Tap Guardians with the Supporter Pack.' },
  { id: 'keeper-of-the-vault', name: 'Keeper of the Vault', description: 'Owned every Vault Guardian.' },
  { id: 'frostfall-hero', name: 'Frostfall Hero', description: 'Finished the Frostfall Christmas reward track (2026).' },
  { id: 'moonrise-hero', name: 'Moonrise Hero', description: 'Finished the Moonrise Festival reward track (2027).' },
];

const TITLE_BY_ID = new Map(TITLES.map((t) => [t.id, t]));

export function getTitleDef(id: string): TitleDef | undefined {
  return TITLE_BY_ID.get(id);
}
