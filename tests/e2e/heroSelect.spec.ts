import { expect, test } from '@playwright/test';
import { monsterPoint, openGame, pickHero, tapAt } from './helpers';

test.describe('hero selection', () => {
  test('a new game asks for a hero, remembers it and lets the player change it', async ({ page }) => {
    await openGame(page, { pickHero: false });
    const modal = page.getByTestId('hero-modal');
    await expect(modal).toBeVisible();
    await expect(page.getByTestId('cancel-hero')).toBeHidden();
    await expect(modal.locator('.hero-card')).toHaveCount(5);

    await page.keyboard.press('Escape');
    await expect(modal).toBeVisible();

    await pickHero(page, 'frostward');
    await expect(page.getByTestId('hero-label')).toHaveText('Frostward');

    const p = await monsterPoint(page);
    await tapAt(page, p.x, p.y);

    await page.reload();
    await page.waitForFunction(() => window.__tapGuardians?.ready() === true);
    await expect(page.getByTestId('hero-modal')).toBeHidden();
    await expect(page.getByTestId('hero-label')).toHaveText('Frostward');

    await page.getByTestId('change-hero').click();
    await expect(modal).toBeVisible();
    await expect(page.getByTestId('hero-frostward')).toHaveAttribute('aria-checked', 'true');
    await page.getByTestId('hero-nightbow-ranger').click();
    await page.getByTestId('confirm-hero').click();
    await expect(modal).toBeHidden();
    await expect(page.getByTestId('hero-label')).toHaveText('Nightbow Ranger');
  });
});
