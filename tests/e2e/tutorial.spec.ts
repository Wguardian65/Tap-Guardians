import { expect, test } from '@playwright/test';
import { monsterPoint, openGame, tapAt } from './helpers';

test.use({ storageState: { cookies: [], origins: [] } });

test('a new player gets the six-step tutorial, can keep tapping through it, and only sees it once', async ({ page }) => {
  await openGame(page);
  const card = page.getByTestId('tutorial');
  await expect(card).toBeVisible();
  await expect(card).toContainText('Tap to strike');

  const p = await monsterPoint(page);
  for (let i = 0; i < 3; i++) {
    await tapAt(page, p.x, p.y);
    await page.waitForTimeout(150);
  }
  await expect(card).toContainText('Grow stronger');
  await expect(page.locator('.tut-target')).toHaveCount(1);

  await page.getByTestId('tutorial-next').click();
  await expect(card).toContainText('Your Guardian');
  await page.getByTestId('tutorial-next').click();
  await expect(card).toContainText('Hire companions');
  await page.getByTestId('tutorial-next').click();
  await expect(card).toContainText('The menu');
  await page.getByTestId('tutorial-next').click();
  await expect(card).toContainText('See the whole battle');
  await page.getByTestId('tutorial-next').click();
  await expect(card).toBeHidden();
  await expect(page.locator('.tut-target')).toHaveCount(0);

  await page.reload();
  await page.waitForFunction(() => window.__tapGuardians?.ready() === true);
  await page.waitForTimeout(500);
  await expect(card).toBeHidden();

  await page.getByTestId('open-settings').click();
  await page.getByTestId('settings-tab-more').click();
  await page.getByTestId('replay-tutorial').click();
  await expect(card).toBeVisible();
  await page.getByTestId('tutorial-skip').click();
  await expect(card).toBeHidden();
});
