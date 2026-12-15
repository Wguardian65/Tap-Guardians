import { expect, test } from '@playwright/test';
import { expectTappable, openGame, tapUntil } from './helpers';

test('defeating a monster opens its Bestiary page, and the book shows ranks and locked realms', async ({ page }) => {
  await openGame(page);
  await page.getByTestId('open-hub').click();
  await expect(page.getByTestId('hub-sub-bestiary')).toHaveText(/^0\/\d+ discovered$/);
  await page.keyboard.press('Escape');

  await tapUntil(page, (s) => s.kills >= 1);
  await expect(page.locator('.toast--good', { hasText: 'New Bestiary page' }).first()).toBeVisible({ timeout: 10_000 });

  await page.getByTestId('open-hub').click();
  await expect(page.getByTestId('hub-sub-bestiary')).toHaveText(/^[1-9]\d*\/\d+ discovered$/);
  await page.getByTestId('hub-bestiary').click();
  const panel = page.getByTestId('bestiary-panel');
  await expect(panel).toBeVisible();
  // The first realm is open; far realms wait behind their stage.
  await expect(page.getByTestId('bestiary-realm-hollowwood').locator('.bestiary-page:not(.bestiary-page--unknown)').first()).toBeVisible();
  await expect(page.getByTestId('bestiary-realm-obsidian-throne')).toHaveClass(/bestiary-realm--locked/);
  // Discovered pays nothing, so there is nothing to claim yet.
  await expect(page.getByTestId('bestiary-claim-all')).toBeHidden();
  await page.keyboard.press('Escape');
  await expectTappable(page);
});
