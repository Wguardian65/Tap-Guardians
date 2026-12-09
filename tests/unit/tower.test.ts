import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/config/balance';
import { getMonsterDef } from '../../src/content/monsters';
import { REALMS } from '../../src/content/realms';
import {
  TOWER_DISTINCT_FLOORS,
  TOWER_FINALES,
  TOWER_FLOORS,
  TOWER_MODES,
  towerFloorDef,
  type TowerMode,
} from '../../src/content/tower';
import { monsterHp } from '../../src/economy/formulas';
import { Decimal } from '../../src/core/bignum';
import { createRng } from '../../src/core/rng';
import { COMPANIONS } from '../../src/content/companions';
import { GameSimulation } from '../../src/simulation/GameSimulation';
import { createInitialState, type GameState } from '../../src/simulation/state';
import { decodeSave, encodeSave } from '../../src/persistence/saveFormat';
import { cloneConfig } from './helpers';

function sim(overrides: Partial<GameState> = {}, seed = 3) {
  const state = createInitialState(1);
  state.stage = 30;
  state.highestStage = 30;
  state.guardianLevel = 40;
  state.gold = new Decimal(500);
  state.companions = { [COMPANIONS[0].id]: 3 };
  Object.assign(state, overrides);
  const game = new GameSimulation({ state, rng: createRng(seed), cfg: cloneConfig((c) => (c.specials.spawnChance = 0)) });
  game.start();
  return game;
}

/** Plays until the current floor's monster is killed; returns false if the climb ends first. */
function killFloor(game: GameSimulation): boolean {
  const floor = game.state.tower?.floor;
  let killed = false;
  const off = game.events.on('towerFloorCleared', () => (killed = true));
  for (let i = 0; i < 4000 && !killed; i++) {
    game.tick(0.05);
    const m = game.state.monster;
    if (!game.state.tower) break;
    if (m?.phase === 'alive') game.applyDamage(m.maxHp, false, true);
  }
  off?.();
  for (let i = 0; i < 400 && killed && game.state.tower && !game.state.tower.finished && game.state.monster?.tower?.floor === floor; i++) game.tick(0.05);
  return killed;
}

function climb(game: GameSimulation, floors: number): void {
  for (let i = 0; i < floors; i++) expect(killFloor(game)).toBe(true);
}

describe('tower floor layout', () => {
  it('walks every realm in order before any enemy repeats, then repeats', () => {
    const seen = new Set<string>();
    for (let f = 1; f <= TOWER_DISTINCT_FLOORS; f++) {
      const def = towerFloorDef('normal', f);
      expect(def.finale).toBe(false);
      expect(seen.has(def.monsterId)).toBe(false);
      seen.add(def.monsterId);
      expect(getMonsterDef(def.monsterId).realmId).toBe(def.realmId);
    }
    expect(seen.size).toBe(TOWER_DISTINCT_FLOORS);
    for (const realm of REALMS) {
      expect(seen.has(realm.boss)).toBe(true);
      for (const id of realm.monsters) expect(seen.has(id)).toBe(true);
    }
    expect(towerFloorDef('normal', TOWER_DISTINCT_FLOORS + 1).monsterId).toBe(towerFloorDef('normal', 1).monsterId);
    expect(towerFloorDef('normal', TOWER_DISTINCT_FLOORS + 1).lap).toBe(1);
  });

  it('makes realm bosses boss floors and floor 100 the mode finale', () => {
    expect(towerFloorDef('normal', 6).boss).toBe(true);
    expect(towerFloorDef('normal', 6).monsterId).toBe(REALMS[0].boss);
    expect(towerFloorDef('normal', 5).boss).toBe(false);
    for (const mode of TOWER_MODES) {
      const last = towerFloorDef(mode, TOWER_FLOORS);
      expect(last.finale).toBe(true);
      expect(last.boss).toBe(true);
      expect(last.monsterId).toBe(TOWER_FINALES[mode].monsterId);
    }
    expect(TOWER_FINALES.normal.name).not.toBe(TOWER_FINALES.hard.name);
  });

  it('gets steadily tougher, and Hard is tougher than Normal at every floor', () => {
    const game = sim();
    for (const mode of TOWER_MODES) {
      let last = new Decimal(0);
      for (let f = 1; f < TOWER_FLOORS; f += 3) {
        const hp = game.towerFloorHp(mode, f);
        expect(hp.gte(last)).toBe(true);
        last = hp;
      }
      expect(game.towerFloorHp(mode, TOWER_FLOORS).gt(game.towerFloorHp(mode, TOWER_FLOORS - 1))).toBe(true);
    }
    for (const f of [1, 30, 60, 99, 100]) expect(game.towerFloorHp('hard', f).gt(game.towerFloorHp('normal', f))).toBe(true);
    for (const f of [1, 30, 60, 99, 100]) expect(game.towerFloorHp('mythic', f).gt(game.towerFloorHp('hard', f))).toBe(true);
    // Mythic floor 1 is already tougher than Hard's halfway point, which is what opens it.
    expect(game.towerFloorHp('mythic', 1).gt(game.towerFloorHp('hard', BALANCE.tower.mythicUnlockHardFloor))).toBe(true);
    expect(game.towerFloorHp('normal', 1).eq(monsterHp(game.towerFloorStage('normal', 1), game.cfg))).toBe(true);
  });
});

