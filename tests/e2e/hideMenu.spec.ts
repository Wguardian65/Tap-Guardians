import { expect, test } from '@playwright/test';
import { ABILITIES } from '../../src/content/abilities';
import { COMPANIONS } from '../../src/content/companions';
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

  const mana = page.getByTestId('mana');
  await expect(mana).toHaveText(/^Mana \d+ \/ \d+$/);
  const manaBefore = await mana.textContent();
  const fillBefore = await page.locator('.mana-fill').evaluate((el) => parseFloat((el as HTMLElement).style.width));
  expect(fillBefore).toBeGreaterThan(0);

  await ability.click();
  await expect(ability).toHaveClass(/ability-btn--active/);
  await expect(mana).not.toHaveText(manaBefore!);
  const fillAfter = await page.locator('.mana-fill').evaluate((el) => parseFloat((el as HTMLElement).style.width));
  expect(fillAfter).toBeLessThan(fillBefore);

  const taps = (await snapshot(page)).taps;
  const p = await monsterPoint(page);
  await tapAt(page, p.x, p.y);
  await expect.poll(async () => (await snapshot(page)).taps).toBeGreaterThan(taps);

  await fold.click();
  await expect(nav).toBeVisible();
  await expect(fold).toHaveAttribute('aria-label', 'Hide menu');
});

test('hiding the menu keeps the party on screen without zooming the battlefield', async ({ page }) => {
  const seeded = createInitialState(Date.now());
  for (const def of COMPANIONS.slice(0, 5)) seeded.companions[def.id] = 8;
  // A tough stage, so the party cannot swap the monster for another (of another size) mid-check.
  seeded.stage = seeded.highestStage = 30;
  await page.addInitScript((save) => {
    if (!localStorage.getItem('tap-guardians.save')) localStorage.setItem('tap-guardians.save', save);
  }, encodeSave(seeded));
  await openGame(page);

  const before = await monsterPoint(page);
  await page.getByTestId('hud-fold').click();
  await expect(page.locator('.bottom-nav')).toBeHidden();
  const after = await monsterPoint(page);
  const shell = (await page.locator('#shell').boundingBox())!;
  // Limits are for a 390px-wide phone; a wider shell draws the same battlefield bigger.
  const scale = shell.width / 390;
  // The monster is random and low ones move furthest: 139 for a Forest Wraith up to 268 for a Hollow Wolf.
  expect(Math.abs(after.y - before.y)).toBeLessThan(280 * scale);
  expect(Math.abs(after.x - before.x)).toBeLessThan(40 * scale);

  const party = await page.evaluate(() => window.__tapGuardians!.partyScreenPoints());
  expect(party.length).toBe(4);
  for (const point of party) {
    expect(point.x).toBeGreaterThan(shell.x + 8);
    expect(point.x).toBeLessThan(shell.x + shell.width - 8);
    expect(point.y).toBeGreaterThan(shell.y + 8);
    expect(point.y).toBeLessThan(shell.y + shell.height - 8);
  }

  const density = await page.evaluate(() => {
    const canvas = document.querySelector('canvas')!;
    return { pixels: canvas.width, css: canvas.getBoundingClientRect().width, dpr: window.devicePixelRatio };
  });
  if (density.dpr >= 2) expect(density.pixels).toBeGreaterThanOrEqual(density.css * 1.45);
});

