import { describe, expect, it } from 'vitest';
import { Decimal } from '../../src/core/bignum';
import { SAVE_KEYS, SaveManager } from '../../src/persistence/SaveManager';
import { MemoryStorageAdapter } from '../../src/persistence/storage';
import { decodeSave, encodeSave, migrate, SaveError } from '../../src/persistence/saveFormat';
import { createInitialState } from '../../src/simulation/state';

function sampleState() {
  const s = createInitialState(1_700_000_000_000);
  s.stage = 37;
  s.highestStage = 41;
  s.killsThisStage = 6;
  s.bossFailed = true;
  s.farmKillsSinceFail = 2;
  s.gold = new Decimal('1.234e567');
  s.realmCrystals = new Decimal(15);
  s.guardianLevel = 420;
  s.stats.taps = 12_345;
  s.stats.totalGoldEarned = new Decimal('9.87e600');
  s.settings.notation = 'scientific';
  s.settings.screenShake = false;
  s.settings.musicVolume = 0.2;
  return s;
}

describe('save format', () => {
  it('round-trips progression, huge numbers and settings', () => {
    const s = sampleState();
    const restored = decodeSave(encodeSave(s), 1_000_000, 10);
    expect(restored.stage).toBe(37);
    expect(restored.highestStage).toBe(41);
    expect(restored.killsThisStage).toBe(6);
    expect(restored.bossFailed).toBe(true);
    expect(restored.guardianLevel).toBe(420);
    expect(restored.gold.eq(s.gold)).toBe(true);
    expect(restored.stats.totalGoldEarned.eq(s.stats.totalGoldEarned)).toBe(true);
    expect(restored.settings).toEqual(s.settings);
    expect(restored.monster).toBeNull();
  });

  it('rejects corrupted or tampered payloads', () => {
    const raw = encodeSave(sampleState());
    expect(() => decodeSave(raw.slice(0, raw.length / 2), 1e6, 10)).toThrow(SaveError);
    const env = JSON.parse(raw);
    env.data.gold = '1e9999';
    expect(() => decodeSave(JSON.stringify(env), 1e6, 10)).toThrow(/Checksum/);
    expect(() => decodeSave('{"game":"other"}', 1e6, 10)).toThrow(SaveError);
  });

  it('rejects out-of-range values even with a valid checksum', async () => {
    const { checksumOf } = await import('../../src/persistence/saveFormat');
    const env = JSON.parse(encodeSave(sampleState()));
    env.data.gold = 'NaN';
    env.checksum = checksumOf(env.data);
    expect(() => decodeSave(JSON.stringify(env), 1e6, 10)).toThrow(/gold/);
    env.data.gold = '10';
    env.data.stage = -4;
    env.checksum = checksumOf(env.data);
    expect(() => decodeSave(JSON.stringify(env), 1e6, 10)).toThrow(/stage/);
  });

  it('falls back to default settings for bad preference values', async () => {
    const { checksumOf } = await import('../../src/persistence/saveFormat');
    const env = JSON.parse(encodeSave(sampleState()));
    env.data.settings = { sfxVolume: 7, notation: 'roman', screenShake: 'yes' };
    env.checksum = checksumOf(env.data);
    const s = decodeSave(JSON.stringify(env), 1e6, 10);
    expect(s.settings.sfxVolume).toBe(1);
    expect(s.settings.notation).toBe('letters');
    expect(s.settings.screenShake).toBe(true);
    expect(s.settings.coinSound).toBe(true);
  });

  it('keeps the coin sound choice and defaults it on for older saves', async () => {
    const { checksumOf } = await import('../../src/persistence/saveFormat');
    const env = JSON.parse(encodeSave(sampleState()));
    delete env.data.settings.coinSound;
    env.checksum = checksumOf(env.data);
    expect(decodeSave(JSON.stringify(env), 1e6, 10).settings.coinSound).toBe(true);
    env.data.settings.coinSound = false;
    env.checksum = checksumOf(env.data);
    expect(decodeSave(JSON.stringify(env), 1e6, 10).settings.coinSound).toBe(false);
  });

  it('refuses saves from a newer build', () => {
    const env = JSON.parse(encodeSave(sampleState()));
    env.version = 99;
    expect(() => decodeSave(JSON.stringify(env), 1e6, 10)).toThrow(/newer/);
  });

  it('runs migrations in order', () => {
    const migrations = {
      1: (d: Record<string, unknown>) => ({ ...d, a: 1 }),
      2: (d: Record<string, unknown>) => ({ ...d, b: (d.a as number) + 1 }),
    };
    expect(migrate({}, 1, 3, migrations)).toEqual({ a: 1, b: 2 });
    expect(() => migrate({}, 1, 4, migrations)).toThrow(/No migration/);
  });
});

describe('SaveManager', () => {
  it('restores the latest save after a "refresh"', () => {
    const storage = new MemoryStorageAdapter();
    const a = new SaveManager(storage);
    const s = sampleState();
    expect(a.save(s)).toBe(true);
    const b = new SaveManager(storage);
    const result = b.load();
    expect(result.source).toBe('primary');
    expect(result.state.guardianLevel).toBe(420);
  });

  it('keeps the previous good save as a backup and recovers from a corrupt primary', () => {
    const storage = new MemoryStorageAdapter();
    const mgr = new SaveManager(storage);
    const s = sampleState();
    mgr.save(s);
    s.guardianLevel = 421;
    mgr.save(s);
    storage.write(SAVE_KEYS.primary, '{"broken":');
    const result = new SaveManager(storage).load();
    expect(result.source).toBe('backup');
    expect(result.state.guardianLevel).toBe(420);
    expect(result.problem).toBeTruthy();
    expect(storage.keys().some((k) => k.startsWith(SAVE_KEYS.corruptPrefix))).toBe(true);
  });

  it('leaves a save from a newer build untouched instead of setting it aside', () => {
    const storage = new MemoryStorageAdapter();
    const newer = JSON.parse(encodeSave(sampleState())) as { version: number };
    newer.version += 1;
    const raw = JSON.stringify(newer);
    storage.write(SAVE_KEYS.primary, raw);
    const result = new SaveManager(storage).load();
    expect(result.source).toBe('newer');
    expect(storage.read(SAVE_KEYS.primary)).toBe(raw);
    expect(storage.keys().some((k) => k.startsWith(SAVE_KEYS.corruptPrefix))).toBe(false);
  });

  it('starts a new game when nothing is recoverable, without throwing', () => {
    const storage = new MemoryStorageAdapter();
    storage.write(SAVE_KEYS.primary, 'garbage');
    storage.write(SAVE_KEYS.backup, 'also garbage');
    const result = new SaveManager(storage).load();
    expect(result.source).toBe('new');
    expect(result.state.stage).toBe(1);
    expect(result.problem).toMatch(/JSON/);
  });

  it('never promotes a corrupt primary into the backup slot', () => {
    const storage = new MemoryStorageAdapter();
    const mgr = new SaveManager(storage);
    mgr.save(sampleState());
    const good = storage.read(SAVE_KEYS.primary);
    storage.write(SAVE_KEYS.backup, good!);
    storage.write(SAVE_KEYS.primary, 'corrupt');
    mgr.save(sampleState());
    expect(storage.read(SAVE_KEYS.backup)).toBe(good);
  });

  it('reports storage failures instead of throwing', () => {
    const storage = new MemoryStorageAdapter();
    storage.write = () => {
      throw new Error('QuotaExceededError');
    };
    const mgr = new SaveManager(storage);
    expect(mgr.save(sampleState())).toBe(false);
    expect(mgr.lastError).toMatch(/Quota/);
  });
});
