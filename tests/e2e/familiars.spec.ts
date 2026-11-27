import { expect, test } from '@playwright/test';
import { encodeSave } from '../../src/persistence/saveFormat';
import { createInitialState } from '../../src/simulation/state';
import { FAMILIARS } from '../../src/content/familiars';
import { openGame } from './helpers';

test.describe('familiars', () => {
  test('the Familiars tab lists the painted cast with portraits, and up to three can be equipped', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    const st = createInitialState(Date.now());
    st.stage = 12; st.highestStage = 12; st.eggs = 2;
    st.familiars = { cinderwing: 2, stormclaw: 1, lunara: 1, solpup: 1 };
    st.equippedFamiliars = ['cinderwing', 'stormclaw', 'lunara'];
    await page.addInitScript((raw) => {
      if (!localStorage.getItem('tap-guardians.save')) localStorage.setItem('tap-guardians.save', raw);
    }, encodeSave(st));
    await openGame(page);
    await page.locator('[data-tab="familiars"]').click();
    await expect(page.locator('[data-familiar-card]')).toHaveCount(FAMILIARS.length);
    await expect(page.getByTestId('familiar-summary')).toContainText('4 of 12 familiars bonded');
    await expect(page.getByTestId('familiar-slots')).toContainText('3 / 3');
    await expect(page.getByTestId('familiar-action-cinderwing')).toHaveText('Unequip');
    await expect(page.getByTestId('familiar-action-solpup')).toHaveText('Slots full');
    await expect(page.getByTestId('familiar-action-solpup')).toBeDisabled();
    const sources = await page.locator('img.companion-portrait').evaluateAll((imgs) => imgs.map((i) => (i as HTMLImageElement).src));
    expect(sources).toHaveLength(FAMILIARS.length);
    for (const src of sources) expect((await page.request.get(src)).status(), src).toBe(200);
    await page.getByTestId('familiar-action-stormclaw').click();
    await expect(page.getByTestId('familiar-action-stormclaw')).toHaveText('Equip');
    await expect(page.getByTestId('familiar-slots')).toContainText('2 / 3');
    await page.getByTestId('familiar-action-solpup').click();
    await expect(page.getByTestId('familiar-action-solpup')).toHaveText('Unequip');
    await expect(page.getByTestId('familiar-slots')).toContainText('3 / 3');
    await page.waitForTimeout(500);
    expect(errors).toEqual([]);
  });
});
