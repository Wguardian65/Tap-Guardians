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
