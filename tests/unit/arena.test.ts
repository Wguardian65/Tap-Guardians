import { ALL_GUARDIANS } from '../../src/content/characters';
import { GUARDIAN_KIT_DEFS } from '../../src/content/guardianKits';
import { describe, expect, it } from 'vitest';
import { ARENA, ARENA_SHOP, COMPANION_KITS, teamSynergies, guardianKit, companionStars, guardianStars, leagueOf, makeBot, ratingChange, type ArenaFighter, type ArenaTeam } from '../../src/content/arena';
import { COMPANIONS } from '../../src/content/companions';
import { createRng } from '../../src/core/rng';
import { checksumOf, decodeSave, encodeSave, SAVE_VERSION } from '../../src/persistence/saveFormat';
import { ArenaBattle, ArenaReplay } from '../../src/simulation/arena/ArenaBattle';
import { GameSimulation } from '../../src/simulation/GameSimulation';
import { createInitialState } from '../../src/simulation/state';
import { cloneConfig } from './helpers';

const skill = { tapsPerSecond: 4, reaction: 0.5 };
const c = (id: string, stars = 4, evolution = 1): ArenaFighter => ({ kind: 'companion', id, stars, evolution });
const g = (id = 'ironheart-vanguard', stars = 4): ArenaFighter => ({ kind: 'guardian', id, stars, evolution: 1 });
const team = (...f: ArenaFighter[]): ArenaTeam => ({ name: 't', fighters: f });
const A = team(g(), c('kael-bladeborn'), c('lyra-moonweaver'), c('vex-shadow-archer'));
const B = team(g(), c('thorne-iron-sentinel'), c('seraphina-flamecaller'), c('sylvara-thornwarden'));

describe('Arena content', () => {
  it('gives every companion and every Guardian its own kit', () => {
    for (const comp of COMPANIONS) expect(COMPANION_KITS[comp.id], comp.id).toBeDefined();
    for (const ch of ALL_GUARDIANS) {
      expect(GUARDIAN_KIT_DEFS[ch.id], ch.id).toBeDefined();
      const kit = guardianKit(ch.id);
      expect(kit.id).toBe(`g:${ch.id}`);
      expect(kit.passive.text.length, ch.id).toBeGreaterThan(10);
      expect(kit.ult.text.length, ch.id).toBeGreaterThan(10);
      expect(kit.ult.text, ch.id).not.toMatch(/undefined|NaN/);
      expect(kit.passive.text, ch.id).not.toMatch(/undefined|NaN/);
    }
    expect(new Set(ALL_GUARDIANS.map((c) => guardianKit(c.id).ult.name)).size).toBe(ALL_GUARDIANS.length);
  });

  it('turns progress into a few stars and ratings into leagues', () => {
    expect(companionStars(0, 1)).toBe(0);
    expect(companionStars(1, 1)).toBe(1);
    expect(companionStars(250, 3)).toBe(ARENA.maxStars);
    expect(guardianStars(1, 0)).toBe(1);
    expect(guardianStars(5000, 5)).toBe(ARENA.maxStars);
    expect(leagueOf(1000).id).toBe('bronze');
    expect(leagueOf(1300).id).toBe('gold');
    expect(leagueOf(9999).id).toBe('mythic');
    expect(ratingChange(1000, 1000, 1)).toBe(16);
    expect(ratingChange(1000, 1000, 0)).toBe(-16);
    expect(ratingChange(1000, 1400, 1)).toBeGreaterThan(ratingChange(1000, 1000, 1));
  });

  it('builds the same bot for the same seed, with a front-liner and harder bots for harder offers', () => {
    expect(makeBot(42, 'fair', 1000, 4)).toEqual(makeBot(42, 'fair', 1000, 4));
    for (let s = 1; s < 60; s++) {
      const bot = makeBot(s, 'hard', 1200, 4);
      expect(bot.team.fighters).toHaveLength(4);
      expect(bot.team.fighters[0]!.kind).toBe('guardian');
      expect(bot.team.fighters.slice(1).some((f) => ['tank', 'bruiser', 'striker'].includes(COMPANION_KITS[f.id]!.role))).toBe(true);
    }
    expect(makeBot(7, 'hard', 1000, 4).rating).toBeGreaterThan(makeBot(7, 'easy', 1000, 4).rating);
    expect(makeBot(7, 'fair', 1600, 4).skill.tapsPerSecond).toBeGreaterThan(makeBot(7, 'fair', 900, 4).skill.tapsPerSecond);
  });
});

