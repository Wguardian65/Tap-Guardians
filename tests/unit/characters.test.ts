import { describe, expect, it } from 'vitest';
import { attackAnims } from '../../src/rendering/actors/attackStyles';
import { CHARACTERS, availableCharacters, getCharacter, isCharacterId } from '../../src/content/characters';
import { decodeSave, encodeSave } from '../../src/persistence/saveFormat';
import { createInitialState } from '../../src/simulation/state';
import { makeSim } from './helpers';

describe('playable heroes', () => {
  it('offers five free heroes with distinct ids and weapons', () => {
    expect(CHARACTERS).toHaveLength(5);
    expect(new Set(CHARACTERS.map((c) => c.id)).size).toBe(5);
    expect(new Set(CHARACTERS.map((c) => c.style)).size).toBe(5);
    expect(availableCharacters().map((c) => c.id)).toEqual(CHARACTERS.map((c) => c.id));
    expect(isCharacterId('frostward')).toBe(true);
    expect(isCharacterId('guardian')).toBe(false);
  });

  it('gives every hero an attack animation that fits their weapon', () => {
    for (const hero of CHARACTERS) {
      const anims = attackAnims(hero.style, { armF: -0.3, armB: 0.2 });
      expect(anims.length).toBeGreaterThan(0);
      for (const anim of anims) {
        expect(anim.keys.at(-1)?.t).toBe(1);
        expect(anim.keys.filter((k) => k.fire)).toHaveLength(1);
        const times = anim.keys.map((k) => k.t);
        expect([...times].sort((a, b) => a - b)).toEqual(times);
      }
      expect(anims.some((a) => a.nock)).toBe(hero.style === 'bow');
    }
  });

  it('remembers the chosen hero, rejects unknown ones and never touches the numbers', () => {
    const sim = makeSim();
    expect(sim.state.cosmetics.character).toBeUndefined();
    const before = sim.guardianStats.tapDamage.toString();
    expect(sim.chooseCharacter('nobody')).toBe(false);
    expect(sim.chooseCharacter('voidcaller')).toBe(true);
    expect(sim.state.cosmetics.character).toBe('voidcaller');
    expect(sim.guardianStats.tapDamage.toString()).toBe(before);

    const restored = decodeSave(encodeSave(sim.state), Date.now(), 10);
    expect(getCharacter(restored.cosmetics.character)?.id).toBe('voidcaller');
  });

  it('loads saves from before heroes existed, and ignores a hero id it no longer knows', () => {
    const old = createInitialState(1);
    expect(decodeSave(encodeSave(old), 1, 10).cosmetics.character).toBeUndefined();
    const retired = createInitialState(1);
    retired.cosmetics.character = 'guardian';
    expect(getCharacter(decodeSave(encodeSave(retired), 1, 10).cosmetics.character)).toBeUndefined();
  });
});
