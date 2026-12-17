import { defineConfig, devices } from '@playwright/test'

const PORT = 4174
const CI = !!process.env.CI

/**
 * Runs against the production build (`vite preview` serving dist/).
 * Locally it uses the installed Google Chrome; CI installs Playwright's Chromium.
 * No screenshot tests here: the WebGL stage and scroll-scrubbed GSAP scenes don't render
 * deterministically, so pixel baselines would be noise. Behaviour is asserted instead.
 */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  // Every page runs a WebGL scene; more parallel pages than this starve each other of CPU/GPU
  workers: CI ? 2 : 3,
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  reporter: CI ? [['github'], ['html', { open: 'never' }]] : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: CI ? undefined : 'chrome',
    // Default: reduced motion (no loader, no Lenis, no custom cursor). motion.spec.ts opts back in.
    reducedMotion: 'reduce',
    trace: 'retain-on-failure',
    launchOptions: {
      // A synthetic webcam for the AI Coach, without a permission prompt
      args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
    },
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: `npx vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !CI,
  },
})
