import type { StorageAdapter } from '../persistence/storage';

/**
 * A tiny Supabase client for sign-in and the saves table, using fetch only (no SDK).
 *
 * Only the project URL and its public key reach the browser. The public key identifies the project;
 * what a signed-in player may touch is decided by Row Level Security in the database
 * (supabase/migrations/0001_saves.sql). The service-role and secret keys are never used here.
 */

export interface CloudEnv {
  url: string;
  key: string;
}

/** The Supabase project the build was made for, or null when cloud saves are not set up. */
export function cloudEnv(env: Record<string, unknown> = import.meta.env): CloudEnv | null {
  const str = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');
  const url = str(env.NEXT_PUBLIC_SUPABASE_URL).replace(/\/+$/, '');
  const key = str(env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) || str(env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  if (!/^https:\/\/[^/]+$/.test(url) || !key) return null;
  return { url, key };
}

export interface Session {
  accessToken: string;
  refreshToken: string;
  /** Epoch ms when the access token expires. */
  expiresAt: number;
  userId: string;
  email: string | null;
}

export class CloudError extends Error {
  readonly status: number;
  constructor(message: string, status = 0) {
    super(message);
    this.status = status;
  }
}

export type FetchFn = (input: string, init?: RequestInit) => Promise<Response>;

export const SESSION_KEY = 'tap-guardians.auth';
const REFRESH_MARGIN_MS = 60_000;

function decodeJwt(token: string): Record<string, unknown> | null {
  try {
    const part = token.split('.')[1];
    if (!part) return null;
    const b64 = part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '=');
    const json = decodeURIComponent(
      Array.from(atob(b64), (c) => `%${c.charCodeAt(0).toString(16).padStart(2, '0')}`).join(''),
    );
    const parsed: unknown = JSON.parse(json);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** How the player signed in ('google', 'apple' or 'email'), read from the session's own token. */
export function signInMethod(session: Session): string {
  const app = decodeJwt(session.accessToken)?.app_metadata as { provider?: unknown } | undefined;
  return typeof app?.provider === 'string' ? app.provider.slice(0, 20) : 'unknown';
}

/** Builds a session from the tokens Supabase hands back after sign-in or a refresh. */
export function sessionFromTokens(
  accessToken: string,
  refreshToken: string,
  expiresInSeconds: number | null,
  now: number,
): Session | null {
  const claims = decodeJwt(accessToken);
  const userId = typeof claims?.sub === 'string' ? claims.sub : '';
  if (!userId || !refreshToken) return null;
  const exp = typeof claims?.exp === 'number' ? claims.exp * 1000 : null;
  const expiresAt = exp ?? now + (expiresInSeconds ?? 3600) * 1000;
  const email = typeof claims?.email === 'string' && claims.email ? claims.email : null;
  return { accessToken, refreshToken, expiresAt, userId, email };
}

function readError(body: unknown, fallback: string): string {
  if (body && typeof body === 'object') {
    const b = body as Record<string, unknown>;
    for (const k of ['error_description', 'msg', 'message', 'error']) {
      if (typeof b[k] === 'string' && b[k]) return b[k] as string;
    }
  }
  return fallback;
}

export type RedirectResult = { kind: 'none' } | { kind: 'signedIn'; session: Session } | { kind: 'error'; message: string };

export class SupabaseClient {
  readonly env: CloudEnv;
  private readonly storage: StorageAdapter;
  private readonly fetchFn: FetchFn;
  private readonly now: () => number;
  session: Session | null;

  constructor(env: CloudEnv, storage: StorageAdapter, fetchFn: FetchFn = (i, init) => fetch(i, init), now = () => Date.now()) {
    this.env = env;
    this.storage = storage;
    this.fetchFn = fetchFn;
    this.now = now;
    this.session = this.readSession();
  }

  private readSession(): Session | null {
    const raw = this.storage.read(SESSION_KEY);
    if (!raw) return null;
    try {
      const s = JSON.parse(raw) as Partial<Session>;
      if (typeof s.accessToken === 'string' && typeof s.refreshToken === 'string' && typeof s.userId === 'string' && typeof s.expiresAt === 'number') {
        return { accessToken: s.accessToken, refreshToken: s.refreshToken, userId: s.userId, expiresAt: s.expiresAt, email: typeof s.email === 'string' ? s.email : null };
      }
    } catch {
      /* fall through */
    }
    this.storage.remove(SESSION_KEY);
    return null;
  }

  private setSession(session: Session | null): void {
    this.session = session;
    try {
      if (session) this.storage.write(SESSION_KEY, JSON.stringify(session));
      else this.storage.remove(SESSION_KEY);
    } catch {
      /* storage blocked: the session lives for this visit only */
    }
  }

  /**
   * Finishes a sign-in when the page was opened from the email link or came back from Google:
   * Supabase puts the tokens (or an error) in the address's #fragment. Returns what happened.
   */
  consumeRedirect(hash: string): RedirectResult {
    if (!hash || hash.length < 2) return { kind: 'none' };
    const p = new URLSearchParams(hash.replace(/^#/, ''));
    const error = p.get('error_description') ?? p.get('error');
    if (error) return { kind: 'error', message: error.replace(/\+/g, ' ') };
    const access = p.get('access_token');
    const refresh = p.get('refresh_token');
    if (!access || !refresh) return { kind: 'none' };
    const expiresIn = Number(p.get('expires_in'));
    const session = sessionFromTokens(access, refresh, Number.isFinite(expiresIn) && expiresIn > 0 ? expiresIn : null, this.now());
    if (!session) return { kind: 'error', message: 'The sign-in link was not valid.' };
    this.setSession(session);
    return { kind: 'signedIn', session };
  }

  private async call(path: string, options: RequestInit & { auth?: boolean } = {}): Promise<Response> {
    const { auth, ...init } = options;
    const headers = new Headers(init.headers);
    headers.set('apikey', this.env.key);
    if (auth) {
      if (!this.session) throw new CloudError('Not signed in', 401);
      headers.set('Authorization', `Bearer ${this.session.accessToken}`);
    }
    if (init.body !== undefined && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
    try {
      return await this.fetchFn(`${this.env.url}${path}`, { ...init, headers });
    } catch {
      throw new CloudError('Could not reach the cloud. Check your connection.', 0);
    }
  }

  private async fail(res: Response, fallback: string): Promise<never> {
    let body: unknown = null;
    try {
      body = await res.json();
    } catch {
      /* no body */
    }
    throw new CloudError(readError(body, fallback), res.status);
  }

  /** Emails a one-tap sign-in link. New emails get an account automatically. */
  async sendMagicLink(email: string, redirectTo: string): Promise<void> {
    const res = await this.call(`/auth/v1/otp?redirect_to=${encodeURIComponent(redirectTo)}`, {
      method: 'POST',
      body: JSON.stringify({ email, create_user: true }),
    });
    if (res.status === 429) throw new CloudError('Too many sign-in emails. Wait a minute and try again.', 429);
    if (!res.ok) await this.fail(res, 'Could not send the sign-in email.');
  }

  /** Where to send the player to sign in with Google. Google always shows its account picker, so a player with
   * several Google accounts (or who just signed out) can choose which one. */
  googleSignInUrl(redirectTo: string): string {
    return `${this.env.url}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(redirectTo)}&prompt=select_account`;
  }

  /**
   * Signs in with an identity token from a native sign-in sheet (Sign in with Apple in the iPhone app). `nonce` is the
   * raw nonce whose SHA-256 was given to Apple; Supabase checks the token against it.
   */
  async signInWithIdToken(provider: 'apple', idToken: string, nonce: string): Promise<Session> {
    const res = await this.call('/auth/v1/token?grant_type=id_token', {
      method: 'POST',
      body: JSON.stringify({ provider, id_token: idToken, nonce }),
    });
    if (!res.ok) await this.fail(res, 'Sign in with Apple did not work. Try again.');
    const body = (await res.json()) as Record<string, unknown>;
    const session = sessionFromTokens(
      String(body.access_token ?? ''),
      String(body.refresh_token ?? ''),
      typeof body.expires_in === 'number' ? body.expires_in : null,
      this.now(),
    );
    if (!session) throw new CloudError('Sign in with Apple did not work. Try again.');
    this.setSession(session);
    return session;
  }

  /** Makes sure the access token is valid for at least a minute. Signs out when the session was revoked. */
  async ensureFresh(): Promise<Session | null> {
    const s = this.session;
    if (!s) return null;
    if (s.expiresAt - this.now() > REFRESH_MARGIN_MS) return s;
    const res = await this.call('/auth/v1/token?grant_type=refresh_token', {
      method: 'POST',
      body: JSON.stringify({ refresh_token: s.refreshToken }),
    });
    if (res.status === 400 || res.status === 401 || res.status === 403) {
      this.setSession(null);
      return null;
    }
    if (!res.ok) await this.fail(res, 'Could not refresh your sign-in.');
    const body = (await res.json()) as Record<string, unknown>;
    const next = sessionFromTokens(
      String(body.access_token ?? ''),
      String(body.refresh_token ?? ''),
      typeof body.expires_in === 'number' ? body.expires_in : null,
      this.now(),
    );
    if (!next) {
      this.setSession(null);
      return null;
    }
    if (!next.email && s.email) next.email = s.email;
    this.setSession(next);
    return next;
  }

  async signOut(): Promise<void> {
    const had = this.session;
    this.setSession(null);
    if (!had) return;
    try {
      await this.fetchFn(`${this.env.url}/auth/v1/logout?scope=local`, {
        method: 'POST',
        headers: { apikey: this.env.key, Authorization: `Bearer ${had.accessToken}` },
      });
    } catch {
      /* the local session is gone either way */
    }
  }

  /** A call to the database REST API that needs no sign-in (only what anyone may read). */
  publicRest(path: string, init: RequestInit = {}): Promise<Response> {
    return this.call(`/rest/v1/${path}`, init);
  }

  /** A call to the database REST API as the signed-in player. */
  async rest(path: string, init: RequestInit = {}): Promise<Response> {
    const res = await this.call(`/rest/v1/${path}`, { ...init, auth: true });
    if (res.status === 401) {
      // Token expired between the freshness check and the call; one refresh and retry.
      const s = this.session;
      if (s) this.session = { ...s, expiresAt: 0 };
      if (!(await this.ensureFresh())) throw new CloudError('Your sign-in expired. Sign in again.', 401);
      return this.call(`/rest/v1/${path}`, { ...init, auth: true });
    }
    return res;
  }

  /** A call to one of the project's Edge Functions as the signed-in player. */
  async edgeFunction(name: string, init: RequestInit = {}): Promise<Response> {
    if (!(await this.ensureFresh())) throw new CloudError('Sign in first.', 401);
    return this.call(`/functions/v1/${name}`, { ...init, auth: true });
  }

  async restJson<T>(path: string, init: RequestInit = {}, fallback = 'The cloud save request failed.'): Promise<T> {
    const res = await this.rest(path, init);
    if (!res.ok) await this.fail(res, fallback);
    return (await res.json()) as T;
  }
}