describe('opening the tower', () => {
  it('keeps Normal locked until the unlock stage and Hard until Normal floor 100 falls', () => {
    const low = sim({ stage: 5, highestStage: 5 });
    expect(low.canStartTower('normal')).toBe(false);
    expect(low.startTower('normal')).toBe(false);
    expect(low.state.tower).toBeNull();
    expect(low.towerLockReason('normal')).toMatch(/stage 10/);

    const ready = sim({ stage: 10, highestStage: 10 });
    expect(ready.canStartTower('normal')).toBe(true);
    expect(ready.canStartTower('hard')).toBe(false);
    expect(ready.towerLockReason('hard')).toMatch(/floor 100/);

    ready.state.towers.normal.best = TOWER_FLOORS;
    expect(ready.canStartTower('hard')).toBe(true);
  });

  it('starts on the next uncleared floor by default and never beyond it', () => {
    const game = sim();
    game.state.towers.normal.best = 7;
    expect(game.towerNextFloor('normal')).toBe(8);
    expect(game.startTower('normal')).toBe(true);
    expect(game.state.tower?.floor).toBe(8);
    game.leaveTower();
    game.startTower('normal', 99);
    expect(game.state.tower?.floor).toBe(8);
    game.leaveTower();
    game.startTower('normal', 3);
    expect(game.state.tower?.floor).toBe(3);
    expect(game.state.towers.normal.attempts).toBe(3);
  });
});

