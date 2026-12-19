import { expect, test } from '@playwright/test';
import { openGame } from './helpers';

for (const size of [
  { width: 390, height: 844 },
  { width: 360, height: 560 },
  { width: 1280, height: 700 },
]) {
  test(`settings dialog fits ${size.width}x${size.height} and reaches Reset account`, async ({ page }) => {
    await page.setViewportSize(size);
    await openGame(page);
    await page.getByTestId('open-settings').click();

    const dialog = page.locator('.modal:not([hidden]) .dialog');
    await expect(dialog).toBeVisible();
    const box = (await dialog.boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(size.height);

    await expect(page.getByTestId('settings-pane-account')).toBeVisible();
    await page.getByTestId('settings-tab-more').click();
    await expect(page.getByTestId('settings-pane-account')).toBeHidden();
    await page.locator('.modal:not([hidden]) .dialog-body').evaluate((el) => {
      el.scrollTop = el.scrollHeight;
    });
    const reset = page.getByTestId('reset-progress');
    await expect(reset).toBeInViewport({ ratio: 1 });
  });
}
