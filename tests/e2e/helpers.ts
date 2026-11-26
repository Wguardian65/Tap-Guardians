import { expect, type Page } from '@playwright/test';

export interface Snapshot {
  stage: number;
  highestStage: number;
  killsThisStage: number;
  gold: string;
  guardianLevel: number;
  bossActive: boolean;
  bossFailed: boolean;
  bossTimeLeft: number;
  monster: { name: string; hp: string; maxHp: string; phase: string; isBoss: boolean } | null;
  taps: number;
  kills: number;
  rebirths: number;
  settings: Record<string, unknown>;
}

interface Hooks {
  ready(): boolean;
  renderer(): string;
  snapshot(): Snapshot;
  monsterScreenPoint(): { x: number; y: number } | null;
}

declare global {
  interface Window {
    __tapGuardians?: Hooks;
  }
}

/** Opens the game and, unless told otherwise, picks the first hero so the selection screen is out of the way. */
export async function openGame(page: Page, options: { pickHero?: boolean } = {}): Promise<void> {
  await page.goto('/');
  await page.waitForFunction(() => window.__tapGuardians?.ready() === true);
  await expect(page.locator('#boot')).toHaveCount(0, { timeout: 5000 });
  if (options.pickHero !== false) await pickHero(page);
}

export async function pickHero(page: Page, id?: string): Promise<void> {
  const modal = page.getByTestId('hero-modal');
  await expect(modal).toBeVisible();
  if (id) await page.getByTestId(`hero-${id}`).click();
  await page.getByTestId('confirm-hero').click();
  await expect(modal).toBeHidden();
}

export function snapshot(page: Page): Promise<Snapshot> {
  return page.evaluate(() => window.__tapGuardians!.snapshot());
}

/** Waits until a monster is attackable and returns its on-screen centre. */
export async function monsterPoint(page: Page): Promise<{ x: number; y: number }> {
  const handle = await page.waitForFunction(() => window.__tapGuardians!.monsterScreenPoint(), null, { timeout: 5000 });
  return (await handle.jsonValue()) as { x: number; y: number };
}

const touchPages = new WeakMap<Page, boolean>();

export async function tapAt(page: Page, x: number, y: number): Promise<void> {
  let touch = touchPages.get(page);
  if (touch === undefined) {
    touch = await page.evaluate(() => navigator.maxTouchPoints > 0);
    touchPages.set(page, touch);
  }
  if (touch) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

export async function tapMonster(page: Page): Promise<void> {
  const p = await monsterPoint(page);
  await tapAt(page, p.x, p.y);
}

/** Taps until `done` returns true, staying under the 20 taps/second input limit. */
export async function tapUntil(page: Page, done: (s: Snapshot) => boolean, timeoutMs = 40_000): Promise<Snapshot> {
  const start = Date.now();
  for (;;) {
    const { s, p } = await page.evaluate(() => ({
      s: window.__tapGuardians!.snapshot(),
      p: window.__tapGuardians!.monsterScreenPoint(),
    }));
    if (done(s)) return s;
    if (Date.now() - start > timeoutMs) throw new Error(`tapUntil timed out: ${JSON.stringify(s)}`);
    if (p) await tapAt(page, p.x, p.y);
    await page.waitForTimeout(50);
  }
}
