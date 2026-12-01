import { expect, test } from '@playwright/test';
import { openGame } from './helpers';

test('the game starts on the single Guardian with no hero picker', async ({ page }) => {
  await openGame(page);
  await expect(page.getByTestId('hero-modal')).toHaveCount(0);
  await expect(page.getByTestId('hero-label')).toHaveText('Guardian');
  await expect(page.getByTestId('change-hero')).toBeVisible();
});
