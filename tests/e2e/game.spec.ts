import { expect, test } from '@playwright/test';
import { ABILITIES } from '../../src/content/abilities';
import { ACHIEVEMENTS } from '../../src/content/achievements';
import { Decimal } from '../../src/core/bignum';
import { encodeSave } from '../../src/persistence/saveFormat';
import { GameSimulation } from '../../src/simulation/GameSimulation';
import { createInitialState } from '../../src/simulation/state';
import { expectTappable, monsterPoint, openGame, openHub, snapshot, tapAt, tapMonster, tapUntil } from './helpers';

test.describe('battlefield', () => {
  test('loads a portrait battlefield with HUD bound to simulation state', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await openGame(page);

    await expect(page.locator('#game canvas')).toBeVisible();
    await expect(page.getByTestId('stage')).toHaveText('1');
    await expect(page.getByTestId('highest-stage')).toHaveText('Best 1');
    await expect(page.getByTestId('gold')).toHaveText('0');
    const s = await snapshot(page);
    await expect(page.getByTestId('monster-name')).toHaveText(s.monster!.name);
    await expect(page.getByTestId('progress-label')).toHaveText('0/10 until boss');

    // The page itself never scrolls; the game owns the viewport.
    const scroll = await page.evaluate(() => ({ sh: document.documentElement.scrollHeight, ih: window.innerHeight }));
    expect(scroll.sh).toBeLessThanOrEqual(scroll.ih);
    expect(errors).toEqual([]);
  });

  test('keeps a portrait aspect without distorting the battlefield', async ({ page }) => {
    await openGame(page);
    const box = await page.locator('#shell').boundingBox();
    const canvas = await page.locator('#game canvas').boundingBox();
    const viewport = page.viewportSize()!;
    expect(box).not.toBeNull();
    expect(box!.height).toBeCloseTo(viewport.height, 0);
    expect(box!.width).toBeLessThanOrEqual(viewport.width);
    expect(box!.width / box!.height).toBeLessThanOrEqual(0.61);
    // Canvas fills the shell exactly (no stretching to the window).
    expect(Math.abs(canvas!.width - box!.width)).toBeLessThan(2);
    expect(Math.abs(canvas!.height - box!.height)).toBeLessThan(2);
  });
});

test.describe('combat', () => {
  test('each valid tap immediately damages the monster and updates the health bar', async ({ page }) => {
    await openGame(page);
    const p = await monsterPoint(page);
    const before = await snapshot(page);
    await tapAt(page, p.x, p.y);
    const after = await snapshot(page);
    expect(after.taps).toBe(before.taps + 1);
    expect(Number(after.monster!.hp)).toBeLessThan(Number(before.monster!.hp));
    await expect(page.getByTestId('monster-hp')).toContainText(`${after.monster!.hp} /`);
  });

  test('taps made while a monster is dying or spawning are not lost', async ({ page }) => {
    await openGame(page);
    const p = await monsterPoint(page);
    let s = await snapshot(page);
    while (s.kills < 1) {
      await tapAt(page, p.x, p.y);
      await page.waitForTimeout(60);
      s = await snapshot(page);
    }
    const afterKill = s.taps;
    for (let i = 0; i < 3; i++) {
      await tapAt(page, p.x, p.y);
      await page.waitForTimeout(40);
    }
    // Taps landing in the dying/spawning gap are replayed on the next monster rather than dropped.
    await expect.poll(async () => (await snapshot(page)).taps, { timeout: 8000 }).toBeGreaterThan(afterKill);
  });

  test('popups and the HUD frame never intercept battlefield taps', async ({ page }) => {
    await openGame(page);
    for (const sel of ['.banner', '.toasts', '.tap-hint', '.hud-top .hp-bar', '.hud-top .monster-row']) {
      const pe = await page.locator(sel).first().evaluate((el) => getComputedStyle(el).pointerEvents);
      expect(pe, sel).toBe('none');
    }
  });

  test('tapping interface panels does not attack', async ({ page }) => {
    await openGame(page);
    await monsterPoint(page);
    const before = await snapshot(page);
    await page.getByTestId('guardian-panel').click();
    await page.getByTestId('stage').click();
    const after = await snapshot(page);
    expect(after.taps).toBe(before.taps);
  });

  test('defeating monsters grants gold once and advances the counter', async ({ page }) => {
    await openGame(page);
    const s = await tapUntil(page, (x) => x.kills >= 3);
    expect(s.killsThisStage).toBe(s.kills);
    const goldPerKill = Number(s.gold) / s.kills;
    expect(goldPerKill).toBeGreaterThan(0);
    // Wait through the death animation: gold must not change again without new kills.
    await page.waitForTimeout(800);
    const later = await snapshot(page);
    expect(later.gold).toBe(s.gold);
    await expect(page.getByTestId('monster-pips').locator('i.on')).toHaveCount(later.killsThisStage);
  });
});

