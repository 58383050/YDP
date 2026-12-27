import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './artist-panel',
  testMatch: 'phase5-error-history.spec.js',
  workers: 1,
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], channel: 'chrome' },
    },
  ],
});
