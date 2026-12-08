import { describe, expect, it } from 'vitest';
import { ITEM_BASES, SETS } from '../../src/content/equipment';
import { GEAR_LOOKS, getGearLook, SET_PALETTES } from '../../src/content/gearLooks';
import { allGearTextures, gearTexture } from '../../src/rendering/art/gearArt';
import { hasPaintedGear, PAINTED_GEAR_IDS } from '../../src/rendering/art/gearHd';
import { hasPaintedArmorBody } from '../../src/rendering/art/guardianHd';
import {
  DOLL_FIT,
  DOLL_ORIGIN_X,
  DOLL_ORIGIN_Y,
  guardianBlueprint,
  loadoutAttackStyle,
  loadoutTrailColor,
} from '../../src/rendering/art/guardianArt';
import type { Item } from '../../src/simulation/state';

function fakeItem(baseId: string, slot: Item['slot']): Item {
  return {
    uid: 1,
    baseId,
    slot,
    rarity: 0,
    level: 1,
    setId: null,
    primary: { stat: 'tapDamage', value: 1 },
    secondaries: [],
    locked: false,
  };
}

describe('gear looks', () => {
  it('gives every item base a look and every set a palette', () => {
    for (const base of ITEM_BASES) {
      expect(getGearLook(base.id), base.id).toBeTruthy();
      expect(getGearLook(base.id)!.slot).toBe(base.slot);
    }
    for (const set of SETS) expect(SET_PALETTES[set.id], set.id).toBeTruthy();
    expect(Object.keys(GEAR_LOOKS).length).toBe(ITEM_BASES.length);
  });

  it('builds a texture for every look', () => {
    // Inventory HD/procedural textures plus separate wearable overlays.
    expect(allGearTextures().length).toBeGreaterThanOrEqual(ITEM_BASES.length);
    for (const base of ITEM_BASES) expect(gearTexture(base.id)?.key).toBe(`gear:${base.id}`);
  });

  it('only marks shipped PNG bases as painted HD gear', () => {
    expect(PAINTED_GEAR_IDS.length).toBeGreaterThan(10);
    for (const id of PAINTED_GEAR_IDS) expect(hasPaintedGear(id)).toBe(true);
    for (const base of ITEM_BASES) {
      expect(gearTexture(base.id), base.id).toBeTruthy();
      if (!hasPaintedGear(base.id)) continue;
      expect(PAINTED_GEAR_IDS.includes(base.id as (typeof PAINTED_GEAR_IDS)[number]), base.id).toBe(true);
    }
  });

  it('assembles a plain Guardian and a fully geared one', () => {
    const plain = guardianBlueprint();
    expect(plain.parts.some((p) => p.name === 'weapon')).toBe(false);
    expect(plain.parts.some((p) => p.name === 'helmet')).toBe(false);
    expect(plain.parts.some((p) => p.name === 'halo')).toBe(false);
    expect(plain.parts.find((p) => p.name === 'torso')?.tex).toBe('guardian-hd:plain');
    expect(plain.parts.find((p) => p.name === 'torso')?.frame).toBe('body');

    const full = guardianBlueprint({
      weapon: fakeItem('dawn-blade', 'weapon'),
      helmet: fakeItem('dawn-helm', 'helmet'),
      armor: fakeItem('dawn-plate', 'armor'),
      aura: fakeItem('ember-aura', 'aura'),
      attackEffect: fakeItem('azure-arc', 'attackEffect'),
    });
    // Matching Dawnforged set swaps to the dressed dawn body; set pieces are baked in.
    expect(full.parts.find((p) => p.name === 'torso')?.tex).toBe('guardian-hd:dawn');
    expect(full.parts.find((p) => p.name === 'weapon')).toBeUndefined();
    expect(full.parts.find((p) => p.name === 'helmet')).toBeUndefined();
    expect(full.parts.find((p) => p.name === 'armor')).toBeUndefined();
    expect(full.parts.find((p) => p.name === 'halo')?.tex).toBe('gear:ember-aura');

    // Armor alone uses the unarmed twin so an empty weapon slot does not show a phantom blade.
    const armorOnly = guardianBlueprint({ armor: fakeItem('dawn-plate', 'armor') });
    expect(armorOnly.parts.find((p) => p.name === 'torso')?.tex).toBe('guardian-hd:dawn-unarmed');

    // Kit armor with a foreign weapon keeps the dressed body unarmed; inventory icons are never pasted on.
    const mixedWeapon = guardianBlueprint({
      armor: fakeItem('dawn-plate', 'armor'),
      weapon: fakeItem('greatsword', 'weapon'),
    });
    expect(mixedWeapon.parts.find((p) => p.name === 'torso')?.tex).toBe('guardian-hd:dawn-unarmed');
    // ...and the equipped weapon is held in its fist, behind the body, following every painted frame.
    const held = mixedWeapon.parts.find((p) => p.name === 'weapon');
    expect(held?.tex).toBe('gear:greatsword');
    expect(held?.parent).toBe('torso');
    expect(held?.behind).toBe(true);
    expect(Object.keys(held?.frameAnchors ?? {}).sort()).toEqual(['atk_impact', 'atk_recover', 'atk_strike', 'atk_windup', 'body']);

    // Matching helm alone still swaps to the dressed armed painting (helm is baked in).
    const helmOnly = guardianBlueprint({ helmet: fakeItem('dawn-helm', 'helmet') });
    expect(helmOnly.parts.find((p) => p.name === 'torso')?.tex).toBe('guardian-hd:dawn');
    expect(helmOnly.parts.find((p) => p.name === 'helmet')).toBeUndefined();

    // Gear without worn art stays off the body (plain clothes) instead of floating inventory icons.
    // Any armor that has neither a kit painting nor its own painted body will do; once every armor is
    // painted, the armor check is skipped.
    const unpainted = ITEM_BASES.find(
      (b) => b.slot === 'armor' && !hasPaintedArmorBody(b.id) && !['dawn-plate', 'moon-mantle', 'ember-cuirass', 'watch-mail', 'ancient-plate'].includes(b.id),
    );
    const plainLoad = guardianBlueprint({
      helmet: fakeItem('iron-helm', 'helmet'),
      weapon: fakeItem('greatsword', 'weapon'),
      ...(unpainted ? { armor: fakeItem(unpainted.id, 'armor') } : {}),
    });
    expect(plainLoad.parts.find((p) => p.name === 'torso')?.tex).toBe('guardian-hd:plain');
    expect(plainLoad.parts.find((p) => p.name === 'helmet')).toBeUndefined();
    expect(plainLoad.parts.find((p) => p.name === 'weapon')?.tex).toBe('gear:greatsword');
    expect(plainLoad.parts.find((p) => p.name === 'armor')).toBeUndefined();

    expect(loadoutAttackStyle({ weapon: fakeItem('war-glaive', 'weapon') })).toBe('spear');
    expect(loadoutTrailColor({ attackEffect: fakeItem('void-rift', 'attackEffect') })).toBe(getGearLook('void-rift')!.accent);
  });

  it('keeps the doll origin centred for portrait and equipment frames', () => {
    expect(DOLL_ORIGIN_X).toBe(0.5);
    expect(DOLL_ORIGIN_Y).toBeGreaterThan(0.9);
    expect(DOLL_FIT).toBeGreaterThan(0.8);
    expect(DOLL_FIT).toBeLessThan(1);
  });
});
