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
  frame(): number;
  faults(): number;
  releasedPointers(): number;
  pointers(): { id: number; active: boolean; down: boolean }[];
  monsterScreenPoint(): { x: number; y: number } | null;
  weakPointScreenPoint(): { x: number; y: number } | null;
  partyScreenPoints(): { x: number; y: number }[];
  figureBoxes(): { id: string; left: number; right: number; top: number; bottom: number }[];
  layoutReport(): {
    top: number;
    bottom: number;
    ground: number;
    hero: { x: number; y: number; height: number };
    monster: { x: number; top: number; bottom: number; left: number; right: number } | null;
    party: { x: number; y: number }[];
  } | null;
}

declare global {
  interface Window {
    __tapGuardians?: Hooks;
  }
}

/**
 * Opens the game. Browser tests skip the day-one starter picker (the first starter is picked for them); pass
 * `pickHero` to see the picker as a new player does. They also start with the whole menu open; pass `newPlayer` for the
 * menu that opens step by step.
 */
export async function openGame(page: Page, options: { pickHero?: boolean; newPlayer?: boolean } = {}): Promise<void> {
  await page.goto(options.pickHero ? '/?pick' : options.newPlayer ? '/?newplayer' : '/');
  await page.waitForFunction(() => window.__tapGuardians?.ready() === true);
  await expect(page.locator('#boot')).toHaveCount(0, { timeout: 5000 });
  if (!options.pickHero) await expect(page.getByTestId('starter-modal')).toBeHidden();
}

/** @deprecated Hero select was removed; kept so older specs compile until rewritten. */
export async function pickHero(_page: Page, _id?: string): Promise<void> {
  return;
}

/** Opens one of the pages reached from the menu button in the top bar: Journal, Arcade or Shop. */
export async function openHub(page: Page, id: 'journal' | 'arcade' | 'shop'): Promise<void> {
  await page.getByTestId('open-hub').click();
  await page.getByTestId(`hub-${id}`).click();
}

export function snapshot(page: Page): Promise<Snapshot> {
  return page.evaluate(() => window.__tapGuardians!.snapshot());
}

/** Waits until a monster is attackable and returns its on-screen centre. */
export async function monsterPoint(page: Page): Promise<{ x: number; y: number }> {
  const handle = await page.waitForFunction(() => window.__tapGuardians!.monsterScreenPoint(), null, { timeout: 15000 });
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
export async function tapUntil(page: Page, done: (s: Snapshot) => boolean, timeoutMs = process.env.CI ? 90_000 : 40_000): Promise<Snapshot> {
  const start = Date.now();
  for (;;) {
    const { s, p } = await page.evaluate(() => ({
      s: window.__tapGuardians!.snapshot(),
      p: window.__tapGuardians!.monsterScreenPoint(),
    }));
    if (done(s)) return s;
    if (Date.now() - start > timeoutMs) {
      // Say what was under the tap point and whether any pointer is stuck, so a failure explains itself.
      const why = await page.evaluate((pt) => {
        const hooks = window.__tapGuardians!;
        const el = pt ? document.elementFromPoint(pt.x, pt.y) : null;
        const desc = (e: Element | null) => (e ? `${e.tagName.toLowerCase()}.${String(e.className)}#${e.id}` : 'none');
        return {
          point: pt,
          under: desc(el),
          parent: desc(el?.parentElement ?? null),
          pointers: hooks.pointers(),
          released: hooks.releasedPointers(),
          frame: hooks.frame(),
          renderer: hooks.renderer(),
          canvas: (() => {
            const c = document.querySelector('canvas');
            return c ? `${c.width}x${c.height}` : 'none';
          })(),
          faults: hooks.faults(),
          toasts: [...document.querySelectorAll('.toast')].map((t) => t.textContent),
          openModals: [...document.querySelectorAll('.modal:not([hidden]), .screen:not([hidden])')].map((m) => m.getAttribute('data-testid')),
        };
      }, p);
      throw new Error(`tapUntil timed out: ${JSON.stringify(s)} | ${JSON.stringify(why)}`);
    }
    if (p) await tapAt(page, p.x, p.y);
    await page.waitForTimeout(50);
  }
}

/**
 * Proves the battlefield still takes taps: the game loop is advancing, no pointer is stuck, nothing covers the monster
 * and a real tap lands on a live monster.
 */
export async function expectTappable(page: Page): Promise<void> {
  const before = await page.evaluate(() => window.__tapGuardians!.frame());
  // A busy machine can render slowly, but a live loop always advances; a dead one never does.
  await page
    .waitForFunction((from) => window.__tapGuardians!.frame() > from + 2, before, { timeout: 5000 })
    .catch(() => expect.soft(false, 'the game loop must keep running').toBe(true));
  const p = await monsterPoint(page);
  const top = await page.evaluate(({ x, y }) => {
    const el = document.elementFromPoint(x, y);
    return el ? `${el.tagName.toLowerCase()}.${el.className?.toString?.() ?? ''}` : 'none';
  }, p);
  expect(top, 'nothing may sit on top of the monster').toMatch(/^canvas/);

  const startTaps = (await snapshot(page)).taps;
  await tapUntil(page, (s) => s.taps > startTaps, 8000);
  const stuck = await page.evaluate(() => window.__tapGuardians!.pointers().filter((q) => q.id > 0 && q.active));
  expect(stuck, 'no touch pointer may stay held down').toEqual([]);
  expect(await page.evaluate(() => window.__tapGuardians!.faults()), 'no frame may fail').toBe(0);
}
