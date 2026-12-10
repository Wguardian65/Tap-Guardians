import type { StorageAdapter } from '../persistence/storage';
import { CloudError, type SupabaseClient } from './supabase';

/**
 * Rift Runs online: the Deep Rift, Heat, Daily Rift and challenge boards, and the weekly guild Rift race, through the
 * checked database functions in supabase/migrations/0005_rift.sql. Reading works without signing in; reporting
 * needs a signed-in player. Until that migration has been run, calls fail with `missing` set, and the game says so.
 */

export interface RiftBoardRow {
  rank: number;
  name: string;
  stage: number;
  heat: number;
  guardian: string;
  build: string[];
  you: boolean;
}

export interface RiftBoard {
  board: string;
  period: string;
  players: number;
  me: { rank: number; stage: number; heat: number } | null;
  top: RiftBoardRow[];
}

export interface GuildRace {
  week: string;
  top: { rank: number; name: string; stages: number; yours: boolean }[];
  mine: { name: string; rank: number | null; stages: number; members: { name: string; stages: number; you: boolean }[] } | null;
}

export class RiftCloudError extends CloudError {
  /** The Rift functions are not in the database yet (migration 0005 not run). */
  readonly missing: boolean;

  constructor(message: string, status: number, missing: boolean) {
    super(message, status);
    this.missing = missing;
  }
}

const PENDING_KEY = 'tap-guardians.rift-guild';

export class RiftBoards {
  readonly client: SupabaseClient;
  private readonly storage: StorageAdapter;
  private flushing = false;

  constructor(client: SupabaseClient, storage: StorageAdapter) {
    this.client = client;
    this.storage = storage;
  }

  get signedIn(): boolean {
    return this.client.session !== null;
  }

  private async rpc<T>(fn: string, args: Record<string, unknown>, needsSignIn: boolean): Promise<T> {
    let res: Response;
    if (needsSignIn || this.signedIn) {
      if (!this.signedIn) throw new RiftCloudError('Sign in to post Rift scores.', 401, false);
      await this.client.ensureFresh();
      res = await this.client.rest(`rpc/${fn}`, { method: 'POST', body: JSON.stringify(args) });
    } else {
      res = await this.client.publicRest(`rpc/${fn}`, { method: 'POST', body: JSON.stringify(args) });
    }
    if (!res.ok) {
      let code = '';
      try {
        code = ((await res.json()) as { code?: string }).code ?? '';
      } catch {
        /* no body */
      }
      const missing = res.status === 404 || code === 'PGRST202' || code === '42883';
      throw new RiftCloudError(missing ? 'Rift boards are not set up on the server yet.' : 'The Rift boards did not answer. Try again in a moment.', res.status, missing);
    }
    const text = await res.text();
    return (text ? JSON.parse(text) : null) as T;
  }

  /**
   * Posts a run to a board ('deep', 'heat', 'daily' or 'ch:<id>'), with how long it took: the server only accepts
   * believable runs (see supabase/migrations/0006_hardening.sql). Silent when not signed in.
   */
  async report(board: string, stage: number, heat: number, guardian: string, build: string[], seconds: number): Promise<void> {
    if (!this.signedIn) return;
    await this.rpc(
      'report_rift',
      { p_board: board, p_stage: Math.floor(stage), p_heat: Math.floor(heat), p_guardian: guardian, p_build: build.slice(0, 8), p_seconds: Math.floor(seconds) },
      true,
    );
  }

  board(board: string, period: string | null = null): Promise<RiftBoard> {
    return this.rpc<RiftBoard>('rift_board', { p_board: board, p_period: period ?? '' }, false);
  }

  guildRace(): Promise<GuildRace> {
    return this.rpc<GuildRace>('rift_guild_race', {}, false);
  }

  /** Counts a Rift stage cleared toward the guild race; sent in batches. */
  addStages(n: number): void {
    if (!this.signedIn || n <= 0) return;
    const pending = this.pending() + n;
    this.storage.write(PENDING_KEY, String(pending));
  }

  private pending(): number {
    const n = Number(this.storage.read(PENDING_KEY) ?? 0);
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  }

  async flush(): Promise<void> {
    const n = Math.min(300, this.pending());
    if (!n || this.flushing || !this.signedIn) return;
    this.flushing = true;
    try {
      await this.rpc('add_rift_stages', { p_stages: n }, true);
      this.storage.write(PENDING_KEY, String(Math.max(0, this.pending() - n)));
    } catch (e) {
      // Without the migration the stages can never be sent: drop them rather than pile up.
      if (e instanceof RiftCloudError && e.missing) this.storage.remove(PENDING_KEY);
    } finally {
      this.flushing = false;
    }
  }
}
