import { defineConfig, devices } from '@playwright/test';

// E2E：仅 Chromium（方案 C10）。测试自起服务进程（npm start），页面只访问 127.0.0.1 同源。
export default defineConfig({
  testDir: './tests/e2e',
  use: {
    baseURL: 'http://127.0.0.1:3199',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'node src/server/main.js',
    env: { R275_PORT: '3199' },
    url: 'http://127.0.0.1:3199/api/health',
    reuseExistingServer: false,
  },
});
