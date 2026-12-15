import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/config/balance';
import { attackAnims } from '../../src/rendering/actors/attackStyles';
import { CHARACTERS, STARTERS, VAULT_GUARDIANS, getCharacter, isCharacterId, ownsGuardian, unlockLabel } from '../../src/content/characters';
import { getItemBase } from '../../src/content/equipment';
import { checksumOf, decodeSave, encodeSave, toSaveData } from '../../src/persistence/saveFormat';
import { GUARDIAN_GRIPS } from '../../src/rendering/art/guardianGrips';
import { guardianBodyForLoadout, guardianHdBlueprint } from '../../src/rendering/art/guardianHd';
import { loadoutForGuardian } from '../../src/rendering/art/guardianArt';
import { Decimal } from '../../src/core/bignum';
import { createInitialState } from '../../src/simulation/state';
import { makeSim } from './helpers';

const hd = resolve(__dirname, '../../public/assets/guardian/hd');

describe('Guardian roster', () => {
  it('has three starters, free unlocks and Vault Guardians with unique ids', () => {
    expect(STARTERS.map((c) => c.id)).toEqual(['ironheart-vanguard', 'stormcaller', 'grave-reaper']);
    expect(VAULT_GUARDIANS.length).toBeGreaterThanOrEqual(3);
    expect(CHARACTERS.length - STARTERS.length - VAULT_GUARDIANS.length).toBeGreaterThanOrEqual(6);
    expect(new Set(CHARACTERS.map((c) => c.id)).size).toBe(CHARACTERS.length);
    expect(isCharacterId('stormcaller')).toBe(true);
    // The old single plain-clothes Guardian is gone.
    expect(isCharacterId('guardian')).toBe(false);
    expect(getCharacter('nobody')).toBeUndefined();
  });

  it('ships a painted body with all five poses for every Guardian', () => {
    for (const def of CHARACTERS) {
      expect(existsSync(`${hd}/guardian-${def.body}.webp`), def.id).toBe(true);
      const atlas = JSON.parse(readFileSync(`${hd}/guardian-${def.body}.json`, 'utf8')) as { frames: Record<string, unknown> };
      for (const pose of ['body', 'atk_windup', 'atk_strike', 'atk_impact', 'atk_recover']) expect(atlas.frames[pose], `${def.id} ${pose}`).toBeTruthy();
    }
  });

  it('only gives a signature weapon to bodies painted empty-handed, and holds it in every pose', () => {
    for (const def of CHARACTERS) {
      if (!def.signatureWeapon) continue;
      expect(getItemBase(def.signatureWeapon), def.id).toBeTruthy();
      expect(GUARDIAN_GRIPS[def.body], def.id).toBeTruthy();
      expect(guardianHdBlueprint(loadoutForGuardian(def)).parts.map((p) => p.name), def.id).toContain('weapon');
    }
  });

  it('draws the Guardian body whatever gear is worn, with no gear pasted on', () => {
    const def = getCharacter('stormcaller')!;
    const loadout = { ...loadoutForGuardian(def), armor: { baseId: 'umbra-plate' } as never, aura: { baseId: 'solar-wake' } as never };
    expect(guardianBodyForLoadout(loadout)).toBe('stormcaller');
    const parts = guardianHdBlueprint(loadout).parts.map((p) => p.name);
    expect(parts).not.toContain('halo');
    expect(parts).not.toContain('weapon');
  });

  it('gives every Guardian an attack animation for its style', () => {
    for (const hero of CHARACTERS) {
      const anims = attackAnims(hero.style, { armF: -0.3, armB: 0.2 });
      expect(anims.length).toBeGreaterThan(0);
      for (const anim of anims) {
        expect(anim.keys.at(-1)?.t).toBe(1);
        expect(anim.keys.filter((k) => k.fire)).toHaveLength(1);
      }
    }
  });

  it('labels how to earn each Guardian', () => {
    for (const def of CHARACTERS) expect(unlockLabel(def).length, def.id).toBeGreaterThan(5);
  });
});

