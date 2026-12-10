import { existsSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { REALM_RECORDINGS, RECORDINGS, RECORDING_IDS, isRecordingId } from '../../src/audio/recordings';
import { isMusicTrackId } from '../../src/audio/musicStyles';
import { SONG_IDS } from '../../src/audio/songs';
import { REALMS } from '../../src/content/realms';

describe('recorded music', () => {
  const credits = readFileSync('public/assets/music/CREDITS.txt', 'utf8');

  it('ships every recording with credits and an OpenGameArt source', () => {
    expect(RECORDING_IDS.length).toBe(8);
    for (const id of RECORDING_IDS) {
      // The recordings are optional and kept out of the tracked tree (0.70.1); check any that are present.
      const file = `public/assets/music/${id}.ogg`;
      if (existsSync(file)) expect(statSync(file).size).toBeGreaterThan(100_000);
      expect(credits).toContain(`${id}.ogg`);
      expect(credits).toContain(RECORDINGS[id].author);
      expect(RECORDINGS[id].source).toMatch(/^https:\/\/opengameart\.org\/content\//);
      expect(credits).toContain(RECORDINGS[id].source);
    }
  });

  it('states the CC0 license for the recordings', () => {
    expect(credits).toContain('CC0 1.0');
  });

  it('has a calm and a battle recording for every song, and every realm song is covered', () => {
    for (const id of SONG_IDS) {
      const pair = REALM_RECORDINGS[id];
      expect(RECORDINGS[pair.rest].mood).not.toBe('battle');
      expect(RECORDINGS[pair.boss].mood).toBe('battle');
    }
    for (const realm of REALMS) expect(SONG_IDS).toContain(realm.music.song);
  });

  it('accepts recording ids as track settings', () => {
    expect(isRecordingId('hope-orchestral-battle')).toBe(true);
    expect(isRecordingId('toString')).toBe(false);
    expect(isMusicTrackId('heavy-dungeon')).toBe(true);
    expect(isMusicTrackId('constructor')).toBe(false);
  });
});
