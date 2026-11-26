import { expect, test } from '@playwright/test';
import { encodeSave } from '../../src/persistence/saveFormat';
import { createInitialState } from '../../src/simulation/state';
import { GameSimulation } from '../../src/simulation/GameSimulation';
import { openGame, snapshot, tapAt, monsterPoint } from './helpers';

async function tapSome(page: import('@playwright/test').Page, n: number) {
  for (let i = 0; i < n; i++) {
    const p = await monsterPoint(page);
    await tapAt(page, p.x, p.y);
    await page.waitForTimeout(60);
  }
}

test.describe('trials', () => {
  test('starting and leaving a trial keeps the battlefield tappable', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    const seeded = createInitialState(Date.now());
    seeded.stage = 14;
    seeded.highestStage = 14;
    seeded.guardianLevel = 30;
    await page.addInitScript((raw) => {
      if (!localStorage.getItem('tap-guardians.save')) localStorage.setItem('tap-guardians.save', raw);
    }, encodeSave(seeded));
    await openGame(page);
    const before = await snapshot(page);
    await tapSome(page, 3);
    expect((await snapshot(page)).taps).toBeGreaterThan(before.taps);

    await page.locator('[data-tab="trials"]').click();
    await page.getByTestId('start-trial-realm').click();
    await expect(page.getByTestId('trial-pill')).toBeVisible();
    const inTrial = await snapshot(page);
    expect(inTrial.stage).toBe(1);

    await page.locator('[data-tab="guardian"]').click();
    const t0 = (await snapshot(page)).taps;
    await tapSome(page, 4);
    expect((await snapshot(page)).taps).toBeGreaterThan(t0);

    await page.locator('[data-tab="trials"]').click();
    await page.getByTestId('leave-trial-realm').click();
    await expect(page.getByTestId('trial-pill')).toBeHidden();
    expect((await snapshot(page)).stage).toBe(14);
    await page.locator('[data-tab="guardian"]').click();
    const t1 = (await snapshot(page)).taps;
    await tapSome(page, 4);
    expect((await snapshot(page)).taps).toBeGreaterThan(t1);
    expect(errors).toEqual([]);
  });
});

test.describe('trial endings', () => {
  for (const [name, mutate] of [
    ['time runs out', (s: ReturnType<typeof createInitialState>) => { s.trial!.timeLeft = 9; }],
    ['time runs out during a boss', (s: ReturnType<typeof createInitialState>) => { s.trial!.timeLeft = 9; s.killsThisStage = 10; }],
  ] as const) {
    test(`stays tappable when ${name}`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      const sim = new GameSimulation({ state: createInitialState(Date.now()) });
      const st = sim.state;
      st.stage = 14; st.highestStage = 14; st.guardianLevel = 30;
      st.companions = { 'kael-bladeborn': 5, 'lyra-moonweaver': 4, 'thorne-iron-sentinel': 3 };
      sim.start();
      sim.startTrial('realm');
      mutate(st);
      await page.addInitScript((raw) => {
        if (!localStorage.getItem('tap-guardians.save')) localStorage.setItem('tap-guardians.save', raw);
      }, encodeSave(st));
      await openGame(page);
      expect((await snapshot(page)).stage).toBeLessThanOrEqual(1);
      await expect(page.getByTestId('trial-pill')).toBeVisible();
      await expect(page.getByTestId('trial-pill')).toBeHidden({ timeout: 20_000 });
      expect((await snapshot(page)).stage).toBe(14);
      const t0 = (await snapshot(page)).taps;
      for (let i = 0; i < 5; i++) {
        const p = await monsterPoint(page);
        await tapAt(page, p.x, p.y);
        await page.waitForTimeout(80);
      }
      expect((await snapshot(page)).taps).toBeGreaterThan(t0);
      expect(errors).toEqual([]);
    });
  }
});

