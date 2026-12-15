import { expect, test } from '@playwright/test';
import { encodeSave } from '../../src/persistence/saveFormat';
import { createInitialState } from '../../src/simulation/state';
import { expectTappable, openGame } from './helpers';

test('the Arena opens after stage 100, swaps a companion, and plays a fight to its result', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const s = createInitialState(Date.now());
  s.stage = 150;
  s.highestStage = 150;
  s.guardianLevel = 120;
  s.companions = { 'kael-bladeborn': 60, 'lyra-moonweaver': 30, 'thorne-iron-sentinel': 40, 'seraphina-flamecaller': 12 };
  await page.addInitScript((raw) => {
    if (!localStorage.getItem('tap-guardians.save')) localStorage.setItem('tap-guardians.save', raw);
  }, encodeSave(s));
  await openGame(page);
  await page.getByTestId('open-hub').click();
  await expect(page.getByTestId('hub-sub-arena')).toHaveText('Bronze · 10 fights left');
  await page.getByTestId('hub-arena').click();
  await expect(page.getByTestId('arena-hall')).toBeVisible();
  await expect(page.getByTestId('arena-rating')).toContainText('Rating 1000');
  await expect(page.getByTestId('arena-team').locator('.arena-card')).toHaveCount(4);
  await expect(page.getByTestId('arena-synergies').locator('.arena-syn')).toHaveCount(5);

  // Swap the third companion for Seraphina.
  await page.getByTestId('arena-team-3').click();
  await page.getByTestId('arena-pick-seraphina-flamecaller').click();
  await expect(page.getByTestId('arena-team-3')).toContainText('Seraphina');

  await page.getByTestId('arena-fight-easy').click();
  await expect(page.getByTestId('arena-battle')).toBeVisible();
  await expect(page.locator('.arena-unit')).toHaveCount(8);
  const field = page.getByTestId('arena-field');
  const box = (await field.boundingBox())!;
  // Tap to charge and fire ultimates until the fight ends (at most 60 seconds plus the bell).
  await expect(async () => {
    for (let i = 0; i < 12; i++) await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    const ready = page.locator('.arena-unit--ally.is-ready');
    if (await ready.count()) await ready.first().dispatchEvent('pointerdown');
    await expect(page.getByTestId('arena-result')).toBeVisible({ timeout: 500 });
  }).toPass({ timeout: 90_000, intervals: [200] });
  await expect(page.getByTestId('arena-result-rating')).toContainText('Rating');
  await expect(page.getByTestId('arena-result-tokens')).toContainText('Arena Tokens');
  await page.getByTestId('arena-continue').click();
  await expect(page.getByTestId('arena-fights')).toContainText('9');
  await page.getByTestId('arena-back').click();
  await expect(page.getByTestId('arena-screen')).toBeHidden();
  await expectTappable(page);
  expect(errors).toEqual([]);
});

test('reloading in the middle of an Arena fight counts it as a loss', async ({ page }) => {
  const s = createInitialState(Date.now());
  s.stage = 150;
  s.highestStage = 150;
  s.companions = { 'kael-bladeborn': 60, 'lyra-moonweaver': 30, 'thorne-iron-sentinel': 40 };
  await page.addInitScript((raw) => {
    if (!localStorage.getItem('tap-guardians.save')) localStorage.setItem('tap-guardians.save', raw);
  }, encodeSave(s));
  await openGame(page);
  await page.getByTestId('open-hub').click();
  await page.getByTestId('hub-arena').click();
  await page.getByTestId('arena-fight-fair').click();
  await expect(page.getByTestId('arena-battle')).toBeVisible();
  await page.reload();
  await openGame(page);
  await page.getByTestId('open-hub').click();
  await page.getByTestId('hub-arena').click();
  await expect(page.getByTestId('arena-league')).toContainText('0 wins · 1 losses');
  await expect(page.getByTestId('arena-fights')).toContainText('9');
});
