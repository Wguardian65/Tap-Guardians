import { expect, test } from '@playwright/test';
import { openGame } from './helpers';

test('a new player picks one of three starters, then can switch Guardians from Equipment', async ({ page }) => {
  await openGame(page, { pickHero: true });
  const picker = page.getByTestId('starter-modal');
  await expect(picker).toBeVisible();
  await expect(picker.locator('[data-starter]')).toHaveCount(3);
  await page.getByTestId('starter-grave-reaper').click();
  await expect(page.getByTestId('starter-confirm')).toHaveText('Choose Grave Reaper');
  await page.getByTestId('starter-confirm').click();
  await expect(picker).toBeHidden();
  await expect(page.getByTestId('hero-label')).toHaveText('Grave Reaper');

  await page.getByTestId('change-hero').click();
  await expect(page.getByTestId('equip-doll-caption')).toContainText('Grave Reaper');
  await page.getByTestId('equip-change-guardian').click();
  await expect(page.getByTestId('screen-guardians')).toBeVisible();
  await expect(page.getByTestId('guardian-card-grave-reaper')).toHaveClass(/guardian-card--playing/);
  // The other starters join later; Vault Guardians come only from the Vault.
  await expect(page.getByTestId('guardian-card-stormcaller')).toHaveClass(/guardian-card--locked/);
  await expect(page.getByTestId('guardian-play-stormcaller')).toBeHidden();
  await expect(page.getByTestId('guardian-card-voidbound')).toContainText('Relic Vault only');

  // The pick survives a reload, with no picker the second time.
  await page.reload();
  await page.waitForFunction(() => window.__tapGuardians?.ready() === true);
  await expect(page.getByTestId('starter-modal')).toBeHidden();
  await expect(page.getByTestId('hero-label')).toHaveText('Grave Reaper');
});