test.describe('progression', () => {
  test('guardian upgrades check affordability, deduct gold and increase damage', async ({ page }) => {
    await openGame(page);
    const buy = page.getByTestId('buy-guardian');
    await expect(buy).toHaveAttribute('aria-disabled', 'true');
    await buy.click({ force: true });
    expect((await snapshot(page)).guardianLevel).toBe(1);

    const cost = Number(await page.getByTestId('upgrade-cost').innerText());
    expect(cost).toBeGreaterThan(0);
    await tapUntil(page, (s) => Number(s.gold) >= cost);
    await expect(buy).toHaveAttribute('aria-disabled', 'false');
    const before = await snapshot(page);
    await buy.click();
    const after = await snapshot(page);
    expect(after.guardianLevel).toBe(2);
    // The first level up of a save also pays its first-time reward.
    const reward = new GameSimulation({ state: createInitialState() }).firstStepReward('level').gold.toNumber();
    expect(reward).toBeGreaterThan(0);
    expect(Number(after.gold)).toBe(Number(before.gold) - cost + reward);
    await expect(page.getByTestId('tap-damage')).toHaveText('2');

    await page.getByTestId('buy-mode-max').click();
    await expect(page.getByTestId('buy-mode-max')).toHaveAttribute('aria-checked', 'true');
    await page.getByTestId('buy-mode-5').click();
    await expect(page.getByTestId('buy-guardian')).toContainText('+5');
  });

  test('boss: retreat returns to farming, challenge again, victory advances the stage', async ({ page }) => {
    test.setTimeout(150_000);
    // Start one kill short of the boss with some gold banked: farming ten monsters one tap at a time
    // takes longer than a test should on CI's software-drawn browsers.
    const seeded = createInitialState(Date.now());
    seeded.killsThisStage = 9;
    seeded.gold = new Decimal(200);
    await page.addInitScript((raw) => {
      if (!localStorage.getItem('tap-guardians.save')) localStorage.setItem('tap-guardians.save', raw);
    }, encodeSave(seeded));
    await openGame(page);
    let s = await tapUntil(page, (x) => x.bossActive, 90_000);
    expect(s.killsThisStage).toBe(10);
    const stage = s.stage;
    await expect(page.getByTestId('boss-timer')).toBeVisible();
    await expect(page.getByTestId('boss-button')).toHaveText('Retreat');
    expect(s.bossTimeLeft).toBeLessThanOrEqual(30);

    await page.getByTestId('boss-button').click();
    s = await snapshot(page);
    expect(s.bossActive).toBe(false);
    expect(s.bossFailed).toBe(true);
    expect(s.stage).toBe(stage);
    await expect(page.getByTestId('boss-button')).toHaveText('Fight Boss');

    // Spend the farmed gold first so the fight is quick on slow, software-rendered CI browsers.
    await page.getByTestId('buy-mode-max').click();
    await page.getByTestId('buy-guardian').click();
    expect((await snapshot(page)).guardianLevel).toBeGreaterThan(1);
    await page.getByTestId('boss-button').click();
    await expect.poll(async () => (await snapshot(page)).bossActive).toBe(true);
    s = await tapUntil(page, (x) => x.stage === stage + 1, 60_000);
    expect(s.highestStage).toBe(stage + 1);
    await expect(page.getByTestId('stage')).toHaveText(String(stage + 1));
    await expect(page.getByTestId('highest-stage')).toHaveText(`Best ${stage + 1}`);
  });
});

test.describe('persistence', () => {
  test('progress and settings survive a reload', async ({ page }) => {
    await openGame(page);
    await tapUntil(page, (s) => s.kills >= 2);
    await page.getByTestId('open-settings').click();
    await page.getByTestId('settings-tab-gameplay').click();
    await page.locator('label:has([data-testid="setting-damageNumbers"])').click();
    await page.getByTestId('settings-tab-account').click();
    await page.getByTestId('save-now').click();
    await page.getByTestId('close-settings').click();
    const before = await snapshot(page);
    expect(before.settings.damageNumbers).toBe(false);

    await page.reload();
    await page.waitForFunction(() => window.__tapGuardians?.ready() === true);
    const after = await snapshot(page);
    expect(after.stage).toBe(before.stage);
    expect(after.gold).toBe(before.gold);
    expect(after.kills).toBe(before.kills);
    expect(after.guardianLevel).toBe(before.guardianLevel);
    expect(after.settings.damageNumbers).toBe(false);
  });

  test('a corrupted save is set aside and the game still starts', async ({ page }) => {
    await page.addInitScript(() => {
      if (!sessionStorage.getItem('seeded')) {
        sessionStorage.setItem('seeded', '1');
        localStorage.setItem('tap-guardians.save', '{"game":"tap-guardians","version":1,"checksum":"bad","data":{');
      }
    });
    await page.goto('/');
    await expect(page.locator('.toast--warn')).toBeVisible({ timeout: 15_000 });
    await page.waitForFunction(() => window.__tapGuardians?.ready() === true);
    await expect(page.locator('#boot')).toHaveCount(0, { timeout: 5000 });
    await expect(page.getByTestId('hero-modal')).toHaveCount(0);
    const s = await snapshot(page);
    expect(s.stage).toBe(1);
    const keys = await page.evaluate(() => Object.keys(localStorage));
    expect(keys.some((k) => k.startsWith('tap-guardians.save.corrupt.'))).toBe(true);
    await tapMonster(page);
    expect((await snapshot(page)).taps).toBe(1);
  });
});