describe('owning Guardians', () => {
  const base = { highestStage: 1, rebirths: 0, bossesDefeated: 0, towerClears: {}, vault: [] as string[] };

  it('owns only the picked starter at first; the other two join at the join stage', () => {
    const [a, b] = STARTERS;
    expect(ownsGuardian(a, base)).toBe(false);
    expect(ownsGuardian(a, { ...base, starter: a.id })).toBe(true);
    expect(ownsGuardian(b, { ...base, starter: a.id })).toBe(false);
    expect(ownsGuardian(b, { ...base, starter: a.id, highestStage: BALANCE.guardians.startersJoinStage })).toBe(true);
  });

  it('earns free Guardians by stage, Rebirth, Tower clears and bosses', () => {
    const progress = {
      ...base,
      starter: STARTERS[0].id,
      highestStage: 10_000,
      rebirths: 10,
      bossesDefeated: 10_000,
      towerClears: { normal: 1, hard: 1, mythic: 1 },
      towerBest: { normal: 100, hard: 100, mythic: 100 },
    };
    const campaign = ['starter', 'stage', 'rebirth', 'bosses', 'tower', 'towerFloor'];
    for (const def of CHARACTERS) expect(ownsGuardian(def, progress), def.id).toBe(campaign.includes(def.unlock.kind));
    const tower = CHARACTERS.find((c) => c.unlock.kind === 'tower' && c.unlock.mode === 'hard')!;
    expect(ownsGuardian(tower, { ...progress, towerClears: { normal: 1 } })).toBe(false);
  });

  it('Vault Guardians come only from the Vault', () => {
    const def = VAULT_GUARDIANS[0];
    expect(ownsGuardian(def, { ...base, highestStage: 99_999 })).toBe(false);
    expect(ownsGuardian(def, { ...base, vault: [def.id] })).toBe(true);
  });
});

describe('choosing a Guardian', () => {
  it('picks a starter once, then switches only between owned Guardians, never touching the numbers', () => {
    const sim = makeSim();
    expect(sim.state.cosmetics.character).toBeUndefined();
    const before = sim.guardianStats.tapDamage.toString();
    expect(sim.chooseStarter('emberlord')).toBe(false);
    expect(sim.chooseStarter('stormcaller')).toBe(true);
    expect(sim.state.cosmetics.character).toBe('stormcaller');
    expect(sim.chooseStarter('grave-reaper')).toBe(false);
    expect(sim.chooseCharacter('grave-reaper')).toBe(false);
    sim.state.highestStage = BALANCE.guardians.startersJoinStage;
    expect(sim.chooseCharacter('grave-reaper')).toBe(true);
    expect(sim.chooseCharacter('voidbound')).toBe(false);
    expect(sim.guardianStats.tapDamage.toString()).toBe(before);

    const restored = decodeSave(encodeSave(sim.state), Date.now(), 10);
    expect(restored.cosmetics.character).toBe('grave-reaper');
    expect(restored.cosmetics.starter).toBe('stormcaller');
  });

  it('keeps Vault Guardians through a save and drops unknown ones', () => {
    const state = createInitialState(1);
    state.cosmetics.guardians = ['voidbound', 'not-a-guardian', 'emberlord'];
    const restored = decodeSave(encodeSave(state), 1, 10);
    expect(restored.cosmetics.guardians).toEqual(['voidbound']);
  });
});

describe('save version 21', () => {
  function v20(mutate: (data: Record<string, unknown>) => void): string {
    const data = toSaveData(createInitialState(1)) as unknown as Record<string, unknown>;
    data.realmCrystals = '10';
    mutate(data);
    return JSON.stringify({ game: 'tap-guardians', version: 20, savedAt: 1, checksum: checksumOf(data), data });
  }

  it('pays back Vault looks in crystals, grants matching Vault Guardians and asks for a starter', () => {
    const raw = v20((data) => {
      const cosmetics = data.cosmetics as Record<string, unknown>;
      cosmetics.character = 'guardian';
      cosmetics.vaultLooks = ['umbra-plate', 'eclipse-brand', 'rift-edge', 'not-a-look'];
      cosmetics.slotLooks = { armor: 'umbra-plate' };
      data.inventory = [
        { uid: 7, baseId: 'fall-hammer', slot: 'weapon', rarity: 9, level: 1, primary: { stat: 'tapDamage', value: 0 }, secondaries: [], setId: 'meteorwake', locked: true },
      ];
    });
    const state = decodeSave(raw, 100, 10);
    const looks = 4; // umbra-plate, eclipse-brand, rift-edge and the fall-hammer still in the pack
    expect(state.realmCrystals.eq(new Decimal(10 + looks * BALANCE.guardians.retiredLookCrystals))).toBe(true);
    expect(state.cosmetics.guardians?.sort()).toEqual(['hollow-sun-king', 'meteorwake-titan']);
    expect(state.cosmetics.character).toBeUndefined();
    expect(state.cosmetics.starter).toBeUndefined();
    expect(state.inventory).toEqual([]);
    expect('vaultLooks' in state.cosmetics).toBe(false);
  });

  it('migrates a save with no Vault looks without paying anything', () => {
    const state = decodeSave(v20(() => {}), 100, 10);
    expect(state.realmCrystals.eq(10)).toBe(true);
    expect(state.cosmetics.guardians).toBeUndefined();
  });
});
