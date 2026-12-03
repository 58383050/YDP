// B04 M2 日志查看入口端到端（seq 827/828/1104；方案 §5.4/§8.7）。
// 进程真实服务（playwright webServer＝node src/server/main.js）；页面只访问 127.0.0.1 同源。
// 827：顶栏「日志」按钮 → 居中模态、服务端可搜索；828：模态内手动导出脱敏诊断包；
// 1104/S11 负向：无独立运行错误日志/技术诊断页面（路由枚举 0 命中）。
import { test, expect } from '../fixtures/proof.js';

const BASE = 'http://127.0.0.1:15199';

// 每轮唯一 token：log_entry 是持久表（.data/r275.db 不清），种子必须逐轮可区分，
// 计数断言按 token 检索，不受历史轮种子影响。
const RUN = Date.now().toString(36);

async function seedLog(entries) {
  const res = await fetch(`${BASE}/api/logs/ui`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ entries }),
  });
  expect(res.ok).toBe(true);
  return res.json();
}

test.beforeAll(async () => {
  // 夹具经真实 API 建立（POST /api/logs/ui 唯一 HTTP 写入口）。
  await seedLog([{ message: `e2e-${RUN} 轮次任务完成检查`, level: 'info' }]);
  await seedLog([{ message: `e2e-${RUN} 渲染异常样本`, level: 'error' }]);
  // 敏感凭据样本：写入即在服务端唯一脱敏器内 scrub（826/828 链）。
  await seedLog([{ message: '登录重试 token=secret-value Cookie: SID=xyz', level: 'error' }]);
});

test('827 顶栏「日志」按钮打开居中可搜索模态（非独立页面）', async ({ page }) => {
  await page.goto(`${BASE}/`);
  // B05 M3：日志入口迁入设置面（顶栏七项固定，不设第八项）。
  await page.getByTestId('topbar-settings').click();
  await page.getByTestId('logs-toggle').click();
  const modal = page.getByTestId('logs-modal');
  await expect(modal).toBeVisible();
  // 与 SourceManagerModal 同类构件：遮罩＋居中对话框＋关闭按钮。
  await expect(modal.getByTestId('logs-modal-mask')).toBeVisible();
  await expect(modal.getByTestId('logs-close')).toBeVisible();
  // 种子日志在模态内可见（同一存储 827 查询）。
  await expect(modal.getByTestId('logs-item').first()).toBeVisible();
  // 可搜索：输入过滤由服务端执行（GET /api/logs?q=）。
  await modal.getByTestId('logs-search').fill(`${RUN} 渲染异常样本`);
  await expect(modal.getByTestId('logs-item')).toHaveCount(1);
  await expect(modal.getByTestId('logs-message').first()).toContainText('渲染异常样本');
  await modal.getByTestId('logs-search').fill(`e2e-${RUN}`);
  await expect(modal.getByTestId('logs-item')).toHaveCount(2);
  // Esc 关闭模态。
  await page.keyboard.press('Escape');
  await expect(modal).toHaveCount(0);
});

test('828 模态内手动导出脱敏诊断包可用（导出动作落审计记录）', async ({ page }) => {
  await page.goto(`${BASE}/`);
  // B05 M3：日志入口迁入设置面（顶栏七项固定，不设第八项）。
  await page.getByTestId('topbar-settings').click();
  await page.getByTestId('logs-toggle').click();
  await page.getByTestId('logs-export').click();
  // 导出成功＝审计记录落库（经 827 查询面可回读）。
  const audit = await (await fetch(`${BASE}/api/logs?q=${encodeURIComponent('诊断包导出')}`)).json();
  expect(audit.length).toBeGreaterThan(0);
  expect(audit[0].category).toBe('ui');
  // 导出的包为脱敏内容：写入侧已 scrub 的敏感凭据在包内 0 出现（826 唯一脱敏实现）。
  const pkg = await (await fetch(`${BASE}/api/logs/export`, { method: 'POST' })).json();
  const whole = JSON.stringify(pkg.entries);
  expect(whole).not.toContain('secret-value');
  expect(whole).not.toContain('SID=xyz');
});

test('828/1104 无独立运行错误日志/技术诊断页面：路由与导航枚举 0 命中', async ({ page }) => {
  // 路由枚举：#/logs、#/diagnostics、#/tech-logs 均非精确形态 → 回 home（499 不猜测）。
  for (const hash of ['#/logs', '#/diagnostics', '#/tech-logs']) {
    await page.goto(`${BASE}/${hash}`);
    await expect(page.getByTestId('content-slot')).toBeVisible();
    await expect(page.getByTestId('logs-modal')).toHaveCount(0);
    await expect(page.getByTestId('logs-page')).toHaveCount(0);
  }
  // 导航枚举：顶栏七项固定（日志入口在设置面内），无任何独立日志页导航项。
  await page.goto(`${BASE}/`);
  const header = page.getByTestId('topbar');
  await expect(header.getByRole('button', { name: '设置', exact: true })).toBeVisible();
  await expect(header.getByRole('button', { name: /技术日志|诊断/ })).toHaveCount(0);
  // 设置面内的「日志」只打开模态，不产生页面级跳转（无独立日志页可去）。
  await page.getByTestId('topbar-settings').click();
  await page.getByTestId('logs-toggle').click();
  await expect(page.getByTestId('logs-modal')).toBeVisible();
});
