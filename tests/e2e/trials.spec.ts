import { expect, test } from '@playwright/test';
import { Decimal } from '../../src/core/bignum';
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

test('Trial Boon choices stay clickable while the HUD refreshes', async ({ page }) => {
  const state = createInitialState();
  state.highestStage = 40;
  state.stage = 40;
  state.cosmetics.starter = 'ironheart-vanguard';
  state.cosmetics.character = 'ironheart-vanguard';
  state.trial = {
    kind: 'realm',
    timeLeft: 7 * 24 * 3600,
    duration: 7 * 24 * 3600,
    endsAt: Date.now() + 7 * 24 * 3600 * 1000,
    bestStage: 10,
    characterId: 'ironheart-vanguard',
    boons: [],
    pendingBoons: ['steel', 'hoard', 'edge'],
    mainCharacter: 'ironheart-vanguard',
    main: {
      stage: 40,
      highestStage: 40,
      killsThisStage: 0,
      bossFailed: false,
      farmKillsSinceFail: 0,
      gold: state.gold,
      guardianLevel: 20,
      companions: {},
      mana: 0,
      inventory: [],
      equipped: {},
      abilities: {},
    },
  };
  state.stage = 10;
  state.guardianLevel = 1;
  state.gold = new Decimal(0);
  await page.addInitScript((save) => {
    localStorage.setItem('tap-guardians.save', save);
  }, encodeSave(state));
  await openGame(page);
  await expect(page.getByTestId('trial-boon-modal')).toBeVisible();
  const first = page.getByTestId('trial-boon-steel');
  await expect(first).toBeVisible();
  // HUD keeps refreshing; the same button node must survive long enough to click.
  await page.waitForTimeout(400);
  await first.click();
  await expect(page.getByTestId('trial-boon-modal')).toBeHidden();
});