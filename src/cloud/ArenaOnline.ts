import { cleanOnlineTeam, type ArenaFighter, type OnlineArenaPlayer } from '../content/arena';
import { CloudError, type SupabaseClient } from './supabase';

/**
 * The Arena online: publishes the player's team and rating, fetches other players' saved teams near a rating,
 * records attacks on those teams and reads the season board, through the checked database functions in
 * supabase/migrations/0009_arena.sql. Reading works without signing in; publishing and reporting need a signed-in
 * player. Until that migration has been run, calls fail with `missing` set, and the Arena simply keeps using bots.
 */

export interface ArenaBoardRow {
  rank: number;
  /** Account id (from migration 0010 on), used to challenge this player. */
  id?: string;
  name: string;
  rating: number;
  guardian: string;
  you: boolean;
}

export interface ArenaBoard {
  season: string;
  players: number;
  me: { rank: number; rating: number; defenses: number; held: number } | null;
  top: ArenaBoardRow[];
}

export class ArenaCloudError extends CloudError {
  /** The Arena functions are not in the database yet (migration 0009 not run). */
  readonly missing: boolean;

  constructor(message: string, status: number, missing: boolean) {
    super(message, status);
    this.missing = missing;
  }
}

export class ArenaOnline {
  readonly client: SupabaseClient;
  /** True once a call found the functions missing; the Arena stops asking until the page reloads. */
  missing = false;
  private lastPublished = '';

  constructor(client: SupabaseClient) {
    this.client = client;
  }

  get signedIn(): boolean {
    return this.client.session !== null;
  }

  private async rpc<T>(fn: string, args: Record<string, unknown>, needsSignIn: boolean): Promise<T> {
    let res: Response;
    if (needsSignIn || this.signedIn) {
      if (!this.signedIn) throw new ArenaCloudError('Sign in to fight other players.', 401, false);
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
      if (missing) this.missing = true;
      throw new ArenaCloudError(missing ? 'The online Arena is not set up on the server yet.' : 'The Arena server did not answer. Try again in a moment.', res.status, missing);
    }
    const text = await res.text();
    return (text ? JSON.parse(text) : null) as T;
  }

  /** Posts the team and rating for others to fight; skipped when nothing changed since the last post. */
  async publish(rating: number, best: number, team: ArenaFighter[]): Promise<void> {
    if (!this.signedIn || this.missing) return;
    const body = { p_rating: Math.round(rating), p_best: Math.round(best), p_team: team.map((f) => ({ kind: f.kind, id: f.id, stars: f.stars, evolution: f.evolution })) };
    const key = JSON.stringify(body);
    if (key === this.lastPublished) return;
    await this.rpc('arena_publish', body, true);
    this.lastPublished = key;
  }

  /** Other players' teams near a rating, with any team the game does not recognise left out. */
  async opponents(rating: number): Promise<OnlineArenaPlayer[]> {
    if (this.missing) return [];
    const rows = await this.rpc<{ id: string; name: string; rating: number; team: unknown }[]>('arena_opponents', { p_rating: Math.round(rating) }, false);
    const out: OnlineArenaPlayer[] = [];
    for (const r of Array.isArray(rows) ? rows : []) {
      const team = cleanOnlineTeam(r?.team);
      if (!team || typeof r.id !== 'string' || typeof r.rating !== 'number') continue;
      out.push({ id: r.id, name: typeof r.name === 'string' && r.name ? r.name.slice(0, 16) : 'Guardian', rating: Math.round(r.rating), team });
    }
    return out;
  }

  /** Records a fight against another player's team. Silent when not signed in. */
  async report(defender: string, attackerWon: boolean): Promise<void> {
    if (!this.signedIn || this.missing) return;
    await this.rpc('arena_report', { p_defender: defender, p_attacker_won: attackerWon }, true);
  }

  /** One player's posted team by challenge code (the first 8 characters of their account id) or full id; null when none. */
  async team(code: string): Promise<OnlineArenaPlayer | null> {
    const c = code.trim().toLowerCase();
    if (!/^[0-9a-f]{8}$/.test(c) && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(c)) return null;
    const r = await this.rpc<{ id: string; name: string; rating: number; team: unknown } | null>('arena_team', { p_code: c }, false);
    const team = r ? cleanOnlineTeam(r.team) : null;
    if (!r || !team || typeof r.id !== 'string' || typeof r.rating !== 'number') return null;
    return { id: r.id, name: typeof r.name === 'string' && r.name ? r.name.slice(0, 16) : 'Guardian', rating: Math.round(r.rating), team };
  }

  /** The signed-in player's own challenge code. */
  get myCode(): string | null {
    const id = this.client.session?.userId;
    return id ? id.slice(0, 8).toLowerCase() : null;
  }

  board(): Promise<ArenaBoard> {
    return this.rpc<ArenaBoard>('arena_board', {}, false);
  }
}
