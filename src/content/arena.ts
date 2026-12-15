import { GUARDIAN_KIT_DEFS, describeGuardianPassive, describeGuardianUlt } from './guardianKits';
import { BALANCE, type BalanceConfig } from '../config/balance';
import { COMPANIONS, getCompanionDef } from './companions';
import { CHARACTERS, DEFAULT_CHARACTER, getCharacter } from './characters';

/**
 * The Arena: a 4-versus-4 mode of its own. Each side is a Guardian and three companions with Arena-only kits
 * (role, stats, passive, ultimate). Stats are level-synced: progress in the main game adds stars, and stars add
 * only a little, so team building and ultimate timing decide fights. The fight engine is
 * src/simulation/arena/ArenaBattle.ts; opponents are bots for now (`makeBotTeam`), built so saved player
 * teams can replace them later.
 */

export type ArenaRole = 'tank' | 'bruiser' | 'striker' | 'assassin' | 'mage' | 'support';

/** Who a unit's basic attacks go for. */
export type ArenaTargeting = 'front' | 'lowest' | 'random' | 'carry';

export interface ArenaKit {
  id: string;
  role: ArenaRole;
  targeting: ArenaTargeting;
  /** Base stats at one star (before the Guardian bonus). */
  hp: number;
  atk: number;
  /** Share of incoming damage blocked (0–0.6). */
  def: number;
  /** Seconds between basic attacks. */
  speed: number;
  crit: number;
  critDamage: number;
  passive: { name: string; text: string };
  ult: { name: string; text: string };
}

export const ROLE_LABEL: Record<ArenaRole, string> = {
  tank: 'Tank',
  bruiser: 'Bruiser',
  striker: 'Striker',
  assassin: 'Assassin',
  mage: 'Mage',
  support: 'Support',
};

/** Front-line roles: melee attackers must hit these first while any stand. */
export const FRONT_ROLES: ReadonlySet<ArenaRole> = new Set(['tank', 'bruiser', 'striker']);

const BASE: Record<ArenaRole, Pick<ArenaKit, 'hp' | 'atk' | 'def' | 'speed' | 'crit' | 'critDamage'>> = {
  tank: { hp: 2100, atk: 55, def: 0.3, speed: 1.5, crit: 0.05, critDamage: 1.6 },
  bruiser: { hp: 1875, atk: 88, def: 0.18, speed: 1.25, crit: 0.08, critDamage: 1.7 },
  striker: { hp: 1500, atk: 100, def: 0.12, speed: 1.0, crit: 0.12, critDamage: 1.75 },
  assassin: { hp: 1125, atk: 112, def: 0.06, speed: 1.1, crit: 0.2, critDamage: 1.8 },
  mage: { hp: 1190, atk: 100, def: 0.06, speed: 1.45, crit: 0.08, critDamage: 1.7 },
  support: { hp: 1375, atk: 55, def: 0.1, speed: 1.35, crit: 0.05, critDamage: 1.6 },
};

function kit(id: string, role: ArenaRole, targeting: ArenaTargeting, passive: ArenaKit['passive'], ult: ArenaKit['ult'], tweak: Partial<ArenaKit> = {}): ArenaKit {
  return { id, role, targeting, ...BASE[role], passive, ult, ...tweak };
}