describe('Arena battle', () => {
  it('is deterministic for a seed', () => {
    const run = () => {
      const b = new ArenaBattle(A, B, { seed: 99, bot: skill, auto: skill });
      b.runToEnd();
      return [b.winner, b.time.toFixed(2), b.units.map((u) => Math.round(u.hp)).join()];
    };
    expect(run()).toEqual(run());
  });

  it('ends with a winner within the time limit', () => {
    for (let seed = 1; seed < 40; seed++) {
      const b = new ArenaBattle(A, B, { seed, bot: skill, auto: skill });
      const w = b.runToEnd();
      expect(b.over).toBe(true);
      expect([0, 1]).toContain(w);
      expect(b.time).toBeLessThanOrEqual(ARENA.fightSeconds + ARENA.stepSeconds);
    }
  });

  it('counts at most the tap cap each second, and taps fill the ultimates', () => {
    const b = new ArenaBattle(A, B, { seed: 1, bot: skill });
    const start = b.units[1]!.energy;
    let counted = 0;
    for (let i = 0; i < 30; i++) if (b.tap()) counted++;
    expect(counted).toBe(ARENA.maxTapsPerSecond);
    expect(b.units[1]!.energy - start).toBeCloseTo(ARENA.maxTapsPerSecond * ARENA.energyPerTap, 6);
    for (let i = 0; i < 25; i++) b.step(); // a little over a second
    expect(b.tap()).toBe(true);
  });

  it('charges ultimates slowly on its own, so a player who never taps still casts', () => {
    const b = new ArenaBattle(A, B, { seed: 2, bot: { tapsPerSecond: 0, reaction: 99 } });
    for (const u of b.units) u.attackTimer = 99;
    const start = b.units[1]!.energy;
    for (let i = 0; i < 20; i++) b.step(); // one second
    expect(b.units[1]!.energy - start).toBeCloseTo(ARENA.energyPerSecond, 3);
  });

  it('makes Easy bots slower and weaker than Hard ones', () => {
    const easy = makeBot(11, 'easy', 1000, 5);
    const hard = makeBot(11, 'hard', 1000, 5);
    expect(easy.skill.tapsPerSecond).toBeLessThan(hard.skill.tapsPerSecond);
    expect(easy.skill.reaction).toBeGreaterThan(hard.skill.reaction);
    const avg = (t: typeof easy) => t.team.fighters.reduce((a, f) => a + f.stars, 0) / 4;
    expect(avg(easy)).toBeLessThan(avg(hard));
  });

  it('casts only a full ultimate, then empties the bar', () => {
    const b = new ArenaBattle(A, B, { seed: 3, bot: { tapsPerSecond: 0, reaction: 99 } });
    expect(b.cast(1)).toEqual([]);
    b.units[1]!.energy = ARENA.energyMax;
    const events = b.cast(1);
    expect(events.some((e) => e.type === 'ult')).toBe(true);
    expect(b.units[1]!.energy).toBe(0);
  });

  it('applies kits: shields, taunts, Unbroken and stuns', () => {
    const b = new ArenaBattle(team(g(), c('lyra-moonweaver'), c('kael-bladeborn'), c('vex-shadow-archer')), team(g(), c('orin-the-unbroken'), c('brannoc-stormhound'), c('thorne-iron-sentinel')), {
      seed: 5,
      bot: { tapsPerSecond: 0, reaction: 99 },
    });
    // Lyra shields every ally.
    b.units[1]!.energy = ARENA.energyMax;
    b.cast(1);
    for (const u of b.side(0)) expect(u.shield).toBeGreaterThan(0);
    // Thorne's taunt pulls every attack onto him.
    const thorne = b.units[7]!;
    thorne.energy = ARENA.energyMax;
    b.cast(7);
    expect(thorne.taunt).toBeGreaterThan(0);
    const targets = new Set<number>();
    for (let i = 0; i < 40; i++) for (const e of b.step()) if (e.type === 'attack' && e.from < 4) targets.add(e.to);
    expect([...targets]).toEqual([7]);
    // Orin survives his first killing blow.
    const orin = b.units[5]!;
    orin.hp = 1;
    orin.shield = 0;
    b.units[2]!.energy = ARENA.energyMax;
    b.units[2]!.atkBuffs.push({ mul: 1000, t: 10 });
    thorne.taunt = 0;
    let survived = false;
    for (let i = 0; i < 200 && !survived; i++) for (const e of b.step()) if (e.type === 'survive' && e.who === 5) survived = true;
    expect(survived).toBe(true);
    expect(orin.alive).toBe(true);
    // Brannoc's ultimate stuns.
    b.units[6]!.energy = ARENA.energyMax;
    const ev = b.cast(6);
    expect(ev.some((e) => e.type === 'stun')).toBe(true);
  });

  it('applies the late companions: Malachar raises the fallen, Aurelion rallies, Bone Ward protects', () => {
    const mine = team(g(), c('malachar-bonewarden'), c('aurelion-sunforged'), c('kael-bladeborn'));
    const b = new ArenaBattle(mine, B, { seed: 6, bot: { tapsPerSecond: 0, reaction: 99 } });
    const kael = b.units[3]!;
    // Kael has fallen.
    kael.hp = 0;
    kael.alive = false;
    kael.diedAt = 1;
    const malachar = b.units[1]!;
    malachar.energy = ARENA.energyMax;
    const raised = b.cast(1);
    expect(raised.some((e) => e.type === 'revive' && e.who === 3)).toBe(true);
    expect(kael.alive).toBe(true);
    expect(kael.hp).toBeCloseTo(kael.maxHp * 0.4, 3);
    // With nobody down, the rite shields instead.
    malachar.energy = ARENA.energyMax;
    expect(b.cast(1).some((e) => e.type === 'shield')).toBe(true);
    // Aurelion's rally lifts every ally's attack.
    b.units[2]!.energy = ARENA.energyMax;
    b.cast(2);
    expect(b.side(0).filter((u) => u.alive).every((u) => u.atkBuffs.some((x) => x.mul === 1.25))).toBe(true);
  });

  it('grows damage in Overtime and decides a timeout by health left', () => {
    const b = new ArenaBattle(A, B, { seed: 8, bot: skill });
    expect(b.overtime).toBe(1);
    b.time = ARENA.fightSeconds;
    expect(b.overtime).toBeCloseTo(ARENA.overtimeMax, 6);
    const t = new ArenaBattle(A, B, { seed: 8, bot: { tapsPerSecond: 0, reaction: 99 } });
    for (const u of t.side(1)) u.hp = u.maxHp * 0.1;
    t.steps = Math.round(ARENA.fightSeconds / ARENA.stepSeconds) - 1;
    for (const u of t.units) u.attackTimer = 99;
    t.step();
    expect(t.over).toBe(true);
    expect(t.winner).toBe(0);
  });
});

