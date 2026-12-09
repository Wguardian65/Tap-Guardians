import { expect, test, type Page } from '@playwright/test';
import { encodeSave } from '../../src/persistence/saveFormat';
import { createInitialState } from '../../src/simulation/state';
import { openGame, snapshot, tapAt, monsterPoint } from './helpers';

async function tapSome(page: Page, n: number) {
  for (let i = 0; i < n; i++) {
    const p = await monsterPoint(page);
    await tapAt(page, p.x, p.y);
    await page.waitForTimeout(60);
  }
}

async function seed(page: Page, edit: (s: ReturnType<typeof createInitialState>) => void) {
  const s = createInitialState(Date.now());
  s.stage = 14;
  s.highestStage = 14;
  s.guardianLevel = 30;
  edit(s);
  await page.addInitScript((raw) => {
    if (!localStorage.getItem('tap-guardians.save')) localStorage.setItem('tap-guardians.save', raw);
  }, encodeSave(s));
}

test.describe('tower', () => {
  test('climbing and leaving keeps the battlefield tappable and the main run intact', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await seed(page, () => {});
    await openGame(page);
    await tapSome(page, 3);

    await page.locator('[data-tab="tower"]').click();
    await expect(page.getByTestId('tower-panel')).toBeVisible();
    await expect(page.getByTestId('tower-mode-normal')).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByTestId('tower-mode-hard')).toHaveClass(/tower-mode--locked/);
    await page.getByTestId('tower-mode-mythic').click();
    await expect(page.getByTestId('tower-status')).toContainText('Hard Tower');
    await expect(page.getByTestId('tower-start')).toBeDisabled();
    await page.getByTestId('tower-mode-normal').click();
    await expect(page.getByTestId('tower-enemy')).not.toBeEmpty();
    await page.getByTestId('tower-start').click();
    // Starting a climb closes the page so the battle is in view.
    await expect(page.getByTestId('screen-tower')).toBeHidden();
    await expect(page.getByTestId('tower-pill')).toContainText('floor 1');

    await page.locator('[data-tab="guardian"]').click();
    const t0 = (await snapshot(page)).taps;
    await tapSome(page, 6);
    expect((await snapshot(page)).taps).toBeGreaterThan(t0);

    await page.locator('[data-tab="tower"]').click();
    await page.getByTestId('tower-leave').click();
    await expect(page.getByTestId('tower-pill')).toBeHidden();
    await page.getByTestId('screen-close-tower').click();
    expect((await snapshot(page)).stage).toBe(14);
    await page.locator('[data-tab="guardian"]').click();
    const t1 = (await snapshot(page)).taps;
    await tapSome(page, 4);
    expect((await snapshot(page)).taps).toBeGreaterThan(t1);
    expect(errors).toEqual([]);
  });

  test('a floor that outlasts its timer ends the climb and the main run resumes', async ({ page }) => {
    test.setTimeout(120_000);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await seed(page, (s) => { s.guardianLevel = 1; s.towers.normal.best = 89; });
    await openGame(page);
    await page.locator('[data-tab="tower"]').click();
    await expect(page.getByTestId('tower-floor')).toHaveText('Floor 90');
    await page.getByTestId('tower-start').click();
    await expect(page.getByTestId('tower-pill')).toContainText('floor 90');
    await expect(page.getByTestId('tower-pill')).toBeHidden({ timeout: 70_000 });
    expect((await snapshot(page)).stage).toBe(14);
    await page.locator('[data-tab="tower"]').click();
    await expect(page.getByTestId('tower-last')).toContainText('floor 90');
    await page.getByTestId('screen-close-tower').click();
    await page.locator('[data-tab="guardian"]').click();
    await page.waitForTimeout(2500);
    const t0 = (await snapshot(page)).taps;
    await tapSome(page, 5);
    expect((await snapshot(page)).taps).toBeGreaterThan(t0);
    expect(errors).toEqual([]);
  });

  test('Hard opens once Normal floor 100 is cleared', async ({ page }) => {
    await seed(page, (s) => { s.towers.normal.best = 100; s.towers.normal.clears = 1; });
    await openGame(page);
    await page.locator('[data-tab="tower"]').click();
    // Opens on the highest tower that is open.
    await expect(page.getByTestId('tower-mode-hard')).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByTestId('tower-start')).toBeEnabled();
    await page.getByTestId('tower-start').click();
    await expect(page.getByTestId('tower-pill')).toContainText('floor 1');
    await tapSome(page, 3);
  });
});
