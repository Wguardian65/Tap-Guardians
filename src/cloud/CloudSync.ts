import { savedAtOf } from '../persistence/saveFormat';
import type { StorageAdapter } from '../persistence/storage';
import { CloudError, type SupabaseClient } from './supabase';

/**
 * Keeps the local save and the player's cloud save in step.
 *
 * The local save stays the source of truth while playing (the game works offline and as a guest);
 * the cloud copy is uploaded every so often and when the page is hidden. Every upload names the
 * revision it is replacing, so a device holding an out-of-date copy can never overwrite newer
 * progress from another device: it is asked which progress to keep instead.
 */

export interface SaveSummary {
  stage: number;
  rebirths: number;
  taps: number;
  savedAt: number | null;
}

export interface CloudConflict {
  local: SaveSummary;
  cloud: SaveSummary;
}

export type CloudStatus =
  | { kind: 'signedOut' }
  | { kind: 'syncing' }
  | { kind: 'synced'; at: number }
  | { kind: 'offline'; message: string }
  | { kind: 'conflict'; conflict: CloudConflict }
  | { kind: 'error'; message: string };

/** What the sync needs from the game. Kept small so it can be tested without a browser. */
export interface CloudSyncHost {
  /** The current local save text, or null before the first save. */
  readLocal(): string | null;
  /** Summarises a save, or null when this build cannot read it (corrupt, or from a newer version). */
  summarize(raw: string): SaveSummary | null;
  /** Replaces this device's save with the given one and restarts the game on it. */
  adopt(raw: string): void;
}

interface Row {
  rev: number;
  data: string;
}

/** What this device last agreed with the cloud. */
interface Link {
  userId: string;
  rev: number;
  /** Taps in the save at that moment: if the player has not tapped since, nothing was played here. */
  taps: number;
}

export const LINK_KEY = 'tap-guardians.cloud';
/** Seconds between automatic uploads while playing. */
export const UPLOAD_EVERY_MS = 45_000;

/** A save with no real progress yet: a new device or a new player. */
export function isFresh(s: SaveSummary): boolean {
  return s.stage <= 1 && s.rebirths === 0;
}

export class CloudSync {
  readonly client: SupabaseClient;
  private readonly host: CloudSyncHost;
  private readonly storage: StorageAdapter;
  private readonly now: () => number;
  private running: Promise<void> | null = null;
  private lastUploaded: string | null = null;
  private lastUploadAt = 0;
  private pending: { row: Row; local: string } | null = null;
  private listeners: ((s: CloudStatus) => void)[] = [];
  status: CloudStatus;

  constructor(client: SupabaseClient, host: CloudSyncHost, storage: StorageAdapter, now = () => Date.now()) {
    this.client = client;
    this.host = host;
    this.storage = storage;
    this.now = now;
    this.status = client.session ? { kind: 'syncing' } : { kind: 'signedOut' };
  }

  get signedIn(): boolean {
    return this.client.session !== null;
  }

  get email(): string | null {
    return this.client.session?.email ?? null;
  }

