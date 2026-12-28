import { CONSTELLATIONS, constellationCost } from '../../src/content/ascension';
/**
 * Balance sweep (not part of the game build): plays the real simulation headless with many playstyles and seeds, and writes one JSON line per
 * instance. Bundle with esbuild for node and run:
 *   npx esbuild scripts/balance/sim100.ts --bundle --platform=node --format=esm --outfile=sim100.mjs
 *   node sim100.mjs <fromIndex> <toIndex> > out.jsonl
 * Each instance = PROFILES[index % PROFILES.length] with seed `index`.
 */
import { BALANCE } from '../../src/config/balance';
import { ABILITIES } from '../../src/content/abilities';
import { ACHIEVEMENTS } from '../../src/content/achievements';
import { ARCADE_KINDS } from '../../src/content/arcade';
import { CHEST_TIERS } from '../../src/content/chests';
import { COMPANIONS } from '../../src/content/companions';
import { SLASH_TRAILS } from '../../src/content/cosmetics';
import { CRYSTAL_OFFERS } from '../../src/content/crystalShop';
import { SLOTS } from '../../src/content/equipment';
import { PATH_NODES, pathNodeCost } from '../../src/content/paths';
import { createRng } from '../../src/core/rng';
import { Decimal } from '../../src/core/bignum';
import { GameSimulation } from '../../src/simulation/GameSimulation';
import { RAID_BOSSES } from '../../src/content/raids';
import { bestUpgrades, codexBases, codexProgress, itemScore, upgradeCost } from '../../src/systems/equipment';
import { companionDps, companionRecruitCost, companionUpgradeCost } from '../../src/systems/companions';

const STEP = 0.1;

export interface Profile {
  id: string;
  label: string;
  /** Taps per second while playing. */
  tps: number;
  /** Minutes of active play per session, and hours offline between sessions. */
  sessionMin: number;
  offlineHours: number;
  /** Total active minutes simulated. */
  activeMin: number;
  /** How often (seconds) the player manages upgrades. */
  manageEvery: number;
  spend: 'balanced' | 'companions' | 'guardian';
  /** Never acts on the in-game hints (models a player who ignores them). */
  ignoreHints?: boolean;
  abilities: boolean;
  /** Chance to parry each boss wind-up (0 = never). */
  parry: number;
  gear: 'none' | 'basic' | 'grinder';
  /** Minutes stuck on the same best stage before rebirthing (once rebirth is available). 0 = rebirth as soon as allowed. */
  rebirthPatience: number;
  tower: boolean;
  arcade: boolean;
  crystals: 'none' | 'cosmetics' | 'exchange';
  autoTap: boolean;
  skillTree: boolean;
}

