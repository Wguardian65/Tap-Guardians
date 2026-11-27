import { expect, test } from '@playwright/test';
import { openGame } from './helpers';

for (const size of [
  { width: 390, height: 844 },
  { width: 360, height: 640 },
  { width: 1280, height: 720 },
]) {
  test(`the game shell fills the visible viewport at ${size.width}x${size.height}`, async ({ page }) => {
    await page.setViewportSize(size);
    await openGame(page);
    const box = await page.evaluate(() => {
      const r = document.querySelector('#shell')!.getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height, vh: window.visualViewport!.height };
    });
    expect(Math.round(box.y)).toBe(0);
    expect(Math.round(box.height)).toBeGreaterThanOrEqual(Math.floor(box.vh));
    await expect(page.locator('canvas').first()).toBeVisible();
  });
}