describe('climbing', () => {
  it('fights one enemy per floor, with the floor enemy from the right realm', () => {
    const game = sim();
    game.startTower('normal');
    const m = game.state.monster!;
    const def = towerFloorDef('normal', 1);
    expect(m.defId).toBe(def.monsterId);
    expect(m.realmId).toBe(def.realmId);
    expect(m.tower).toEqual({ mode: 'normal', floor: 1, finale: false });
    expect(m.maxHp.eq(game.towerFloorHp('normal', 1))).toBe(true);
    expect(game.state.boss.active).toBe(true);
    expect(game.state.boss.duration).toBe(BALANCE.tower.floorSeconds);

    climb(game, 5);
    expect(game.state.tower?.floor).toBe(6);
    expect(game.state.towers.normal.best).toBe(5);
    expect(game.state.monster?.isBoss).toBe(true);
    expect(game.state.boss.duration).toBe(BALANCE.tower.bossSeconds);
  });

  it('pays crystals and records a floor only on its first clear', () => {
    const game = sim();
    game.startTower('normal');
    climb(game, 3);
    expect(game.state.towers.normal.best).toBe(3);
    expect(game.state.realmCrystals.eq(3 * BALANCE.tower.crystalsPerFloor.normal)).toBe(true);
    game.leaveTower();

    const before = game.state.realmCrystals;
    game.startTower('normal', 1);
    climb(game, 2);
    expect(game.state.realmCrystals.eq(before)).toBe(true);
    expect(game.state.towers.normal.best).toBe(3);
    expect(game.state.tower?.newFloors).toBe(0);
  });

  it('pays gold for every kill but never touches the main stage run', () => {
    const game = sim();
    const gold = game.state.gold;
    const { stage, killsThisStage, highestStage, bossFailed } = game.state;
    game.startTower('normal');
    climb(game, 4);
    expect(game.state.gold.gt(gold)).toBe(true);
    expect(game.state.stage).toBe(stage);
    expect(game.state.highestStage).toBe(highestStage);
    expect(game.state.killsThisStage).toBe(killsThisStage);
    expect(game.state.bossFailed).toBe(bossFailed);
    expect(game.state.guardianLevel).toBe(40);
  });

  it('pays a chest key and a bigger bounty on every tenth floor', () => {
    const game = sim();
    game.startTower('normal', 1);
    game.state.towers.normal.best = 9;
    game.leaveTower();
    game.startTower('normal');
    expect(game.state.tower?.floor).toBe(10);
    const keys = game.state.keys.reduce((a, b) => a + b, 0);
    const crystals = game.state.realmCrystals;
    climb(game, 1);
    expect(game.state.keys.reduce((a, b) => a + b, 0)).toBe(keys + 1);
    expect(game.state.realmCrystals.sub(crystals).eq(BALANCE.tower.milestoneCrystals.normal)).toBe(true);
  });

  it('adds a permanent damage bonus for every floor cleared', () => {
    const game = sim();
    const before = game.guardianStats.tapDamage;
    game.startTower('normal');
    climb(game, 10);
    expect(game.towerDamageBonus('normal')).toBeCloseTo(10 * BALANCE.tower.damagePerFloor.normal, 10);
    expect(game.guardianStats.tapDamage.gt(before)).toBe(true);
  });

  it('survives a reload: the climb is not saved, the main run is intact', () => {
    const game = sim();
    game.startTower('normal');
    climb(game, 2);
    const restored = decodeSave(encodeSave(game.state), 1_000_000, 10);
    expect(restored.tower).toBeNull();
    expect(restored.stage).toBe(30);
    expect(restored.towers.normal.best).toBe(2);
  });
});

describe('ending a climb', () => {
  it('ends in defeat when the floor timer runs out, and the main run goes on', () => {
    const game = sim({ guardianLevel: 1, companions: {} });
    game.startTower('normal', 1);
    game.state.towers.normal.best = 99;
    game.leaveTower();
    game.startTower('normal', 90);
    let ended = false;
    game.events.on('towerEnded', () => (ended = true));
    for (let t = 0; t < BALANCE.tower.bossSeconds + 10 && game.state.tower; t += 0.05) game.tick(0.05);
    expect(ended).toBe(true);
    expect(game.state.tower).toBeNull();
    expect(game.state.lastTower?.reason).toBe('defeated');
    expect(game.state.lastTower?.floor).toBe(90);
    expect(game.state.boss.active || game.state.monster !== null).toBe(true);
    expect(game.state.stage).toBe(30);
  });

  it('records a left climb and lets the player start again', () => {
    const game = sim();
    game.startTower('normal');
    climb(game, 2);
    expect(game.leaveTower()).toBe(true);
    expect(game.state.lastTower).toEqual({ mode: 'normal', floor: 3, newFloors: 2, crystals: 2 * BALANCE.tower.crystalsPerFloor.normal, reason: 'left' });
    expect(game.leaveTower()).toBe(false);
    expect(game.canStartTower('normal')).toBe(true);
  });

  it('retreat leaves the tower', () => {
    const game = sim();
    game.startTower('normal');
    expect(game.retreatFromBoss()).toBe(true);
    expect(game.state.tower).toBeNull();
  });

  it('blocks Rebirth, the arcade and offline credit during a climb', () => {
    const game = sim({ stage: BALANCE.rebirth.stage + 1, highestStage: BALANCE.rebirth.stage + 1 });
    expect(game.rebirthPreview().allowed).toBe(true);
    game.startTower('normal');
    expect(game.rebirthPreview().allowed).toBe(false);
    expect(game.rebirth()).toBe(false);
    expect(game.canStartArcade()).toBe(false);
    expect(game.applyOffline(BALANCE.offline.minSeconds * 10)).toBeNull();
    game.leaveTower();
    expect(game.rebirthPreview().allowed).toBe(true);
  });
});

