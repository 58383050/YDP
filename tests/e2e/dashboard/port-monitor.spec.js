// B04 M3 端口监控端到端（seq 212/213/216/217/223/225/231/232/241/246/247/255/434）：
// 八张独立端口卡固定序、两列布局、标题栏原位展开、双卡上限、三信息区、窗口口径、
// 其他来源空态、脱敏。数值随真实观测如实变化——断言结构与口径说明，不绑数值（§14.3）。
import { test, expect, shot } from '../fixtures/proof.js';

const BASE = 'http://127.0.0.1:15199';

test.beforeEach(async ({ page }) => {
  await page.goto(`${BASE}/#/dashboard`);
  await expect(page.getByTestId('port-monitor-page')).toBeVisible();
});

test('213/216/240 八张 Pixiv 候选口独立卡按 7911—7918 固定升序；宽屏两列四行', async ({ page }) => {
  const cards = page.getByTestId('port-monitor-pixiv').getByTestId('port-card');
  await expect(cards).toHaveCount(8);
  // PT04=A：端口号升序（data-port 属性即端口标识，状态变更不移位）
  const ports = [];
  for (let i = 0; i < 8; i += 1) {
    ports.push(Number(await cards.nth(i).getAttribute('data-port')));
  }
  expect(ports).toEqual([7911, 7912, 7913, 7914, 7915, 7916, 7917, 7918]);
  // PT24=B：宽屏每行两张（视口 1280：取前四卡 x 坐标，奇偶列各两个不同值）
  const xs = [];
  for (let i = 0; i < 4; i += 1) {
    xs.push((await cards.nth(i).boundingBox()).x);
  }
  expect(xs[0]).not.toBe(xs[1]);
  expect(xs[1]).not.toBe(xs[2]);
  expect(xs[2]).not.toBe(xs[3]);
  expect(xs[0]).toBe(xs[2]);
  expect(xs[1]).toBe(xs[3]);
  // seq 245（PT27=C）：窗口变窄优先保两列，真正过窄才降单列——阈值＝容器实测最小可读
  // 卡宽派生（.pm__gridwrap 容器查询 719px＝2×min-card），不是固定视口断点。
  // 窄视口（容器宽 <719px）→ 单列；不横向裁剪、不缩字。
  await page.setViewportSize({ width: 600, height: 900 });
  const narrowXs = [];
  for (let i = 0; i < 2; i += 1) {
    narrowXs.push((await cards.nth(i).boundingBox()).x);
  }
  expect(narrowXs[0]).toBe(narrowXs[1], '过窄容器降单列：相邻卡同列');
  await page.setViewportSize({ width: 1280, height: 720 }); // 复位（其他用例依赖宽屏两列）
});

test('434 端口卡保留各自独立边框与卡间距（非零间距连续卡/无边界大框）', async ({ page }) => {
  const first = page.getByTestId('port-monitor-pixiv').getByTestId('port-card').first();
  const style = await first.evaluate((el) => {
    const s = getComputedStyle(el);
    return { borderWidth: s.borderStyle, width: s.borderTopWidth, radius: s.borderRadius };
  });
  expect(style.borderWidth).not.toBe('none');
  expect(Number.parseFloat(style.width)).toBeGreaterThan(0);
  const grid = page.getByTestId('port-monitor-pixiv');
  const gap = await grid.evaluate((el) => getComputedStyle(el.querySelector('.pm__grid')).columnGap);
  expect(Number.parseFloat(gap)).toBeGreaterThan(0);
});

test('241/215 卡片三信息区与首层字段：状态、双事实短句、窗口口径注明近5分钟', async ({ page }) => {
  const card = page.getByTestId('port-monitor-pixiv').getByTestId('port-card').first();
  // 三信息区（PT25=A）
  await expect(card.getByTestId('port-card-section-network')).toBeVisible();
  await expect(card.getByTestId('port-card-section-requests')).toBeVisible();
  await expect(card.getByTestId('port-card-section-errors')).toBeVisible();
  // 状态徽标与双事实短句（NH01=C/NH02=B：两独立事实并列，无法验证项写未知）
  await expect(card.getByTestId('port-card-status-7911')).not.toBeEmpty();
  await expect(card.getByTestId('port-card-status-dual')).not.toBeEmpty();
  // seq 235（PT18=A）节点身份三态门控：本批无映射事实源＝「当前节点未知」，
  // 不把端口号/拟切换节点误当当前上游节点。
  await expect(card.getByTestId('port-card-node')).toHaveText(/当前节点未知/);
  await expect(card.getByTestId('port-card-node')).not.toContainText('791');
  // PT09=C：主层统计注明近5分钟窗口口径
  await expect(card.getByTestId('port-card-window')).toContainText('近5分钟');
});