  onStatus(fn: (s: CloudStatus) => void): () => void {
    this.listeners.push(fn);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== fn);
    };
  }

  private set(status: CloudStatus): void {
    this.status = status;
    for (const l of [...this.listeners]) l(status);
  }

  private readLink(): Link | null {
    try {
      const raw = this.storage.read(LINK_KEY);
      if (!raw) return null;
      const l = JSON.parse(raw) as Partial<Link>;
      if (typeof l.userId === 'string' && typeof l.rev === 'number' && typeof l.taps === 'number') {
        return { userId: l.userId, rev: l.rev, taps: l.taps };
      }
    } catch {
      /* fall through */
    }
    return null;
  }

  private writeLink(link: Link | null): void {
    try {
      if (link) this.storage.write(LINK_KEY, JSON.stringify(link));
      else this.storage.remove(LINK_KEY);
    } catch {
      /* best effort */
    }
  }

  /** Full check against the cloud: upload, download or ask. Safe to call any time. */
  sync(): Promise<void> {
    if (!this.running) {
      this.running = this.run().finally(() => {
        this.running = null;
      });
    }
    return this.running;
  }

  /**
   * Uploads local progress if it changed and enough time passed (or `force`). Cheap when nothing
   * changed. Falls back to a full sync when the cloud moved on without this device.
   */
  async maybeUpload(force = false, keepalive = false): Promise<void> {
    if (!this.signedIn || this.running) return;
    if (this.status.kind === 'conflict' || this.status.kind === 'error') return;
    if (!force && this.now() - this.lastUploadAt < UPLOAD_EVERY_MS) return;
    const local = this.host.readLocal();
    if (!local || local === this.lastUploaded) return;
    const link = this.readLink();
    const uid = this.client.session?.userId;
    if (!link || link.userId !== uid) {
      await this.sync();
      return;
    }
    const job = (async () => {
      try {
        await this.client.ensureFresh();
        if (!this.client.session) return this.set({ kind: 'signedOut' });
        if (!(await this.push(local, link.rev, keepalive))) await this.run();
      } catch (err) {
        this.failed(err);
      }
    })().finally(() => {
      this.running = null;
    });
    this.running = job;
    return job;
  }

  private failed(err: unknown): void {
    if (err instanceof CloudError && err.status === 0) this.set({ kind: 'offline', message: err.message });
    else if (err instanceof CloudError && err.status === 401) this.set({ kind: 'signedOut' });
    else this.set({ kind: 'error', message: err instanceof Error ? err.message : 'Cloud save failed.' });
  }

  private async fetchRow(): Promise<Row | null> {
    const uid = this.client.session!.userId;
    const rows = await this.client.restJson<Row[]>(`saves?select=rev,data&user_id=eq.${uid}`, {}, 'Could not read your cloud save.');
    return rows[0] ?? null;
  }

  private columns(local: string): Record<string, unknown> {
    const s = this.host.summarize(local);
    const savedAt = savedAtOf(local) ?? this.now();
    return { data: local, saved_at: new Date(savedAt).toISOString(), best_stage: s?.stage ?? 1, rebirths: s?.rebirths ?? 0 };
  }

  private linked(rev: number, local: string): void {
    this.writeLink({ userId: this.client.session!.userId, rev, taps: this.host.summarize(local)?.taps ?? 0 });
    this.lastUploaded = local;
    this.lastUploadAt = this.now();
    this.set({ kind: 'synced', at: this.now() });
  }

  /** Replaces cloud revision `rev`. False when the cloud no longer holds that revision. */
  private async push(local: string, rev: number, keepalive = false): Promise<boolean> {
    const uid = this.client.session!.userId;
    const body = JSON.stringify({ ...this.columns(local), rev: rev + 1 });
    const res = await this.client.rest(`saves?user_id=eq.${uid}&rev=eq.${rev}&select=rev`, {
      method: 'PATCH',
      headers: { Prefer: 'return=representation' },
      body,
      // Lets the upload finish as the page closes; browsers only allow this for small bodies.
      keepalive: keepalive && body.length < 60_000,
    });
    if (!res.ok) throw new CloudError('Could not upload your progress.', res.status);
    const rows = (await res.json()) as { rev: number }[];
    if (rows.length === 0) return false;
    this.linked(rows[0]!.rev, local);
    return true;
  }

  private async insert(local: string): Promise<boolean> {
    const res = await this.client.rest('saves', {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({ ...this.columns(local), user_id: this.client.session!.userId, rev: 1 }),
    });
    if (res.status === 409) return false;
    if (!res.ok) throw new CloudError('Could not create your cloud save.', res.status);
    this.linked(1, local);
    return true;
  }

  private async run(): Promise<void> {
    if (!this.client.session) return this.set({ kind: 'signedOut' });
    this.set({ kind: 'syncing' });
    try {
      for (let attempt = 0; attempt < 3; attempt++) {
        if (!(await this.client.ensureFresh())) return this.set({ kind: 'signedOut' });
        if (await this.resolve()) return;
      }
      this.set({ kind: 'error', message: 'Your save kept changing on another device. Try again.' });
    } catch (err) {
      this.failed(err);
    }
  }

  /** One pass. False when another device got in between and the pass should be repeated. */
  private async resolve(): Promise<boolean> {
    const uid = this.client.session!.userId;
    const local = this.host.readLocal();
    const row = await this.fetchRow();
    if (!row) {
      if (!local) {
        this.set({ kind: 'synced', at: this.now() });
        return true;
      }
      return this.insert(local);
    }
    if (local === row.data) {
      this.linked(row.rev, row.data);
      return true;
    }
    const link = this.readLink();
    const mine = local ? this.host.summarize(local) : null;
    const cloud = this.host.summarize(row.data);
    if (!cloud) {
      // Unreadable here (newer build, or a damaged row). Never upload over it.
      this.set({
        kind: 'error',
        message: 'Your cloud save could not be read on this version. Reload the page, or update the game, and try again.',
      });
      return true;
    }
    if (link && link.userId === uid && link.rev === row.rev) {
      // Same revision we last synced: upload newer local play — unless this device is blank
      // and the cloud still has real progress (stale link after a wipe / failed adopt).
      if (local && mine && !(isFresh(mine) && !isFresh(cloud))) return this.push(local, row.rev);
      if (!mine || isFresh(mine)) {
        this.host.adopt(row.data);
        this.linked(row.rev, row.data);
        return true;
      }
      return true;
    }
    const playedHere = !link || link.userId !== uid || !mine || mine.taps !== link.taps;
    if (!local || !mine || isFresh(mine) || !playedHere) {
      // Nothing worth keeping on this device (or nothing played since the last sync): take the cloud.
      this.host.adopt(row.data);
      this.linked(row.rev, row.data);
      return true;
    }
    if (isFresh(cloud)) return this.push(local, row.rev);
    this.pending = { row, local };
    this.set({ kind: 'conflict', conflict: { local: mine, cloud } });
    return true;
  }

  /** Answers a conflict by keeping this device's progress and overwriting the cloud copy. */
  async keepLocal(): Promise<void> {
    const p = this.pending;
    if (!p || !this.client.session) return;
    this.pending = null;
    this.set({ kind: 'syncing' });
    try {
      await this.client.ensureFresh();
      const local = this.host.readLocal() ?? p.local;
      if (!(await this.push(local, p.row.rev))) await this.run();
    } catch (err) {
      this.failed(err);
    }
  }

  /** Answers a conflict by loading the cloud progress on this device. */
  useCloud(): void {
    const p = this.pending;
    const uid = this.client.session?.userId;
    if (!p || !uid) return;
    this.pending = null;
    this.writeLink({ userId: uid, rev: p.row.rev, taps: this.host.summarize(p.row.data)?.taps ?? 0 });
    this.lastUploaded = p.row.data;
    this.host.adopt(p.row.data);
  }

  /**
   * Permanently deletes the player's cloud account and everything stored with it, then signs out.
   * Progress on this device is kept. Throws (and stays signed in) when the server refuses.
   */
  async deleteAccount(): Promise<void> {
    await this.client.ensureFresh();
    const res = await this.client.rest('rpc/delete_my_account', { method: 'POST', body: '{}' });
    if (!res.ok) throw new Error('Could not delete your account. Check your connection and try again.');
    await this.signOut();
  }

  async signOut(): Promise<void> {
    this.pending = null;
    this.writeLink(null);
    this.lastUploaded = null;
    await this.client.signOut();
    this.set({ kind: 'signedOut' });
  }
}
