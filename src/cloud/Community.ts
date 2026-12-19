import type { StorageAdapter } from '../persistence/storage';
import { NAME_REFUSED, nameAllowed } from '../content/nameFilter';
import { CloudError, type SupabaseClient } from './supabase';

/**
 * Guilds and the weekly Mythic Tower race, through the checked database functions in
 * supabase/migrations/0003_community.sql. The functions decide who may do what; this class only calls
 * them, keeps a little local state (hits not yet sent, this week's race best) and turns their error
 * codes into sentences.
 */

export interface GuildSummary {
  id: string;
  name: string;
  members: number;
  /** This week's guild boss health, in hits. */
  hp: number;
  /** Hits dealt to this week's boss so far. */
  hits: number;
}

export interface RosterEntry {
  name: string;
  role: 'leader' | 'member';
  you: boolean;
  hits: number;
  stage: number;
}

export interface MyGuild extends GuildSummary {
  open: boolean;
  code: string;
  week: string;
  claimed: boolean;
  role: 'leader' | 'member';
  roster: RosterEntry[];
}

export interface RaidMember {
  name: string;
  you: boolean;
  points: number;
  attempts: number;
}

/** The caller's guild raid this week (from my_raid). */
export interface RaidView {
  week: string;
  boss: string;
  tier: number;
  tierDamage: number;
  tierHp: number;
  total: number;
  size: number;
  attemptsToday: number;
  attemptsLeft: number;
  myPoints: number;
  myAttempts: number;
  members: RaidMember[];
  /** Last week: tiers the guild cleared and whether the caller attacked. */
  prev: { week: string; cleared: number; attacked: boolean };
}

/** The World Boss as the server sees it (supabase/migrations/0013_world_boss.sql). */
export interface WorldBossView {
  active: boolean;
  weekend: string;
  boss: string;
  tier: number;
  tierDamage: number;
  tierHp: number;
  total: number;
  players: number;
  attemptsLeft: number;
  myPoints: number;
  myRank: number | null;
  top: { rank: number; name: string; points: number; you: boolean }[];
  prev: { weekend: string; cleared: number; attacked: boolean };
}

export interface RaidAttempt {
  id: string;
  boss: string;
  tier: number;
}

export interface RaidBoardEntry {
  rank: number;
  name: string;
  tier: number;
  total: number;
  mine: boolean;
}

export interface RaceEntry {
  rank: number;
  floor: number;
  name: string;
  you: boolean;
}

export interface RaceBoard {
  week: string;
  racers: number;
  me: { rank: number; floor: number } | null;
  top: RaceEntry[];
}

export interface RaceResult {
  week: string;
  rank: number;
  floor: number;
}

