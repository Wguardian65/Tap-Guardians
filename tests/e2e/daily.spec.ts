import { expect, test } from '@playwright/test';
import { expectTappable, openGame, snapshot } from './helpers';

test('the daily reward is claimed once from the menu, and the leaderboard waits for online accounts', async ({ page }) => {
  await openGame(page);
  await page.getByTestId('open-hub').click();
  await expect(page.getByTestId('hub-sub-daily')).toHaveText('Day 1 ready!');
  await expect(page.getByTestId('hub-ranks')).toHaveAttribute('aria-disabled', 'true');
  await page.getByTestId('hub-daily').click();

  const modal = page.getByTestId('daily-modal');
  await expect(modal).toBeVisible();
  await expect(page.getByTestId('daily-days').locator('li')).toHaveCount(7);
  await expect(page.getByTestId('daily-day-1')).toHaveClass(/daily-day--today/);
  const goldBefore = Number((await snapshot(page)).gold);
  await page.getByTestId('daily-claim').click();
  await expect(page.locator('.toast--good', { hasText: 'Day 1 reward' })).toBeVisible();
  expect(Number((await snapshot(page)).gold)).toBeGreaterThan(goldBefore);
  await expect(page.getByTestId('daily-claim')).toBeHidden();
  await expect(page.getByTestId('daily-countdown')).toContainText('Next reward in');
  await page.getByTestId('daily-close').click();
  await expect(modal).toBeHidden();

  // Saved straight away: a reload cannot pay it again.
  await page.reload();
  await page.waitForFunction(() => window.__tapGuardians?.ready() === true);
  await page.getByTestId('open-hub').click();
  await expect(page.getByTestId('hub-sub-daily')).toHaveText('Claimed today');
  await page.keyboard.press('Escape');
  await expectTappable(page);
});
