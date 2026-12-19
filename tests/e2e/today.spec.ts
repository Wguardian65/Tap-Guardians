import { expect, test } from '@playwright/test';
import { expectTappable, openGame } from './helpers';

test('Today lists the daily things, opens the daily reward, and the calendar fills', async ({ page }) => {
  await openGame(page);
  // The next goal sits under the realm name and opens Today.
  await expect(page.getByTestId('next-goal')).toContainText('Next: The Tower opens');
  await page.getByTestId('next-goal').click();
  const screen = page.getByTestId('screen-today');
  await expect(screen).toBeVisible();
  await expect(page.getByTestId('today-goal')).toContainText('The Tower opens');
  await expect(page.getByTestId('today-daily')).toHaveClass(/today-row--ready/);
  await expect(page.getByTestId('today-arcade')).toContainText('5 plays ready');
  await expect(page.getByTestId('today-quests-daily')).toBeVisible();
  await expect(page.getByTestId('today-boost')).toBeVisible();

  await page.getByTestId('today-go-daily').click();
  await expect(screen).toBeHidden();
  await expect(page.getByTestId('daily-modal')).toBeVisible();
  await expect(page.getByTestId('daily-calendar').locator('li')).toHaveCount(28);
  await expect(page.getByTestId('cal-day-1')).toHaveClass(/cal-day--next/);
  await page.getByTestId('daily-claim').click();
  await expect(page.getByTestId('cal-day-1')).toHaveClass(/cal-day--done/);
  await page.getByTestId('daily-close').click();

  await page.getByTestId('open-hub').click();
  await page.getByTestId('hub-today').click();
  await expect(page.getByTestId('today-daily')).toHaveClass(/today-row--done/);
  await page.keyboard.press('Escape');
  await expect(screen).toBeHidden();
  await expectTappable(page);
});

test('the Journal has realm stories, locked until each Realm Guardian falls', async ({ page }) => {
  await openGame(page);
  await page.getByTestId('open-hub').click();
  await page.getByTestId('hub-journal').click();
  await page.getByTestId('journal-tab-stories').click();
  await expect(page.getByTestId('stories-section')).toBeVisible();
  await expect(page.getByTestId('story-list').locator('li')).toHaveCount(14);
  await expect(page.getByTestId('story-hollowwood')).toHaveClass(/story--locked/);
  await expect(page.getByTestId('stories-count')).toHaveText('0 / 14');
});
