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

  for (const style of ['realm', 'chiptune', 'calm', 'musicbox']) {
    test(`${style} is audible and never clips`, async ({ page }) => {
      await openGame(page);
      await page.getByTestId('open-settings').click();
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
      expect(rmsSum / n).toBeGreaterThan(0.002);
    });
  }
});
