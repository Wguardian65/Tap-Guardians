import { expect, test, type Page } from '@playwright/test';
import { Decimal } from '../../src/core/bignum';
import { BALANCE } from '../../src/config/balance';
import { CHARACTERS, DEFAULT_CHARACTER } from '../../src/content/characters';
import { COMPANIONS } from '../../src/content/companions';
import { isWeekend } from '../../src/content/weekend';
import { encodeSave } from '../../src/persistence/saveFormat';
import { createInitialState, type GameState } from '../../src/simulation/state';
import { expectTappable, openGame, tapUntil } from './helpers';

/** Loads the game with a prepared save (written once, before the game starts). */
async function seed(page: Page, edit: (s: GameState) => void, savedAt = Date.now()): Promise<void> {
  const s = createInitialState(Date.now());
  edit(s);
  await page.addInitScript((raw) => {
    if (!localStorage.getItem('tap-guardians.save')) localStorage.setItem('tap-guardians.save', raw);
  }, encodeSave(s, savedAt));
}

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  return errors;
}

test('offline: a new player with no companions still comes back to gold', async ({ page }) => {
  const errors = watchErrors(page);
  await seed(page, () => {}, Date.now() - 2 * 3600_000);
  await openGame(page);
  const modal = page.getByTestId('welcome-modal');
  await expect(modal).toBeVisible();
  await expect(modal).toContainText('Your Guardian kept fighting while you were away');
  await page.getByTestId('dismiss-welcome').click();
  await expect(modal).toBeHidden();
  expect(errors).toEqual([]);
});

test('boss advice: after a boss wins, one next step with a button that goes there', async ({ page }) => {
  test.setTimeout(150_000);
  const errors = watchErrors(page);
  await seed(page, (s) => {
    s.killsThisStage = 9;
    // Enough to recruit the first companion, not enough for anything bigger.
    s.gold = new Decimal(2000);
    s.settings.autoBoss = false;
  });
  await openGame(page);
  await tapUntil(page, (x) => x.bossActive, 90_000);
  // Stop tapping and let the boss timer run out.
  const advice = page.getByTestId('boss-advice');
  await expect(advice).toBeVisible({ timeout: 45_000 });
  await expect(page.locator('.toast', { hasText: 'The boss won.' })).toBeVisible();
  await advice.click();
  await expect(page.getByTestId('companions-panel')).toBeVisible();
  expect(errors).toEqual([]);
});

test('next goal banner follows progress, and Today buttons open the right places', async ({ page }) => {
  const errors = watchErrors(page);
  await seed(page, (s) => {
    s.stage = 50;
    s.highestStage = 50;
    s.companions = Object.fromEntries(COMPANIONS.slice(0, 3).map((c) => [c.id, 1]));
  });
  await openGame(page);
  const goal = page.getByTestId('next-goal');
  await expect(goal).toContainText('Next: Rebirth and the Arena · 50 stages to go');

  await goal.click();
  await expect(page.getByTestId('screen-today')).toBeVisible();
  await expect(page.getByTestId('today-goal')).toContainText('Reach stage 100');
  await page.getByTestId('today-go-quests-daily').click();
  await expect(page.getByTestId('screen-journal')).toBeVisible();
  await expect(page.getByTestId('quests-section')).toBeVisible();
  await page.keyboard.press('Escape');

  await page.getByTestId('next-goal').click();
  await page.getByTestId('today-go-arcade').click();
  await expect(page.getByTestId('screen-arcade')).toBeVisible();
  await page.keyboard.press('Escape');

  // The weekend chip shows exactly when the boost is on.
  if (isWeekend(Date.now())) await expect(page.getByTestId('weekend-chip')).toBeVisible();
  else await expect(page.getByTestId('weekend-chip')).toBeHidden();
  await expectTappable(page);
  expect(errors).toEqual([]);
});

