import { defineConfig, devices } from '@playwright/test';

// E2E：仅 Chromium（方案 C10）。测试自起服务进程（npm start），页面只访问 127.0.0.1 同源。
export default defineConfig({
  testDir: './tests/e2e',
  use: {
    baseURL: 'http://127.0.0.1:3199',
  },
  // [选择] 用系统已安装的 Chrome（channel: 'chrome'）承载端到端验收，而非下载 Playwright 内置浏览器。
  //   理由：本环境已装 Chrome 且无 playwright 浏览器缓存；页面只访问 127.0.0.1 同源，通道与判定无关。
  //   替代方案：npx playwright install chromium 下载内置浏览器后去掉本行（验收断言相同）。
  //   该 [选择] 是运行形态，不作验收条件。
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], channel: 'chrome' } }],
  webServer: {
    command: 'node src/server/main.js',
    env: { R275_PORT: '3199' },
    url: 'http://127.0.0.1:3199/api/health',
    reuseExistingServer: false,
  },
});
