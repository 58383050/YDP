// prove-it 控制台守卫 + P2 截图设施：单一实现（预置单 §1 P1/P2）。
// 职责只有两条：
// 1. 守卫：测试前收集 page 的 console error 与 pageerror；测试结束后断言数组为空，
//    失败信息逐条列出原文与所在 URL。三份 spec（visual/interaction/smoke）统一从本文件导入
//    test/expect（SR-TIDY-P14-B02：单一实现、三处调用）；禁止在各 spec 里另写一份监听。
// 2. 截图（预置单 §1 P2）：每例结束后按 testInfo.title slug 落
//    R275_E2E_SCREENSHOTS/<spec 名>/；交互步骤经导出的 shot(testInfo, page, tag, { fullPage = true } = {})
//    落同一目录（slug、序号、目录推导只此一处实现）。只观测，不改断言/等待/交互顺序。
//    落图与守卫同为 auto fixture：ESM 模块在 worker 内只求值一次，顶层 test.afterEach
//    只对触发求值的 spec 生效（一审 PVR-E01），故随 base.extend 全局生效，不在各 spec 另写。
import { test as base, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

export { expect };

// 序号按 spec 文件各自累计；交互步骤截图与 afterEach 截图共用（步骤在前、afterEach 在后）。
const SN = new Map();

const specName = (testInfo) => path.basename(testInfo.file).replace(/\.spec\.js$/, '');
const screenshotRoot = process.env.R275_E2E_SCREENSHOTS;
if (!screenshotRoot) {
  throw new Error('R275_E2E_SCREENSHOTS 未设置；请经 npm run test:e2e 或 tools/validate.mjs e2e 运行，禁止写共享历史截图目录');
}

export function shot(testInfo, page, tag, { fullPage = true } = {}) {
  const sn = (SN.get(testInfo.file) ?? 0) + 1;
  SN.set(testInfo.file, sn);
  const dir = path.join(screenshotRoot, specName(testInfo));
  mkdirSync(dir, { recursive: true });
  return page.screenshot({
    path: path.join(dir, `${String(sn).padStart(2, '0')}-${testInfo.title.replace(/[\\/:*?"<>|\s]+/g, '-')}${tag ? `-${tag}` : ''}.png`),
    fullPage,
    animations: 'disabled',
  });
}

export const test = base.extend({
  consoleGuard: [
    async ({ page }, use) => {
      const errors = [];
      page.on('console', (m) => {
        // 浏览器网络资源类自动报错（如 /favicon.ico 404）不计：该类失败反馈由各用例功能断言如实覆盖；
        // pageerror 全收；console error 为排除 `Failed to load resource` 前缀后的范围全收（P4 反向验证口径不变）。
        if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) errors.push(m.text());
      });
      page.on('pageerror', (e) => errors.push(e.message));
      await use();
      if (errors.length > 0) {
        const detail = errors.map((t) => `  - ${t}`).join('\n');
        throw new Error(`控制台/页面错误 ${errors.length} 条（URL: ${page.url()}）：\n${detail}`);
      }
    },
    { auto: true },
  ],
  shotAfterEach: [
    async ({ page }, use, testInfo) => {
      await use();
      await shot(testInfo, page);
    },
    { auto: true },
  ],
});
