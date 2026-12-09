import { defineConfig } from '@playwright/test';

// A separate port and `e2e` build: only that build carries the read-only test hooks.
const PORT = 4319;
// GitHub's runners have no GPU. Emulated WebGL (SwiftShader) ran the game at about 3 frames a second there,
// too slow to farm a few monsters inside a test, so CI draws with Canvas 2D instead (the game falls back to
// it on its own). Locally the emulated WebGL path is kept, since it is the renderer phones use.
const gpuArgs = process.env.CI
  ? ['--disable-webgl', '--disable-gpu']
  : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];

export default defineConfig({
  testDir: 'tests/e2e',
  // CI's software-drawn browsers take about one tap a second, so farming tests need more room there.
  timeout: process.env.CI ? 120_000 : 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // CI splits the run over three 4-core machines (ci.yml); two browsers each leaves room for the server.
  workers: process.env.CI ? 2 : undefined,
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
