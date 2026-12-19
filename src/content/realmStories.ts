import { BALANCE, type BalanceConfig } from '../config/balance';
import { REALMS } from './realms';

/**
 * Realm stories: one illustrated page per realm, unlocked by defeating that realm's Realm Guardian (its last stage) on
 * the first pass. The picture is public/assets/ui/stories/<realmId>.webp when listed in that folder's manifest, and
 * the realm's backdrop until then.
 */
export interface RealmStory {
  realmId: string;
  title: string;
  paragraphs: string[];
}

export const REALM_STORIES: RealmStory[] = [
  {
    realmId: 'hollowwood',
    title: 'The Warden Who Stayed',
    paragraphs: [
      'Long before the Guardians, the Hollowwood had a warden: a gentle king who knew every tree by name. When the corruption first seeped into the roots, he refused to leave. He told the forest he would hold it together with his own hands.',
      'He held on for a hundred years. The corruption could not take the forest from him, so it took him instead, and wore his crown as it went.',
      'When the Hollow King fell, the oldest oak in the wood let out a breath it had been holding for a century. For the first time in living memory, new leaves came in green.',
    ],
  },
  {
    realmId: 'crystal-expanse',
    title: 'The Song Beneath the Stone',
    paragraphs: [
      'The isles of the Crystal Expanse float because they sing. Every shard hums one note, and together they hold the islands in the sky like a chord held by a choir.',
      'The Colossus was once a mountain that sang the lowest note of all. The corruption put a single wrong note in its heart, and the mountain stood up to silence everything that sang in tune.',
      'With the Colossus broken, its shards fell quiet, then slowly found their old note again. Travellers say that on still nights the whole Expanse hums, as if it is relieved.',
    ],
  },
  {
    realmId: 'frostveil',
    title: 'One Breath, Forever',
    paragraphs: [
      'The Frozen Sovereign loved her kingdom so much that she could not bear for anything in it to change. So she stopped time at the moment it was most beautiful, mid-breath, mid-snowfall, mid-song.',
      'Her people stood frozen for three hundred winters, never ageing and never waking. She sat on her throne and watched them, and called it peace.',
      'When her ice cracked, the snowflakes that had hung in the air for centuries finally landed. Somewhere in the capital, a choir finished the last note of a very old song.',
    ],
  },
  {
    realmId: 'ashen-wastes',
    title: 'The Ember Court',
    paragraphs: [
      'The Ashen Wastes were farmland once, golden and quiet. Then a single ember fell from the sky and refused to go out. It grew, and called itself a monarch, and demanded that everything burn in its honour.',
      'For an age the ground stayed hot enough to melt iron, and every flame in the Wastes bowed toward the Infernal Throne.',
      'When the Monarch fell, the fires did not go out at once. But they stopped bowing. A week later, the first green shoot pushed up through the ash.',
    ],
  },
  {
    realmId: 'drowned-kingdom',
    title: 'The Tide Throne',
    paragraphs: [
      'The Drowned Kingdom did not sink by accident. Its emperor made a bargain with the deep: endless rule, in exchange for his kingdom. The sea kept its half of the deal.',
      'He ruled the tides from a throne of coral and bone, and every current in the world bent a little toward him.',
      'With the Emperor gone, the tides turned loose and wild for a day and a night. When they settled, the temples rose a little closer to the surface, as if the sea had decided to give them back.',
    ],
  },
  {
    realmId: 'endless-void',
    title: 'The Face of the Corruption',
    paragraphs: [
      'Every realm the Guardians freed shared one wound: the corruption. In the Endless Void, at last, it had a face. It called itself a god because nothing had ever told it no.',
      'Here reality came apart like wet paper. Stars hung upside down. Time ran in circles. And at the centre, the Void God waited for the Guardians it had been watching all along.',
      'It did not die when it fell. Corruption never does. But it was afraid for the first time, and it fled outward, into realms no Guardian had yet reached.',
    ],
  },
  {
    realmId: 'gilded-dunes',
    title: 'The Pharaoh Who Would Not Rest',
    paragraphs: [
      'The Gilded Dunes were an empire of gold so rich that its people paved their roads with it. Its pharaoh ordered his tomb built before his coronation, then decided he would simply never use it.',
      'When the desert swallowed his empire, he ruled the sand instead, and every grain was a subject that could not leave.',
      'When the Sun Pharaoh fell, the sand finally went still. Under it, the golden roads glinted in the sun, leading somewhere new.',
    ],
  },
  {
    realmId: 'stormspire',
    title: 'The Breath of Every Storm',
    paragraphs: [
      'Sailors used to say that every storm in the world started at the Stormspire. They were right. The Thunder Wyrm coiled around the highest tower and breathed, and the sky everywhere answered.',
      'The scholars who built the towers came to study the storms. One by one, the storms studied them back.',
      'When the Wyrm fell silent, the clouds around the Spire parted for the first time in a thousand years. The scholars who were left climbed to the top and saw the sun.',
    ],
  },
  {
    realmId: 'venom-marsh',
    title: 'The Cathedral in the Fog',
    paragraphs: [
      'The Venom Marsh was a cathedral town once, built where a holy spring met the sea. Its queen fell ill, and the spring could not cure her. So she cursed the spring, and the spring became a marsh.',
      'The marsh grew wherever she walked. Bells rang underwater. The green fog crept a little further every year.',
      'With the Blight Queen gone, the fog thinned until the cathedral spire showed again. On Sundays, very faintly, the drowned bells still ring.',
    ],
  },
  {
    realmId: 'celestial-citadel',
    title: 'The First to Fall',
    paragraphs: [
      'The Celestial Citadel was the last light at the edge of the heavens, guarded by the Archons: the first Guardians, long before the realms needed new ones.',
      'One Archon looked down at the corruption and decided that the only way to save the realms was to rule them. He was the last guardian of the heavens, and the first to fall.',
      'When the Fallen Archon was beaten, he said one thing: that he was glad someone finally stopped him. The Citadel lit up from end to end.',
    ],
  },
  {
    realmId: 'clockwork-depths',
    title: 'The City That Kept Ticking',
    paragraphs: [
      'Deep underground lies a city of brass and gears, built by an overseer who could not stop improving things. First he built the city. Then he built the city to obey him.',
      'The people left long ago. The city did not notice. It kept ticking, building and repairing itself in the dark, waiting for orders.',
      'When the Iron Overseer stopped, the whole city stopped with it, all at once, for the first time in nine hundred years. In the silence, you could hear water dripping somewhere.',
    ],
  },
  {
    realmId: 'bloodmoon-reach',
    title: 'Dinner with the Moon',
    paragraphs: [
      'The Crimson Countess was famous for her dinners. Kings, poets and dragons all came. One night she invited the moon itself, and the moon came, and turned red, and never left.',
      'Under the crimson light the moors drank up every colour. The Countess kept hosting, though fewer guests came home each year.',
      'When the Countess fell, the moon blinked, as if waking up, and slowly drifted back to its own sky. By morning, it was silver again.',
    ],
  },
  {
    realmId: 'dreaming-garden',
    title: 'The Sleep That Never Ends',
    paragraphs: [
      'The Dreaming Garden is a dream. Somnia, the Dreaming Bloom, fell asleep at the start of the world, and the garden grew out of her sleep: flowers the size of towers, and a calm that swallowed anyone who stayed too long.',
      'The corruption crept into her dreams and turned them sour. The garden kept blooming, but the blooms began to bite.',
      'Waking her was the only way to end the nightmare. As she woke, the giant flowers folded gently into seeds, and drifted off to the other realms to grow somewhere new.',
    ],
  },
  {
    realmId: 'obsidian-throne',
    title: 'The Seat No One Could Survive',
    paragraphs: [
      'Above a sea of night stands a fortress of black glass, and in it a throne that kills anyone who sits on it. Anyone but one.',
      'The Obsidian King took the throne when the realms were young and simply refused to die on it. He ruled the dark from there, and the corruption was only ever his servant.',
      'When he fell, the throne cracked down the middle. Beyond the fortress, past the sea of night, the Guardians saw the realms again, all fourteen of them, and every one was waiting. And beyond the last realm, something stirred.',
    ],
  },
];

/** The stage whose Realm Guardian unlocks a realm's story: its last stage on the first pass. */
export function storyUnlockStage(realmId: string, cfg: BalanceConfig = BALANCE): number {
  const realm = REALMS.find((r) => r.id === realmId);
  return realm ? (realm.index + 1) * cfg.stage.stagesPerRealm : Number.POSITIVE_INFINITY;
}

/** A story is unlocked once the best stage is past its realm's Realm Guardian. */
export function storyUnlocked(realmId: string, highestStage: number, cfg: BalanceConfig = BALANCE): boolean {
  return highestStage > storyUnlockStage(realmId, cfg);
}
