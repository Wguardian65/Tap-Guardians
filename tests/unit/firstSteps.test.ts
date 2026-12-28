import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/config/balance';
import { FIRST_STEP_IDS, MENU_PLACES } from '../../src/content/firstSteps';
import { audienceOf, LIVE_HOST, type AudienceSignals } from '../../src/cloud/audience';
import { Decimal } from '../../src/core/bignum';
import { createRng } from '../../src/core/rng';
import { wireFirstSteps } from '../../src/game/firstSteps';
import { checksumOf, decodeSave, encodeSave, toSaveData } from '../../src/persistence/saveFormat';
import { reviewDue } from '../../src/platform/review';
import { comingUp, restHintDue } from '../../src/simulation/comingUp';
import { GameSimulation } from '../../src/simulation/GameSimulation';
import { createInitialState, type GameState } from '../../src/simulation/state';

function wired(edit: (s: GameState) => void = () => undefined): GameSimulation {
  const state = createInitialState();
  edit(state);
  const sim = new GameSimulation({ state, rng: createRng(7) });
  wireFirstSteps(sim);
  sim.start();
  return sim;
}
const decode = (raw: string) => decodeSave(raw, 1_000_000, 10);

describe('first steps', () => {
  it('pays the first level up and the first hire once each', () => {
    const sim = wired((s) => (s.gold = new Decimal(1000)));
    const reward = sim.firstStepReward('level').gold;
    const cost = sim.quoteGuardian(1).cost;
    sim.buyGuardianLevels(1);
    expect(sim.state.gold.eq(new Decimal(1000).sub(cost).add(reward))).toBe(true);
    const before = sim.state.gold;
    const cost2 = sim.quoteGuardian(1).cost;
    sim.buyGuardianLevels(1);
    expect(sim.state.gold.eq(before.sub(cost2))).toBe(true);
    sim.recruitCompanion('kael-bladeborn');
    expect(sim.state.onboarding.paid).toEqual(['level', 'hire']);
  });

  it('gives exactly one Wooden Chest of keys for the first boss, and opening it pays too', () => {
    const sim = wired();
    sim.events.emit('stageAdvanced', { from: 1, to: 2, realmChanged: false, newHighest: true });
    expect(sim.state.keys[0]).toBe(3);
    sim.events.emit('stageAdvanced', { from: 2, to: 3, realmChanged: false, newHighest: true });
    expect(sim.state.keys[0]).toBe(3);
    const crystals = sim.state.realmCrystals;
    expect(sim.openChest(0, 1).length).toBe(1);
    expect(sim.state.realmCrystals.sub(crystals).toNumber()).toBe(BALANCE.firstSteps.chest.crystals);
  });

  it('pays the first rare item once', () => {
    const sim = wired();
    const paid: string[] = [];
    sim.events.on('firstStep', ({ id }) => paid.push(id));
    const item = { rarity: 2 } as never;
    sim.events.emit('chestOpened', { tier: 0, items: [item] });
    sim.events.emit('chestOpened', { tier: 0, items: [item] });
    expect(paid).toEqual(['chest', 'rare']);
    expect(sim.state.gearDust).toBe(BALANCE.firstSteps.rare.gearDust);
  });
});

describe('the menu opens as you climb', () => {
  it('starts with Today and the Journal, opens places by stage and keeps them open', () => {
    const sim = wired();
    expect(sim.state.onboarding.menuOpen).toEqual(['today', 'journal']);
    const opened: string[] = [];
    sim.events.on('menuOpened', ({ ids }) => opened.push(...ids));
    sim.state.highestStage = 3;
    sim.openMenuPlaces(true);
    expect(opened).toEqual(['shop']);
    expect(sim.state.onboarding.menuNew).toEqual(['shop']);
    sim.visitMenuPlace('shop');
    expect(sim.state.onboarding.menuNew).toEqual([]);
    sim.openMenuPlaces(true);
    expect(opened).toEqual(['shop']);
  });

  it('opens quietly on load, and everything after a Rebirth', () => {
    const sim = wired((s) => (s.rebirths = 1));
    expect([...sim.state.onboarding.menuOpen].sort()).toEqual([...MENU_PLACES].sort());
    expect(sim.state.onboarding.menuNew).toEqual([]);
  });
});