export const PROFILES: Profile[] = [
  { id: 'optimizer', label: 'Engaged optimizer', tps: 6, sessionMin: 60, offlineHours: 2, activeMin: 360, manageEvery: 2, spend: 'balanced', abilities: true, parry: 0.8, gear: 'basic', rebirthPatience: 0, tower: true, arcade: true, crystals: 'exchange', autoTap: false, skillTree: true },
  { id: 'casual', label: 'Casual, short sessions', tps: 2, sessionMin: 15, offlineHours: 5, activeMin: 240, manageEvery: 20, spend: 'balanced', abilities: true, parry: 0.3, gear: 'basic', rebirthPatience: 10, tower: false, arcade: true, crystals: 'cosmetics', autoTap: false, skillTree: true },
  { id: 'idle', label: 'Idle / AFK (auto-tap)', tps: 0, sessionMin: 10, offlineHours: 8, activeMin: 180, manageEvery: 30, spend: 'companions', abilities: false, parry: 0, gear: 'basic', rebirthPatience: 20, tower: false, arcade: false, crystals: 'none', autoTap: true, skillTree: true },
  { id: 'tapper', label: 'Tap maniac, Guardian first', tps: 12, sessionMin: 45, offlineHours: 3, activeMin: 300, manageEvery: 3, spend: 'guardian', abilities: true, parry: 0.9, gear: 'basic', rebirthPatience: 0, tower: true, arcade: false, crystals: 'exchange', autoTap: false, skillTree: true },
  { id: 'companions', label: 'Companions only', tps: 4, sessionMin: 40, offlineHours: 3, activeMin: 300, manageEvery: 4, spend: 'companions', abilities: true, parry: 0.5, gear: 'basic', rebirthPatience: 5, tower: false, arcade: true, crystals: 'exchange', autoTap: false, skillTree: true },
  { id: 'grinder', label: 'Gear grinder (salvage + upgrades)', tps: 5, sessionMin: 60, offlineHours: 2, activeMin: 360, manageEvery: 3, spend: 'balanced', abilities: true, parry: 0.7, gear: 'grinder', rebirthPatience: 5, tower: true, arcade: true, crystals: 'exchange', autoTap: false, skillTree: true },
  { id: 'nogear', label: 'Ignores gear (hoards keys)', tps: 6, sessionMin: 60, offlineHours: 2, activeMin: 300, manageEvery: 3, spend: 'balanced', abilities: true, parry: 0.7, gear: 'none', rebirthPatience: 0, tower: false, arcade: false, crystals: 'none', autoTap: false, skillTree: true },
  { id: 'pusher', label: 'Late rebirther (pushes walls)', tps: 6, sessionMin: 90, offlineHours: 2, activeMin: 360, manageEvery: 3, spend: 'balanced', abilities: true, parry: 0.8, gear: 'basic', rebirthPatience: 30, tower: true, arcade: true, crystals: 'exchange', autoTap: false, skillTree: true },
  { id: 'tower', label: 'Tower + Arcade + shop', tps: 5, sessionMin: 45, offlineHours: 3, activeMin: 300, manageEvery: 3, spend: 'balanced', abilities: true, parry: 0.6, gear: 'basic', rebirthPatience: 5, tower: true, arcade: true, crystals: 'cosmetics', autoTap: false, skillTree: true },
  { id: 'minimal', label: 'No abilities, no parry, no skill tree', tps: 6, sessionMin: 60, offlineHours: 2, activeMin: 300, manageEvery: 3, spend: 'balanced', abilities: false, parry: 0, gear: 'basic', rebirthPatience: 0, tower: false, arcade: false, crystals: 'none', autoTap: false, skillTree: false },
];

const NODE_WEIGHT: Record<string, number> = {
  allDamage: 1, tapDamage: 0.5, companionDamage: 0.5, goldGain: 0.6, attackSpeed: 0.5, critDamage: 0.2, critChance: 0.2, startStage: 0.0005, abilityPower: 0.1,
};

function spendSkillPoints(sim: GameSimulation): number {
  let bought = 0;
  for (let guard = 0; guard < 500; guard++) {
    let best: { id: string; score: number } | null = null;
    for (const node of PATH_NODES) {
      if (!sim.pathNodeAvailable(node.id)) continue;
      const cost = pathNodeCost(node, sim.state.paths[node.id] ?? 0);
      if (cost > sim.skillPointsAvailable) continue;
      const score = (node.perLevel * (NODE_WEIGHT[node.stat] ?? 0.05)) / cost;
      if (!best || score > best.score) best = { id: node.id, score };
    }
    if (!best) return bought;
    if (sim.upgradePathNode(best.id)) bought++;
    else return bought;
  }
  return bought;
}

const ASCEND_AT = Number(process.env.ASCEND_AT ?? 0);
const ASCEND_MAX = Number(process.env.ASCEND_MAX ?? 99);
const STAR_WEIGHT: Record<string, number> = { starfire: 1, 'celestial-bond': 0.35, 'stellar-wealth': 0.6, 'star-harvest': 0.5, 'astral-edge': 0.15, 'comet-path': 0.3 };

function spendStars(sim: GameSimulation): void {
  for (let guard = 0; guard < 500; guard++) {
    let best: { id: string; score: number } | null = null;
    for (const def of CONSTELLATIONS) {
      if (sim.constellationLockReason(def.id) !== null) continue;
      const score = (STAR_WEIGHT[def.id] ?? 0.1) / constellationCost(def, sim.state.constellations[def.id] ?? 0);
      if (!best || score > best.score) best = { id: def.id, score };
    }
    if (!best || !sim.buyConstellation(best.id)) return;
  }
}