/** Companion kits, keyed by companion id. */
export const COMPANION_KITS: Record<string, ArenaKit> = {
  'kael-bladeborn': kit(
    'kael-bladeborn',
    'striker',
    'front',
    { name: 'First Light', text: 'His first strike of the fight deals 300% damage.' },
    { name: 'Dawnbreaker', text: 'Cleaves his target for 360% damage and gains 30% attack for 6 seconds.' },
  ),
  'lyra-moonweaver': kit(
    'lyra-moonweaver',
    'support',
    'random',
    { name: 'Moonlit Aim', text: 'Allies have +12% critical chance.' },
    { name: 'Silver Threads', text: 'Shields every ally for 30% of their health for 8 seconds.' },
  ),
  'thorne-iron-sentinel': kit(
    'thorne-iron-sentinel',
    'tank',
    'front',
    { name: 'Iron Hide', text: 'Takes 10% less damage.' },
    { name: 'Last Bastion', text: 'Taunts all enemies for 5 seconds and shields himself for 24% of his health.' },
  ),
  'seraphina-flamecaller': kit(
    'seraphina-flamecaller',
    'mage',
    'random',
    { name: 'Undying Ember', text: 'Her attacks set the target burning for 45% of her attack over 3 seconds.' },
    { name: 'Ashen Hymn', text: 'Scorches every enemy for 190% damage and sets them burning for 160% more over 4 seconds.' },
  ),
  'vex-shadow-archer': kit(
    'vex-shadow-archer',
    'assassin',
    'lowest',
    { name: 'Unseen', text: '+15% critical chance. Shoots the weakest enemy.' },
    { name: 'Canopy Volley', text: 'Looses 5 arrows at random enemies for 90% damage each.' },
  ),
  'darius-soul-knight': kit(
    'darius-soul-knight',
    'bruiser',
    'front',
    { name: 'Hollow Hunger', text: 'Heals for 30% of the damage he deals.' },
    { name: 'Unquiet Oath', text: 'Strikes for 340% damage and heals for 80% of it.' },
    { atk: 104 },
  ),
  'brannoc-stormhound': kit(
    'brannoc-stormhound',
    'striker',
    'front',
    { name: 'Thunder Pace', text: 'Attacks fast. Every sixth attack stuns for 0.7 seconds.' },
    { name: 'Thunder Pass', text: 'Lightning leaps between 3 enemies for 150% damage, stunning each for 1.2 seconds.' },
    { speed: 0.8, atk: 76 },
  ),
  'sylvara-thornwarden': kit(
    'sylvara-thornwarden',
    'support',
    'front',
    { name: 'Old Grove', text: 'Every 4 seconds, heals the most wounded ally for 5% of their health.' },
    { name: "Grove's Grasp", text: 'Heals every ally for 15% of their health and roots 2 enemies for 1.2 seconds.' },
  ),
  'nerith-tidecaller': kit(
    'nerith-tidecaller',
    'mage',
    'random',
    { name: 'Rising Tide', text: 'Each of her attacks gives a random ally 6 energy.' },
    { name: 'Undertow', text: 'Hits every enemy for 125% damage, weakens their attack by 25% for 5 seconds and drains 20 energy from each.' },
  ),
  'ysolde-glassmaiden': kit(
    'ysolde-glassmaiden',
    'assassin',
    'carry',
    { name: 'Faceted Edge', text: '+30% critical damage. Aims for the enemy who hits hardest.' },
    { name: 'Shatterpoint', text: 'A certain critical hit for 260% damage on the enemy who hits hardest.' },
    { atk: 90 },
  ),
  'orin-the-unbroken': kit(
    'orin-the-unbroken',
    'tank',
    'front',
    { name: 'Unbroken', text: 'Once per fight, survives a killing blow with 1 health and a shield of 25% of his health.' },
    { name: 'Oathchains', text: 'Taunts all enemies for 3 seconds, takes 30% less damage for 6 seconds and heals 10% of his health.' },
  ),
  'morrigan-void-regent': kit(
    'morrigan-void-regent',
    'mage',
    'random',
    { name: 'Fragment Keeper', text: 'Whenever an enemy falls, she gains 40 energy.' },
    { name: 'Event Horizon', text: 'Blasts her target for 330% damage and empties the energy of the enemy closest to their ultimate, silencing it for 3 seconds.' },
  ),
  'aurelion-sunforged': kit(
    'aurelion-sunforged',
    'bruiser',
    'front',
    { name: 'Forge Heart', text: 'Below half health, he heals 3% of his health every second.' },
    { name: 'Sunforged Rally', text: 'Strikes for 240% damage and gives every ally 25% more attack for 5 seconds.' },
  ),
  'veyra-stormcaller': kit(
    'veyra-stormcaller',
    'assassin',
    'random',
    { name: 'Charged Air', text: 'Every second attack arcs to another enemy for 70% damage.' },
    { name: 'Tempest', text: 'Calls 6 bolts on random enemies for 110% damage each; each bolt may stun for 0.6 seconds.' },
  ),
  'malachar-bonewarden': kit(
    'malachar-bonewarden',
    'support',
    'random',
    { name: 'Bone Ward', text: 'Allies below 30% health take 20% less damage.' },
    { name: 'Ossuary Rite', text: 'Raises the first fallen ally with 40% health. If none has fallen, shields every ally for 20% of their health.' },
  ),
};

