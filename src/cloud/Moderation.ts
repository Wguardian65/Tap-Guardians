import type { StorageAdapter } from '../persistence/storage';
import { CloudError, type SupabaseClient } from './supabase';

/**
 * Reporting and hiding other players (App Store guideline 1.2). Reports go to `report_player` and
 * `report_guild` in supabase/migrations/0012_moderation.sql, which rename a name once 3 different players
 * report it. Hidden players are kept on this device only: their names show as "Hidden player" and their
 * Arena teams are left out.
 */

export type ReportResult = 'reported' | 'renamed';

export const HIDDEN_NAME = 'Hidden player';
const HIDDEN_KEY = 'tap-guardians.hidden-players';
const MAX_HIDDEN = 500;

const MESSAGES: Record<string, string> = {
  SIGN_IN: 'Sign in to report a name.',
  NOT_FOUND: 'That name is no longer on the board.',
  TOO_MANY: 'You have sent a lot of reports today. Try again tomorrow.',
};

export class Moderation {
  readonly client: SupabaseClient;
  private readonly storage: StorageAdapter;
  private hiddenIds: Set<string> | null = null;

  constructor(client: SupabaseClient, storage: StorageAdapter) {
    this.client = client;
    this.storage = storage;
  }

  get signedIn(): boolean {
    return this.client.session !== null;
  }

  private hidden(): Set<string> {
    if (this.hiddenIds) return this.hiddenIds;
    let ids: string[] = [];
    try {
      const raw: unknown = JSON.parse(this.storage.read(HIDDEN_KEY) ?? '[]');
      if (Array.isArray(raw)) ids = raw.filter((x): x is string => typeof x === 'string');
    } catch {
      /* unreadable: start empty */
    }
    this.hiddenIds = new Set(ids);
    return this.hiddenIds;
  }

  isHidden(userId: string): boolean {
    return this.hidden().has(userId);
  }

  /** Hides or shows a player on this device. */
  setHidden(userId: string, hide: boolean): void {
    const set = this.hidden();
    if (hide) set.add(userId);
    else set.delete(userId);
    this.storage.write(HIDDEN_KEY, JSON.stringify([...set].slice(-MAX_HIDDEN)));
  }

  /** The name to show for a player: their own, or "Hidden player" when hidden here. */
  displayName(userId: string, name: string): string {
    return this.isHidden(userId) ? HIDDEN_NAME : name;
  }

  reportPlayer(userId: string): Promise<ReportResult> {
    return this.report('report_player', { p_user: userId });
  }

  reportGuild(guildId: string): Promise<ReportResult> {
    return this.report('report_guild', { p_guild: guildId });
  }

  private async report(fn: string, args: Record<string, string>): Promise<ReportResult> {
    if (!this.signedIn) throw new CloudError(MESSAGES.SIGN_IN!, 401);
    await this.client.ensureFresh();
    const res = await this.client.rest(`rpc/${fn}`, { method: 'POST', body: JSON.stringify(args) });
    if (!res.ok) {
      let code = '';
      try {
        code = ((await res.json()) as { message?: string }).message ?? '';
      } catch {
        /* no body */
      }
      throw new CloudError(MESSAGES[code] ?? 'Could not send the report. Try again in a moment.', res.status);
    }
    const out: unknown = await res.json();
    return out === 'renamed' ? 'renamed' : 'reported';
  }
}
