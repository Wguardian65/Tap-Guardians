import { expect, test, type Page } from '@playwright/test';
import { Decimal } from '../../src/core/bignum';
import { BALANCE } from '../../src/config/balance';
import { encodeSave } from '../../src/persistence/saveFormat';
import { createInitialState, type GameState } from '../../src/simulation/state';
import { monsterPoint, openGame, tapAt, tapMonster } from './helpers';

async function seed(page: Page, edit: (s: GameState) => void): Promise<void> {
  const s = createInitialState(Date.now());
  edit(s);
  await page.addInitScript((raw) => {
    if (!localStorage.getItem('tap-guardians.save')) localStorage.setItem('tap-guardians.save', raw);
  }, encodeSave(s, Date.now()));
}

/** Far enough that monsters last: a level 1 Guardian at stage 60. */
const lasting = (s: GameState) => {
  s.stage = 60;
  s.highestStage = 60;
};

test('tapping fills the combo and turns it into Fury', async ({ page }) => {
  await seed(page, lasting);
  await openGame(page);
  const label = page.getByTestId('combo-label');
  await expect(page.getByTestId('combo')).toBeHidden();
  const p = await monsterPoint(page);
  await expect(async () => {
    for (let i = 0; i < 10; i++) await tapAt(page, p.x, p.y);
    await expect(label).toHaveText(/^FURY!/, { timeout: 50 });
  }).toPass({ timeout: 60_000, intervals: [10] });
  await expect(page.getByTestId('combo')).toBeVisible();
});

test('tapping the glowing spot lands a weak point hit', async ({ page }) => {
  await seed(page, lasting);
  await openGame(page);
  await tapMonster(page);
  await expect(async () => {
    const spot = await page.waitForFunction(() => window.__tapGuardians!.weakPointScreenPoint(), null, { timeout: 15_000 });
    const p = (await spot.jsonValue())!;
    await tapAt(page, p.x, p.y);
    // Hit: it goes away at once, long before it would run out.
    expect(await page.evaluate(() => window.__tapGuardians!.weakPointScreenPoint())).toBeNull();
  }).toPass({ timeout: 45_000 });
});

test("a realm boss uses its trick, and enough taps break it", async ({ page }) => {
  await seed(page, (s) => {
    lasting(s);
    // Stage 10: the Hollow King, with his Bark Ward.
    s.stage = 10;
    s.killsThisStage = BALANCE.stage.monstersPerStage;
    s.settings.autoBoss = true;
  });
  await openGame(page);
  const tag = page.getByTestId('trick-tag');
  await expect(tag).toContainText('Bark Ward', { timeout: 30_000 });
  await expect(page.getByTestId('trick-count')).toContainText('taps to go');
  const p = await monsterPoint(page);
  for (let i = 0; i < 30 && (await tag.isVisible()); i++) await tapAt(page, p.x, p.y);
  await expect(page.getByTestId('stagger-tag')).toBeVisible({ timeout: 2000 });
});

for (const size of [{ width: 320, height: 568 }, { width: 390, height: 844 }]) {
  test(`the trick message leaves the boss timer, Retreat and the weak point clear at ${size.width}x${size.height}`, async ({ page }) => {
    await page.setViewportSize(size);
    await seed(page, (s) => {
      // Stage 110: the Shard Colossus, whose trick is answered on its weak point.
      s.stage = 110;
      s.highestStage = 110;
      s.killsThisStage = BALANCE.stage.monstersPerStage;
      s.settings.autoBoss = true;
    });
    await openGame(page);
    const tag = page.getByTestId('trick-tag');
    await expect(tag).toBeVisible({ timeout: 30_000 });
    const box = (await tag.boundingBox())!;
    const spot = (await page.evaluate(() => window.__tapGuardians!.weakPointScreenPoint()))!;
    const retreat = (await page.getByRole('button', { name: 'Retreat' }).boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(retreat.y + retreat.height - 1);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(size.width);
    expect(spot.y).toBeGreaterThan(box.y + box.height);
  });
}

test('companion teams: Use puts the pair on the battlefield and turns their bonus on', async ({ page }) => {
  await seed(page, (s) => {
    s.highestStage = 40;
    s.gold = new Decimal(10);
    for (const id of ['kael-bladeborn', 'lyra-moonweaver', 'thorne-iron-sentinel', 'seraphina-flamecaller', 'vex-shadow-archer', 'darius-soul-knight']) s.companions[id] = 5;
  });
  await openGame(page);
  await page.locator('[data-tab="companions"]').first().click();
  // Pairs already standing together come first; the rest are one tap away.
  await page.getByTestId('teams-more').click();
  const button = page.getByTestId('team-btn-blade-and-moon');
  await expect(button).toHaveText('Use');
  await button.scrollIntoViewIfNeeded();
  await button.click();
  await expect(page.getByTestId('team-btn-blade-and-moon')).toHaveText('Active');
  await expect(page.getByTestId('companion-show-kael-bladeborn')).toHaveAttribute('aria-pressed', 'true');
});
