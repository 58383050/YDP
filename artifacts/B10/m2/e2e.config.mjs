import { defineConfig } from '@playwright/test';
import config from '../../../playwright.config.js';

const { webServer, ...settings } = config;
export default defineConfig({
  ...settings,
  testDir: '../../../tests/e2e',
  outputDir: './e2e-output',
  workers: 1,
});