test.describe('companions', () => {
  test('recruiting a companion does not stall the battle when it strikes', async ({ page }) => {
    const seeded = createInitialState(Date.now());
    seeded.gold = new Decimal(1000);
    await page.addInitScript((raw) => {
      if (!localStorage.getItem('tap-guardians.save')) localStorage.setItem('tap-guardians.save', raw);
    }, encodeSave(seeded));
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await openGame(page);
    await page.locator('[data-tab="companions"]').click();
    const action = page.locator('[data-testid^="companion-action-"]').first();
    await expect(action).toBeEnabled();
    await action.click();
    const s = await tapUntil(page, (x) => x.kills >= 3);
    expect(s.kills).toBeGreaterThanOrEqual(3);
    await page.waitForTimeout(2500);
    expect(errors).toEqual([]);
  });
});

test.describe('companions on the battlefield', () => {
  test('at most four can be shown and the player picks which', async ({ page }) => {
    const seeded = createInitialState(Date.now());
    for (const id of ['kael-bladeborn', 'lyra-moonweaver', 'thorne-iron-sentinel', 'seraphina-flamecaller', 'vex-shadow-archer', 'darius-soul-knight']) {
      seeded.companions[id] = 1;
    }
    await page.addInitScript((raw) => {
      if (!localStorage.getItem('tap-guardians.save')) localStorage.setItem('tap-guardians.save', raw);
    }, encodeSave(seeded));
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await openGame(page);
    await page.locator('[data-tab="companions"]').click();
    await expect(page.getByTestId('companion-summary')).toContainText('4 of 4 are on the battlefield');
    const kael = page.getByTestId('companion-show-kael-bladeborn');
    const darius = page.getByTestId('companion-show-darius-soul-knight');
    await expect(kael).toBeDisabled();
    await expect(darius).toHaveAttribute('aria-pressed', 'true');

    await darius.click();
    await expect(darius).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByTestId('companion-summary')).toContainText('3 of 4');
    await expect(kael).toBeEnabled();
    await kael.click();
    await expect(kael).toHaveAttribute('aria-pressed', 'true');
    await expect(darius).toBeDisabled();

    await page.reload();
    await page.waitForFunction(() => window.__tapGuardians?.ready() === true);
    await page.locator('[data-tab="companions"]').click();
    await expect(page.getByTestId('companion-show-kael-bladeborn')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('companion-show-darius-soul-knight')).toHaveAttribute('aria-pressed', 'false');
    await page.waitForTimeout(800);
    expect(errors).toEqual([]);
  });
});

test.describe('abilities', () => {
  test('every ability plays its cast animation without errors', async ({ page }) => {
    const seeded = createInitialState(Date.now());
    seeded.guardianLevel = 120;
    seeded.mana = 900;
    seeded.rebirths = 7;
    seeded.skillPointsEarned = 1_000_000;
    seeded.paths = { 'arcanist-0': 10, 'arcanist-7': 3 };
    for (const def of ABILITIES) seeded.abilities[def.id] = { level: 5, cooldown: 0, active: 0 };
    await page.addInitScript((raw) => {
      if (!localStorage.getItem('tap-guardians.save')) localStorage.setItem('tap-guardians.save', raw);
    }, encodeSave(seeded));
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await openGame(page);
    for (const { id } of ABILITIES) {
      const button = page.getByTestId(`ability-${id}`);
      await expect(button).toBeEnabled();
      await button.click({ force: true });
      await expect(button).toHaveClass(/ability-btn--active/);
      await page.waitForTimeout(400);
    }
    await page.waitForTimeout(1800);
    expect(errors).toEqual([]);
  });
});

