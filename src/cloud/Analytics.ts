import type { StorageAdapter } from '../persistence/storage';
import { CloudError, type SupabaseClient } from './supabase';

/**
 * Anonymous play analytics, stored in our own Supabase table `events`
 * (supabase/migrations/0003_community.sql). Players can add events but never read them.
 *
 * Each device gets a random id (no account, email or name is sent), and each page visit a session id.
 * Events are queued and sent in small batches every half minute, and when the page is hidden.
 */

export type Props = Record<string, string | number | boolean | null>;

export interface TrackedEvent {
  name: string;
  props: Props;
  /** Epoch ms. */
  at: number;
}

export const PLAYER_KEY = 'tap-guardians.player';
const FLUSH_MS = 30_000;
const MAX_QUEUE = 200;
const BATCH = 50;
const RECENT = 30;
const NAME_RE = /^[a-z_]{2,40}$/;

function randomId(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
  }
}

/** Keeps values small and flat so one event never grows past the table's size limit. */
function clean(props: Props): Props {
  const out: Props = {};
  let n = 0;
  for (const [k, v] of Object.entries(props)) {
    if (n++ >= 16) break;
    if (typeof v === 'string') out[k.slice(0, 32)] = v.slice(0, 200);
    else if (typeof v === 'number') out[k.slice(0, 32)] = Number.isFinite(v) ? Math.round(v * 1000) / 1000 : null;
    else out[k.slice(0, 32)] = v;
  }
  return out;
}

export class Analytics {
  readonly player: string;
  readonly session: string;
  private readonly client: SupabaseClient;
  private readonly build: string;
  private readonly now: () => number;
  private queue: TrackedEvent[] = [];
  private readonly recent: TrackedEvent[] = [];
  private sending = false;
  private timer = 0;
  /** Added to every event as it is sent (see audience.ts). */
  labels: () => Props = () => ({});

  constructor(client: SupabaseClient, storage: StorageAdapter, build: string, now = () => Date.now()) {
    this.client = client;
    this.build = build.slice(0, 40);
    this.now = now;
    let player = storage.read(PLAYER_KEY);
    if (!player || player.length < 8 || player.length > 64) {
      player = randomId();
      try {
        storage.write(PLAYER_KEY, player);
      } catch {
        /* a fresh id each visit is still useful */
      }
    }
    this.player = player;
    this.session = randomId();
  }

  /** Starts the periodic flush. Not used by tests, which flush by hand. */
  start(): void {
    if (this.timer) return;
    this.timer = window.setInterval(() => void this.flush(), FLUSH_MS);
  }

  track(name: string, props: Props = {}): void {
    if (!NAME_RE.test(name)) return;
    const event = { name, props: clean(props), at: this.now() };
    this.queue.push(event);
    if (this.queue.length > MAX_QUEUE) this.queue.splice(0, this.queue.length - MAX_QUEUE);
    this.recent.push(event);
    if (this.recent.length > RECENT) this.recent.shift();
  }

  /** The latest events, oldest first, to attach to a bug report. */
  recentEvents(): TrackedEvent[] {
    return [...this.recent];
  }

  get pending(): number {
    return this.queue.length;
  }

  /** Sends queued events. Failed batches stay queued for the next try. */
  async flush(keepalive = false): Promise<void> {
    if (this.sending || this.queue.length === 0) return;
    this.sending = true;
    const batch = this.queue.slice(0, BATCH);
    const labels = clean(this.labels());
    try {
      const body = JSON.stringify(
        batch.map((e) => ({ player: this.player, session: this.session, name: e.name, props: { ...e.props, ...labels }, build: this.build, at: new Date(e.at).toISOString() })),
      );
      const res = await this.client.publicRest('events', {
        method: 'POST',
        headers: { Prefer: 'return=minimal' },
        body,
        keepalive: keepalive && body.length < 60_000,
      });
      // A rejected batch (bad data) is dropped rather than retried forever; a network failure is kept.
      if (res.ok || (res.status >= 400 && res.status < 500)) this.queue.splice(0, batch.length);
    } catch (err) {
      if (!(err instanceof CloudError)) this.queue.splice(0, batch.length);
    } finally {
      this.sending = false;
    }
  }
}
