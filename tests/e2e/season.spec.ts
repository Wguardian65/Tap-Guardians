import { expect, test } from '@playwright/test';
import { openGame } from './helpers';

// Frostfall Christmas runs 13 Dec 2026 to 7 Jan 2027 (UTC). Fix the date so this passes whenever it runs.
const IN_SEASON = new Date('2026-12-20T12:00:00Z');
const AFTER_SEASON = new Date('2027-03-01T12:00:00Z');
const IN_MOONRISE = new Date('2027-01-20T12:00:00Z');

test('the Christmas event screen opens a daily present and fills the reward track', async ({ page }) => {
  await page.clock.setFixedTime(IN_SEASON);
  await openGame(page);
  await page.getByTestId('open-hub').click();
  await expect(page.getByTestId('hub-event')).toBeVisible();
  await expect(page.getByTestId('hub-sub-event')).toHaveText('Present ready');
  await page.getByTestId('hub-event').click();
  await expect(page.getByTestId('screen-event')).toBeVisible();
  await expect(page.getByTestId('season-total')).toHaveText('0 Snowflakes');
  await page.getByTestId('season-present').click();
  await expect(page.getByTestId('season-total')).toHaveText('15 Snowflakes');
  await expect(page.getByTestId('season-present')).toBeDisabled();
  await page.getByTestId('season-claim-0').click();
  await expect(page.getByTestId('season-milestone-0')).toContainText('Claimed');
});

test('the Christmas tile is hidden when no event runs', async ({ page }) => {
  await page.clock.setFixedTime(AFTER_SEASON);
  await openGame(page);
  await page.getByTestId('open-hub').click();
  await expect(page.getByTestId('hub-event')).toBeHidden();
});

test('the Moonrise Festival follows with Lanterns and a daily Lucky Envelope', async ({ page }) => {
  await page.clock.setFixedTime(IN_MOONRISE);
  await openGame(page);
  await page.getByTestId('open-hub').click();
  await expect(page.getByTestId('hub-sub-event')).toHaveText('Lucky Envelope ready');
  await page.getByTestId('hub-event').click();
  await expect(page.getByTestId('season-total')).toHaveText('0 Lanterns');
  await expect(page.getByTestId('season-panel')).toContainText('Daily Lucky Envelope');
  await page.getByTestId('season-present').click();
  await expect(page.getByTestId('season-total')).toHaveText('15 Lanterns');
});

