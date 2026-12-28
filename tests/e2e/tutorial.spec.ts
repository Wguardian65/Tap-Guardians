import { expect, test, type Page } from '@playwright/test';
import { Decimal } from '../../src/core/bignum';
import { encodeSave } from '../../src/persistence/saveFormat';
import { createInitialState, type GameState } from '../../src/simulation/state';
import { expectTappable, openGame, tapMonster, tapUntil } from './helpers';

test.use({ storageState: { cookies: [], origins: [] } });

async function seed(page: Page, edit: (s: GameState) => void): Promise<void> {
  const s = createInitialState(Date.now());
  edit(s);
  await page.addInitScript((raw) => {
    if (!localStorage.getItem('tap-guardians.save')) localStorage.setItem('tap-guardians.save', raw);
  }, encodeSave(s, Date.now()));
}

test('a new player learns by doing: level up, hire, beat the boss and open a chest, each with a reward', async ({ page }) => {
  test.setTimeout(process.env.CI ? 240_000 : 120_000);
  // A strong Guardian with gold for both purchases, so the lessons fit in a test and arrive in order.
  await seed(page, (s) => {
    s.gold = new Decimal(1000);
    s.guardianLevel = 40;
  });
  await openGame(page);
  const card = page.getByTestId('tutorial');
  const status = page.getByTestId('tutorial-status');
  await expect(card).toContainText('Tap to strike');
  await expect(page.getByTestId('tutorial-next')).toBeHidden();
  await tapUntil(page, (s) => s.taps >= 3);

  await expect(card).toContainText('Grow stronger');
  await expect(status).toContainText('Reward:');
  await expect(page.locator('.tut-target')).toHaveCount(1);
  await page.getByTestId('buy-guardian').click();
  await expect(page.locator('.toast', { hasText: 'First level up' })).toBeVisible();

  await expect(card).toContainText('Hire a companion');
  await page.getByTestId('tutorial-next').click();
  await expect(page.getByTestId('companions-panel')).toBeVisible();
  await page.getByTestId('companion-action-kael-bladeborn').click();
  await expect(page.getByTestId('celebration')).toContainText('joins you');

  await expect(card).toContainText('Beat your first boss');
  await tapUntil(page, (s) => s.highestStage >= 2);
  await expect(page.getByTestId('celebration')).toContainText('First boss defeated');
  await expect(card).toContainText('Open your first chest');
  await expectTappable(page);
  await page.getByTestId('tutorial-next').click();
  await page.getByTestId('chest-open-wooden').click();
  await expect(page.getByTestId('chest-modal')).toBeVisible();
  await page.getByTestId('chest-close').click();
  await page.keyboard.press('Escape');

  await expect(card).toContainText('The menu grows with you');
  await page.getByTestId('tutorial-next').click();
  await expect(card).toBeHidden();
  await expect(page.locator('.tut-target')).toHaveCount(0);

  await page.reload();
  await page.waitForFunction(() => window.__tapGuardians?.ready() === true);
  await page.waitForTimeout(500);
  await expect(card).toBeHidden();
  // Replaying reads through what was already done and pays nothing again.
  await page.getByTestId('open-settings').click();
  await page.getByTestId('settings-tab-more').click();
  await page.getByTestId('replay-tutorial').click();
  await expect(card).toContainText('1 of 6');
  await page.getByTestId('tutorial-next').click();
  await expect(card).toContainText('Grow stronger');
  await page.getByTestId('tutorial-next').click();
  await expect(card).toContainText('Hire a companion');
  await page.getByTestId('tutorial-skip').click();
  await expect(card).toBeHidden();
});

test('closing the game part-way picks the tutorial up at the next thing to do', async ({ page }) => {
  await seed(page, (s) => {
    s.stats.taps = 40;
    s.onboarding.paid = ['level'];
  });
  await openGame(page);
  await expect(page.getByTestId('tutorial')).toContainText('Hire a companion');
  await page.getByTestId('tutorial-skip').click();
  await expect(page.getByTestId('tutorial')).toBeHidden();
});

test('the menu starts small and opens places with a New tag that goes once visited', async ({ page }) => {
  test.setTimeout(process.env.CI ? 180_000 : 90_000);
  await seed(page, (s) => {
    s.stage = 2;
    s.highestStage = 2;
    s.killsThisStage = 9;
    s.guardianLevel = 40;
    s.onboarding.paid = ['level', 'hire', 'boss', 'chest', 'rare'];
  });
  await openGame(page, { newPlayer: true });
  await page.getByTestId('open-hub').click();
  await expect(page.locator('.hub-tile:visible')).toHaveCount(2);
  await expect(page.getByTestId('hub-more')).toContainText('Next: Shop at stage 3');
  await page.keyboard.press('Escape');

  await tapUntil(page, (s) => s.highestStage >= 3);
  await expect(page.locator('.toast', { hasText: 'New in the menu: Shop' })).toBeVisible();
  await page.getByTestId('open-hub').click();
  await expect(page.getByTestId('hub-new-shop')).toBeVisible();
  await page.getByTestId('hub-shop').click();
  await expect(page.getByTestId('screen-shop')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByTestId('open-hub').click();
  await expect(page.getByTestId('hub-shop')).toBeVisible();
  await expect(page.getByTestId('hub-new-shop')).toBeHidden();
});

test('Today lists only open places and says what will be waiting', async ({ page }) => {
  await openGame(page, { newPlayer: true });
  await page.getByTestId('tutorial-skip').click();
  await tapMonster(page);
  await page.getByTestId('open-hub').click();
  await page.getByTestId('hub-today').click();
  await expect(page.getByTestId('today-quests-daily')).toBeVisible();
  await expect(page.getByTestId('today-arcade')).toHaveCount(0);
  const next = page.getByTestId('today-next');
  await expect(next).toContainText('Shop opens');
  await expect(next).toContainText('gold');
  await page.getByTestId('today-go-daily').click();
  await page.getByTestId('daily-claim').click();
  await page.getByTestId('daily-close').click();
  await page.getByTestId('open-hub').click();
  await page.getByTestId('hub-today').click();
  await expect(next).toContainText('Tomorrow: 1 chest key');
});
