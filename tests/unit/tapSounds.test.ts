import { describe, expect, it } from 'vitest';
import { DEFAULT_TAP_SOUND, TAP_SOUNDS, isTapSound } from '../../src/audio/tapSounds';
import { sanitizeSettings } from '../../src/persistence/saveFormat';
import { defaultSettings } from '../../src/simulation/state';

describe('tap sound setting', () => {
  it('lists unique options that include the default and a silent choice', () => {
    const ids = TAP_SOUNDS.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain(DEFAULT_TAP_SOUND);
    expect(ids).toContain('classic');
    expect(ids).toContain('none');
    expect(TAP_SOUNDS).toHaveLength(6);
    for (const s of TAP_SOUNDS) {
      expect(s.label.length).toBeGreaterThan(0);
      expect(s.hint.length).toBeGreaterThan(0);
    }
  });

  it('validates ids', () => {
    expect(isTapSound('wood')).toBe(true);
    expect(isTapSound('buzzer')).toBe(false);
    expect(isTapSound(undefined)).toBe(false);
    expect(isTapSound(3)).toBe(false);
  });

  it('defaults to the soft thump', () => {
    expect(defaultSettings().tapSound).toBe('soft');
  });

  it('keeps a valid choice and falls back for missing or invalid values', () => {
    expect(sanitizeSettings({ tapSound: 'chime' }).tapSound).toBe('chime');
    expect(sanitizeSettings({ tapSound: 'none' }).tapSound).toBe('none');
    expect(sanitizeSettings({ tapSound: 'classic' }).tapSound).toBe('classic');
    expect(sanitizeSettings({ sfxVolume: 0.5 }).tapSound).toBe(DEFAULT_TAP_SOUND);
    expect(sanitizeSettings({ tapSound: 'airhorn' }).tapSound).toBe(DEFAULT_TAP_SOUND);
    expect(sanitizeSettings({ tapSound: 7 }).tapSound).toBe(DEFAULT_TAP_SOUND);
    expect(sanitizeSettings(null).tapSound).toBe(DEFAULT_TAP_SOUND);
  });
});
