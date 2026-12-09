import { expect, test, type Page } from '@playwright/test';
import { ABILITIES } from '../../src/content/abilities';
import { encodeSave } from '../../src/persistence/saveFormat';
import { createInitialState, type GameState } from '../../src/simulation/state';
import { expectTappable, monsterPoint, openGame, snapshot, tapAt, tapMonster } from './helpers';

function seedAbilities(mutate?: (s: GameState) => void) {
  const seeded = createInitialState(Date.now());
  seeded.guardianLevel = 120;
  seeded.mana = 9000;
  seeded.stage = 20;
  seeded.highestStage = 20;
  for (const def of ABILITIES) seeded.abilities[def.id] = { level: 30, cooldown: 0, active: 0 };
  mutate?.(seeded);
  return encodeSave(seeded);
}

async function load(page: Page, raw: string): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/touchcancel event with cancelable=false/.test(m.text())) errors.push(m.text());
  });
  await page.addInitScript((save) => {
    if (!localStorage.getItem('tap-guardians.save')) localStorage.setItem('tap-guardians.save', save);
  }, raw);
  await openGame(page);
  return errors;
}

async function castAll(page: Page): Promise<void> {
  for (const { id } of ABILITIES) await page.getByTestId(`ability-${id}`).click({ force: true });
}

test.describe('tapping stays responsive', () => {
  test('after every ability has been cast at once', async ({ page }) => {
    const errors = await load(page, seedAbilities());
    await castAll(page);
    await expectTappable(page);
    await page.waitForTimeout(3000);
    await expectTappable(page);
    expect(errors).toEqual([]);
  });

  test('while abilities are cast between taps and reduced effects are toggled', async ({ page }) => {
    const errors = await load(page, seedAbilities());
    for (const [i, { id }] of ABILITIES.entries()) {
      await page.getByTestId(`ability-${id}`).click({ force: true });
      for (let k = 0; k < 4; k++) {
        await tapMonster(page).catch(() => undefined);
        await page.waitForTimeout(40);
      }
      if (i === 4) await page.evaluate(() => document.querySelector<HTMLElement>('[data-testid="open-settings"]')?.click());
    }
    await page.keyboard.press('Escape');
    await expectTappable(page);
    expect(errors).toEqual([]);
  });

  test('when an ability is hammered while it is on cooldown', async ({ page }) => {
    const errors = await load(page, seedAbilities());
    const first = page.getByTestId(`ability-${ABILITIES[0].id}`);
    for (let i = 0; i < 40; i++) await first.click({ force: true, delay: 0 });
    await expectTappable(page);
    expect(errors).toEqual([]);
  });

  test('after the page is reloaded with abilities running', async ({ page }) => {
    // Three full reloads: on CI's software-drawn browsers each load takes several seconds.
    test.setTimeout(150_000);
    const errors = await load(page, seedAbilities());
    await castAll(page);
    for (let i = 0; i < 3; i++) {
      await page.waitForTimeout(800);
      await page.reload();
      await page.waitForFunction(() => window.__tapGuardians?.ready() === true);
      await page.waitForTimeout(500);
      await expectTappable(page);
    }
    expect(errors).toEqual([]);
  });
});