test.describe('trial realm change', () => {
  test('crossing into a new realm during a trial and then ending it stays tappable', async ({ page }) => {
    test.setTimeout(120_000);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const sim = new GameSimulation({ state: createInitialState(Date.now()) });
    const st = sim.state;
    st.stage = 14; st.highestStage = 14; st.guardianLevel = 30;
    st.companions = { 'kael-bladeborn': 5, 'lyra-moonweaver': 4, 'thorne-iron-sentinel': 3 };
    sim.start();
    sim.startTrial('realm');
    st.trial!.timeLeft = 40;
    st.stage = 10; st.killsThisStage = 10; st.guardianLevel = 400;
    await page.addInitScript((raw) => {
      if (!localStorage.getItem('tap-guardians.save')) localStorage.setItem('tap-guardians.save', raw);
    }, encodeSave(st));
    await openGame(page);
    const start = Date.now();
    while ((await snapshot(page)).stage < 11 && Date.now() - start < 30_000) {
      const s = await page.evaluate(() => ({ s: window.__tapGuardians!.snapshot(), p: window.__tapGuardians!.monsterScreenPoint() }));
      if (s.s.monster && !s.s.bossActive && s.s.bossFailed === false && s.s.killsThisStage >= 10) await page.getByTestId('boss-button').click({ trial: false }).catch(() => {});
      if (s.p) await tapAt(page, s.p.x, s.p.y);
      await page.waitForTimeout(60);
    }
    expect((await snapshot(page)).stage).toBeGreaterThanOrEqual(11);
    await expect(page.getByTestId('trial-pill')).toBeHidden({ timeout: 60_000 });
    await page.waitForTimeout(2500);
    const t0 = (await snapshot(page)).taps;
    for (let i = 0; i < 5; i++) {
      const p = await monsterPoint(page);
      await tapAt(page, p.x, p.y);
      await page.waitForTimeout(80);
    }
    expect((await snapshot(page)).taps).toBeGreaterThan(t0);
    expect(errors).toEqual([]);
  });
});

test.describe('trial with a full account', () => {
  test('full roster, familiar and abilities survive starting and leaving a trial', async ({ page }) => {
    test.setTimeout(120_000);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    const { COMPANIONS } = await import('../../src/content/companions');
    const st = createInitialState(Date.now());
    st.stage = 57; st.highestStage = 57; st.guardianLevel = 80; st.mana = 100;
    st.companions = Object.fromEntries(COMPANIONS.map((c, i) => [c.id, 3 + i]));
    st.familiars = { 'kael-bladeborn': 3 };
    st.equippedFamiliar = 'kael-bladeborn';
    await page.addInitScript((raw) => {
      if (!localStorage.getItem('tap-guardians.save')) localStorage.setItem('tap-guardians.save', raw);
    }, encodeSave(st));
    await openGame(page);
    const abilityBtns = page.locator('[data-testid^="ability-"]');
    const n = await abilityBtns.count();
    for (let i = 0; i < n; i++) await abilityBtns.nth(i).click({ force: true }).catch(() => {});
    await page.waitForTimeout(400);
    await page.locator('[data-tab="trials"]').click();
    await page.getByTestId('start-trial-realm').click();
    await page.waitForTimeout(1500);
    await page.locator('[data-tab="guardian"]').click();
    const t0 = (await snapshot(page)).taps;
    for (let i = 0; i < 5; i++) { const p = await monsterPoint(page); await tapAt(page, p.x, p.y); await page.waitForTimeout(80); }
    expect((await snapshot(page)).taps).toBeGreaterThan(t0);
    await page.locator('[data-tab="trials"]').click();
    await page.getByTestId('leave-trial-realm').click();
    await page.waitForTimeout(2000);
    expect((await snapshot(page)).stage).toBe(57);
    await page.locator('[data-tab="guardian"]').click();
    const t1 = (await snapshot(page)).taps;
    for (let i = 0; i < 5; i++) { const p = await monsterPoint(page); await tapAt(page, p.x, p.y); await page.waitForTimeout(80); }
    expect((await snapshot(page)).taps).toBeGreaterThan(t1);
    expect(errors).toEqual([]);
  });
});