function sim(): GameSimulation {
  const cfg = cloneConfig();
  const state = createInitialState(1);
  state.highestStage = 150;
  state.stage = 150;
  for (const id of ['kael-bladeborn', 'lyra-moonweaver', 'thorne-iron-sentinel', 'vex-shadow-archer']) state.companions[id] = 30;
  state.companions['vex-shadow-archer'] = 80;
  let now = Date.parse('2026-12-14T12:00:00Z');
  const s = new GameSimulation({ state, cfg, rng: createRng(2), now: () => now });
  (s as unknown as { setNow: (t: number) => void }).setNow = (t) => (now = t);
  return s;
}

describe('Arena replays and synergies', () => {
  it('plays a recorded fight back to the same result', () => {
    const bot = { tapsPerSecond: 3, reaction: 0.7 };
    const live = new ArenaBattle(A, B, { seed: 77, bot });
    // A scripted player: taps in bursts and casts whatever is ready.
    while (!live.over) {
      if (live.steps % 3 === 0) live.tap();
      for (const u of live.side(0)) if (live.canCast(u.index)) live.cast(u.index);
      live.step();
    }
    expect(live.inputs.length).toBeGreaterThan(30);
    const replay = new ArenaReplay(A, B, 77, bot, live.inputs);
    while (!replay.battle.over) replay.step();
    expect(replay.battle.winner).toBe(live.winner);
    expect(replay.battle.steps).toBe(live.steps);
    expect(replay.battle.units.map((u) => Math.round(u.hp))).toEqual(live.units.map((u) => Math.round(u.hp)));
  });

  it('switches synergies on from roles and applies them', () => {
    const tanks = team(g(), c('thorne-iron-sentinel'), c('orin-the-unbroken'), c('vex-shadow-archer'));
    expect(teamSynergies(tanks).map((x) => x.id)).toContain('shield-wall');
    const balanced = team(g(), c('kael-bladeborn'), c('lyra-moonweaver'), c('seraphina-flamecaller'));
    expect(teamSynergies(balanced).map((x) => x.id)).toContain('balanced');
    const b = new ArenaBattle(balanced, tanks, { seed: 1, bot: skill });
    expect(b.synergies[0]).toContain('balanced');
    expect(b.units[1]!.energy).toBe(10);
    expect(b.units[5]!.takenBuffs.some((x) => x.mul === 0.88)).toBe(true);
  });
});