function spendGold(sim: GameSimulation, p: Profile, m: Metrics) {
  const s = sim.state;
  const before = s.gold;
  // A Guardian-first player still follows the "companions are falling behind" hint after a failed boss.
  if (process.env.HT && s.bossFailed && sim.companionsFallingBehind) m.hintTicks = (m.hintTicks ?? 0) + 1;
  // After the first hint (shown on a failed boss), they keep their companions from falling behind again.
  if (p.spend === 'guardian' && !p.ignoreHints && s.bossFailed && sim.companionsFallingBehind) m.hintSeenAtMin ??= m.activeMin;
  const hinted = p.spend === 'guardian' && m.hintSeenAtMin !== undefined && sim.companionsFallingBehind;
  const doCompanions = p.spend !== 'guardian' || hinted;
  // Companion Evolutions: evolve as soon as the level and gold allow (EVO=0 turns this off for comparisons).
  if (doCompanions && process.env.EVO !== '0') {
    for (const c of COMPANIONS) if (sim.evolutionLockReason(c.id) === null && sim.evolveCompanion(c.id)) m.evolvedAt.push(`${Math.round(m.activeMin)}:${c.id.split('-')[0]}${sim.evolutionOf(c.id)}`);
  }
  for (let guard = 0; guard < (hinted ? 200 : 60) && doCompanions; guard++) {
    if (hinted && !sim.companionsFallingBehind) break;
    const next = COMPANIONS.find((c) => !s.companions[c.id]);
    let acted = false;
    if (next && s.gold.gte(companionRecruitCost(next, sim.cfg)) && sim.recruitCompanion(next.id)) acted = true;
    if (!acted) {
      let best: { id: string; value: number } | null = null;
      for (const c of COMPANIONS) {
        const level = s.companions[c.id];
        if (!level) continue;
        const cost = companionUpgradeCost(c, level, sim.cfg);
        if (s.gold.mul(p.spend === 'companions' || hinted ? 1 : 0.5).lt(cost)) continue;
        const evo = sim.evolutionOf(c.id);
        const value = companionDps(c, level + 1, sim.cfg, evo).sub(companionDps(c, level, sim.cfg, evo)).div(cost).toNumber();
        if (!best || value > best.value) best = { id: c.id, value };
      }
      if (best && sim.upgradeCompanion(best.id)) acted = true;
    }
    if (!acted) break;
  }
  if (p.spend === 'companions') {
    // Only the Guardian levels that gate companions or abilities: keep the Guardian at a small share of spending.
    const q = sim.quoteGuardian(1);
    if (q && q.affordable && q.cost.lt(s.gold.mul(0.05))) sim.buyGuardianLevels(1);
  } else {
    sim.buyGuardianLevels('max');
    if (p.spend === 'guardian') {
      // A Guardian-first player still recruits companions when they are cheap next to the gold on hand.
      const next = COMPANIONS.find((c) => !s.companions[c.id]);
      if (next && companionRecruitCost(next, sim.cfg).lt(s.gold.mul(0.1))) sim.recruitCompanion(next.id);
    }
  }
  if (p.abilities) {
    for (const ability of ABILITIES) {
      for (let i = 0; i < 20; i++) {
        const quote = sim.quoteAbility(ability.id);
        if (!quote || !quote.affordable) break;
        if (quote.level > 0 && quote.cost.gt(sim.state.gold.mul(0.2))) break;
        sim.buyAbility(ability.id);
      }
    }
  }
  m.goldSpent += Math.max(0, before.sub(s.gold).log10());
}

