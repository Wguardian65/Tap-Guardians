import { expect, test, type Page } from '@playwright/test';
import { encodeSave } from '../../src/persistence/saveFormat';
import { createInitialState } from '../../src/simulation/state';
import { monsterPoint, openGame, tapAt } from './helpers';

async function seed(page: Page, rebirths: number, met: string[] = []) {
  const s = createInitialState(Date.now());
  for (const id of met) s.riftProfile.bosses[id] = 'B';
  s.stage = 14;
  s.highestStage = 40;
  s.guardianLevel = 30;
  s.rebirths = rebirths;
  await page.addInitScript((raw) => {
    if (!localStorage.getItem('tap-guardians.save')) localStorage.setItem('tap-guardians.save', raw);
  }, encodeSave(s));
}

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  return errors;
}

test.describe('rift runs', () => {
  test('the Rift button stays locked until the first Rebirth', async ({ page }) => {
    const errors = watchErrors(page);
    await seed(page, 0);
    await openGame(page);
    const btn = page.getByTestId('rift-button');
    await expect(btn).toBeVisible();
    await expect(btn).toHaveClass(/rift-btn--locked/);
    await btn.click();
    await expect(page.getByTestId('screen-rift')).toBeHidden();
    await expect(page.locator('.toasts')).toContainText('first Rebirth');
    expect(errors).toEqual([]);
  });

  test('a run starts, plays, saves on leaving and can be abandoned without touching the main game', async ({ page }) => {
    const errors = watchErrors(page);
    await seed(page, 1);
    await openGame(page);
    await page.getByTestId('rift-button').click();
    await expect(page.getByTestId('rift-lobby')).toBeVisible();
    await page.getByTestId('rift-start').click();

    await expect(page.getByTestId('rift-strip')).toBeVisible();
    await expect(page.getByTestId('rift-stage')).toContainText('Stage 1/100');
    await expect(page.locator('[data-tab="equipment"]')).toBeHidden();
    for (let i = 0; i < 4; i++) {
      const p = await monsterPoint(page);
      await tapAt(page, p.x, p.y);
      await page.waitForTimeout(80);
    }

    await page.getByTestId('rift-leave').click();
    await expect(page.getByTestId('rift-strip')).toBeHidden();
    await expect(page.locator('[data-tab="equipment"]')).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('tap-guardians.rift') !== null)).toBe(true);

    await page.getByTestId('rift-button').click();
    await expect(page.getByTestId('rift-continue')).toBeVisible();
    await page.getByTestId('rift-abandon').click();
    await page.getByTestId('rift-abandon').click();
    await expect(page.getByTestId('rift-start')).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('tap-guardians.rift'))).toBeNull();
    expect(errors).toEqual([]);
  });

  test('Practice a met Rift Boss from the Bestiary, play its mechanic, and leave without touching anything', async ({ page }) => {
    const errors = watchErrors(page);
    await seed(page, 1, ['glyph-warden']);
    await openGame(page);
    await page.getByTestId('rift-button').click();
    await page.getByTestId('rift-tab-bestiary').click();
    await expect(page.getByTestId('rift-bestiary')).toBeVisible();
    await page.getByTestId('rift-practice-glyph-warden').click();
    await expect(page.getByTestId('rift-strip')).toBeVisible();
    await expect(page.getByTestId('rift-stage')).toContainText('Practice');
    // The glyphs appear after a short pause; tap the first one.
    await expect(page.getByTestId('rift-glyph-0')).toBeVisible({ timeout: 8000 });
    await page.getByTestId('rift-glyph-0').dispatchEvent('pointerdown');
    expect(await page.evaluate(() => localStorage.getItem('tap-guardians.rift'))).toBeNull();
    await page.getByTestId('rift-leave').click();
    await expect(page.getByTestId('rift-strip')).toBeHidden();
    expect(errors).toEqual([]);
  });
});
