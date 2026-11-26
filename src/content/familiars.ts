import type { MonsterDef } from './types';
import type { StatKey } from './stats';
import { COMPANIONS, type CompanionDef } from './companions';

export interface FamiliarDef {
  id: string;
  name: string;
  /** Epithet shown under the name. */
  title: string;
  lore: string;
  /** Bonus granted while this familiar is the equipped one, per familiar level. */
  activeStat: StatKey;
  activePerLevel: number;
  /** Bonus granted by owning this familiar at all, per familiar level. */
  passiveStat: StatKey;
  passivePerLevel: number;
  /** Drawn in code with the monster rig, used only if the familiar's painted atlas fails to load. */
  art: CompanionDef['art'];
}

const fallbackArt = (id: string): CompanionDef['art'] => {
  const c = COMPANIONS.find((x) => x.id === id);
  if (!c) throw new Error(`No fallback art for familiar ${id}`);
  return c.art;
};

/** Card portrait cropped from the familiar's supplied sheet. */
export function familiarPortraitUrl(id: string): string {
  return `${import.meta.env.BASE_URL}assets/familiars/${id}-card.jpg`;
}

const F = (
  id: string,
  name: string,
  title: string,
  lore: string,
  active: [StatKey, number],
  passive: [StatKey, number],
): FamiliarDef => ({
  id,
  name,
  title,
  lore,
  activeStat: active[0],
  activePerLevel: active[1],
  passiveStat: passive[0],
  passivePerLevel: passive[1],
  art: fallbackArt(id),
});

export const FAMILIARS: FamiliarDef[] = [
  F('kael-bladeborn', 'Kael the Bladeborn', 'Oath of the Dawn Guard', 'Bonds with a Guardian who keeps the watch, and strikes where the armour is thinnest.', ['critDamage', 0.03], ['tapDamage', 0.004]),
  F('lyra-moonweaver', 'Lyra the Moonweaver', 'Keeper of Silver Threads', 'Counts spells beside the Guardian and weaves the leftover moonlight into power.', ['abilityPower', 0.04], ['manaRegen', 0.01]),
  F('thorne-iron-sentinel', 'Thorne the Iron Sentinel', 'The Wall That Walks', 'Its plates refract the strength of every companion standing behind it.', ['companionDamage', 0.04], ['offlineHours', 0.05]),
  F('seraphina-flamecaller', 'Seraphina the Flamecaller', 'Ember of the Ashen Choir', 'Her fire answers to the Guardian and burns a little longer each time.', ['abilityDuration', 0.02], ['manaRegen', 0.01]),
  F('vex-shadow-archer', 'Vex the Shadow Archer', 'Arrives Before the Sound', 'The arrow is already in flight when the Guardian looks up.', ['attackSpeed', 0.03], ['abilityDuration', 0.01]),
  F('darius-soul-knight', 'Darius the Soul Knight', 'Bound to the Last Word', 'Carries the final oath of a fallen guardian and lends it to the next.', ['allDamage', 0.02], ['companionDamage', 0.01]),
  F('brannoc-stormhound', 'Brannoc Stormhound', 'Thunder at the Heel', 'Every growl leaves a faint crackle in the air.', ['critChance', 0.004], ['attackSpeed', 0.005]),
  F('sylvara-thornwarden', 'Sylvara Thornwarden', 'Reads the Stars Like Scripture', 'Watches the heavens from the Guardian\'s shoulder and lends their strength.', ['abilityPower', 0.04], ['goldGain', 0.01]),
  F('nerith-tidecaller', 'Nerith the Tidecaller', 'Where the Tide Leaves Coin', 'The sea gives back everything, and always with interest.', ['goldGain', 0.04], ['goldGain', 0.01]),
  F('ysolde-glassmaiden', 'Ysolde the Glassmaiden', 'Frost That Remembers a Hand', 'She is fragile as glass and sharp as the cold that made her.', ['tapDamage', 0.03], ['critChance', 0.002]),
  F('orin-the-unbroken', 'Orin the Unbroken', 'Has Not Yet Fallen', 'Stands where the line would have broken, so the Guardian can strike freely.', ['allDamage', 0.02], ['goldGain', 0.01]),
  F('morrigan-void-regent', 'Morrigan, Regent of the Void', 'Drinks Light, Gives Back Power', 'A mote of nothing that answers only to the Guardian.', ['manaRegen', 0.05], ['maxMana', 0.01]),
];

/** Ids used before the familiars were redrawn as the painted cast; saves are moved to the matching new familiar. */
export const LEGACY_FAMILIAR_IDS: Record<string, string> = {
  emberfang: 'kael-bladeborn',
  frostling: 'ysolde-glassmaiden',
  'void-wisp': 'morrigan-void-regent',
  'soul-dragon': 'darius-soul-knight',
  'gilded-mimic': 'nerith-tidecaller',
  'crystal-fox': 'thorne-iron-sentinel',
  'shadow-raven': 'vex-shadow-archer',
  'arcane-serpent': 'lyra-moonweaver',
  'thunder-cub': 'brannoc-stormhound',
  'celestial-owl': 'sylvara-thornwarden',
};

const BY_ID = new Map(FAMILIARS.map((f) => [f.id, f]));

export function getFamiliarDef(id: string): FamiliarDef | undefined {
  return BY_ID.get(id);
}

/** Monster-rig definition used to draw a familiar. Namespaced so the art cache never collides with enemies or companions. */
export function familiarArtDef(def: FamiliarDef): MonsterDef {
  return {
    id: `familiar:${def.id}`,
    name: def.name,
    realmId: 'familiar',
    isBoss: false,
    archetype: def.art.archetype,
    palette: def.art.palette,
    features: def.art.features,
    scale: 1,
    lore: def.lore,
  };
}
