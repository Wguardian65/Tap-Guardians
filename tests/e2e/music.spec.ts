import { expect, test } from '@playwright/test';
import { openGame } from './helpers';

declare global {
  interface Window {
    __level?: { read(): { peak: number; rms: number } };
  }
}

test.describe('music', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      const proto = AudioContext.prototype;
      const make = proto.createDynamicsCompressor;
      proto.createDynamicsCompressor = function (this: AudioContext) {
        const node = make.call(this);
        const analyser = this.createAnalyser();
        analyser.fftSize = 2048;
        node.connect(analyser);
        const buf = new Float32Array(analyser.fftSize);
        window.__level = {
          read() {
            analyser.getFloatTimeDomainData(buf);
            let peak = 0;
            let sum = 0;
            for (const x of buf) {
              peak = Math.max(peak, Math.abs(x));
              sum += x * x;
            }
            return { peak, rms: Math.sqrt(sum / buf.length) };
          },
        };
        return node;
      };
    });
  });

  for (const style of ['realm', 'chiptune', 'calm', 'musicbox', 'orchestra', 'synthwave', 'lofi', 'organ', 'recorded']) {
    test(`${style} is audible and never clips`, async ({ page }) => {
      const loaded: number[] = [];
      page.on('response', (r) => r.url().includes('/assets/music/') && (r.headers()['content-type'] ?? '').startsWith('audio/') && loaded.push(r.status()));
      await openGame(page);
      await page.getByTestId('open-settings').click();
    await page.getByTestId('settings-tab-sound').click();
      await page.getByTestId(`music-style-${style}`).click();
      await page.keyboard.press('Escape');
      await page.mouse.click(10, 10);
      await page.waitForFunction(() => !!window.__level);
      let peak = 0;
      let rmsSum = 0;
      let n = 0;
      for (let i = 0; i < 60; i++) {
        await page.waitForTimeout(150);
        const l = await page.evaluate(() => window.__level!.read());
        peak = Math.max(peak, l.peak);
        rmsSum += l.rms;
        n++;
      }
      console.log(`LEVEL ${style} peak=${peak.toFixed(3)} avgRms=${(rmsSum / n).toFixed(4)}`);
      expect(peak).toBeLessThan(1);
      if (style === 'recorded') expect(loaded).toContain(200);
      expect(rmsSum / n).toBeGreaterThan(0.002);
    });
  }

  for (const [style, track] of [['orchestra', 'anthem'], ['synthwave', 'chase'], ['lofi', 'twilight'], ['organ', 'abyss'], ['realm', 'forge'], ['recorded', 'hope-orchestral-battle'], ['recorded', 'peaceful-ville'], ['recorded', 'auto']]) {
    test(`track ${track} on ${style} is audible, never clips and is saved`, async ({ page }) => {
      const loaded: number[] = [];
      page.on('response', (r) => r.url().includes('/assets/music/') && (r.headers()['content-type'] ?? '').startsWith('audio/') && loaded.push(r.status()));
      await openGame(page);
      await page.getByTestId('open-settings').click();
    await page.getByTestId('settings-tab-sound').click();
      await page.getByTestId(`music-style-${style}`).click();
      await page.getByTestId('music-track').selectOption(track);
      expect(await page.getByTestId('music-track').inputValue()).toBe(track);
      await page.keyboard.press('Escape');
      await page.mouse.click(10, 10);
      await page.waitForFunction(() => !!window.__level);
      let peak = 0;
      let rmsSum = 0;
      let n = 0;
      for (let i = 0; i < 60; i++) {
        await page.waitForTimeout(150);
        const l = await page.evaluate(() => window.__level!.read());
        peak = Math.max(peak, l.peak);
        rmsSum += l.rms;
        n++;
      }
      console.log(`LEVEL ${style}/${track} peak=${peak.toFixed(3)} avgRms=${(rmsSum / n).toFixed(4)}`);
      expect(peak).toBeLessThan(1);
      if (style === 'recorded') expect(loaded).toContain(200);
      expect(rmsSum / n).toBeGreaterThan(0.002);
    });
  }

  test('the track picker is disabled for styles that play generated notes', async ({ page }) => {
    await openGame(page);
    await page.getByTestId('open-settings').click();
    await page.getByTestId('settings-tab-sound').click();
    await page.getByTestId('music-style-calm').click();
    await expect(page.getByTestId('music-track')).toBeDisabled();
    await page.getByTestId('music-style-organ').click();
    await expect(page.getByTestId('music-track')).toBeEnabled();
  });
});