describe('Arena progression', () => {
  it('opens at stage 100 with three companions', () => {
    const s = sim();
    expect(s.arenaLockReason()).toBeNull();
    s.state.highestStage = 50;
    expect(s.arenaLockReason()).toMatch(/stage 100/);
    s.state.highestStage = 150;
    s.state.companions = { 'kael-bladeborn': 3 };
    expect(s.arenaLockReason()).toMatch(/3 companions/);
  });

  it('fields chosen companions first, then the highest-level ones', () => {
    const s = sim();
    expect(s.arenaCompanions()[0]).toBe('vex-shadow-archer');
    expect(s.setArenaTeam(['lyra-moonweaver', 'thorne-iron-sentinel', 'kael-bladeborn'])).toBe(true);
    expect(s.arenaCompanions()).toEqual(['lyra-moonweaver', 'thorne-iron-sentinel', 'kael-bladeborn']);
    expect(s.setArenaTeam(['lyra-moonweaver', 'morrigan-void-regent', 'kael-bladeborn'])).toBe(false);
    const team = s.arenaTeam();
    expect(team.fighters[0]!.kind).toBe('guardian');
    expect(team.fighters).toHaveLength(4);
  });

  it('spends a daily fight, pays tokens and rating, and refreshes the offers', () => {
    const s = sim();
    const offers = s.arenaOffers().map((o) => o.seed);
    expect(s.arenaFightsLeft()).toBe(ARENA.fightsPerDay);
    expect(s.startArenaFight('hard')).not.toBeNull();
    expect(s.state.arena.pending?.difficulty).toBe('hard');
    expect(s.arenaFightsLeft()).toBe(ARENA.fightsPerDay - 1);
    const r = s.finishArenaFight(true)!;
    expect(r.ratingDelta).toBeGreaterThan(0);
    expect(r.tokens).toBe(ARENA.tokens.win + ARENA.tokens.hardBonus);
    expect(s.state.arena.tokens).toBe(r.tokens);
    expect(s.state.arena.wins).toBe(1);
    expect(s.state.arena.pending).toBeNull();
    expect(s.arenaOffers().map((o) => o.seed)).not.toEqual(offers);
    s.startArenaFight('fair');
    expect(s.finishArenaFight(false)!.tokens).toBe(ARENA.tokens.loss);
    expect(s.state.arena.streak).toBe(0);
    // The daily cap.
    for (let i = 0; i < 20; i++) if (s.startArenaFight('easy')) s.finishArenaFight(false);
    expect(s.arenaFightsLeft()).toBe(0);
    expect(s.startArenaFight('easy')).toBeNull();
  });

  it('sells shop items for tokens within daily limits', () => {
    const s = sim();
    const flask = ARENA_SHOP.find((i) => i.reward.kind === 'essence')!;
    expect(s.buyArena(flask.id)).toBe(false);
    s.state.arena.tokens = 10000;
    const essence = s.state.evolutionEssence;
    for (let i = 0; i < flask.daily; i++) expect(s.buyArena(flask.id)).toBe(true);
    expect(s.buyArena(flask.id)).toBe(false);
    expect(s.state.evolutionEssence).toBe(essence + flask.daily * flask.reward.amount);
    const key = ARENA_SHOP.find((i) => i.reward.kind === 'key')!;
    const keys = s.state.keys[key.reward.tier!] ?? 0;
    expect(s.buyArena(key.id)).toBe(true);
    expect(s.state.keys[key.reward.tier!]).toBe(keys + 1);
  });

  it('saves the Arena, cleans bad data and migrates version 34 saves', () => {
    expect(SAVE_VERSION).toBe(37);
    const s = sim();
    s.state.arena.rating = 1234;
    s.state.arena.tokens = 77;
    s.state.arena.team = ['lyra-moonweaver', 'nobody', 'kael-bladeborn'];
    s.state.arena.pending = { difficulty: 'fair', rating: 1200 };
    s.state.arena.bought = { 'essence-10': 2, fake: 3 };
    const back = decodeSave(encodeSave(s.state), s.cfg.guardian.maxLevel, s.cfg.stage.monstersPerStage).arena;
    expect(back.rating).toBe(1234);
    expect(back.tokens).toBe(77);
    expect(back.team).toEqual(['lyra-moonweaver', 'kael-bladeborn']);
    expect(back.pending).toEqual({ difficulty: 'fair', rating: 1200 });
    expect(back.bought).toEqual({ 'essence-10': 2 });
    const data = { ...JSON.parse(encodeSave(createInitialState())).data };
    delete data.arena;
    const env = { game: 'tap-guardians', version: 34, savedAt: 1, checksum: checksumOf(data), data };
    expect(decodeSave(JSON.stringify(env), s.cfg.guardian.maxLevel, s.cfg.stage.monstersPerStage).arena.rating).toBe(ARENA.startRating);
  });

  it('drops a best-win replay recorded with the old Guardian kits (v36 to v37), keeping the rest', () => {
    const s = sim();
    s.state.arena.rating = 1333;
    const data = { ...JSON.parse(encodeSave(s.state)).data };
    data.arena = { ...data.arena, bestWin: { seed: 5, inputs: [1, 0, 0], player: [], enemy: [], difficulty: 'fair', rating: 1300 } };
    const env = { game: 'tap-guardians', version: 36, savedAt: 1, checksum: checksumOf(data), data };
    const back = decodeSave(JSON.stringify(env), s.cfg.guardian.maxLevel, s.cfg.stage.monstersPerStage).arena;
    expect(back.bestWin).toBeNull();
    expect(back.rating).toBe(1333);
  });
});