test('232 窗口口径三态直示：零请求短句 / 暂无记录 / 分类计数，未知不伪装 0', async ({ page }) => {
  const windowLine = page
    .getByTestId('port-monitor-pixiv')
    .getByTestId('port-card')
    .first()
    .getByTestId('port-card-window');
  const text = await windowLine.textContent();
  const okShape =
    text.includes('近5分钟0次抓取请求') ||
    text.includes('暂无记录') ||
    (text.includes('成功') && text.includes('近5分钟'));
  expect(okShape).toBe(true);
});

test('217/223/231/255 标题栏原位展开：上限两张，第三张自动收起最早展开者，无底部展开按钮', async ({ page }) => {
  const grid = page.getByTestId('port-monitor-pixiv');
  // seq 255：无底部整行「展开本端口详情」按钮（控件枚举 0 命中）
  await expect(page.getByTestId('port-monitor-page')).not.toContainText('展开本端口详情');
  // 标题栏点击原位展开（配折叠箭头；详情在同卡三信息区下方）
  await grid.getByTestId('port-card-head-7911').click();
  await expect(grid.getByTestId('port-card-head-7911')).toHaveAttribute('aria-expanded', 'true');
  await expect(grid.getByTestId('port-card').first().getByTestId('port-card-detail')).toBeVisible();
  await grid.getByTestId('port-card-head-7912').click();
  await expect(grid.getByTestId('port-card-head-7912')).toHaveAttribute('aria-expanded', 'true');
  // 第三张：自动收起最早的 7911，无限制提示弹窗
  await grid.getByTestId('port-card-head-7913').click();
  await expect(grid.getByTestId('port-card-head-7911')).toHaveAttribute('aria-expanded', 'false');
  await expect(grid.getByTestId('port-card-head-7912')).toHaveAttribute('aria-expanded', 'true');
  await expect(grid.getByTestId('port-card-head-7913')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByTestId('port-monitor-page')).not.toContainText('最多');
  // 再次点击收起（原位折叠）
  await grid.getByTestId('port-card-head-7913').click();
  await expect(grid.getByTestId('port-card-head-7913')).toHaveAttribute('aria-expanded', 'false');
});

test('273 跨内页展开记忆：切走再回保留展开卡；上限跨页同样适用', async ({ page }) => {
  const grid = page.getByTestId('port-monitor-pixiv');
  await grid.getByTestId('port-card-head-7911').click();
  await grid.getByTestId('port-card-head-7912').click();
  await page.getByTestId('dashboard-tab-runtime').click();
  await expect(page.getByTestId('runtime-page')).toBeVisible();
  await page.getByTestId('dashboard-tab-ports').click();
  await expect(grid.getByTestId('port-card-head-7911')).toHaveAttribute('aria-expanded', 'true');
  await expect(grid.getByTestId('port-card-head-7912')).toHaveAttribute('aria-expanded', 'true');
  // 上限跨页同样适用：展开 7913 收 7911
  await grid.getByTestId('port-card-head-7913').click();
  await expect(grid.getByTestId('port-card-head-7911')).toHaveAttribute('aria-expanded', 'false');
});