/** Each Guardian's own kit, built from `GUARDIAN_KIT_DEFS` (src/content/guardianKits.ts). */
const guardianKitCache = new Map<string, ArenaKit>();

export function guardianKit(id: string): ArenaKit {
  const known = GUARDIAN_KIT_DEFS[id] ? id : DEFAULT_CHARACTER;
  let out = guardianKitCache.get(known);
  if (!out) {
    const def = GUARDIAN_KIT_DEFS[known]!;
    out = kit(
      `g:${known}`,
      def.role,
      def.targeting,
      { name: def.passive.name, text: describeGuardianPassive(def) },
      { name: def.ult.name, text: describeGuardianUlt(def) },
    );
    guardianKitCache.set(known, out);
  }
  return out;
}

/** The Guardian leads: more health and attack than a companion of the same role. */
export const GUARDIAN_HP = 1.15;
export const GUARDIAN_ATK = 1.1;

/** Arena tunables live in BALANCE.arena (src/config/balance.ts). */
export const ARENA = BALANCE.arena;

/** Companion levels (and evolutions) that add Arena stars. */
const COMPANION_STAR_LEVELS = [10, 25, 50, 100, 250];
const GUARDIAN_STAR_LEVELS = [50, 200, 500, 1000, 2500];

export function companionStars(level: number, evolution: number): number {
  let stars = level > 0 ? 1 : 0;
  for (const l of COMPANION_STAR_LEVELS) if (level >= l) stars++;
  if (evolution >= 2) stars++;
  if (evolution >= 3) stars++;
  return Math.min(ARENA.maxStars, stars);
}

export function guardianStars(level: number, ascensions: number): number {
  let stars = 1;
  for (const l of GUARDIAN_STAR_LEVELS) if (level >= l) stars++;
  if (ascensions >= 1) stars++;
  if (ascensions >= 3) stars++;
  return Math.min(ARENA.maxStars, stars);
}

export function starMultiplier(stars: number): number {
  return 1 + Math.max(0, stars - 1) * ARENA.perStar;
}

/** One fighter as it enters the Arena: which kit, how many stars, which evolution. */
export interface ArenaFighter {
  kind: 'guardian' | 'companion';
  /** Character id (Guardian) or companion id. */
  id: string;
  stars: number;
  /** Companion evolution tier (1 base, 2 Awakened, 3 Transcendent); 1 for Guardians. */
  evolution: number;
}

/** A full side: the Guardian first, then three companions. */
export interface ArenaTeam {
  name: string;
  fighters: ArenaFighter[];
}

export function kitOf(f: ArenaFighter): ArenaKit {
  if (f.kind === 'guardian') return guardianKit(f.id);
  return COMPANION_KITS[f.id]!;
}

export function fighterName(f: ArenaFighter): string {
  if (f.kind === 'guardian') return getCharacter(f.id)?.name ?? 'Guardian';
  return getCompanionDef(f.id)?.name ?? f.id;
}

// ------------------------------------------------------------------ Synergies

export interface ArenaSynergy {
  id: string;
  name: string;
  text: string;
  /** True when a side's roles (Guardian included) switch it on. */
  active: (roles: ArenaRole[]) => boolean;
}

const count = (roles: ArenaRole[], ...want: ArenaRole[]) => roles.filter((r) => want.includes(r)).length;

/** Team bonuses for building around a theme. Both sides get theirs, bots included. */
export const SYNERGIES: ArenaSynergy[] = [
  { id: 'shield-wall', name: 'Shield Wall', text: '2+ Tanks: every ally takes 12% less damage.', active: (r) => count(r, 'tank') >= 2 },
  { id: 'arcane-circle', name: 'Arcane Circle', text: '2+ Mages: ultimates deal 25% more damage.', active: (r) => count(r, 'mage') >= 2 },
  { id: 'hunters-mark', name: "Hunters' Mark", text: '2+ Assassins: the team gains 10% critical chance.', active: (r) => count(r, 'assassin') >= 2 },
  { id: 'vanguard', name: 'Vanguard', text: '3+ front-liners (Tank, Bruiser, Striker): the team gains 10% health.', active: (r) => count(r, 'tank', 'bruiser', 'striker') >= 3 },
  {
    id: 'balanced',
    name: 'Balanced Party',
    text: 'A front-liner, a Mage or Assassin, and a Support: the team starts with 10 energy.',
    active: (r) => count(r, 'tank', 'bruiser', 'striker') >= 1 && count(r, 'mage', 'assassin') >= 1 && count(r, 'support') >= 1,
  },
];

