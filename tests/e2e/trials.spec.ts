import { expect, test } from '@playwright/test';
import { openGame } from './helpers';

test('Trials hub tile opens the Trials screen', async ({ page }) => {
  await openGame(page);
  await page.getByTestId('open-hub').click();
  await page.getByTestId('hub-trials').click();
  await expect(page.getByTestId('trials-panel')).toBeVisible();
  await expect(page.getByTestId('start-trial-realm')).toBeVisible();
  await expect(page.getByTestId('start-trial-void')).toBeVisible();
});