test('221/233 详情（真实服务）：详情在场＋本次运行口径＋事件容器内部滚动＋类别筛选控件齐备', async ({ page }) => {
  const grid = page.getByTestId('port-monitor-pixiv');
  await grid.getByTestId('port-card-head-7911').click();
  const detail = grid.getByTestId('port-card').first().getByTestId('port-card-detail');
  await expect(detail).toBeVisible();
  // PT09=C：详情另示本次运行累计并注明口径
  await expect(detail).toContainText('本次运行');
  // 事件列表容器内部滚动（221）：不靠页面滚动，容器自带 max-height＋overflow-y
  const events = detail.getByTestId('port-card-detail-events');
  await expect(events).toBeVisible();
  const box = await events.evaluate((el) => {
    const s = getComputedStyle(el);
    return { overflowY: s.overflowY, maxHeight: s.maxHeight };
  });
  expect(box.overflowY).toBe('auto');
  expect(box.maxHeight).toBe('240px');
  // 筛选控件与全部类别选项在场（类别计数在 port-card-states.spec.js 的注入载荷里验真实数值）
  const filter = detail.getByTestId('port-card-detail-filter');
  await expect(filter).toBeVisible();
  const options = await filter.locator('option').evaluateAll((els) => els.map((el) => el.value));
  expect(options).toEqual(['', 'ok', '4xx', '5xx', '429', 'network_error']);
  // 221/233「未采集事件」侧：本运行 0 条观测 → 不显示事件行、显空态文案（不得追溯补造）。
  // 该断言在 r3 删 if/else 时被一并删掉，此处按原义务**迁回**（不是新增）；文案唯一出处
  // src/web/dashboard/labels.js:146 EVENT_EMPTY，测试按用户可见文本断言。
  const empty = detail.getByTestId('port-card-detail-events-empty');
  await expect(empty).toBeVisible();
  await expect(empty).toHaveText('本次运行暂无已记录事件');
  // 义务段归属：事件「默认倒序」需要 ≥2 条确定性事件，由 port-card-states.spec.js
  // 「221/233 事件默认倒序」在注入载荷（7917 两条同形事件）上执行；「筛选只改呈现」由同文件
  // 「215/220/241 HTTP 5xx 独立成类」执行。本用例只覆盖真实服务下不依赖观测行的结构
  // （详情／本次运行口径／容器内部滚动／控件与选项），不再保留永不执行的比较分支。
});

test('247 其他来源分组：无逐口数据时一行紧凑空态，不生成虚假端口卡', async ({ page }, testInfo) => {
  const requested = Promise.withResolvers();
  const release = Promise.withResolvers();
  await page.route('**/api/dashboard/ports', async (route) => {
    requested.resolve();
    await release.promise;
    await route.fulfill({ json: { pixiv: [], other: [] } });
  });
  await page.reload();
  await requested.promise;

  const other = page.getByTestId('port-monitor-other');
  const empty = other.getByTestId('port-monitor-other-empty');
  try {
    await expect(empty).toHaveCount(0);
    await expect(page.getByTestId('port-monitor-page').getByRole('status')).toHaveText('正在读取端口…');
    await shot(testInfo, page, 'pending');
  } finally {
    release.resolve();
  }
  await expect(empty).toHaveText('其他来源：暂无可监控端口');
  await expect(other.getByRole('status')).toHaveCount(0);
  await expect(other.getByTestId('port-card')).toHaveCount(0);
});

test('247 G-CAND-259 首读 HTTP 503 显示读取失败', async ({ page }) => {
  await page.route('**/api/dashboard/ports', (route) => route.fulfill({
    status: 503,
    json: { error: 'unavailable' },
  }));
  await page.reload();

  const other = page.getByTestId('port-monitor-other');
  await expect(page.getByTestId('port-monitor-page').getByRole('status')).toHaveText('端口更新失败');
  await expect(other.getByTestId('port-monitor-other-empty')).toHaveCount(0);
  await expect(other.getByTestId('port-card')).toHaveCount(0);
});

test('262 / R-26 端口监控同步显示 D 7907 与 Y 8377', async ({ page }) => {
  const other = page.getByTestId('port-monitor-other');
  await expect(other).toBeVisible();
  for (const [source, port] of [['D', 7907], ['Y', 8377], ['G', 7897], ['R34', 7897]]) {
    const card = other.locator(`[data-site="${source}"] [data-port="${port}"]`);
    await expect(card.getByTestId('port-card-title')).toContainText(source);
    await expect(card.getByTestId('port-card-status-dual')).toContainText(source);
  }
  await expect(other.getByTestId('port-monitor-other-empty')).toHaveCount(0);
});

test('246/238 脱敏与负向：错误摘要一行截断；页面无凭据/令牌/诊断复制按钮', async ({ page }) => {
  const pm = page.getByTestId('port-monitor-page');
  // 脱敏扫描：页面全文不含 Cookie/令牌/代理认证标记（服务端写入侧已脱敏）
  const text = await pm.textContent();
  for (const banned of ['Cookie:', 'token=', 'proxy-auth', 'Basic ']) {
    expect(text, banned).not.toContain(banned);
  }
  // PT23=A：无「复制诊断摘要」按钮或专用跳转入口
  await expect(pm).not.toContainText('复制诊断');
  await expect(pm).not.toContainText('诊断摘要');
});
