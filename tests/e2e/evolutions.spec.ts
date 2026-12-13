import { expect, test } from '@playwright/test';
import { Decimal } from '../../src/core/bignum';
import { encodeSave } from '../../src/persistence/saveFormat';
import { createInitialState } from '../../src/simulation/state';
import { openGame } from './helpers';

test('a companion at level 500 evolves into its Awakened form', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const s = createInitialState(Date.now());
  s.stage = 400;
  s.highestStage = 400;
  s.guardianLevel = 30;
  s.rebirths = 1;
  s.companions = { 'kael-bladeborn': 500 };
  s.gold = new Decimal('1e120');
  s.realmCrystals = new Decimal(40);
  await page.addInitScript((raw) => {
    if (!localStorage.getItem('tap-guardians.save')) localStorage.setItem('tap-guardians.save', raw);
  }, encodeSave(s));
  await openGame(page);
  await page.locator('[data-tab="companions"]').click();
  const evolve = page.getByTestId('companion-evolve-kael-bladeborn');
  await evolve.scrollIntoViewIfNeeded();
  await expect(page.getByTestId('companion-evo-kael-bladeborn')).toContainText('Kael, Dawnblade');
  await evolve.click();
  await expect(page.getByTestId('companion-form-kael-bladeborn')).toHaveText('Awakened');
  await expect(page.locator('[data-companion-card="kael-bladeborn"] h3')).toHaveText('Kael, Dawnblade');
  await expect(evolve).toBeDisabled();
  expect(errors).toEqual([]);
});