test.describe('tapping survives touch edge cases', () => {
  test.skip(({ isMobile }) => !isMobile, 'needs a touch device');

  type TouchType = 'touchStart' | 'touchEnd' | 'touchCancel';
  async function touchSession(page: Page) {
    const cdp = await page.context().newCDPSession(page);
    return (type: TouchType, points: { x: number; y: number; id: number }[]) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' || type === 'touchCancel' ? [] : points });
  }

  test('five fingers down at once, then released', async ({ page }) => {
    const errors = await load(page, seedAbilities());
    const p = await monsterPoint(page);
    const pts = [0, 1, 2, 3, 4].map((i) => ({ x: p.x - 60 + i * 30, y: p.y + (i % 2) * 20, id: i }));
    const touch = await touchSession(page);
    await touch('touchStart', pts);
    await touch('touchEnd', []);
    await expectTappable(page);
    expect(errors).toEqual([]);
  });

  test('a touch that is cancelled by the system', async ({ page }) => {
    const errors = await load(page, seedAbilities());
    const p = await monsterPoint(page);
    const touch = await touchSession(page);
    for (let i = 0; i < 8; i++) {
      await touch('touchStart', [{ x: p.x, y: p.y, id: i }]);
      await touch('touchCancel', []);
    }
    await expectTappable(page);
    expect(errors).toEqual([]);
  });

  test('a finger slides off the battlefield onto the ability bar and lifts there', async ({ page }) => {
    const errors = await load(page, seedAbilities());
    const p = await monsterPoint(page);
    const bar = await page.getByTestId(`ability-${ABILITIES[0].id}`).boundingBox();
    const cdp = await page.context().newCDPSession(page);
    for (let i = 0; i < 6; i++) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: p.x, y: p.y, id: i }] });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: bar!.x + 10, y: bar!.y + 10, id: i }] });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    }
    await expectTappable(page);
    expect(errors).toEqual([]);
  });

  test('fingers on the ability bar while another taps the monster', async ({ page }) => {
    const errors = await load(page, seedAbilities());
    const p = await monsterPoint(page);
    const boxes = await Promise.all(ABILITIES.slice(0, 4).map((a) => page.getByTestId(`ability-${a.id}`).boundingBox()));
    const cdp = await page.context().newCDPSession(page);
    const down = boxes.map((b, i) => ({ x: b!.x + b!.width / 2, y: b!.y + b!.height / 2, id: i + 1 }));
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: down });
    for (let k = 0; k < 6; k++) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [...down, { x: p.x, y: p.y, id: 9 }] });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: down });
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expectTappable(page);
    expect(errors).toEqual([]);
  });
});

test.describe('tapping survives page lifecycle changes', () => {
  test('hidden then shown again', async ({ page }) => {
    const errors = await load(page, seedAbilities());
    await castAll(page);
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
      document.dispatchEvent(new Event('visibilitychange'));
      window.dispatchEvent(new Event('blur'));
    });
    await page.waitForTimeout(800);
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
      document.dispatchEvent(new Event('visibilitychange'));
      window.dispatchEvent(new Event('focus'));
    });
    await expectTappable(page);
    expect(errors).toEqual([]);
  });

  test('resized and rotated repeatedly', async ({ page }) => {
    const errors = await load(page, seedAbilities());
    await castAll(page);
    for (const [w, h] of [[844, 390], [360, 560], [390, 844], [1280, 700], [390, 844]]) {
      await page.setViewportSize({ width: w, height: h });
      await page.waitForTimeout(300);
    }
    await expectTappable(page);
    expect(errors).toEqual([]);
  });
});

test.describe('tapping returns after every overlay closes', () => {
  test('tabs, settings and dialogs', async ({ page }) => {
    const errors = await load(page, seedAbilities());
    await castAll(page);
    for (const tab of await page.locator('button[data-tab]').evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.tab!))) {
      await page.locator(`button[data-tab="${tab}"]`).click({ force: true }).catch(() => undefined);
      await page.waitForTimeout(150);
      await page.keyboard.press('Escape');
    }
    await page.getByTestId('open-settings').click();
    await page.getByTestId('close-settings').click();
    await page.locator('button[data-tab="guardian"]').click();
    await expectTappable(page);
    expect(errors).toEqual([]);
  });
});

test('a long burst of taps and abilities never stalls the tap counter', async ({ page }) => {
  test.setTimeout(240_000);
  const errors = await load(page, seedAbilities());
  await castAll(page);
  let stalls = 0;
  for (let round = 0; round < 5; round++) {
    const before = (await snapshot(page)).taps;
    for (let i = 0; i < 15; i++) {
      await tapMonster(page).catch(() => undefined);
      await page.waitForTimeout(30);
    }
    if ((await snapshot(page)).taps === before) stalls++;
  }
  expect(stalls).toBe(0);
  await expectTappable(page);
  expect(errors).toEqual([]);
});
void tapAt;
