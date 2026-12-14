import { expect, test } from '@playwright/test';
import { expectTappable, openGame } from './helpers';

test('the Corruption page explains the endgame, lists every realm Blight and steps between tiers', async ({ page }) => {
  await openGame(page);
  await page.getByTestId('open-hub').click();
  await expect(page.getByTestId('hub-sub-corruption')).toHaveText('Unlocks at stage 1,401');
  await page.getByTestId('hub-corruption').click();
  await expect(page.getByTestId('corruption-panel')).toBeVisible();
  await expect(page.getByTestId('corruption-now')).toContainText('Corruption begins at stage 1,401');
  await expect(page.getByTestId('corruption-tier')).toHaveText('Corruption I · 0/14 Seals');
  await expect(page.locator('.corruption-row')).toHaveCount(14);
  await expect(page.getByTestId('corruption-row-hollowwood')).toContainText('Stages 1,401–1,500');
  // Before Corruption, only tier I can be previewed.
  await expect(page.getByRole('button', { name: 'Next tier' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Previous tier' })).toBeDisabled();
  await page.keyboard.press('Escape');
  await expectTappable(page);
});
