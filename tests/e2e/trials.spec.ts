import { expect, test } from '@playwright/test';
import { encodeSave } from '../../src/persistence/saveFormat';
import { createInitialState } from '../../src/simulation/state';
import { openGame } from './helpers';

test('Trials hub tile opens the Trials screen', async ({ page }) => {
  await openGame(page);
  await page.getByTestId('open-hub').click();
  await page.getByTestId('hub-trials').click();
  await expect(page.getByTestId('trials-panel')).toBeVisible();
  await expect(page.getByTestId('start-trial-realm')).toBeVisible();
  await expect(page.getByTestId('start-trial-void')).toBeVisible();
});

test('Start Trial closes the screen and drops you on the battlefield', async ({ page }) => {
  const state = createInitialState();
  state.highestStage = 20;
  state.stage = 20;
  state.cosmetics.starter = 'ironheart-vanguard';
  state.cosmetics.character = 'ironheart-vanguard';
  await page.addInitScript((save) => {
    if (!localStorage.getItem('tap-guardians.save')) localStorage.setItem('tap-guardians.save', save);
  }, encodeSave(state));
  await openGame(page);
  await page.getByTestId('open-hub').click();
  await page.getByTestId('hub-trials').click();
  await page.getByTestId('start-trial-realm').click();
  await expect(page.getByTestId('screen-trials')).toBeHidden();
  await expect(page.getByTestId('tower-pill')).toBeVisible();
  await expect(page.getByTestId('tower-pill')).toContainText(/Realm/);
});
