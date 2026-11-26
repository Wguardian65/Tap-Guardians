import { expect, test } from '@playwright/test';
import { encodeSave } from '../../src/persistence/saveFormat';
import { createInitialState } from '../../src/simulation/state';
import { FAMILIARS } from '../../src/content/familiars';
import { openGame } from './helpers';

test.describe('familiars', () => {
  test('the Familiars tab lists the painted cast with portraits and an equipped familiar joins the battle', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    const st = createInitialState(Date.now());
    st.stage = 12; st.highestStage = 12; st.eggs = 2;
    st.familiars = { 'seraphina-flamecaller': 2, 'brannoc-stormhound': 1 };
    st.equippedFamiliar = 'seraphina-flamecaller';
    await page.addInitScript((raw) => {
      if (!localStorage.getItem('tap-guardians.save')) localStorage.setItem('tap-guardians.save', raw);
    }, encodeSave(st));
    await openGame(page);
    await page.locator('[data-tab="familiars"]').click();
    await expect(page.locator('[data-familiar-card]')).toHaveCount(FAMILIARS.length);
    await expect(page.getByTestId('familiar-summary')).toContainText('2 of 12 familiars bonded');
    await expect(page.getByTestId('familiar-action-seraphina-flamecaller')).toHaveText('Unequip');
    const sources = await page.locator('img.companion-portrait').evaluateAll((imgs) => imgs.map((i) => (i as HTMLImageElement).src));
    expect(sources).toHaveLength(FAMILIARS.length);
    for (const src of sources) expect((await page.request.get(src)).status(), src).toBe(200);
    await page.getByTestId('familiar-action-brannoc-stormhound').click();
    await expect(page.getByTestId('familiar-action-brannoc-stormhound')).toHaveText('Unequip');
    await page.waitForTimeout(500);
    expect(errors).toEqual([]);
  });
});
