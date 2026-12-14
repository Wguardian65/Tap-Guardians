import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { REALMS } from '../../src/content/realms';
import { getLayeredScene, getScene, LAYERED_SCENES, sceneRealmIds } from '../../src/rendering/art/backgrounds';
import { defaultSettings } from '../../src/simulation/state';
import { sanitizeSettings } from '../../src/persistence/saveFormat';

function atlasFrames(atlas: string): Set<string> {
  const path = resolve(__dirname, `../../public/assets/backgrounds/${atlas}.json`);
  return new Set(Object.keys(JSON.parse(readFileSync(path, 'utf8')).frames));
}

describe('realm backdrops', () => {
  it('draws every realm from its painted backdrop while the layered scenes are off', () => {
    expect(LAYERED_SCENES).toBe(false);
    for (const realm of REALMS) {
      expect(getScene(realm.id)).toBeNull();
      expect(existsSync(resolve(__dirname, `../../public/${realm.background.path}`))).toBe(true);
    }
  });
});

describe('layered realm scenes', () => {
  // The layered scenes are an older, switched-off way to draw the first ten realms; later realms have only their
  // painted backdrop.
  it('only has scenes for real realms', () => {
    const ids = new Set(REALMS.map((r) => r.id));
    for (const id of sceneRealmIds()) expect(ids.has(id), id).toBe(true);
  });

  for (const realm of REALMS.filter((r) => getLayeredScene(r.id))) {
    describe(realm.id, () => {
      const scene = getLayeredScene(realm.id)!;
      const frames = atlasFrames(scene.atlas);

      it('only uses frames that exist in its atlas', () => {
        for (const layer of scene.layers) {
          if (layer.kind === 'gradient') {
            for (const colour of [layer.top, layer.bottom]) expect(colour).toMatch(/^#[0-9a-f]{6}$/i);
          } else {
            expect(frames.has(layer.frame!), `${layer.id} -> ${layer.frame}`).toBe(true);
          }
        }
      });

      it('has unique layer ids', () => {
        const ids = scene.layers.map((l) => l.id);
        expect(new Set(ids).size).toBe(ids.length);
      });

      it('gives all six party slots a perch inside the visible area', () => {
        expect(scene.perches).toHaveLength(6);
        for (const p of scene.perches) {
          expect(p.x).toBeGreaterThanOrEqual(70);
          expect(p.x).toBeLessThanOrEqual(650);
          expect(p.y).toBeGreaterThanOrEqual(700);
          expect(p.y).toBeLessThanOrEqual(960);
          expect([1, -1]).toContain(p.face);
          expect(p.size).toBeGreaterThan(0.5);
          expect(p.size).toBeLessThanOrEqual(1);
        }
      });

      it('only lets perches ride layers that bob and are drawn with the still scene', () => {
        const byId = new Map(scene.layers.map((l) => [l.id, l]));
        for (const p of scene.perches) {
          if (!p.layer) continue;
          const layer = byId.get(p.layer);
          expect(layer, `perch layer ${p.layer}`).toBeDefined();
          expect(layer!.animOnly).toBeFalsy();
          for (const m of layer!.motion ?? []) expect(m.type).toBe('bob');
        }
      });
    });
  }
});

describe('animated backgrounds setting', () => {
  it('is on by default and survives sanitising', () => {
    expect(defaultSettings().animatedBackgrounds).toBe(true);
    expect(sanitizeSettings({ animatedBackgrounds: false }).animatedBackgrounds).toBe(false);
    expect(sanitizeSettings({}).animatedBackgrounds).toBe(true);
  });
});