describe('save version 45', () => {
  it('round-trips', () => {
    const s = createInitialState();
    s.onboarding = { paid: ['level', 'boss'], menuOpen: ['today', 'shop'], menuNew: ['shop'], tips: ['combo'] };
    expect(decode(encodeSave(s)).onboarding).toEqual(s.onboarding);
  });

  const v44 = (edit: (s: GameState) => void) => {
    const s = createInitialState();
    edit(s);
    const data = toSaveData(s) as unknown as Record<string, unknown>;
    delete data.onboarding;
    return decode(JSON.stringify({ game: 'tap-guardians', version: 44, savedAt: 1, checksum: checksumOf(data), data }));
  };

  it('keeps the whole menu, with no New tags or first-time rewards, for anyone already playing', () => {
    const back = v44((s) => (s.stats.taps = 5));
    expect(back.onboarding).toEqual({ paid: [...FIRST_STEP_IDS], menuOpen: [...MENU_PLACES], menuNew: [], tips: [] });
  });

  it('starts an untouched older save like a new player', () => {
    expect(v44(() => undefined).onboarding).toEqual({ paid: [], menuOpen: [], menuNew: [], tips: [] });
  });
});

describe('what is waiting next time', () => {
  it('promises exactly the offline gold that is then paid', () => {
    const sim = wired((s) => (s.companions = { 'kael-bladeborn': 5 }));
    const up = comingUp(sim);
    const report = sim.applyOffline(sim.offlineCapNow())!;
    expect(up.offline!.gold.eq(report.gold.floor())).toBe(true);
    expect(up.unlock).toMatchObject({ label: 'Shop', stagesLeft: 2 });
  });

  it("shows today's reward until it is claimed, then tomorrow's", () => {
    const sim = wired();
    expect(comingUp(sim).daily).toMatchObject({ ready: true, day: 1 });
    sim.claimDaily();
    expect(comingUp(sim).daily).toMatchObject({ ready: false, day: 2 });
  });

  it('hints at a rest only late in a stalled visit, once a day', () => {
    const cfg = BALANCE.restHint;
    expect(restHintDue({ visitSeconds: 700, stalledSeconds: 200, shownToday: false }, cfg)).toBe(true);
    expect(restHintDue({ visitSeconds: 700, stalledSeconds: 200, shownToday: true }, cfg)).toBe(false);
    expect(restHintDue({ visitSeconds: 500, stalledSeconds: 200, shownToday: false }, cfg)).toBe(false);
    expect(restHintDue({ visitSeconds: 700, stalledSeconds: 60, shownToday: false }, cfg)).toBe(false);
  });
});

describe('rating prompt and session labels', () => {
  it('asks once, then waits', () => {
    const day = 86_400_000;
    expect(reviewDue(0, 1000 * day)).toBe(true);
    expect(reviewDue(1000 * day, 1050 * day)).toBe(false);
    expect(reviewDue(1000 * day, 1121 * day)).toBe(true);
  });

  it('tells real players from test runs', () => {
    const base: AudienceSignals = { native: null, standalone: false, host: LIVE_HOST, webdriver: false, virtualDevice: false, tester: false };
    expect(audienceOf(base)).toEqual({ platform: 'web', test: false });
    expect(audienceOf({ ...base, standalone: true })).toEqual({ platform: 'web_installed', test: false });
    expect(audienceOf({ ...base, native: 'ios', host: 'localhost' })).toEqual({ platform: 'ios', test: false });
    expect(audienceOf({ ...base, native: 'ios', virtualDevice: true }).test).toBe(true);
    expect(audienceOf({ ...base, host: 'tapguardians-git-x.vercel.app' }).test).toBe(true);
    expect(audienceOf({ ...base, webdriver: true }).test).toBe(true);
    expect(audienceOf({ ...base, tester: true }).test).toBe(true);
  });
});

describe('a new player always has something new soon', () => {
  it('never goes more than two and a half minutes without a first or an unlock in the first ten minutes', () => {
    const sim = wired();
    const at: number[] = [0];
    let t = 0;
    sim.events.on('firstStep', () => at.push(t));
    sim.events.on('menuOpened', () => at.push(t));
    let tap = 0;
    let think = 0;
    for (; t < 600; t += 1 / 30) {
      sim.tick(1 / 30);
      tap += 1 / 30;
      think += 1 / 30;
      if (tap >= 0.25) {
        tap = 0;
        sim.tap();
      }
      if (think >= 2) {
        think = 0;
        sim.recruitCompanion('kael-bladeborn');
        if (Object.keys(sim.state.companions).length || sim.state.guardianLevel < 3) sim.buyGuardianLevels('max');
        sim.openChest(0, 1);
        if (sim.state.bossFailed) sim.challengeBoss();
      }
    }
    const gaps = at.slice(1).map((x, i) => x - at[i]!);
    if (process.env.PACING_REPORT) console.log(at.map((x) => Math.round(x)), 'best', sim.state.highestStage);
    expect(Math.max(...gaps)).toBeLessThan(150);
  });
});
