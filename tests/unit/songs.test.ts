import { describe, expect, it } from 'vitest';
import { REALMS } from '../../src/content/realms';
import { SONGS, SONG_BARS, SONG_IDS, STEPS_PER_BAR, barChord, chordTones, drumsPlay, isSongId, melodyBar, songStep } from '../../src/audio/songs';

describe('composed songs', () => {
  it('writes every bar with exactly sixteen valid steps', () => {
    for (const song of Object.values(SONGS)) {
      expect(song.chords).toHaveLength(8);
      for (const c of song.chords) expect(c).toBeGreaterThanOrEqual(0), expect(c).toBeLessThan(7);
      const bars = [...song.phrases[0], ...song.phrases[1], ...song.endings];
      expect(song.phrases[0]).toHaveLength(4);
      expect(song.phrases[1]).toHaveLength(4);
      for (const bar of bars) expect(bar, `${song.id}: ${bar}`).toMatch(/^[.\-0-9a-c]{16}$/);
      for (const pattern of [song.bass, song.kick, song.snare, song.hat]) expect(pattern, `${song.id}: ${pattern}`).toMatch(/^[.0-9x]{16}$/);
      expect(song.tempoScale).toBeGreaterThan(0.5);
      expect(song.ring).toBeGreaterThan(0);
    }
  });

  it('never starts a hold before a note and keeps every melody inside two octaves', () => {
    for (const song of Object.values(SONGS)) {
      for (let bar = 0; bar < SONG_BARS; bar++) {
        const text = melodyBar(song, bar);
        expect(text.replace(/^\.*/, '')[0] === '-', `${song.id} bar ${bar}`).toBe(false);
        for (const ch of text) if (/[0-9]/.test(ch)) expect(Number(ch)).toBeLessThanOrEqual(9);
      }
    }
  });

  it('puts chord tones on the downbeats, so the melody agrees with the harmony', () => {
    for (const song of Object.values(SONGS)) {
      let total = 0;
      let good = 0;
      for (let bar = 0; bar < SONG_BARS; bar++) {
        const tones = chordTones(barChord(song, bar));
        for (const step of [0, 8]) {
          const e = songStep(song, bar, step, false).find((x) => x.voice === 'lead');
          if (!e) continue;
          total++;
          if (tones.includes(((e.degree % 7) + 7) % 7)) good++;
        }
      }
      expect(total, song.id).toBeGreaterThan(8);
      expect(good / total, `${song.id} agreement`).toBeGreaterThanOrEqual(0.7);
    }
  });

  it('plays each phrase twice with a different ending the second time', () => {
    for (const song of Object.values(SONGS)) {
      expect(melodyBar(song, 3)).toBe(song.phrases[0][3]);
      expect(melodyBar(song, 7)).toBe(song.endings[0]);
      expect(melodyBar(song, 11)).toBe(song.phrases[1][3]);
      expect(melodyBar(song, 15)).toBe(song.endings[1]);
      expect(melodyBar(song, 16)).toBe(melodyBar(song, 0));
    }
  });

  it('builds in: no drums for the first bars at rest, but bosses get them from the start', () => {
    expect(drumsPlay(0, false)).toBe(false);
    expect(drumsPlay(4, false)).toBe(true);
    expect(drumsPlay(0, true)).toBe(true);
    const song = SONGS.march;
    const kinds = (bar: number, boss: boolean) => new Set(Array.from({ length: STEPS_PER_BAR }, (_, s) => songStep(song, bar, s, boss)).flat().map((e) => e.voice));
    expect(kinds(0, false).has('kick')).toBe(false);
    expect(kinds(4, false).has('kick')).toBe(true);
    expect(kinds(0, true).has('hat')).toBe(true);
  });

  it('gives every song notes, a bass line, and a boss version that is busier than the calm one', () => {
    for (const song of Object.values(SONGS)) {
      const count = (bar: number, boss: boolean, voice: string) =>
        Array.from({ length: STEPS_PER_BAR }, (_, s) => songStep(song, bar, s, boss)).flat().filter((e) => e.voice === voice).length;
      let lead = 0;
      for (let bar = 0; bar < SONG_BARS; bar++) lead += count(bar, false, 'lead');
      expect(lead, song.id).toBeGreaterThan(20);
      expect(count(1, false, 'bass'), song.id).toBeGreaterThan(1);
      expect(count(8, true, 'hat'), song.id).toBeGreaterThan(count(8, false, 'hat'));
    }
  });

  it('gives every song a unique name and a hint', () => {
    const names = Object.values(SONGS).map((x) => x.name);
    expect(new Set(names).size).toBe(names.length);
    for (const song of Object.values(SONGS)) expect(song.hint.length, song.id).toBeGreaterThan(10);
  });

  it('assigns a real song to every realm', () => {
    for (const realm of REALMS) expect(isSongId(realm.music.song), realm.id).toBe(true);
    expect(new Set(REALMS.map((r) => r.music.song)).size).toBe(6);
    expect(SONG_IDS.length).toBeGreaterThanOrEqual(16);
  });
});