export const GUILD_MAX_MEMBERS = 20;
export const GUILD_NAME_RE = /^[A-Za-z0-9][A-Za-z0-9 _.'-]{1,18}[A-Za-z0-9]$/;
const HITS_KEY = 'tap-guardians.guild-hits';
const RACE_KEY = 'tap-guardians.race';
const RAID_PENDING_KEY = 'tap-guardians.raid-pending';
const WORLD_BOSS_PENDING_KEY = 'tap-guardians.world-boss-pending';
const MAX_HITS_PER_CALL = 5000;

const MESSAGES: Record<string, string> = {
  SIGN_IN: 'Sign in first (Settings → Account).',
  NO_NAME: 'Pick a leaderboard name first (Leaderboard in the menu).',
  IN_GUILD: 'You are already in a guild. Leave it first.',
  NAME_TAKEN: 'That guild name is taken. Try another.',
  NAME_BLOCKED: NAME_REFUSED,
  NO_GUILD: 'No guild has that code, or it is no longer open.',
  GUILD_FULL: `That guild is full (${GUILD_MAX_MEMBERS} members).`,
  NOT_LEADER: 'Only the guild leader can do that.',
  NO_GUILD_RAID: 'Join a guild to raid.',
  NO_ATTEMPTS: 'No raid attempts left today. They come back at midnight UTC.',
  NO_ATTEMPT: 'That raid attempt was already scored.',
};

/** ISO week in UTC, Monday to Sunday, written like the database writes it: 2026-W50. */
export function isoWeekKey(now: number): string {
  const d = new Date(now);
  const day = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const weekday = day.getUTCDay() || 7;
  day.setUTCDate(day.getUTCDate() + 4 - weekday); // the Thursday of this week decides the year
  const year = day.getUTCFullYear();
  const week = Math.ceil(((day.getTime() - Date.UTC(year, 0, 1)) / 86_400_000 + 1) / 7);
  return `${year}-W${String(week).padStart(2, '0')}`;
}

/** Turns a guild name into its stored form, or null when it is not allowed. */
export function cleanGuildName(raw: string): string | null {
  const name = raw.trim().replace(/\s+/g, ' ');
  return GUILD_NAME_RE.test(name) ? name : null;
}

export class Community {
  readonly client: SupabaseClient;
  private readonly storage: StorageAdapter;
  private readonly now: () => number;
  /** Whether the player is in a guild, as last seen; hits are only collected while true. */
  inGuild = false;
  private flushing = false;

  constructor(client: SupabaseClient, storage: StorageAdapter, now = () => Date.now()) {
    this.client = client;
    this.storage = storage;
    this.now = now;
  }

  get signedIn(): boolean {
    return this.client.session !== null;
  }

  private async rpc<T>(fn: string, args: Record<string, unknown> = {}, needsSignIn = true): Promise<T> {
    let res: Response;
    if (needsSignIn || this.signedIn) {
      if (!this.signedIn) throw new CloudError(MESSAGES.SIGN_IN!, 401);
      await this.client.ensureFresh();
      res = await this.client.rest(`rpc/${fn}`, { method: 'POST', body: JSON.stringify(args) });
    } else {
      res = await this.client.publicRest(`rpc/${fn}`, { method: 'POST', body: JSON.stringify(args) });
    }
    if (!res.ok) {
      let body: { message?: string; code?: string } = {};
      try {
        body = (await res.json()) as typeof body;
      } catch {
        /* no body */
      }
      const code = body.message ?? '';
      if (MESSAGES[code]) throw new CloudError(MESSAGES[code]!, res.status);
      if (res.status === 409 || body.code === '23505') throw new CloudError(MESSAGES.NAME_TAKEN!, 409);
      if (body.code === '23514') throw new CloudError('Guild names use 3 to 20 letters, numbers, spaces, dots, dashes or apostrophes.', 400);
      throw new CloudError('The guild service did not answer. Try again in a moment.', res.status);
    }
    const text = await res.text();
    return (text ? JSON.parse(text) : null) as T;
  }

  // ------------------------------------------------------------------ Guilds

  async myGuild(): Promise<MyGuild | null> {
    if (!this.signedIn) {
      this.inGuild = false;
      return null;
    }
    const g = await this.rpc<MyGuild | null>('my_guild');
    this.inGuild = g !== null;
    return g;
  }

  openGuilds(): Promise<GuildSummary[]> {
    return this.rpc<GuildSummary[]>('open_guilds', {}, false).then((list) => list ?? []);
  }

  async createGuild(rawName: string, open: boolean): Promise<void> {
    const name = cleanGuildName(rawName);
    if (!name) throw new CloudError('Guild names use 3 to 20 letters, numbers, spaces, dots, dashes or apostrophes.', 400);
    if (!nameAllowed(name)) throw new CloudError(NAME_REFUSED, 400);
    await this.rpc('create_guild', { p_name: name, p_open: open });
    this.inGuild = true;
  }

  async joinGuild(id: string | null, code: string | null): Promise<void> {
    await this.rpc('join_guild', { p_guild: id, p_code: code ? code.trim().toUpperCase() : null });
    this.inGuild = true;
  }

  async leaveGuild(): Promise<void> {
    await this.flushHits();
    await this.rpc('leave_guild');
    this.inGuild = false;
    this.writeHits(0);
  }

  setGuildOpen(open: boolean): Promise<void> {
    return this.rpc('set_guild_open', { p_open: open });
  }

  /** True the first time this week the guild boss has fallen; the caller then pays the reward. */
  claimGuildReward(): Promise<boolean> {
    return this.rpc<boolean>('claim_guild_reward').then(Boolean);
  }

  /** Hits waiting to be sent, kept on the device so a closed tab does not lose them. */
  pendingHits(): number {
    const raw = this.storage.read(HITS_KEY);
    if (!raw) return 0;
    try {
      const p = JSON.parse(raw) as { user?: string; hits?: number };
      return p.user === this.client.session?.userId && typeof p.hits === 'number' && p.hits > 0 ? Math.floor(p.hits) : 0;
    } catch {
      return 0;
    }
  }

  private writeHits(hits: number): void {
    try {
      if (hits > 0 && this.client.session) this.storage.write(HITS_KEY, JSON.stringify({ user: this.client.session.userId, hits }));
      else this.storage.remove(HITS_KEY);
    } catch {
      /* best effort */
    }
  }

  /** Counts hits toward the guild boss: 1 per monster, 10 per boss. Ignored outside a guild. */
  addHits(hits: number): void {
    if (!this.inGuild || !this.signedIn || hits <= 0) return;
    this.writeHits(this.pendingHits() + Math.floor(hits));
  }

  async flushHits(): Promise<void> {
    if (this.flushing || !this.signedIn) return;
    let pending = this.pendingHits();
    if (pending <= 0) return;
    this.flushing = true;
    try {
      while (pending > 0) {
        const send = Math.min(MAX_HITS_PER_CALL, pending);
        await this.rpc('add_guild_hits', { p_hits: send });
        pending -= send;
        this.writeHits(this.pendingHits() - send);
      }
    } catch {
      /* stays pending for the next try */
    } finally {
      this.flushing = false;
    }
  }

  // ------------------------------------------------------------------ Guild Raids

  myRaid(): Promise<RaidView | null> {
    if (!this.signedIn) return Promise.resolve(null);
    return this.rpc<RaidView | null>('my_raid');
  }

  /** Opens an attempt on the server (uses one of today's). */
  startRaidAttempt(): Promise<RaidAttempt> {
    return this.rpc<RaidAttempt>('start_raid_attempt');
  }

  /**
   * Sends a finished attempt's Raid Points. The result is kept on the device first, so a dropped connection is
   * retried by flushRaid() instead of losing the attempt.
   */
  async finishRaidAttempt(attemptId: string, points: number): Promise<RaidView | null> {
    try {
      this.storage.write(RAID_PENDING_KEY, JSON.stringify({ user: this.client.session?.userId, attemptId, points }));
    } catch {
      /* best effort */
    }
    const view = await this.rpc<RaidView | null>('finish_raid_attempt', { p_attempt: attemptId, p_points: Math.max(0, Math.floor(points)) });
    this.storage.remove(RAID_PENDING_KEY);
    return view;
  }

  /** Retries an attempt whose score never reached the server. */
  async flushRaid(): Promise<void> {
    if (!this.signedIn) return;
    const raw = this.storage.read(RAID_PENDING_KEY);
    if (!raw) return;
    try {
      const p = JSON.parse(raw) as { user?: string; attemptId?: string; points?: number };
      if (p.user !== this.client.session?.userId || typeof p.attemptId !== 'string') {
        this.storage.remove(RAID_PENDING_KEY);
        return;
      }
      await this.finishRaidAttempt(p.attemptId, p.points ?? 0);
    } catch (e) {
      // Already scored (or gone): nothing left to send.
      if (e instanceof CloudError && e.status < 500) this.storage.remove(RAID_PENDING_KEY);
    }
  }

  // ------------------------------------------------------------------ World Boss weekends

  myWorldBoss(): Promise<WorldBossView | null> {
    if (!this.signedIn) return Promise.resolve(null);
    return this.rpc<WorldBossView | null>('my_world_boss');
  }

  /** Opens a World Boss attempt (uses one of today's). The id is prefixed "wb:" for the fight. */
  async startWorldBossAttempt(): Promise<RaidAttempt> {
    const a = await this.rpc<RaidAttempt>('start_world_boss_attempt');
    return { ...a, id: `wb:${a.id}` };
  }

  /** Sends a finished World Boss attempt's points; kept on the device first so a dropped connection is retried. */
  async finishWorldBossAttempt(attemptId: string, points: number): Promise<WorldBossView | null> {
    const id = attemptId.replace(/^wb:/, '');
    try {
      this.storage.write(WORLD_BOSS_PENDING_KEY, JSON.stringify({ user: this.client.session?.userId, attemptId: id, points }));
    } catch {
      /* best effort */
    }
    const view = await this.rpc<WorldBossView | null>('finish_world_boss_attempt', { p_attempt: id, p_points: Math.max(0, Math.floor(points)) });
    this.storage.remove(WORLD_BOSS_PENDING_KEY);
    return view;
  }

  async flushWorldBoss(): Promise<void> {
    if (!this.signedIn) return;
    const raw = this.storage.read(WORLD_BOSS_PENDING_KEY);
    if (!raw) return;
    try {
      const p = JSON.parse(raw) as { user?: string; attemptId?: string; points?: number };
      if (p.user !== this.client.session?.userId || typeof p.attemptId !== 'string') {
        this.storage.remove(WORLD_BOSS_PENDING_KEY);
        return;
      }
      await this.finishWorldBossAttempt(p.attemptId, p.points ?? 0);
    } catch (e) {
      if (e instanceof CloudError && e.status < 500) this.storage.remove(WORLD_BOSS_PENDING_KEY);
    }
  }

  raidBoard(): Promise<RaidBoardEntry[]> {
    if (!this.signedIn) return Promise.resolve([]);
    return this.rpc<RaidBoardEntry[]>('raid_board').then((list) => list ?? []);
  }

  // ------------------------------------------------------------------ Weekly Tower race

  /** This week's best Mythic floor (climbing from floor 1) as known on this device. */
  raceBestThisWeek(): number {
    try {
      const r = JSON.parse(this.storage.read(RACE_KEY) ?? '{}') as { week?: string; floor?: number; user?: string };
      return r.week === isoWeekKey(this.now()) && r.user === (this.client.session?.userId ?? '') && typeof r.floor === 'number' ? r.floor : 0;
    } catch {
      return 0;
    }
  }

  /** Records a floor reached in a Mythic climb that began on floor 1. Only new bests are sent. */
  async reportRaceFloor(floor: number): Promise<void> {
    if (!this.signedIn || floor <= this.raceBestThisWeek()) return;
    try {
      this.storage.write(RACE_KEY, JSON.stringify({ week: isoWeekKey(this.now()), floor, user: this.client.session!.userId }));
    } catch {
      /* best effort */
    }
    try {
      await this.rpc('report_race', { p_floor: floor });
    } catch {
      /* the next new floor tries again with a higher number */
    }
  }

  raceBoard(week: string | null = null): Promise<RaceBoard> {
    return this.rpc<RaceBoard>('race_board', { p_week: week }, false);
  }

  /** Last week's placing, once; null when the player did not race or was already paid. */
  claimRaceReward(): Promise<RaceResult | null> {
    if (!this.signedIn) return Promise.resolve(null);
    return this.rpc<RaceResult | null>('claim_race_reward');
  }
}
