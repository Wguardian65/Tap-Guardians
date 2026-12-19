import { expect, test } from '@playwright/test';
import { expectTappable, openGame, snapshot } from './helpers';

test('the daily reward is claimed once from the menu, and the leaderboard waits for online accounts', async ({ page }) => {
  await openGame(page);
  await page.getByTestId('open-hub').click();
  await expect(page.getByTestId('hub-ranks')).toHaveAttribute('aria-disabled', 'true');
  // The daily reward lives on Today (it has no menu tile of its own).
  await page.getByTestId('hub-today').click();
  await expect(page.getByTestId('today-daily')).toContainText('Day 1 of 7');
  await page.getByTestId('today-go-daily').click();

  const modal = page.getByTestId('daily-modal');
  await expect(modal).toBeVisible();
  await expect(page.getByTestId('daily-days').locator('li')).toHaveCount(7);
  await expect(page.getByTestId('daily-day-1')).toHaveClass(/daily-day--today/);
  const goldBefore = Number((await snapshot(page)).gold);
  await page.getByTestId('daily-claim').click();
  await expect(page.locator('.toast--good', { hasText: 'Day 1 reward' })).toBeVisible();
  expect(Number((await snapshot(page)).gold)).toBeGreaterThan(goldBefore);
  await expect(page.getByTestId('daily-claim')).toBeHidden();
  await expect(page.getByTestId('daily-next')).toContainText('Next reward in');
  await page.getByTestId('daily-close').click();
  await expect(modal).toBeHidden();

  // Saved straight away: a reload cannot pay it again.
  await page.reload();
  await page.waitForFunction(() => window.__tapGuardians?.ready() === true);
  await page.getByTestId('open-hub').click();
  await page.getByTestId('hub-today').click();
  await expect(page.getByTestId('today-daily')).toHaveClass(/today-row--done/);
  await page.keyboard.press('Escape');
  await expectTappable(page);
});
