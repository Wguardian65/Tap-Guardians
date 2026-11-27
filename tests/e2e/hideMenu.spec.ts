import { expect, test } from '@playwright/test';
import { ABILITIES } from '../../src/content/abilities';
import { encodeSave } from '../../src/persistence/saveFormat';
import { createInitialState } from '../../src/simulation/state';
import { monsterPoint, openGame, snapshot, tapAt } from './helpers';

test('the arrow hides the menu, keeps the abilities usable and brings the menu back', async ({ page }) => {
  const seeded = createInitialState(Date.now());
  seeded.guardianLevel = 120;
  seeded.mana = 9000;
  seeded.stage = 20;
  seeded.highestStage = 20;
  for (const def of ABILITIES) seeded.abilities[def.id] = { level: 5, cooldown: 0, active: 0 };
  await page.addInitScript((save) => {
    if (!localStorage.getItem('tap-guardians.save')) localStorage.setItem('tap-guardians.save', save);
  }, encodeSave(seeded));
  await openGame(page);

  const fold = page.getByTestId('hud-fold');
  const nav = page.locator('.bottom-nav');
  const ability = page.getByTestId(`ability-${ABILITIES[0].id}`);
  await expect(nav).toBeVisible();
  const before = (await ability.boundingBox())!;

  await fold.click();
  await expect(nav).toBeHidden();
  await expect(page.locator('.panel')).toBeHidden();
  await expect(fold).toBeVisible();
  await expect(fold).toHaveAttribute('aria-label', 'Show menu');
  await expect(ability).toBeVisible();
  const shell = (await page.locator('#shell').boundingBox())!;
  const after = (await ability.boundingBox())!;
  expect(after.y).toBeGreaterThan(before.y);
  expect(after.y + after.height).toBeLessThanOrEqual(shell.y + shell.height);

  await ability.click();
  await expect(ability).toHaveClass(/ability-btn--active/);

  const taps = (await snapshot(page)).taps;
  const p = await monsterPoint(page);
  await tapAt(page, p.x, p.y);
  await expect.poll(async () => (await snapshot(page)).taps).toBeGreaterThan(taps);

  await fold.click();
  await expect(nav).toBeVisible();
  await expect(fold).toHaveAttribute('aria-label', 'Hide menu');
});
