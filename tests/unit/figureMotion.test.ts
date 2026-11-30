import { describe, expect, it } from 'vitest';
import { CHARACTERS } from '../../src/content/characters';
import { COMPANIONS } from '../../src/content/companions';
import { COMPANION_STRIKES, GUARDIAN_STRIKES, REST_MOTION, fireTime, sampleMotion, trailing } from '../../src/rendering/actors/strikeAnim';
import layouts from '../../src/rendering/art/companions/layouts.hd.json';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

type Layout = { parts: { name: string; bend?: boolean }[]; anchors?: Record<string, unknown> };
const hd = layouts as unknown as Record<string, Layout>;

describe('strike animations', () => {
  const all = [...Object.values(COMPANION_STRIKES), ...Object.values(GUARDIAN_STRIKES).flat()];

  it('start at rest, fire once and settle back to rest', () => {
    for (const anim of all) {
      expect(sampleMotion(anim, REST_MOTION, 0)).toEqual(REST_MOTION);
      expect(anim.keys.filter((k) => k.fire)).toHaveLength(1);
      const end = sampleMotion(anim, REST_MOTION, 1);
      for (const v of Object.values(end)) expect(Math.abs(v)).toBeLessThan(1e-9);
      expect(fireTime(anim)).toBeGreaterThan(0.2);
      expect(fireTime(anim)).toBeLessThan(0.8);
    }
  });

  it('moves the body forward by the time the blow lands', () => {
    for (const kind of ['melee', 'ranged', 'magic'] as const) {
      const anim = COMPANION_STRIKES[kind];
      const peak = sampleMotion(anim, REST_MOTION, fireTime(anim));
      expect(peak.lean).toBeGreaterThan(0);
    }
  });

  it('draws a trail only for the melee-style guardian swings', () => {
    const swing = GUARDIAN_STRIKES.axe[0];
    expect(trailing(swing, fireTime(swing))).toBe(true);
    expect(trailing(swing, 0.01)).toBe(false);
  });

  it('gives every guardian style at least one attack', () => {
    for (const c of CHARACTERS) expect(GUARDIAN_STRIKES[c.style].length, c.id).toBeGreaterThan(0);
  });
});

describe('painted guardians', () => {
  const root = resolve(__dirname, '../../public/assets');

  it('ships a painting, card and portrait with bendable parts and weapon anchors', () => {
    for (const c of CHARACTERS) {
      expect(existsSync(`${root}/companions/hd/${c.id}.webp`), c.id).toBe(true);
      expect(existsSync(`${root}/characters/hd/${c.id}-card.webp`), c.id).toBe(true);
      expect(existsSync(`${root}/characters/hd/${c.id}-portrait.webp`), c.id).toBe(true);
      const layout = hd[c.id];
      expect(layout.parts.find((p) => p.name === 'torso')?.bend, c.id).toBe(true);
      expect(layout.anchors?.tip, c.id).toBeTruthy();
    }
  });

  it('gives every companion weapon anchors too', () => {
    for (const c of COMPANIONS) expect(hd[c.id].anchors, c.id).toBeTruthy();
  });
});