function manageGear(sim: GameSimulation, p: Profile, m: Metrics) {
  const s = sim.state;
  if (p.gear === 'none') return;
  if (p.gear === 'grinder' && !s.autoSalvage.enabled) sim.setAutoSalvage({ enabled: true, maxRarity: 1 });
  const pityBefore = [...s.chestPity];
  const keysBefore = [...s.keys];
  const items = sim.openAllChests();
  if (items.length) {
    m.chestsOpened += items.length;
    for (const item of items) m.rarityFound[item.rarity] = (m.rarityFound[item.rarity] ?? 0) + 1;
    for (let t = 0; t < CHEST_TIERS.length; t++) {
      const pity = sim.cfg.gear.pity[t];
      const opened = Math.floor((keysBefore[t] - s.keys[t]) / CHEST_TIERS[t].keysRequired);
      if (pity && opened > 0 && pityBefore[t] + opened >= pity.after && s.chestPity[t] < pityBefore[t] + opened - pity.after + 1) m.pityHits++;
    }
  }
  for (const item of bestUpgrades(s.inventory, s.equipped)) sim.equipItem(item.uid);
  if (p.gear === 'grinder') {
    // Salvage everything weak, then pour Dust into the strongest worn piece, cheapest upgrade first.
    const r = sim.salvageUnlocked(2);
    m.dustEarned += r.dust;
    for (let guard = 0; guard < 200; guard++) {
      const worn = SLOTS.map((slot) => s.equipped[slot]).filter((i): i is NonNullable<typeof i> => !!i);
      const target = worn
        .map((item) => ({ item, cost: upgradeCost(item, sim.cfg) }))
        .filter((x): x is { item: typeof x.item; cost: number } => x.cost !== null && x.cost <= s.gearDust)
        .sort((a, b) => a.cost - b.cost)[0];
      if (!target) break;
      if (!sim.upgradeItem(target.item.uid)) break;
      m.dustSpent += target.cost;
      m.upgrades++;
      m.maxPlus = Math.max(m.maxPlus, target.item.plus ?? 0);
    }
    if (s.loadouts[0] === null) sim.saveLoadout(0);
  } else if (s.inventory.length > 120) {
    sim.sellUnlocked(3);
  }
  m.codexFound = codexProgress(s.codex).found;
  for (let i = 0; i < sim.cfg.gear.codexMilestones.length; i++) if (sim.claimCodexMilestone(i)) m.codexClaims++;
}

function claimRewards(sim: GameSimulation, m: Metrics) {
  for (const period of ['daily', 'weekly'] as const) {
    for (const entry of sim.questBoard(period)) {
      if (entry.progress >= entry.quest.target && !entry.claimed && sim.claimQuest(period, entry.quest.id)) m.questsClaimed++;
    }
  }
  for (const a of ACHIEVEMENTS) if (sim.claimAchievement(a.id)) m.achievements++;
  if (sim.claimDaily()) m.dailies++;
  // Seasonal event (only while one runs: SEASON=1 starts the clock on the first day of Frostfall Christmas).
  if (sim.openSeasonPresent()) m.seasonPresents = (m.seasonPresents ?? 0) + 1;
  for (let i = 0; i < 40; i++) sim.claimSeasonMilestone(i);
  while (sim.claimSeasonBonus()) m.seasonBonus = (m.seasonBonus ?? 0) + 1;
}

/**
 * A practice Raid attempt on a throwaway copy of the player's game, played at the profile's tap rate (with abilities
 * when the profile uses them): the Raid Points this player would score right now.
 */
function raidProbe(sim: GameSimulation, p: Profile, rng: () => number): number {
  // RAWRAID=1: no point cap and an unkillable boss, to see the raw score.
  const cfg = process.env.RAWRAID ? { ...sim.cfg, raid: { ...sim.cfg.raid, maxPoints: 1e12, hpMultiplier: 1e9 } } : sim.cfg;
  const copy = new GameSimulation({ state: structuredClone(sim.state), cfg, rng, now: () => Date.parse('2026-06-01T08:00:00Z') });
  copy.start();
  if (!copy.startRaid(RAID_BOSSES[0].id, 1, null)) return -1;
  const dt = 0.1;
  let debt = 0;
  for (let t = 0; t < 40 && copy.state.raid; t += dt) {
    debt += p.tps * dt;
    while (debt >= 1) {
      copy.tap();
      debt -= 1;
    }
    if (p.abilities && Math.round(t * 10) % 10 === 0) for (const a of ABILITIES) copy.useAbility(a.id);
    copy.tick(dt);
  }
  return copy.state.lastRaid?.points ?? -1;
}

