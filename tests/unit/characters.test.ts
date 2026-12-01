import { describe, expect, it } from 'vitest';
import { attackAnims } from '../../src/rendering/actors/attackStyles';
import { CHARACTERS, availableCharacters, getCharacter, isCharacterId } from '../../src/content/characters';
import { decodeSave, encodeSave } from '../../src/persistence/saveFormat';
import { createInitialState } from '../../src/simulation/state';
import { makeSim } from './helpers';

describe('playable Guardian', () => {
  it('offers one Guardian and still recognises old hero ids', () => {
    expect(CHARACTERS).toHaveLength(1);
    expect(CHARACTERS[0].id).toBe('guardian');
    expect(availableCharacters().map((c) => c.id)).toEqual(['guardian']);
    expect(isCharacterId('guardian')).toBe(true);
    expect(isCharacterId('frostward')).toBe(true);
    expect(getCharacter('voidcaller')?.id).toBe('guardian');
    expect(isCharacterId('nobody')).toBe(false);
  });

  it('gives the Guardian an attack animation for its default style', () => {
    for (const hero of CHARACTERS) {
      const anims = attackAnims(hero.style, { armF: -0.3, armB: 0.2 });
      expect(anims.length).toBeGreaterThan(0);
      for (const anim of anims) {
        expect(anim.keys.at(-1)?.t).toBe(1);
        expect(anim.keys.filter((k) => k.fire)).toHaveLength(1);
      }
    }
  });

  it('remembers the Guardian, maps old heroes onto them and never touches the numbers', () => {
    const sim = makeSim();
    expect(sim.state.cosmetics.character).toBeUndefined();
    const before = sim.guardianStats.tapDamage.toString();
    expect(sim.chooseCharacter('nobody')).toBe(false);
    expect(sim.chooseCharacter('voidcaller')).toBe(true);
    expect(sim.state.cosmetics.character).toBe('guardian');
    expect(sim.guardianStats.tapDamage.toString()).toBe(before);

    const restored = decodeSave(encodeSave(sim.state), Date.now(), 10);
    expect(getCharacter(restored.cosmetics.character)?.id).toBe('guardian');
  });

  it('loads saves from before heroes existed', () => {
    const old = createInitialState(1);
    expect(decodeSave(encodeSave(old), 1, 10).cosmetics.character).toBeUndefined();
  });
});