describe('the hundredth floor', () => {
  for (const mode of TOWER_MODES as readonly TowerMode[]) {
    it(`${mode}: is the finale and pays its bounty once; Normal and Hard end there, Mythic climbs on`, () => {
      const game = sim({ stage: 10, highestStage: 10 });
      game.state.towers.normal.best = mode === 'hard' ? TOWER_FLOORS : TOWER_FLOORS - 1;
      if (mode === 'mythic') game.state.towers.hard.best = BALANCE.tower.mythicUnlockHardFloor;
      game.state.towers[mode].best = TOWER_FLOORS - 1;
      expect(game.startTower(mode)).toBe(true);
      const m = game.state.monster!;
      expect(m.tower?.finale).toBe(true);
      expect(m.ascendant).toBe(true);
      expect(m.name).toBe(TOWER_FINALES[mode].name);
      expect(game.state.boss.duration).toBe(TOWER_FINALES[mode].seconds);

      const crystals = game.state.realmCrystals;
      expect(killFloor(game)).toBe(true);
      const paid = game.state.realmCrystals.sub(crystals);
      const rewards = TOWER_FINALES[mode].rewards;
      expect(paid.eq(BALANCE.tower.milestoneCrystals[mode] + rewards.crystals)).toBe(true);
      expect(game.state.towers[mode].best).toBe(TOWER_FLOORS);
      expect(game.state.towers[mode].clears).toBe(1);

      if (mode === 'mythic') {
        // The Mythic climb is endless: it carries on to floor 101 instead of ending.
        for (let i = 0; i < 100 && game.state.tower?.floor === TOWER_FLOORS; i++) game.tick(0.05);
        expect(game.state.tower?.floor).toBe(TOWER_FLOORS + 1);
        expect(game.state.monster?.tower?.finale).toBe(false);
        game.leaveTower();
        expect(game.towerNextFloor(mode)).toBe(TOWER_FLOORS + 1);
        const after = game.state.realmCrystals;
        game.startTower(mode, TOWER_FLOORS);
        expect(game.state.tower?.floor).toBe(TOWER_FLOORS);
        killFloor(game);
        expect(game.state.realmCrystals.eq(after)).toBe(true);
        expect(game.state.towers[mode].clears).toBe(2);
        return;
      }
      for (let i = 0; i < 100 && game.state.tower; i++) game.tick(0.05);
      expect(game.state.tower).toBeNull();
      expect(game.state.lastTower?.reason).toBe('cleared');

      const after = game.state.realmCrystals;
      game.startTower(mode);
      expect(game.state.tower?.floor).toBe(TOWER_FLOORS);
      killFloor(game);
      expect(game.state.realmCrystals.eq(after)).toBe(true);
      expect(game.state.towers[mode].clears).toBe(2);
    });
  }
});

describe('fuzz: a climb never leaves the battlefield untappable', () => {
  it('always has a monster to fight, in or out of the tower', () => {
    const problems: string[] = [];
    for (let seed = 1; seed <= 40; seed++) {
      const r = createRng(seed);
      const game = sim({ guardianLevel: 1 + Math.floor(r() * 120), stage: 10 + Math.floor(r() * 50), highestStage: 60 }, seed);
      game.state.towers.normal.best = Math.floor(r() * 99);
      let stuck = 0;
      let lastUid = -1;
      for (let t = 0; t < 200; t += 0.05) {
        if (!game.state.tower && r() < 0.01) game.startTower('normal', 1 + Math.floor(r() * game.towerNextFloor('normal')));
        else if (game.state.tower && r() < 0.003) game.leaveTower();
        if (r() < 0.02 && game.state.boss.active) game.retreatFromBoss();
        game.tick(0.05);
        const m = game.state.monster;
        if (!m) { stuck = 0; continue; }
        if (m.uid !== lastUid) { lastUid = m.uid; stuck = 0; }
        if (m.phase === 'alive') {
          stuck = 0;
          for (let k = 0; k < 4; k++) game.tap();
        } else {
          stuck += 0.05;
          if (stuck > 20) { problems.push(`seed ${seed} t=${t.toFixed(1)} phase=${m.phase}`); break; }
        }
      }
    }
    expect(problems).toEqual([]);
  });
});

