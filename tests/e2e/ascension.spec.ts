import { expect, test, type Page } from '@playwright/test';
import { encodeSave } from '../../src/persistence/saveFormat';
import { createInitialState } from '../../src/simulation/state';
import { openGame } from './helpers';

async function seed(page: Page, rebirths: number) {
  const s = createInitialState(Date.now());
  s.stage = 1250;
  s.highestStage = 1300;
  s.guardianLevel = 30;
  s.rebirths = rebirths;
  s.skillPointsEarned = 400;
  await page.addInitScript((raw) => {
    if (!localStorage.getItem('tap-guardians.save')) localStorage.setItem('tap-guardians.save', raw);
  }, encodeSave(s));
}

test('Ascension trades 12 Rebirths for Stars that buy Constellations', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await seed(page, 12);
  await openGame(page);
  await page.locator('button[data-tab="paths"]').click();
  const card = page.getByTestId('ascension-card');
  await card.scrollIntoViewIfNeeded();
  await expect(card).toBeVisible();
  const ascend = page.getByTestId('ascend-button');
  await expect(ascend).toContainText('+16 Stars');
  await ascend.click();
  await expect(ascend).toHaveText('Tap again to Ascend');
  await ascend.click();
  await expect(page.getByTestId('ascension-count')).toHaveText('1 Ascension');
  await expect(page.getByTestId('ascension-stars')).toHaveText('16 Stars');
  await page.getByTestId('constellation-starfire').click();
  await expect(page.getByTestId('ascension-stars')).toHaveText('15 Stars');
  await expect(page.getByTestId('rebirth-count')).toHaveText('0 Rebirths');
  expect(errors).toEqual([]);
});

test('the Ascension card stays hidden early on', async ({ page }) => {
  await seed(page, 2);
  await openGame(page);
  await page.locator('button[data-tab="paths"]').click();
  await expect(page.getByTestId('rebirth-card')).toBeVisible();
  await expect(page.getByTestId('ascension-card')).toBeHidden();
});