test('the Guardian and party keep clear of the fold arrow and use the room when the menu is hidden', async ({ page }) => {
  const seeded = createInitialState(Date.now());
  for (const def of COMPANIONS.slice(0, 5)) seeded.companions[def.id] = 8;
  // A tough stage, so the party cannot swap the monster for another (of another size) mid-check.
  seeded.stage = seeded.highestStage = 30;
  await page.addInitScript((save) => {
    if (!localStorage.getItem('tap-guardians.save')) localStorage.setItem('tap-guardians.save', save);
  }, encodeSave(seeded));
  await openGame(page);
  await expect.poll(async () => (await page.evaluate(() => window.__tapGuardians!.layoutReport()))?.monster ?? null).not.toBeNull();

  const open = (await page.evaluate(() => window.__tapGuardians!.layoutReport()))!;
  const fold = (await page.getByTestId('hud-fold').boundingBox())!;
  expect(open.hero.y).toBeLessThan(fold.y + 4);
  for (const p of open.party) expect(p.y).toBeLessThan(fold.y + 4);
  expect(open.monster!.top).toBeGreaterThanOrEqual(open.top);

  await page.getByTestId('hud-fold').click();
  await expect(page.locator('.bottom-nav')).toBeHidden();
  await page.waitForTimeout(600);
  const hidden = (await page.evaluate(() => window.__tapGuardians!.layoutReport()))!;
  const foldHidden = (await page.getByTestId('hud-fold').boundingBox())!;
  expect(hidden.hero.y).toBeGreaterThan(open.hero.y + 100);
  expect(hidden.hero.y).toBeLessThan(foldHidden.y + 4);
  for (const p of hidden.party) expect(p.y).toBeLessThan(foldHidden.y + 4);
  expect(hidden.monster!.top).toBeGreaterThanOrEqual(hidden.top);
  expect(hidden.monster!.bottom).toBeLessThan(hidden.hero.y);
  // Monsters already at their size cap stay the same; none may shrink when the menu hides.
  expect(hidden.monster!.bottom - hidden.monster!.top).toBeGreaterThanOrEqual(open.monster!.bottom - open.monster!.top - 0.5);
});

test('four companions stand evenly spaced, overlapping nobody, with the monster behind their heads', async ({ page }) => {
  const seeded = createInitialState(Date.now());
  for (const def of COMPANIONS.slice(0, 6)) seeded.companions[def.id] = 8;
  seeded.stage = seeded.highestStage = 30;
  await page.addInitScript((save) => {
    if (!localStorage.getItem('tap-guardians.save')) localStorage.setItem('tap-guardians.save', save);
  }, encodeSave(seeded));
  await openGame(page);
  const shell = (await page.locator('#shell').boundingBox())!;

  for (const hidden of [false, true]) {
    if (hidden) {
      await page.getByTestId('hud-fold').click();
      await expect(page.locator('.bottom-nav')).toBeHidden();
    }
    await expect.poll(async () => (await page.evaluate(() => window.__tapGuardians!.figureBoxes())).length).toBe(5);
    const boxes = await page.evaluate(() => window.__tapGuardians!.figureBoxes());
    const sorted = [...boxes].sort((a, b) => a.left - b.left);
    // The Guardian in the middle, two companions on each side.
    expect(sorted[2].id).toBe('guardian');
    for (let i = 1; i < sorted.length; i++) expect(sorted[i].left, `${sorted[i - 1].id} | ${sorted[i].id}`).toBeGreaterThanOrEqual(sorted[i - 1].right);
    for (const b of boxes) {
      expect(b.left, b.id).toBeGreaterThanOrEqual(shell.x);
      expect(b.right, b.id).toBeLessThanOrEqual(shell.x + shell.width);
    }
    // Gaps on each side of the Guardian are even (within a few pixels).
    const gaps = sorted.slice(1).map((b, i) => b.left - sorted[i].right);
    expect(Math.abs(gaps[0] - gaps[1])).toBeLessThan(6);
    expect(Math.abs(gaps[2] - gaps[3])).toBeLessThan(6);
    // The monster stands behind the party's heads rather than among their legs.
    const layout = (await page.evaluate(() => window.__tapGuardians!.layoutReport()))!;
    const heads = Math.min(...boxes.filter((b) => b.id !== 'guardian').map((b) => b.top));
    const hero = boxes.find((b) => b.id === 'guardian')!;
    expect(layout.monster!.bottom).toBeLessThanOrEqual(heads + (hero.bottom - hero.top) * 0.12);
  }
});
