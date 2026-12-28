import { expect, test, type Page } from '@playwright/test';
import { RECORDING_IDS } from '../../src/audio/recordings';
import { BALANCE } from '../../src/config/balance';
import { encodeSave } from '../../src/persistence/saveFormat';
import { createInitialState, type GameState } from '../../src/simulation/state';
import { COMPANIONS } from '../../src/content/companions';
import { openGame, tapMonster } from './helpers';

async function seed(page: Page, edit: (s: GameState) => void): Promise<void> {
  const s = createInitialState(Date.now());
  edit(s);
  await page.addInitScript((raw) => {
    if (!localStorage.getItem('tap-guardians.save')) localStorage.setItem('tap-guardians.save', raw);
  }, encodeSave(s, Date.now()));
}

test('the goal steps aside while a boss is up, and a returning player is not told to tap', async ({ page }) => {
  await seed(page, (s) => {
    // One monster away from an easy boss.
    s.stage = 2;
    s.highestStage = 60;
    s.stats.kills = 500;
    s.killsThisStage = BALANCE.stage.monstersPerStage - 1;
    s.settings.autoBoss = true;
  });
  await openGame(page);
  await expect(page.getByTestId('next-goal')).toBeVisible();
  await expect(page.locator('.tap-hint')).toHaveCSS('opacity', '0');
  await expect(async () => {
    for (let i = 0; i < 5; i++) await tapMonster(page);
    await expect(page.locator('.boss-tag')).toBeVisible({ timeout: 100 });
  }).toPass({ timeout: 30_000, intervals: [10] });
  await expect(page.getByTestId('next-goal')).toBeHidden();
});

test('finished achievements are claimed together', async ({ page }) => {
  await seed(page, (s) => {
    s.stage = 60;
    s.highestStage = 60;
    s.stats.kills = 500;
    s.stats.taps = 5000;
    s.stats.bossesDefeated = 59;
  });
  await openGame(page);
  await page.getByTestId('open-hub').click();
  await page.getByTestId('hub-journal').click();
  await page.getByTestId('journal-tab-achievements').click();
  const all = page.getByTestId('achievements-claim-all');
  await expect(all).toContainText(/Claim all \d+/);
  await all.click();
  await expect(all).toBeHidden();
});

test('no words on the battle screen or in the menu are too small to read', async ({ page }) => {
  await openGame(page);
  await page.getByTestId('open-hub').click();
  const tiny = await page.evaluate(() => {
    const out: string[] = [];
    for (const el of document.querySelectorAll<HTMLElement>('body *')) {
      const own = [...el.childNodes].some((n) => n.nodeType === 3 && /[a-z]{2}/i.test(n.textContent ?? ''));
      if (!own || !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
      // The word above the big stage number is decoration inside its crest.
      if (el.classList.contains('stage-label')) continue;
      if (parseFloat(getComputedStyle(el).fontSize) < 9.9) out.push(`${el.className}: ${el.textContent}`);
    }
    return out;
  });
  expect(tiny).toEqual([]);
});

test('every recorded track is in the build and decodes', async ({ page }) => {
  await openGame(page);
  const seconds = await page.evaluate(async (urls) => {
    const ctx = new OfflineAudioContext(2, 44100, 44100);
    return Promise.all(urls.map(async (u) => (await ctx.decodeAudioData(await (await fetch(u)).arrayBuffer())).duration));
  }, RECORDING_IDS.map((id) => `assets/music/${id}.mp3`));
  expect(seconds).toHaveLength(8);
  for (const s of seconds) expect(s).toBeGreaterThan(15);
  console.log(`TRACKS ${seconds.map((s) => s.toFixed(3)).join(' ')}`);
});

test('constellations show their own art, and special monsters have a silhouette', async ({ page }) => {
  await seed(page, (s) => {
    s.stage = 200;
    s.highestStage = 1290;
    s.rebirths = 14;
    s.ascensions = 1;
  });
  await openGame(page);
  await page.locator('.bottom-nav button[data-tab="paths"]').click();
  await expect(page.locator('.asc-glyph img')).toHaveCount(6);
  await page.reload();
  await page.waitForFunction(() => window.__tapGuardians?.ready() === true);
  await page.getByTestId('open-hub').click();
  await page.getByTestId('hub-journal').click();
  await expect(page.locator('.journal-row-art--quest img').first()).toBeVisible();
  await page.getByTestId('journal-tab-collection').click();
  await expect(page.locator('.special-portrait.monster-portrait--ready')).toHaveCount(7);
});

test('the Journal downloads special-monster art only when its page is opened', async ({ page }) => {
  const asked: string[] = [];
  page.on('request', (r) => void (/monsters\/hd\/(gilded|crystal)-mimic/.test(r.url()) && asked.push(r.url())));
  await openGame(page);
  await page.getByTestId('open-hub').click();
  await page.getByTestId('hub-journal').click();
  await expect(page.getByTestId('journal-panel')).toBeVisible();
  expect(asked).toEqual([]);
  await page.getByTestId('journal-tab-collection').click();
  await expect.poll(() => asked.length).toBeGreaterThan(0);
});

test('a Tower boss badge stays clear of the floor line', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await seed(page, (s) => {
    s.stage = 1234;
    s.highestStage = 1290;
    s.guardianLevel = 2450;
    s.companions = Object.fromEntries(COMPANIONS.map((c) => [c.id, 1500]));
  });
  await openGame(page);
  await page.locator('.bottom-nav button[data-tab="tower"]').click();
  await page.getByTestId('tower-start').click();
  const badge = page.locator('.boss-tag:not(.hidden)');
  await expect(badge).toBeVisible({ timeout: 25_000 });
  const gap = await page.evaluate(() => {
    const pill = document.querySelector('[data-testid="tower-pill"]')!.getBoundingClientRect();
    return document.querySelector('.boss-tag')!.getBoundingClientRect().top - pill.bottom;
  });
  expect(gap).toBeGreaterThanOrEqual(0);
});