function spendCrystals(sim: GameSimulation, p: Profile, m: Metrics) {
  const s = sim.state;
  if (p.crystals === 'none') return;
  const before = s.realmCrystals.toNumber();
  for (const trail of SLASH_TRAILS) {
    if (trail.cost <= 0 || trail.season || s.cosmetics.owned.includes(trail.id)) continue;
    if (s.realmCrystals.gte(trail.cost) && (p.crystals === 'cosmetics' || s.realmCrystals.gte(trail.cost * 3))) sim.buySlashTrail(trail.id);
  }
  if (p.crystals === 'exchange') {
    for (const offer of ['golden-key', 'silver-key', 'bronze-bundle', 'stage-skip', 'arcade-refill']) {
      const def = CRYSTAL_OFFERS.find((o) => o.id === offer);
      if (!def || s.realmCrystals.lt(def.cost + 20)) continue;
      if (sim.buyCrystalOffer(offer)) m.offersBought[offer] = (m.offersBought[offer] ?? 0) + 1;
    }
  }
  m.crystalsSpent += Math.max(0, before - s.realmCrystals.toNumber());
}

function playArcade(sim: GameSimulation, p: Profile, rng: () => number, m: Metrics) {
  if (!p.arcade) return;
  for (let guard = 0; guard < 10 && sim.canStartArcade(); guard++) {
    const kind = ARCADE_KINDS[Math.floor(rng() * ARCADE_KINDS.length)];
    if (!sim.startArcade(kind)) break;
    sim.finishArcade(kind, 0.4 + rng() * 0.6);
    m.arcadePlays++;
  }
}

function pushTower(sim: GameSimulation, p: Profile, m: Metrics, clock: { t: number }) {
  for (const mode of ['normal', 'hard', 'mythic'] as const) {
    if (!sim.canStartTower(mode)) continue;
    const startBest = sim.state.towers[mode].best;
    sim.startTower(mode);
    let tapDebt = 0;
    for (let t = 0; t < 20 * 60 && sim.state.tower; t += STEP) {
      sim.tick(STEP);
      clock.t += STEP * 1000;
      tapDebt += STEP * Math.max(p.tps, 3);
      while (tapDebt >= 1) {
        tapDebt -= 1;
        sim.tap();
      }
      if (Math.round(t * 10) % 10 === 0) for (const a of ABILITIES) sim.useAbility(a.id);
      if (sim.state.tower?.finished) break;
    }
    if (sim.state.tower) sim.leaveTower();
    m.towerBest[mode] = sim.state.towers[mode].best;
    m.towerRuns++;
    m.towerFloorsGained += Math.max(0, sim.state.towers[mode].best - startBest);
  }
}

interface Metrics {
  timeline?: Array<Record<string, number | number[]>>;
  profile: string;
  seed: number;
  activeMin: number;
  offlineHours: number;
  highestStage: number;
  rebirths: number;
  rebirthAtMin: number[];
  ascendAtMin: number[];
  /** Highest companion level and how many companions were at least level 100 / 300 / 600, at each Rebirth. */
  companionLevelsAtRebirth: string[];
  /** Active minute of each evolution, as companion:tier. */
  evolvedAt: string[];
  rebirthStage: number[];
  marks: Record<number, number>;
  /** Longest stretch (minutes) without a new best stage, and where. */
  longestWallMin: number;
  longestWallStage: number;
  walls: { stage: number; min: number }[];
  bossFails: number;
  /** Boss fights started (attempts). */
  bossKills: number;
  guardianFightMin: number[];
  parries: number;
  goldSpent: number;
  companions: number;
  guardianLevel: number;
  chestsOpened: number;
  rarityFound: Record<number, number>;
  pityHits: number;
  keysHeld: number[];
  dustEarned: number;
  dustSpent: number;
  upgrades: number;
  maxPlus: number;
  codexFound: number;
  codexTotal: number;
  codexClaims: number;
  crystalsEarned: number;
  crystalsSpent: number;
  offersBought: Record<string, number>;
  cosmetics: number;
  towerBest: Record<string, number>;
  towerRuns: number;
  towerFloorsGained: number;
  arcadePlays: number;
  questsClaimed: number;
  achievements: number;
  dailies: number;
  skillNodes: number;
  offlineGoldLog10: number[];
  offlineGoldShare?: number;
  tapShare: Record<number, number>;
  tapMult: Record<number, number>;
  towerReason?: string | null;
  /** Active minute when a Guardian-first bot first saw the "companions are falling behind" hint. */
  hintSeenAtMin?: number;
  /** Management ticks on which the hint would show (a failed boss while companions are the better buy). */
  hintTicks?: number;
  seasonPresents?: number;
  seasonBonus?: number;
  /** Snowflakes earned by these active minutes (SEASON=1 only). */
  seasonAt?: Record<string, number>;
  seasonFromKills?: number;
  seasonDays?: number;
  error?: string;
}