test.describe('ability shop', () => {
  test('abilities are learned and levelled with gold from the scrolling Guardian tab', async ({ page }) => {
    const seeded = createInitialState(Date.now());
    seeded.guardianLevel = 40;
    seeded.gold = new Decimal('1e12');
    await page.addInitScript((raw) => {
      if (!localStorage.getItem('tap-guardians.save')) localStorage.setItem('tap-guardians.save', raw);
    }, encodeSave(seeded));
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await openGame(page);
    await page.locator('[data-tab="guardian"]').click();
    const panel = page.getByTestId('abilities-panel');
    await expect(panel).toBeVisible();
    await expect(page.getByTestId('ability-hint')).toBeVisible();
    await expect(page.getByTestId('ability-level-rally-cry')).toHaveText('Not learned');
    await expect(page.getByTestId('ability-buy-titans-might')).toBeDisabled();
    await expect(page.getByTestId('ability-card-titans-might')).toContainText('Unlocks at Guardian Lv 80');

    await page.getByTestId('ability-buy-rally-cry').click();
    await expect(page.getByTestId('ability-level-rally-cry')).toContainText('Lv 1');
    await expect(page.getByTestId('ability-rally-cry')).toBeVisible();
    await expect(page.getByTestId('ability-hint')).toBeHidden();
    await page.getByTestId('ability-buy-rally-cry').click();
    await expect(page.getByTestId('ability-level-rally-cry')).toContainText('Lv 2');
    await expect(page.getByTestId('ability-buy-meteor-storm')).toBeEnabled();
    await expect(page.getByTestId('ability-titans-might')).toBeHidden();

    const body = page.locator('[data-testid="guardian-panel"]').locator('xpath=ancestor::div[contains(@class,"panel-body")]');
    const scrollable = await body.evaluate((el) => el.scrollHeight > el.clientHeight);
    expect(scrollable).toBe(true);
    await page.getByTestId('ability-card-titans-might').scrollIntoViewIfNeeded();
    expect(await body.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);

    await page.reload();
    await page.waitForFunction(() => window.__tapGuardians?.ready() === true);
    await expect(page.getByTestId('ability-rally-cry')).toBeVisible();
    expect(errors).toEqual([]);
  });
});

