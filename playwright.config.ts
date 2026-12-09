import { defineConfig } from '@playwright/test';

// A separate port and `e2e` build: only that build carries the read-only test hooks.
const PORT = 4319;
const gpuArgs = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // GitHub's runners have 4 cores; the game renders in software there, so leave one for the server.
  workers: process.env.CI ? 3 : undefined,
  // Finish (and report every failure) before the CI job's own time limit cuts the run off.
  globalTimeout: process.env.CI ? 22 * 60_000 : undefined,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    launchOptions: { args: gpuArgs },
    // The first-run tutorial is covered by its own spec; everywhere else it starts as already seen.
    storageState: {
      cookies: [],
      origins: [{ origin: `http://127.0.0.1:${PORT}`, localStorage: [{ name: 'tap-guardians.tutorial-done', value: '1' }] }],
    },
  },
  projects: [
    {
      name: 'mobile-portrait',
      use: {
        browserName: 'chromium',
        viewport: { width: 390, height: 844 },
        // CI draws the game in software: at 3x density a frame took so long that taps crawled to one
        // every two seconds and almost every test timed out. Layout is the same at 1x; locally keep 3x.
        deviceScaleFactor: process.env.CI ? 1 : 3,
        isMobile: true,
        hasTouch: true,
      },
    },
    {
      // TEMP experiment: same phone, but Chromium picks its own (software) graphics path.
      name: 'mobile-default-gl',
      testMatch: /game\.spec\.ts$/,
      use: {
        browserName: 'chromium',
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 1,
        isMobile: true,
        hasTouch: true,
        launchOptions: { args: [] },
      },
    },
    {
      // TEMP experiment: same phone, drawn with Canvas 2D instead of WebGL.
      name: 'mobile-no-webgl',
      testMatch: /game\.spec\.ts$/,
      use: {
        browserName: 'chromium',
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 1,
        isMobile: true,
        hasTouch: true,
        launchOptions: { args: ['--disable-webgl', '--disable-gpu'] },
      },
    },
    {
      // Desktop only checks what differs on a wide screen: the letterboxed shell and layout.
      // Gameplay, music and saving are the same code on both and run once, on the phone.
      name: 'desktop',
      testMatch: /(fullscreen|settingsScroll|hideMenu)\.spec\.ts$/,
      use: {
        browserName: 'chromium',
        viewport: { width: 1440, height: 900 },
        deviceScaleFactor: 1,
      },
    },
  ],
  webServer: {
    command: `npm run build:e2e && npx vite preview --outDir dist-e2e --port ${PORT} --strictPort --host 127.0.0.1`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
