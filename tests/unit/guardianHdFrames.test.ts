import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BODY_FRAMES, type GuardianBodyId } from '../../src/rendering/art/guardianHd';

const root = resolve(__dirname, '../../public/assets/guardian/hd');

describe('guardian HD body frames', () => {
  it('matches body.frame in every guardian atlas JSON used by the canvas doll', () => {
    for (const [id, frame] of Object.entries(BODY_FRAMES) as Array<[GuardianBodyId, { x: number; y: number; w: number; h: number }]>) {
      const path = `${root}/guardian-${id}.json`;
      expect(existsSync(path), id).toBe(true);
      const atlas = JSON.parse(readFileSync(path, 'utf8')) as {
        frames: { body: { frame: { x: number; y: number; w: number; h: number } } };
      };
      expect(atlas.frames.body.frame, id).toEqual(frame);
    }
  });
});

describe('painted armor bodies', () => {
  it('registry matches every painted armor atlas', async () => {
    const { PAINTED_ARMOR_BODIES } = await import('../../src/rendering/art/guardianArmorBodies');
    for (const [id, frame] of Object.entries(PAINTED_ARMOR_BODIES)) {
      const path = `${root}/guardian-${id}.json`;
      expect(existsSync(path), id).toBe(true);
      expect(existsSync(`${root}/guardian-${id}.webp`), id).toBe(true);
      const atlas = JSON.parse(readFileSync(path, 'utf8')) as {
        frames: Record<string, { frame: { x: number; y: number; w: number; h: number } }>;
      };
      expect(atlas.frames.body.frame, id).toEqual(frame);
      for (const pose of ['atk_windup', 'atk_strike', 'atk_impact', 'atk_recover']) expect(atlas.frames[pose], `${id} ${pose}`).toBeTruthy();
    }
  });

  it('wears a painted armor body for gear or a Vault look, and never pastes icons', async () => {
    const { PAINTED_ARMOR_BODIES } = await import('../../src/rendering/art/guardianArmorBodies');
    const { guardianBodyForLoadout, guardianHdBlueprint } = await import('../../src/rendering/art/guardianHd');
    const id = Object.keys(PAINTED_ARMOR_BODIES)[0];
    if (!id) return;
    const armor = { baseId: id } as never;
    expect(guardianBodyForLoadout({ armor })).toBe(id);
    expect(guardianBodyForLoadout({ armor, forcePlain: true })).toBe(id);
    expect(guardianBodyForLoadout({ armor, paintedBodyPending: true, forcePlain: true })).toBe('plain');
    const helmet = { baseId: 'iron-helm' } as never;
    const weapon = { baseId: 'greatsword' } as never;
    const parts = guardianHdBlueprint({ armor, helmet, weapon }).parts.map((p) => p.name);
    expect(parts).not.toContain('armor');
    expect(parts).not.toContain('helmet');
    expect(parts).not.toContain('weapon');
  });
});
