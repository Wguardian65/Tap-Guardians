import { NAME_REFUSED, nameAllowed } from '../content/nameFilter';
import { CloudError, type SupabaseClient } from './supabase';

/**
 * The public leaderboard (table `leaderboard`, supabase/migrations/0002_leaderboard.sql).
 * Anyone may read it; a signed-in player who picked a name keeps their own row up to date.
 */

export type BoardOrder = 'stage' | 'rebirths';

export interface BoardEntry {
  userId: string;
  name: string;
  bestStage: number;
  rebirths: number;
}

export interface Standing {
  /** The player's own row, or null before they joined. */
  me: BoardEntry | null;
  /** 1-based rank in the requested order, or null before they joined. */
  rank: number | null;
}

interface Row {
  user_id: string;
  name: string;
  best_stage: number;
  rebirths: number;
}

export const NAME_RE = /^[A-Za-z0-9][A-Za-z0-9 _.-]{1,14}[A-Za-z0-9]$/;
export const TOP_COUNT = 50;

const COLUMNS = 'user_id,name,best_stage,rebirths';
const ORDER: Record<BoardOrder, string> = {
  stage: 'best_stage.desc,rebirths.desc,updated_at.asc',
  rebirths: 'rebirths.desc,best_stage.desc,updated_at.asc',
};

const toEntry = (r: Row): BoardEntry => ({ userId: r.user_id, name: r.name, bestStage: r.best_stage, rebirths: r.rebirths });

/** Trims and collapses spaces; null when the name is not allowed. */
export function cleanName(raw: string): string | null {
  const name = raw.trim().replace(/\s+/g, ' ');
  return NAME_RE.test(name) ? name : null;
}

export class Leaderboard {
  readonly client: SupabaseClient;
  private me: BoardEntry | null = null;
  private meLoaded = false;
  private lastSent = '';

  constructor(client: SupabaseClient) {
    this.client = client;
  }

  get signedIn(): boolean {
    return this.client.session !== null;
  }

  /** The top players in one order. Works without signing in. */
  async top(order: BoardOrder, limit = TOP_COUNT): Promise<BoardEntry[]> {
    const res = await this.client.publicRest(`leaderboard?select=${COLUMNS}&order=${ORDER[order]}&limit=${limit}`);
    if (!res.ok) throw new CloudError('Could not load the leaderboard.', res.status);
    return ((await res.json()) as Row[]).map(toEntry);
  }

  /** This player's row, cached after the first look. */
  async mine(refresh = false): Promise<BoardEntry | null> {
    const s = this.client.session;
    if (!s) return null;
    if (this.meLoaded && !refresh && this.me?.userId === s.userId) return this.me;
    await this.client.ensureFresh();
    const rows = await this.client.restJson<Row[]>(`leaderboard?select=${COLUMNS}&user_id=eq.${s.userId}`, {}, 'Could not load your leaderboard entry.');
    this.me = rows[0] ? toEntry(rows[0]) : null;
    this.meLoaded = true;
    return this.me;
  }

  /** Where this player stands in one order. */
  async standing(order: BoardOrder): Promise<Standing> {
    const me = await this.mine();
    if (!me) return { me: null, rank: null };
    const ahead =
      order === 'stage'
        ? `or=(best_stage.gt.${me.bestStage},and(best_stage.eq.${me.bestStage},rebirths.gt.${me.rebirths}))`
        : `or=(rebirths.gt.${me.rebirths},and(rebirths.eq.${me.rebirths},best_stage.gt.${me.bestStage}))`;
    const res = await this.client.publicRest(`leaderboard?select=user_id&${ahead}`, { headers: { Prefer: 'count=exact', Range: '0-0' } });
    if (!res.ok) return { me, rank: null };
    const total = Number(res.headers.get('Content-Range')?.split('/')[1]);
    return { me, rank: Number.isFinite(total) ? total + 1 : null };
  }

  /** Joins the board under a name, or renames. Throws a CloudError with a player-facing message. */
  async setName(raw: string, bestStage: number, rebirths: number): Promise<BoardEntry> {
    const name = cleanName(raw);
    if (!name) throw new CloudError('Use 3 to 16 letters, numbers, spaces, dots, dashes or underscores.', 400);
    if (!nameAllowed(name)) throw new CloudError(NAME_REFUSED, 400);
    const s = this.client.session;
    if (!s) throw new CloudError('Sign in first.', 401);
    await this.client.ensureFresh();
    const res = await this.client.rest('leaderboard?on_conflict=user_id', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
      body: JSON.stringify({ user_id: s.userId, name, best_stage: Math.max(1, bestStage), rebirths: Math.max(0, rebirths) }),
    });
    if (res.status === 409) throw new CloudError('That name is taken. Try another.', 409);
    if (res.status === 400) throw new CloudError(NAME_REFUSED, 400);
    if (!res.ok) throw new CloudError('Could not save your name.', res.status);
    const rows = (await res.json()) as Row[];
    this.me = rows[0] ? toEntry(rows[0]) : { userId: s.userId, name, bestStage, rebirths };
    this.meLoaded = true;
    this.lastSent = `${s.userId}:${bestStage}:${rebirths}`;
    return this.me;
  }

  /** Updates this player's row with new progress. Does nothing before they joined or when nothing changed. */
  async report(bestStage: number, rebirths: number): Promise<void> {
    const s = this.client.session;
    if (!s) return;
    const key = `${s.userId}:${bestStage}:${rebirths}`;
    if (key === this.lastSent) return;
    const me = await this.mine();
    if (!me) return;
    if (me.bestStage === bestStage && me.rebirths === rebirths) {
      this.lastSent = key;
      return;
    }
    const res = await this.client.rest(`leaderboard?user_id=eq.${s.userId}`, {
      method: 'PATCH',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({ best_stage: Math.max(1, bestStage), rebirths: Math.max(0, rebirths) }),
    });
    if (!res.ok) return;
    this.me = { ...me, bestStage, rebirths };
    this.lastSent = key;
  }

  /** Forgets the cached row (after signing out or in as someone else). */
  reset(): void {
    this.me = null;
    this.meLoaded = false;
    this.lastSent = '';
  }
}