test('the 28th calendar day gives a Vault Guardian', async ({ page }) => {
  const errors = watchErrors(page);
  const first = CHARACTERS.find((c) => c.unlock.kind === 'vault' && c.unlock.rarity === BALANCE.calendar.guardianRarities[0])!;
  await seed(page, (s) => {
    s.calendar = { filled: 27, cycles: 0 };
  });
  await openGame(page);
  await page.getByTestId('open-hub').click();
  await page.getByTestId('hub-today').click();
  await expect(page.getByTestId('today-daily')).toContainText('calendar day 28 of 28');
  await page.getByTestId('today-go-daily').click();
  await expect(page.getByTestId('cal-day-28')).toHaveClass(/cal-day--next/);
  await expect(page.getByTestId('daily-modal')).toContainText(`Day 28: ${first.name}`);
  await page.getByTestId('daily-claim').click();
  await expect(page.locator('.toast--good', { hasText: `the Vault Guardian ${first.name}` })).toBeVisible();
  // A fresh calendar starts.
  await expect(page.getByTestId('cal-day-1')).not.toHaveClass(/cal-day--done/);
  await page.getByTestId('daily-close').click();
  expect(errors).toEqual([]);
});

test('Guardian stars show on the Guardians page', async ({ page }) => {
  const errors = watchErrors(page);
  await seed(page, (s) => {
    s.guardianStars[DEFAULT_CHARACTER] = { kills: BALANCE.guardianStars.kills[1]!, dups: 0 };
  });
  await openGame(page);
  await page.locator('[data-tab="equipment"]').click();
  await page.getByTestId('equip-change-guardian').click();
  const stars = page.getByTestId(`guardian-stars-${DEFAULT_CHARACTER}`);
  await expect(stars).toBeVisible();
  await expect(stars.locator('.guardian-star--on')).toHaveCount(2);
  await expect(stars).toHaveAttribute('aria-label', `2 of ${BALANCE.guardianStars.max} stars`);
  expect(errors).toEqual([]);
});

test('Rebirth opens with the gains and a verdict', async ({ page }) => {
  const errors = watchErrors(page);
  await seed(page, (s) => {
    s.stage = 101;
    s.highestStage = 101;
  });
  await openGame(page);
  await page.locator('[data-tab="paths"]').click();
  await page.getByTestId('rebirth-button').click();
  const verdict = page.getByTestId('rebirth-verdict');
  await expect(verdict).toBeVisible();
  await expect(verdict).toContainText('skill points');
  await expect(verdict).toContainText('head start');
  await expect(verdict).toContainText('You are still climbing');
  await page.keyboard.press('Escape');
  expect(errors).toEqual([]);
});

test('an unlocked realm story opens with its painting', async ({ page }) => {
  const errors = watchErrors(page);
  await seed(page, (s) => {
    s.stage = 101;
    s.highestStage = 101;
  });
  await openGame(page);
  await page.getByTestId('open-hub').click();
  await page.getByTestId('hub-journal').click();
  await page.getByTestId('journal-tab-stories').click();
  await expect(page.getByTestId('stories-count')).toHaveText('1 / 14');
  const story = page.getByTestId('story-hollowwood');
  await expect(story).not.toHaveClass(/story--locked/);
  await expect(page.getByTestId('story-crystal-expanse')).toHaveClass(/story--locked/);
  await story.locator('summary').click();
  await expect(story).toContainText('The Warden Who Stayed');
  await expect(story).toContainText('new leaves came in green');
  const img = story.locator('img').first();
  await expect(img).toHaveAttribute('src', /stories\/hollowwood\.webp/);
  await expect.poll(() => img.evaluate((el) => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test('the web build has no Reminders switch (it is iPhone only)', async ({ page }) => {
  await openGame(page);
  await page.getByTestId('open-settings').click();
  await page.getByTestId('settings-tab-gameplay').click();
  await expect(page.getByTestId('setting-reminders')).toHaveCount(0);
  await expect(page.getByTestId('today-reminders')).toHaveCount(0);
});