test.describe('interface', () => {
  test('Journal, Arcade and Shop each open as their own full-screen page and close back to the battle', async ({ page }) => {
    await openGame(page);
    for (const id of ['journal', 'arcade', 'shop']) {
      await openHub(page, id as 'journal' | 'arcade' | 'shop');
      const screen = page.getByTestId(`screen-${id}`);
      await expect(screen).toBeVisible();
      const box = (await screen.boundingBox())!;
      const shell = (await page.locator('#shell').boundingBox())!;
      expect(box.width).toBeGreaterThanOrEqual(shell.width - 1);
      expect(box.height).toBeGreaterThanOrEqual(shell.height - 1);
      await page.getByTestId(`screen-close-${id}`).click();
      await expect(screen).toBeHidden();
    }
    await expect(page.locator('.panel')).toBeVisible();
    await expect(page.getByTestId('journal-panel')).toBeHidden();
    await expect(page.getByTestId('arcade-panel')).toBeHidden();
    await expect(page.getByTestId('shop-panel')).toBeHidden();
  });

  test('the bottom bar holds only game tabs and every one fits on a phone', async ({ page }) => {
    await openGame(page);
    for (const id of ['journal', 'arcade', 'shop', 'guilds']) await expect(page.locator(`.bottom-nav [data-tab="${id}"]`)).toHaveCount(0);
    const overflows = await page.evaluate(() => {
      const bar = document.querySelector<HTMLElement>('.bottom-nav')!;
      return bar.scrollWidth > bar.clientWidth;
    });
    expect(overflows).toBe(false);
  });

  test('the menu button lists Journal, Arcade, Shop and a locked Guilds, and closes on Escape or an outside tap', async ({ page }) => {
    await openGame(page);
    const menu = page.getByTestId('hub-menu');
    await expect(menu).toBeHidden();
    await page.getByTestId('open-hub').click();
    await expect(menu).toBeVisible();
    await expect(page.getByTestId('hub-sub-journal')).toHaveText('Nothing to claim');
    await expect(page.getByTestId('hub-sub-arcade')).toHaveText('Energy 5/5');
    await expect(page.getByTestId('hub-sub-shop')).toHaveText('0 crystals');
    await expect(page.getByTestId('hub-guilds')).toHaveAttribute('aria-disabled', 'true');
    await expect(page.getByTestId('hub-sub-guilds')).toHaveText('Needs online accounts');
    await page.getByTestId('hub-guilds').click({ force: true });
    await expect(menu).toBeVisible();
    await expect(page.locator('.screen:not([hidden])')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await page.getByTestId('open-hub').click();
    await expect(menu).toBeVisible();
    await page.locator('.hub-scrim').click({ position: { x: 20, y: 400 } });
    await expect(menu).toBeHidden();
    await expectTappable(page);
  });

  test('the section tabs switch panels and settings toggles apply', async ({ page }) => {
    await openGame(page);
    await expect(page.getByTestId('ability-bar')).toBeVisible();
    await expect(page.getByTestId('ability-hint')).toBeVisible();
    await page.locator('[data-tab="companions"]').click();
    await expect(page.getByTestId('companions-panel')).toBeVisible();
    await page.locator('[data-tab="equipment"]').click();
    await expect(page.getByTestId('screen-equipment')).toBeVisible();
    await expect(page.getByTestId('equipment-panel')).toBeVisible();
    await page.getByTestId('screen-close-equipment').click();
    await expect(page.getByTestId('screen-equipment')).toBeHidden();
    await page.locator('[data-tab="guardian"]').click();
    await expect(page.getByTestId('guardian-panel')).toBeVisible();

    await page.getByTestId('open-settings').click();
    await page.getByTestId('settings-tab-gameplay').click();
    await page.locator('label:has([data-testid="setting-reducedEffects"])').click();
    expect((await snapshot(page)).settings.reducedEffects).toBe(true);
    await expect(page.locator('html')).toHaveClass(/reduced-effects/);
    expect((await snapshot(page)).settings.animatedBackgrounds).toBe(true);
    await page.locator('label:has([data-testid="setting-animatedBackgrounds"])').click();
    expect((await snapshot(page)).settings.animatedBackgrounds).toBe(false);
    await page.locator('label:has([data-testid="setting-animatedBackgrounds"])').click();
    expect((await snapshot(page)).settings.animatedBackgrounds).toBe(true);

    await page.getByTestId('settings-tab-sound').click();
    expect((await snapshot(page)).settings.musicStyle).toBe('realm');
    await expect(page.getByTestId('music-style-realm')).toHaveAttribute('aria-checked', 'true');
    await page.getByTestId('music-style-musicbox').click();
    expect((await snapshot(page)).settings.musicStyle).toBe('musicbox');
    await expect(page.getByTestId('music-style-musicbox')).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByTestId('music-style-realm')).toHaveAttribute('aria-checked', 'false');

    expect((await snapshot(page)).settings.coinSound).toBe(true);
    await page.locator('label:has([data-testid="setting-coinSound"])').click();
    expect((await snapshot(page)).settings.coinSound).toBe(false);
    await page.locator('label:has([data-testid="setting-coinSound"])').click();
    expect((await snapshot(page)).settings.coinSound).toBe(true);

    expect((await snapshot(page)).settings.tapSound).toBe('soft');
    await expect(page.getByTestId('tap-sound-soft')).toHaveAttribute('aria-checked', 'true');
    await page.getByTestId('tap-sound-wood').click();
    expect((await snapshot(page)).settings.tapSound).toBe('wood');
    await expect(page.getByTestId('tap-sound-wood')).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByTestId('tap-sound-soft')).toHaveAttribute('aria-checked', 'false');
    await page.getByTestId('tap-sound-none').click();
    expect((await snapshot(page)).settings.tapSound).toBe('none');
    await page.keyboard.press('Escape');
    await expect(page.locator('.modal:not([hidden])')).toHaveCount(0);
  });

  test('there is no familiars tab and Rebirth is not offered before stage 100', async ({ page }) => {
    await openGame(page);
    await expect(page.locator('[data-tab="relics"]')).toHaveCount(0);
    await expect(page.getByTestId('shards')).toHaveCount(0);
    await expect(page.getByTestId('welcome-modal')).toBeHidden();

    await expect(page.locator('[data-tab="familiars"]')).toHaveCount(0);

    expect((await snapshot(page)).rebirths).toBe(0);
  });

  test('the Skills tab stays hidden until the Rebirth stage is reached', async ({ page }) => {
    await openGame(page);
    await expect(page.locator('[data-tab="paths"]')).toBeHidden();
    await expect(page.locator('[data-tab="equipment"]')).toBeVisible();
  });

  test('standing on stage 100 opens the Skills tab but Rebirth waits for the Realm Guardian', async ({ page }) => {
    const seeded = createInitialState(Date.now());
    seeded.stage = 100;
    seeded.highestStage = 100;
    await page.addInitScript((raw) => {
      if (!localStorage.getItem('tap-guardians.save')) localStorage.setItem('tap-guardians.save', raw);
    }, encodeSave(seeded));
    await openGame(page);
    await expect(page.locator('[data-tab="paths"]')).toBeVisible();
    await page.locator('[data-tab="paths"]').click();
    await expect(page.getByTestId('rebirth-button')).toBeDisabled();
    await expect(page.getByTestId('rebirth-summary')).toContainText('Defeat the Realm Guardian on stage 100');
    expect((await snapshot(page)).rebirths).toBe(0);
  });

  test('rebirth lives in the Skills tab, grants skill points and opens the tree', async ({ page }) => {
    const seeded = createInitialState(Date.now());
    seeded.stage = 101;
    seeded.highestStage = 101;
    seeded.skillPointsEarned = 10; // enough to learn a root skill after the Rebirth
    await page.addInitScript((raw) => {
      if (!localStorage.getItem('tap-guardians.save')) localStorage.setItem('tap-guardians.save', raw);
    }, encodeSave(seeded));
    await openGame(page);
    await expect(page.locator('[data-tab="paths"]')).toBeVisible();
    await page.locator('[data-tab="paths"]').click();
    await expect(page.getByTestId('screen-paths')).toBeVisible();
    await expect(page.getByTestId('tree-locked')).toBeVisible();
    await expect(page.getByTestId('node-vanguard-0')).toBeHidden();
    await expect(page.getByTestId('rebirth-button')).toBeEnabled();
    await page.getByTestId('rebirth-button').click();
    await expect(page.getByTestId('rebirth-modal')).toBeVisible();
    await expect(page.getByTestId('rebirth-push')).toContainText('Push further for more points');
    await expect(page.getByTestId('rebirth-modal')).toContainText('All equipment, your inventory and fragments');
    await expect(page.getByTestId('rebirth-modal')).toContainText('All cosmetics you have earned');
    await page.getByTestId('confirm-rebirth').click();
    await expect(page.getByTestId('rebirth-modal')).toBeHidden();
    await expect(page.getByTestId('tree-body')).toBeVisible();
    await expect(page.getByTestId('node-vanguard-0')).toBeVisible();
    await page.getByTestId('path-tab-soulbinder').click();
    await expect(page.getByTestId('node-vanguard-0')).toBeHidden();
    await expect(page.getByTestId('node-soulbinder-0')).toBeVisible();
    await expect(page.getByTestId('rebirth-count')).toHaveText('1 Rebirth');
    await expect(page.getByTestId('skill-detail')).toBeHidden();
    await page.getByTestId('node-soulbinder-0').click();
    await expect(page.getByTestId('skill-detail-name')).toHaveText(/\S/);
    await page.getByTestId('skill-learn').click();
    await expect(page.getByTestId('node-soulbinder-0')).toContainText('1/');
    await page.getByTestId('skill-detail-close').click();
    await expect(page.getByTestId('skill-detail')).toBeHidden();
    expect((await snapshot(page)).rebirths).toBe(1);
  });

  test('keys open loot chests from the Gear tab and reveal the gear found', async ({ page }) => {
    const seeded = createInitialState(Date.now());
    seeded.keys = [7, 0, 0, 0, 0];
    await page.addInitScript((raw) => {
      if (!localStorage.getItem('tap-guardians.save')) localStorage.setItem('tap-guardians.save', raw);
    }, encodeSave(seeded));
    await openGame(page);
    await expect(page.getByTestId('keys')).toHaveText('7');
    await page.locator('[data-tab="equipment"]').click();
    await page.getByTestId('equip-tab-chests').click();
    await expect(page.getByTestId('chest-keys-wooden')).toContainText('7/3');
    await expect(page.getByTestId('chest-open-bronze')).toBeDisabled();
    await page.getByTestId('chest-open-all-wooden').click();
    await expect(page.getByTestId('chest-modal')).toBeVisible();
    await expect(page.getByTestId('chest-result')).toHaveCount(2);
    await page.getByTestId('chest-close').click();
    await expect(page.getByTestId('chest-modal')).toBeHidden();
    await expect(page.getByTestId('keys')).toHaveText('1');
    await expect(page.getByTestId('inventory-count')).toContainText('2 of');
  });

  test('salvage, upgrade, loadouts and the codex work from the Equipment screen', async ({ page }) => {
    const seeded = createInitialState(Date.now());
    seeded.keys = [12, 0, 0, 0, 0];
    await page.addInitScript((raw) => {
      if (!localStorage.getItem('tap-guardians.save')) localStorage.setItem('tap-guardians.save', raw);
    }, encodeSave(seeded));
    await openGame(page);
    await page.locator('[data-tab="equipment"]').click();
    await page.getByTestId('equip-tab-chests').click();
    await page.getByTestId('chest-open-everything').click();
    await expect(page.getByTestId('chest-result')).toHaveCount(4);
    await expect(page.getByTestId('chest-result-codex').first()).toBeVisible();
    await page.getByTestId('chest-close').click();
    await page.getByTestId('equip-tab-gear').click();

    // New finds are marked until looked at.
    const tiles = page.locator('[data-item-pick]');
    const first = await tiles.first().getAttribute('data-item-pick');
    await expect(page.getByTestId(`item-new-${first}`)).toBeVisible();

    // Salvage one item for Dust, then spend it upgrading another.
    await tiles.first().click();
    await page.getByTestId(`salvage-${first}`).click();
    await expect(page.getByTestId('gear-dust')).not.toHaveText('0 Dust');
    const second = await tiles.first().getAttribute('data-item-pick');
    await tiles.first().click();
    const upgrade = page.getByTestId(`upgrade-${second}`);
    if (await upgrade.isEnabled()) {
      await upgrade.click();
      await expect(page.getByTestId('equip-detail')).toContainText('+1');
    }
    await page.locator('.item-sheet-x').click();

    // Save a loadout and wear it again.
    await page.getByTestId('equip-best').click();
    await page.getByTestId('loadout-save-0').click();
    await expect(page.getByTestId('loadout-wear-0')).toHaveText('Wearing');

    // The Codex lists what was found and pays its first milestone only once enough is discovered.
    await page.getByTestId('equip-tab-codex').click();
    await expect(page.getByTestId('codex-count')).toContainText('/');
  });

  test('open all ready chests shows one reveal and can equip the upgrades', async ({ page }) => {
    const seeded = createInitialState(Date.now());
    seeded.keys = [6, 5, 0, 0, 0];
    await page.addInitScript((raw) => {
      if (!localStorage.getItem('tap-guardians.save')) localStorage.setItem('tap-guardians.save', raw);
    }, encodeSave(seeded));
    await openGame(page);
    await page.locator('[data-tab="equipment"]').click();
    await page.getByTestId('equip-tab-chests').click();
    await page.getByTestId('chest-open-everything').click();
    await expect(page.getByTestId('chest-result')).toHaveCount(3);
    await expect(page.getByTestId('chest-modal')).toContainText('3 chests opened');
    // Nothing is worn yet, so every new item is an upgrade for its slot.
    await page.getByTestId('chest-equip-best').click();
    await expect(page.getByTestId('chest-modal')).toBeHidden();
    await page.getByTestId('equip-tab-gear').click();
    await expect(page.getByTestId('equip-power')).not.toHaveText('0');
  });

  test('gear tiles open a details card where an item can be equipped', async ({ page }) => {
    const seeded = createInitialState(Date.now());
    seeded.keys = [6, 0, 0, 0, 0];
    await page.addInitScript((raw) => {
      if (!localStorage.getItem('tap-guardians.save')) localStorage.setItem('tap-guardians.save', raw);
    }, encodeSave(seeded));
    await openGame(page);
    await page.locator('[data-tab="equipment"]').click();
    await page.getByTestId('equip-tab-chests').click();
    await page.getByTestId('chest-open-all-wooden').click();
    await page.getByTestId('chest-close').click();
    await page.getByTestId('equip-tab-gear').click();
    await expect(page.getByTestId('equip-detail')).toBeHidden();
    const tile = page.locator('[data-item-pick]').first();
    const uid = await tile.getAttribute('data-item-pick');
    await tile.click();
    await expect(page.getByTestId('equip-detail-item')).toBeVisible();
    await page.getByTestId(`equip-${uid}`).click();
    // Equipping closes the card; the item now shows as worn and its card offers Unequip.
    await expect(page.getByTestId('equip-detail')).toBeHidden();
    await expect(page.getByTestId(`item-${uid}`)).toContainText('Worn');
    await page.getByTestId(`item-${uid}`).click();
    await expect(page.getByTestId('equip-detail-worn')).toBeVisible();
    await page.getByTestId(`unequip-item-${uid}`).click();
    await expect(page.getByTestId('equip-power')).toHaveText('0');
  });

  test('the arcade spends energy and pays out for a mini-game', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await openGame(page);
    await openHub(page, 'arcade');
    await expect(page.getByTestId('screen-arcade')).toBeVisible();
    await expect(page.getByTestId('arcade-panel')).toBeVisible();
    await expect(page.getByTestId('screen-meta-arcade')).toHaveText('Energy 5/5');
    await expect(page.getByTestId('arcade-energy').locator('.energy-pip--full')).toHaveCount(5);
    const goldBefore = (await snapshot(page)).gold;

    await page.evaluate(() => {
      (window as unknown as { __alive: number }).__alive = 1;
    });

    await page.getByTestId('play-strike').click();
    await expect(page.getByTestId('arcade-modal')).toBeVisible();
    await expect(page.getByTestId('arcade-countdown')).toBeHidden({ timeout: 20_000 });
    await page.getByTestId('strike-btn').dispatchEvent('pointerdown');
    await page.getByTestId('arcade-finish').click();
    await expect(page.getByTestId('arcade-result')).toBeVisible();
    await page.getByTestId('arcade-close').click();
    await expect(page.getByTestId('arcade-modal')).toBeHidden();

    await expect(page.getByTestId('arcade-energy').locator('.energy-pip--full')).toHaveCount(4);
    expect(Number((await snapshot(page)).gold)).toBeGreaterThanOrEqual(Number(goldBefore));

    await page.getByTestId('play-orbs').click();
    await expect(page.getByTestId('orb-field')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('arcade-pause')).toBeVisible();
    await page.getByTestId('arcade-resume').click();
    await expect(page.getByTestId('arcade-pause')).toBeHidden();
    await page.keyboard.press('Escape');
    await page.getByTestId('arcade-leave').click();
    await expect(page.getByTestId('arcade-result')).toBeVisible();
    await page.getByTestId('arcade-close').click();
    await expect(page.getByTestId('arcade-modal')).toBeHidden();
    await expect(page.getByTestId('arcade-energy').locator('.energy-pip--full')).toHaveCount(3);

    await page.getByTestId('play-dash').click();
    await expect(page.getByTestId('dash-canvas')).toBeVisible();
    await page.getByTestId('arcade-back').click();
    await page.getByTestId('arcade-leave').click();
    await expect(page.getByTestId('arcade-result')).toBeVisible();
    await page.getByTestId('arcade-close').click();
    await expect(page.getByTestId('arcade-modal')).toBeHidden();

    await page.getByTestId('play-runes').click();
    await expect(page.getByTestId('rune-0')).toBeVisible();
    await page.getByTestId('arcade-back').click();
    await page.getByTestId('arcade-leave').click();
    await expect(page.getByTestId('arcade-result')).toBeVisible();
    await page.getByTestId('arcade-close').click();
    await expect(page.getByTestId('arcade-modal')).toBeHidden();

    await page.getByTestId('screen-close-arcade').click();
    await expect(page.getByTestId('screen-arcade')).toBeHidden();

    expect(await page.evaluate(() => (window as unknown as { __alive?: number }).__alive)).toBe(1);
    expect(errors).toEqual([]);
  });

  test('settings can erase the whole account after a confirmation', async ({ page }) => {
    const seeded = createInitialState(Date.now());
    seeded.guardianLevel = 40;
    seeded.stage = 12;
    seeded.highestStage = 12;
    await page.addInitScript((raw) => {
      if (!localStorage.getItem('tap-guardians.save')) localStorage.setItem('tap-guardians.save', raw);
    }, encodeSave(seeded));
    await openGame(page);
    expect((await snapshot(page)).stage).toBe(12);

    await page.getByTestId('open-settings').click();
    await page.getByTestId('settings-tab-more').click();
    await page.getByTestId('reset-progress').click();
    await expect(page.getByTestId('reset-modal')).toBeVisible();
    await page.getByTestId('cancel-reset').click();
    await expect(page.getByTestId('reset-modal')).toBeHidden();
    expect((await snapshot(page)).stage).toBe(12);

    await page.getByTestId('reset-progress').click();
    await page.getByTestId('confirm-reset').click();
    await expect(page.getByTestId('reset-modal')).toBeHidden();
    await expect(page.getByTestId('hero-modal')).toHaveCount(0);
    await expect(page.getByTestId('hero-label')).toHaveText('Ironheart Vanguard');
    const after = await snapshot(page);
    expect(after.stage).toBe(1);
    expect(after.guardianLevel).toBe(1);
    expect(after.gold).toBe('0');

    await page.reload();
    await page.waitForFunction(() => window.__tapGuardians?.ready() === true);
    expect((await snapshot(page)).stage).toBe(1);
  });

  test('the journal lists quests, achievements and the collection with claims locked', async ({ page }) => {
    await openGame(page);
    await openHub(page, 'journal');
    await expect(page.getByTestId('screen-journal')).toBeVisible();
    await expect(page.getByTestId('screen-meta-journal')).toHaveText('Nothing to claim');
    await expect(page.getByTestId('journal-panel')).toBeVisible();
    await expect(page.getByTestId('daily-quests').locator('.task-card')).toHaveCount(3);
    await expect(page.getByTestId('weekly-quests').locator('.task-card')).toHaveCount(3);
    // Nothing is finished yet, so no Claim buttons show.
    await expect(page.getByTestId('daily-quests').locator('button').first()).toBeHidden();
    await page.getByTestId('journal-tab-achievements').click();
    // One card per achievement family (Monster Hunter I to III and so on).
    const families = new Set(ACHIEVEMENTS.map((a) => a.id.replace(/-\d+$/, ''))).size;
    await expect(page.getByTestId('achievement-list').locator('.task-card')).toHaveCount(families);
    await expect(page.getByTestId('daily-quests')).toBeHidden();
    await page.getByTestId('journal-tab-collection').click();
    await expect(page.getByTestId('collection-companions')).toContainText('/ 15');
    await expect(page.getByTestId('collection-specials')).toContainText('0 / 7');
    await expect(page.getByTestId('special-list').locator('.special-row').first()).toContainText('Unknown special');
    await page.getByTestId('journal-tab-titles').click();
    await expect(page.getByTestId('titles-count')).toContainText('Earned: 0 /');
    await page.getByTestId('screen-close-journal').click();
    await expect(page.getByTestId('screen-journal')).toBeHidden();
  });

  test('the tower stays locked until stage 10 and the shop starts with the Steel Arc equipped', async ({ page }) => {
    await openGame(page);
    await page.locator('[data-tab="tower"]').click();
    await expect(page.getByTestId('tower-panel')).toBeVisible();
    await expect(page.getByTestId('tower-status')).toContainText('Reach stage 10');
    await expect(page.getByTestId('tower-start')).toBeDisabled();
    await expect(page.getByTestId('tower-mode-hard')).toHaveClass(/tower-mode--locked/);
    await expect(page.getByTestId('tower-leave')).toBeHidden();
    await expect(page.getByTestId('tower-pill')).toBeHidden();
    await page.getByTestId('screen-close-tower').click();

    await openHub(page, 'shop');
    await expect(page.getByTestId('screen-shop')).toBeVisible();
    await expect(page.getByTestId('screen-meta-shop')).toHaveText('0 crystals');
    await expect(page.getByTestId('shop-panel')).toBeVisible();
    await expect(page.getByTestId('crystal-balance')).toHaveText('0');
    await expect(page.getByTestId('crystal-exchange')).toBeVisible();
    await page.getByTestId('shop-tab-looks').click();
    await expect(page.getByTestId('crystal-exchange')).toBeHidden();
    await expect(page.getByTestId('equip-trail-steel-arc')).toBeDisabled();
    await expect(page.getByTestId('equip-trail-steel-arc')).toHaveText('Equipped');
    await expect(page.getByTestId('buy-trail-ember-arc')).toBeDisabled();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('screen-shop')).toBeHidden();

  });
});