export function teamSynergies(team: ArenaTeam): ArenaSynergy[] {
  const roles = team.fighters.map((f) => kitOf(f).role);
  return SYNERGIES.filter((s) => s.active(roles));
}

/** Leagues by rating. */
export const LEAGUES = [
  { id: 'bronze', name: 'Bronze', from: 0 },
  { id: 'silver', name: 'Silver', from: 1100 },
  { id: 'gold', name: 'Gold', from: 1250 },
  { id: 'platinum', name: 'Platinum', from: 1400 },
  { id: 'diamond', name: 'Diamond', from: 1600 },
  { id: 'mythic', name: 'Mythic', from: 1850 },
] as const;

/** League index (0 Bronze … 5 Mythic). */
export function leagueIndex(rating: number): number {
  let out = 0;
  LEAGUES.forEach((l, i) => {
    if (rating >= l.from) out = i;
  });
  return out;
}

// ------------------------------------------------------------------ Seasons

/** The season id: the UTC month, e.g. 2026-12. */
export function arenaSeason(now: number): string {
  const d = new Date(now);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

/** A season id as words, e.g. "December 2026". */
export function seasonLabel(id: string): string {
  const [y, m] = id.split('-').map(Number);
  if (!y || !m) return id;
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

/** Whole days until the season ends (the next UTC month starts). */
export function seasonDaysLeft(now: number): number {
  const d = new Date(now);
  const next = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1);
  return Math.max(0, Math.ceil((next - now) / 86_400_000));
}

/** End-of-season title for each league from Gold up. */
export const SEASON_TITLES: Record<string, string> = {
  gold: 'gold-gladiator',
  platinum: 'platinum-gladiator',
  diamond: 'diamond-gladiator',
  mythic: 'mythic-gladiator',
};
export const SEASON_BORDER = 'laurel-border';

/** What a finished season pays for the best league reached in it. */
export function seasonReward(best: number, cfg: BalanceConfig = BALANCE): { league: string; tokens: number; title: string | null; cosmetic: string | null } {
  const i = leagueIndex(best);
  const s = cfg.arena.season;
  const league = LEAGUES[i]!.id;
  return {
    league,
    tokens: s.seasonTokens[i] ?? 0,
    title: i >= s.titleFrom ? (SEASON_TITLES[league] ?? null) : null,
    cosmetic: i >= s.borderFrom ? SEASON_BORDER : null,
  };
}

/** The rating a new season starts from. */
export function seasonResetRating(rating: number, cfg: BalanceConfig = BALANCE): number {
  const start = cfg.arena.startRating;
  return Math.round(start + (rating - start) * (1 - cfg.arena.season.softReset));
}

export function leagueOf(rating: number): (typeof LEAGUES)[number] {
  let out: (typeof LEAGUES)[number] = LEAGUES[0];
  for (const l of LEAGUES) if (rating >= l.from) out = l;
  return out;
}

/** Elo change for a result (1 win, 0 loss) against an opponent rating. */
export function ratingChange(rating: number, opponent: number, score: 0 | 1): number {
  const expected = 1 / (1 + Math.pow(10, (opponent - rating) / 400));
  return Math.round(ARENA.eloK * (score - expected));
}

// ------------------------------------------------------------------ Bots

const BOT_FIRST = ['Aldric', 'Brenna', 'Caius', 'Dara', 'Eamon', 'Fen', 'Garrick', 'Hesper', 'Isolde', 'Jorund', 'Kestrel', 'Liora', 'Maelis', 'Noll', 'Odessa', 'Perrin', 'Quill', 'Rowan', 'Saska', 'Tamsin', 'Ulric', 'Vesna', 'Wren', 'Yara'];
const BOT_LAST = ['Ashguard', 'Brightvale', 'Coldmere', 'Duskhollow', 'Embermark', 'Frostwick', 'Greythorn', 'Hallowmere', 'Ironvale', 'Moonbrook', 'Ravencrest', 'Stormwatch', 'Thornfield', 'Whitlock'];

export type Difficulty = 'easy' | 'fair' | 'hard';

/** How a bot plays: taps per second it charges with, and how long it waits before firing a ready ultimate. */
export interface BotSkill {
  tapsPerSecond: number;
  reaction: number;
}

export function botSkill(rating: number, difficulty: Difficulty = 'fair'): BotSkill {
  const t = Math.min(1, Math.max(0, (rating - 800) / 1200));
  const base = { tapsPerSecond: 1 + t * 5, reaction: 1.6 - t * 1.2 };
  // Easy bots dawdle; Hard ones are sharper than their rating.
  if (difficulty === 'easy') return { tapsPerSecond: base.tapsPerSecond * 0.4, reaction: base.reaction * 1.8 };
  if (difficulty === 'hard') return { tapsPerSecond: base.tapsPerSecond * 1.2, reaction: base.reaction * 0.8 };
  return base;
}

export interface BotOpponent {
  /** Stable per day and slot, so the same three offers stay until fought. */
  seed: number;
  difficulty: Difficulty;
  rating: number;
  team: ArenaTeam;
  skill: BotSkill;
  /** Set when this is a real player's saved team rather than a bot. */
  online?: { id: string; name: string };
}

/** Deterministic little PRNG for bot building (mulberry32). */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const RATING_OFFSET: Record<Difficulty, number> = { easy: -140, fair: 0, hard: 140 };

/**
 * A bot side for a player at `rating` whose own team averages `stars`: easier bots field fewer stars,
 * harder ones more, and higher ratings bring better tappers.
 */
export function makeBot(seed: number, difficulty: Difficulty, rating: number, stars: number): BotOpponent {
  const rng = seeded(seed);
  const botRating = Math.max(100, Math.round(rating + RATING_OFFSET[difficulty] + (rng() - 0.5) * 60));
  const starShift = difficulty === 'easy' ? -1.5 : difficulty === 'hard' ? 1 : 0;
  const star = () => Math.min(ARENA.maxStars, Math.max(1, Math.round(stars + starShift + (rng() - 0.5) * 1.4)));
  const pool = [...COMPANIONS.map((c) => c.id)];
  // A sensible shape: at most one support, at least one front-liner.
  const picks: string[] = [];
  while (picks.length < ARENA.teamSize) {
    const id = pool.splice(Math.floor(rng() * pool.length), 1)[0]!;
    const role = COMPANION_KITS[id]!.role;
    if (role === 'support' && picks.some((p) => COMPANION_KITS[p]!.role === 'support')) continue;
    picks.push(id);
  }
  if (!picks.some((p) => FRONT_ROLES.has(COMPANION_KITS[p]!.role))) {
    const fronts = COMPANIONS.map((c) => c.id).filter((id) => FRONT_ROLES.has(COMPANION_KITS[id]!.role) && !picks.includes(id));
    picks[picks.length - 1] = fronts[Math.floor(rng() * fronts.length)]!;
  }
  const evoRoll = (s: number) => (s >= 7 && rng() < 0.6 ? 3 : s >= 5 && rng() < 0.5 ? 2 : 1);
  const guardian = CHARACTERS[Math.floor(rng() * CHARACTERS.length)]!;
  const name = `${BOT_FIRST[Math.floor(rng() * BOT_FIRST.length)]} ${BOT_LAST[Math.floor(rng() * BOT_LAST.length)]}`;
  const fighters: ArenaFighter[] = [
    { kind: 'guardian', id: guardian.id, stars: star(), evolution: 1 },
    ...picks.map((id) => {
      const s = star();
      return { kind: 'companion' as const, id, stars: s, evolution: evoRoll(s) };
    }),
  ];
  return { seed, difficulty, rating: botRating, team: { name, fighters }, skill: botSkill(botRating, difficulty) };
}

/** Another player's saved team, as the server returns it. */
export interface OnlineArenaPlayer {
  id: string;
  name: string;
  rating: number;
  team: ArenaFighter[];
}

/** A real player's saved team as an offer, played by the opponent AI at the slot's difficulty. */
export function onlineOpponent(p: OnlineArenaPlayer, difficulty: Difficulty, seed: number): BotOpponent {
  return { seed, difficulty, rating: p.rating, team: { name: p.name, fighters: p.team }, skill: botSkill(p.rating, difficulty), online: { id: p.id, name: p.name } };
}

/** Checks a team from the server: a known Guardian, three distinct known companions, sane stars and evolutions. */
export function cleanOnlineTeam(raw: unknown): ArenaFighter[] | null {
  if (!Array.isArray(raw) || raw.length !== ARENA.teamSize + 1) return null;
  const out: ArenaFighter[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < raw.length; i++) {
    const f = raw[i] as Record<string, unknown> | null;
    if (!f || typeof f !== 'object' || typeof f.id !== 'string' || seen.has(f.id)) return null;
    const kind = i === 0 ? 'guardian' : 'companion';
    if (f.kind !== kind) return null;
    if (kind === 'guardian' ? !getCharacter(f.id) : !COMPANION_KITS[f.id]) return null;
    const stars = Math.round(Number(f.stars));
    const evolution = Math.round(Number(f.evolution));
    if (!(stars >= 1 && stars <= ARENA.maxStars) || !(evolution >= 1 && evolution <= 3)) return null;
    seen.add(f.id);
    out.push({ kind, id: f.id, stars, evolution } as ArenaFighter);
  }
  return out;
}

// ------------------------------------------------------------------ Shop

export interface ArenaShopItem {
  id: string;
  name: string;
  text: string;
  cost: number;
  /** Purchases allowed per day. */
  daily: number;
  /** Bought once ever (cosmetics). */
  once?: boolean;
  reward: { kind: 'essence' | 'key' | 'crystals' | 'cosmetic' | 'title'; amount: number; tier?: number; id?: string };
}

export const ARENA_SHOP: ArenaShopItem[] = [
  { id: 'essence-10', name: 'Essence Flask', text: '10 Evolution Essence', cost: 60, daily: 3, reward: { kind: 'essence', amount: 10 } },
  { id: 'crystals-5', name: 'Crystal Purse', text: '5 Realm Crystals', cost: 40, daily: 3, reward: { kind: 'crystals', amount: 5 } },
  { id: 'silver-key', name: 'Silver Key', text: 'Opens a Silver chest', cost: 50, daily: 2, reward: { kind: 'key', amount: 1, tier: 2 } },
  { id: 'golden-key', name: 'Golden Key', text: 'Opens a Golden chest', cost: 140, daily: 1, reward: { kind: 'key', amount: 1, tier: 3 } },
  {
    id: 'gladiator-border',
    name: 'Gladiator Border',
    text: 'Exclusive portrait border, only from the Arena',
    cost: 800,
    daily: 1,
    once: true,
    reward: { kind: 'cosmetic', amount: 1, id: 'gladiator-border' },
  },
  {
    id: 'gladiator-title',
    name: 'Title: The Gladiator',
    text: 'A title for your profile, only from the Arena',
    cost: 300,
    daily: 1,
    once: true,
    reward: { kind: 'title', amount: 1, id: 'the-gladiator' },
  },
  {
    id: 'champions-edge',
    name: "Champion's Edge",
    text: 'Exclusive weapon trail: a crimson-gold arc, only from the Arena',
    cost: 1000,
    daily: 1,
    once: true,
    reward: { kind: 'cosmetic', amount: 1, id: 'champions-edge' },
  },
  {
    id: 'colosseum-aura',
    name: 'Colosseum Aura',
    text: 'Exclusive Guardian aura: a ring of embers and laurel light, only from the Arena',
    cost: 1200,
    daily: 1,
    once: true,
    reward: { kind: 'cosmetic', amount: 1, id: 'colosseum-aura' },
  },
];

export function getArenaShopItem(id: string): ArenaShopItem | undefined {
  return ARENA_SHOP.find((i) => i.id === id);
}
