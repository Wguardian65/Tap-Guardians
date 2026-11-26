import { describe, expect, it } from 'vitest';
import { DEFAULT_MUSIC_STYLE, MUSIC_STYLES, VOICINGS, isMusicStyleId, isMusicTrackId } from '../../src/audio/musicStyles';
import { sanitizeSettings } from '../../src/persistence/saveFormat';
import { defaultSettings } from '../../src/simulation/state';

describe('music style setting', () => {
  it('lists unique styles that include the default, each with a voicing', () => {
    const ids = MUSIC_STYLES.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain(DEFAULT_MUSIC_STYLE);
    for (const s of MUSIC_STYLES) {
      expect(s.label.length).toBeGreaterThan(0);
      expect(s.hint.length).toBeGreaterThan(0);
      const v = VOICINGS[s.id];
      expect(v.arpDegrees.length).toBeGreaterThan(0);
      expect(v.density[0]).toBeGreaterThanOrEqual(0);
      expect(v.density[1]).toBeLessThanOrEqual(1);
      expect(v.tempoScale).toBeGreaterThan(0);
    }
  });

  it('validates ids and sanitizes saves', () => {
    expect(isMusicStyleId('calm')).toBe(true);
    expect(isMusicStyleId('metal')).toBe(false);
    expect(defaultSettings().musicStyle).toBe('realm');
    expect(sanitizeSettings({ musicStyle: 'musicbox' }).musicStyle).toBe('musicbox');
    expect(sanitizeSettings({ musicStyle: 'metal' }).musicStyle).toBe('realm');
    expect(sanitizeSettings({}).musicStyle).toBe('realm');
  });

  it('has at least four songs-based styles and validates the track setting', () => {
    expect(MUSIC_STYLES.filter((m) => VOICINGS[m.id].composed).length).toBeGreaterThanOrEqual(6);
    expect(isMusicTrackId('auto')).toBe(true);
    expect(isMusicTrackId('abyss')).toBe(true);
    expect(isMusicTrackId('nope')).toBe(false);
    expect(defaultSettings().musicTrack).toBe('auto');
    expect(sanitizeSettings({ musicTrack: 'forge' }).musicTrack).toBe('forge');
    expect(sanitizeSettings({ musicTrack: 'nope' }).musicTrack).toBe('auto');
    expect(sanitizeSettings({}).musicTrack).toBe('auto');
  });
});
