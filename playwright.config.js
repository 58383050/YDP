import { defineConfig, devices } from '@playwright/test';

// E2E：仅 Chromium（方案 C10）。测试自起服务进程（npm start），页面只访问 127.0.0.1 同源。
// 端口取 15199：本机动态端口段实测 1024–15000（netsh int ipv4 show dynamicport tcp），
// 固定端口落在段内会被出网连接当作临时源端口抢占（EACCES，与 tests/integration/_listen.js 同类问题）。
export default defineConfig({
  testDir: './tests/e2e',
  use: {
    baseURL: 'http://127.0.0.1:15199',
  },
  // [选择] 用系统已安装的 Chrome（channel: 'chrome'）承载端到端验收，而非下载 Playwright 内置浏览器。
  //   理由：本环境已装 Chrome 且无 playwright 浏览器缓存；页面只访问 127.0.0.1 同源，通道与判定无关。
  //   替代方案：npx playwright install chromium 下载内置浏览器后去掉本行（验收断言相同）。
  //   该 [选择] 是运行形态，不作验收条件。
  // [选择] workers: 4 —— 显式固定 e2e 并发为 4，不用 Playwright 默认（核数/2＝7）。
  //   事实 1：本机 227 例 e2e 每例都起真实 Chrome 页 + 打真服务端；7 并发时页面主线程被争抢，
  //     DOM 回调延迟实测 166—213ms（artifacts/B05/legacy-remediation-build-remediation-r1.md §2.2 第 2、3 轮）。
  //   事实 2：该延迟会打穿 results-kpi.spec.js「第二次赋值落 150ms 窗口内」的前提，与产品行为无关
  //     （trace 显示产品两次高亮的窗口仍为 ~150ms，产品按规则另起一次高亮，产品没错）。
  //   事实 3：4 并发下 9 轮全量 7 绿（2 红为与本行无关的用例零等待竞态，另账；7 并发 5 轮仅 2 绿）；本行未改任何断言阈值、未用 retries／skip／test.slow()。
  //   替代方案：npx playwright test --workers=4 每次手传（会漏进不带参数的 gate 调用，故取配置固定）。
  //   该 [选择] 是运行形态，不作验收条件（与上方 channel: 'chrome' 同性质）。
  workers: 4,
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], channel: 'chrome' } }],
  webServer: {
    command: 'node src/server/main.js',
    env: { R275_PORT: '15199' },
    url: 'http://127.0.0.1:15199/api/health',
    reuseExistingServer: false,
  },
});