export function runInstance(index: number): Metrics {
  const base = PROFILES[index % PROFILES.length];
  // OVERRIDE='{"tps":12}' runs a controlled variant of every profile with the same seeds.
  const over: Profile = process.env.OVERRIDE ? { ...base, ...JSON.parse(process.env.OVERRIDE), id: `${base.id}+` } : base;
  // DAYS=<n> sets the active minutes to what the profile's session rhythm fits into n calendar days.
  const p: Profile = process.env.DAYS
    ? { ...over, activeMin: Math.round((Number(process.env.DAYS) * 1440 * over.sessionMin) / (over.sessionMin + over.offlineHours * 60)) }
    : over;
  const startT = Date.parse(process.env.SEASON ? '2026-12-13T08:00:00Z' : '2026-06-01T08:00:00Z');
  const seed = 1000 + index;
  const rng = createRng(seed * 7 + 3);
  const clock = { t: startT };
  // FLOW=0 turns off combo, weak points, Elites, boss tricks and companion teams, to compare against.
  const sim = new GameSimulation({ rng: createRng(seed), now: () => clock.t, bossTells: true, battleFlow: process.env.FLOW !== '0' });
  sim.start();
  const m: Metrics = {
    profile: p.id, seed, activeMin: 0, offlineHours: 0, highestStage: 1, rebirths: 0, rebirthAtMin: [], ascendAtMin: [], companionLevelsAtRebirth: [], evolvedAt: [], rebirthStage: [], marks: {},
    longestWallMin: 0, longestWallStage: 0, walls: [], bossFails: 0, bossKills: 0, guardianFightMin: [], parries: 0, goldSpent: 0,
    companions: 0, guardianLevel: 1, chestsOpened: 0, rarityFound: {}, pityHits: 0, keysHeld: [], dustEarned: 0, dustSpent: 0, upgrades: 0,
    maxPlus: 0, codexFound: 0, codexTotal: codexBases().length, codexClaims: 0, crystalsEarned: 0, crystalsSpent: 0, offersBought: {},
    cosmetics: 0, towerBest: {}, towerRuns: 0, towerFloorsGained: 0, arcadePlays: 0, questsClaimed: 0, achievements: 0, dailies: 0,
    skillNodes: 0, offlineGoldLog10: [], tapShare: {}, tapMult: {},
  };
  sim.events.on('bossFailed', () => m.bossFails++);
  sim.events.on('bossStarted', () => m.bossKills++);
  sim.events.on('autoSalvaged', ({ dust }) => (m.dustEarned += dust));
  let lastCrystals = 0;
  let offlineGold = new Decimal(0);
  sim.setAutoBoss(true);
  if (p.autoTap) sim.setAutoTap(true);

  let bestStage = 1;
  let bestAt = 0;
  let runPeak = 1;
  let runPeakAt = 0;
  let realmFightStart: number | null = null;
  let tapDebt = 0;
  let manageClock = 0;
  let parriedUid = -1;
  let aimedId = -1;
  let sessionLeft = p.sessionMin * 60;
  const total = p.activeMin * 60;

  try {
    for (let t = 0; t < total; t += STEP) {
      sim.tick(STEP);
      clock.t += STEP * 1000;
      tapDebt += STEP * p.tps;
      while (tapDebt >= 1) {
        tapDebt -= 1;
        // A player who parries well also spots weak points well.
        const spot = sim.flow?.weakPoint;
        const aimed = !!spot && spot.id !== aimedId && spot.window - spot.timeLeft >= 0.5;
        if (aimed) aimedId = spot.id;
        sim.tap({ weakPoint: aimed && rng() < p.parry });
      }
      const tell = sim.bossTell;
      if (tell && tell.windup > 0 && tell.uid !== parriedUid) {
        parriedUid = tell.uid;
        if (rng() < p.parry && sim.parryBoss()) m.parries++;
      }
      if (tell && tell.windup <= 0) parriedUid = -1;

      manageClock += STEP;
      if (manageClock >= p.manageEvery) {
        manageClock = 0;
        spendGold(sim, p, m);
        manageGear(sim, p, m);
        claimRewards(sim, m);
        if (p.abilities) for (const ability of ABILITIES) sim.useAbility(ability.id);
        if (sim.state.bossFailed && sim.canChallengeBoss && sim.state.farmKillsSinceFail >= 3) sim.challengeBoss();
        const c = sim.state.realmCrystals.toNumber();
        if (c > lastCrystals) m.crystalsEarned += c - lastCrystals;
        spendCrystals(sim, p, m);
        lastCrystals = sim.state.realmCrystals.toNumber();
      }

      const stage = sim.state.stage;
      const minutes = t / 60;
      if (process.env.SEASON) {
        for (const mark of [30, 60, 120, 240, 360]) {
          if (minutes >= mark && (m.seasonAt ??= {})[mark] === undefined) m.seasonAt![mark] = sim.state.seasonEvent?.earned ?? 0;
        }
      }
      for (const mark of [10, 25, 50, 75, 100, 150, 200, 250, 300]) {
        if (m.marks[mark] === undefined && sim.state.highestStage >= mark) {
          m.marks[mark] = +minutes.toFixed(1);
          // Share of damage per second that comes from tapping (at this player's tap rate) versus companions.
          const g = sim.guardianStats;
          const tapDps = g.tapDamage.mul(1 + g.critChance * (g.critMultiplier - 1)).mul(Math.max(p.tps, p.autoTap ? 1 : 0));
          const ally = COMPANIONS.filter((c) => sim.state.companions[c.id]).reduce((sum, c) => sum.add(sim.companionDps(c.id)), new Decimal(0));
          const total = tapDps.add(ally);
          m.tapShare[mark] = total.gt(0) ? +tapDps.div(total).toNumber().toFixed(3) : 0;
          m.tapMult[mark] = +sim.modifiers.tapDamageMultiplier.toNumber().toFixed(2);
        }
      }
      if (stage === BALANCE.rebirth.stage && realmFightStart === null) realmFightStart = minutes;
      if (sim.state.highestStage > bestStage) {
        const wall = minutes - bestAt;
        if (wall >= 5) m.walls.push({ stage: bestStage, min: +wall.toFixed(1) });
        if (wall > m.longestWallMin) {
          m.longestWallMin = +wall.toFixed(1);
          m.longestWallStage = bestStage;
        }
        if (realmFightStart !== null && bestStage === BALANCE.rebirth.stage) {
          m.guardianFightMin.push(+(minutes - realmFightStart).toFixed(1));
          realmFightStart = null;
        }
        bestStage = sim.state.highestStage;
        bestAt = minutes;
      }

      // The current run's progress: a run that is still climbing is not stuck, even below the best stage ever.
      if (sim.state.stage > runPeak) {
        runPeak = sim.state.stage;
        runPeakAt = minutes;
      }

      // Rebirth decision: once allowed, when this run has stopped climbing (patience minutes without a new stage; at
      // least 2, so even "rebirth as soon as allowed" players finish the push they are on). Measuring from the best
      // stage ever instead (as this script once did) made bots Rebirth again minutes after each Rebirth, before the
      // new run could climb back, and showed weeks-long walls that real players would not hit.
      const preview = sim.rebirthPreview();
      if (preview.allowed) {
        const stuck = minutes - runPeakAt;
        const patience = Math.max(2, p.rebirthPatience);
        if (stuck >= patience) {
          const stuckStage = bestStage;
          if (stuck >= 5) m.walls.push({ stage: stuckStage, min: +stuck.toFixed(1) });
          if (stuck > m.longestWallMin) {
            m.longestWallMin = +stuck.toFixed(1);
            m.longestWallStage = stuckStage;
          }
          // Try the Tower at peak power, just before resetting.
          if (p.tower) pushTower(sim, p, m, clock);
          {
            const lv = Object.values(sim.state.companions);
            const mx = lv.length ? Math.max(...lv) : 0;
            m.companionLevelsAtRebirth.push(`${mx}/${lv.filter((l) => l >= 100).length}/${lv.filter((l) => l >= 300).length}/${lv.filter((l) => l >= 600).length}`);
          }
          if (sim.rebirth()) {
            m.rebirths++;
            m.rebirthAtMin.push(+minutes.toFixed(1));
            m.rebirthStage.push(stuckStage);
            // Ascension (opt-in: ASCEND_AT=<Rebirths> in the environment) — Ascend, then spend the Stars greedily.
            // Ascends ASCEND_AT Rebirths past each Ascension's requirement (ASCEND_AT=12 ascends as soon as allowed).
            if (ASCEND_AT > 0 && sim.ascensionPreview().allowed && sim.state.rebirths >= sim.ascensionPreview().requiredRebirths + ASCEND_AT - 12 && sim.state.ascensions < ASCEND_MAX && sim.ascend()) {
              m.ascendAtMin.push(+minutes.toFixed(1));
              spendStars(sim);
            }
            if (p.skillTree) m.skillNodes += spendSkillPoints(sim);
            bestStage = sim.state.highestStage;
            bestAt = minutes;
            runPeak = sim.state.stage;
            runPeakAt = minutes;
            realmFightStart = null;
          }
        }
      }

      sessionLeft -= STEP;
      if (sessionLeft <= 0 && t + STEP < total) {
        sessionLeft = p.sessionMin * 60;
        playArcade(sim, p, rng, m);
        const goldBefore = sim.state.gold;
        const secs = p.offlineHours * 3600;
        clock.t += secs * 1000;
        sim.applyOffline(secs);
        m.offlineHours += p.offlineHours;
        if (process.env.TIMELINE) {
          const st = sim.state;
          const ev = Object.values(st.evolutions);
          m.timeline ??= [];
          m.timeline.push({
            day: +((clock.t - startT) / 86_400_000).toFixed(2),
            act: Math.round(t / 60),
            best: st.highestStage,
            reb: st.rebirths + st.pastRebirths,
            asc: st.ascensions,
            evo2: ev.filter((x) => x >= 2).length,
            evo3: ev.filter((x) => x >= 3).length,
            tw: [st.towers.normal.best, st.towers.hard.best, st.towers.mythic.best],
            crys: Math.floor(st.realmCrystals.toNumber()),
            ses: st.seasonEvent?.earned ?? 0,
            gl: st.guardianLevel,
            cos: st.cosmetics.owned.length,
            ess: st.evolutionEssence,
            ...(process.env.RAIDPROBE ? { raid: raidProbe(sim, p, rng) } : {}),
          });
        }
        const gain = sim.state.gold.sub(goldBefore);
        if (gain.gt(0)) {
          m.offlineGoldLog10.push(+gain.log10().toFixed(2));
          offlineGold = offlineGold.add(gain);
        }
      }
    }
  } catch (e) {
    m.error = String(e);
  }
  const s = sim.state;
  m.activeMin = p.activeMin;
  m.offlineGoldShare = s.stats.totalGoldEarned.gt(0) ? +offlineGold.div(s.stats.totalGoldEarned).toNumber().toFixed(3) : 0;
  m.towerReason = s.lastTower?.reason ?? null;
  m.highestStage = s.highestStage;
  if (process.env.SEASON) {
    const ev = s.seasonEvent;
    m.seasonFromKills = ev ? ev.earned - ev.presentsOpened * sim.cfg.season.presentReward : 0;
    m.seasonDays = +((clock.t - Date.parse('2026-12-13T08:00:00Z')) / 86_400_000).toFixed(1);
  }
  m.companions = Object.keys(s.companions).length;
  m.guardianLevel = s.guardianLevel;
  m.keysHeld = [...s.keys];
  m.cosmetics = s.cosmetics.owned.length;
  m.codexFound = codexProgress(s.codex).found;
  m.codexTotal = codexProgress(s.codex).total;
  m.maxPlus = Math.max(m.maxPlus, ...SLOTS.map((slot) => s.equipped[slot]?.plus ?? 0));
  void itemScore;
  return m;
}

const [from, to] = [Number(process.argv[2] ?? 0), Number(process.argv[3] ?? PROFILES.length)];
for (let i = from; i < to; i++) {
  const started = Date.now();
  const m = runInstance(i);
  process.stdout.write(JSON.stringify({ ...m, wallMs: Date.now() - started }) + '\n');
}
