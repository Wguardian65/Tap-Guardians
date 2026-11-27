import { expect, test } from '@playwright/test';
import { monsterPoint, openGame, snapshot, tapAt } from './helpers';

test('the arrow hides the whole bottom menu and brings it back', async ({ page }) => {
  await openGame(page);
  const fold = page.getByTestId('hud-fold');
  const footer = page.locator('.hud-bottom');
  const nav = page.locator('.bottom-nav');
  await expect(nav).toBeVisible();
  const before = (await footer.boundingBox())!;

  await fold.click();
  await expect(nav).toBeHidden();
  await expect(page.locator('.panel')).toBeHidden();
  await expect(fold).toBeVisible();
  await expect(fold).toHaveAttribute('aria-label', 'Show menu');
  const shell = (await page.locator('#shell').boundingBox())!;
  const after = (await footer.boundingBox())!;
  expect(after.height).toBeLessThan(before.height / 4);
  expect(after.y + after.height).toBeGreaterThan(shell.y + shell.height - 2);

  const taps = (await snapshot(page)).taps;
  const p = await monsterPoint(page);
  await tapAt(page, p.x, p.y);
  await expect.poll(async () => (await snapshot(page)).taps).toBeGreaterThan(taps);

  await fold.click();
  await expect(nav).toBeVisible();
  await expect(fold).toHaveAttribute('aria-label', 'Hide menu');
});