describe('finale balance', () => {
  const SHEET = {
    normal: { hpMultiplier: 5, seconds: 120, phases: 3, castSeconds: [10, 15], abilities: 6, difficulty: 'Very Hard' },
    hard: { hpMultiplier: 12, seconds: 180, phases: 4, castSeconds: [7, 12], abilities: 8, difficulty: 'Extreme' },
    mythic: { hpMultiplier: 18, seconds: 200, phases: 4, castSeconds: [6, 10], abilities: 8, difficulty: 'Mythic' },
  } as const;

  for (const mode of TOWER_MODES) {
    const sheet = SHEET[mode];

    it(`${mode}: finale health is the floor 99 monster's health times the sheet multiple`, () => {
      const game = sim();
      expect(TOWER_FINALES[mode].hpMultiplier).toBe(sheet.hpMultiplier);
      expect(game.towerFloorHp(mode, TOWER_FLOORS).eq(game.towerFloorHp(mode, TOWER_FLOORS - 1).mul(sheet.hpMultiplier))).toBe(true);
    });

    it(`${mode}: time limit, phases, cooldown range, unique abilities and difficulty match the sheet`, () => {
      const f = TOWER_FINALES[mode];
      const fight = f.fight!;
      expect(f.seconds).toBe(sheet.seconds);
      expect(fight.phases).toHaveLength(sheet.phases);
      const casts = fight.phases.map((p) => p.castSeconds);
      expect(Math.max(...casts)).toBe(sheet.castSeconds[1]);
      expect(Math.min(...casts)).toBe(sheet.castSeconds[0]);
      expect(fight.abilities.length + 1).toBe(sheet.abilities);
      expect(f.difficulty).toBe(sheet.difficulty);
    });
  }

  it('both finales keep exclusive rewards', () => {
    expect(TOWER_FINALES.normal.rewards.artifact?.baseId).toBe('thronebreaker-crown');
    expect(TOWER_FINALES.hard.rewards.cosmetics).toHaveLength(3);
  });
});

describe('the Mythic Tower', () => {
  it('opens once Hard floor 50 is cleared', () => {
    const game = sim({ stage: 10, highestStage: 10 });
    game.state.towers.normal.best = TOWER_FLOORS;
    game.state.towers.hard.best = BALANCE.tower.mythicUnlockHardFloor - 1;
    expect(game.towerLockReason('mythic')).toMatch(/Hard Tower/);
    expect(game.startTower('mythic')).toBe(false);
    game.state.towers.hard.best = BALANCE.tower.mythicUnlockHardFloor;
    expect(game.towerLockReason('mythic')).toBeNull();
    expect(game.startTower('mythic', 1)).toBe(true);
    expect(game.state.tower).toMatchObject({ mode: 'mythic', floor: 1, startFloor: 1 });
  });

  it('remembers where a climb started, for the weekly race', () => {
    const game = sim({ stage: 10, highestStage: 10 });
    game.state.towers.normal.best = TOWER_FLOORS;
    game.state.towers.hard.best = TOWER_FLOORS;
    game.state.towers.mythic.best = 20;
    expect(game.startTower('mythic', 15)).toBe(true);
    expect(game.state.tower).toMatchObject({ floor: 15, startFloor: 15 });
  });

  it('first clears add a bigger permanent damage bonus than Hard', () => {
    expect(BALANCE.tower.damagePerFloor.mythic).toBeGreaterThan(BALANCE.tower.damagePerFloor.hard);
    const game = sim();
    game.state.towers.mythic.best = 10;
    expect(game.towerDamageBonus('mythic')).toBeCloseTo(10 * BALANCE.tower.damagePerFloor.mythic, 10);
  });
});
