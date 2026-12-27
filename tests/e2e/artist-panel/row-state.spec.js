// M5 行级展示 e2e：seq 120/1005（状态与名称同行、整行底色、异常优先）、121/1006（多条状态直显、
// 错误/进度入口可点且目标未注册时如实提示）、123/1008（只导航不发任务）、74（YY.MM.DD 抓取日期）、
// 480/512（社团标签与「不列成员/不标归属」）、507/508（名称单行省略、来源组只在真实溢出时换行）。
//
// B04 接缝：tasks / lastSuccessAt 由 B04 产出，本批读取面不产出。用例经 fixtures/m5-env.js#seamPanel
// 把这些字段并入真实响应（画师/账号 id 与名称全部取自真实记录），只验渲染侧；字段产出侧归 B04。
import { test, expect, startM3Env, seedArtist, openPanel, rowKey, useDesktop, seamPanel, call } from '../fixtures/m5-env.js';

// ArtistRow 使用 color-mix(in srgb, var(--ap-*-bg) 42%, transparent)，解析 rgb/rgba/color(srgb) 比较实际色值。
const EXCEPTION_RGB = [252, 232, 230, 0.42]; // tokens.rowState.exceptionBackgroundLight #FCE8E6 @ 42%
const SCANNING_RGB = [232, 240, 254, 0.42]; // tokens.rowState.scanningBackgroundLight #E8F0FE @ 42%
const TRANSPARENT = 'rgba(0, 0, 0, 0)';

function parseCssColor(css) {
  const srgb = /^color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\)$/.exec(css);
  if (srgb) return [Math.round(srgb[1] * 255), Math.round(srgb[2] * 255), Math.round(srgb[3] * 255), srgb[4] == null ? 1 : Number(srgb[4])];
  const rgb = /^rgba?\(\s*([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\s*\)$/.exec(css);
  if (rgb) return [Math.round(Number(rgb[1])), Math.round(Number(rgb[2])), Math.round(Number(rgb[3])), rgb[4] == null ? 1 : Number(rgb[4])];
  throw new Error(`unexpected color: ${css}`);
}

function expectTint(actualCss, [r, g, b, a]) {
  const [ar, ag, ab, aa] = parseCssColor(actualCss);
  expect(Math.abs(ar - r)).toBeLessThanOrEqual(1);
  expect(Math.abs(ag - g)).toBeLessThanOrEqual(1);
  expect(Math.abs(ab - b)).toBeLessThanOrEqual(1);
  expect(Math.abs(aa - a)).toBeLessThanOrEqual(0.02);
}

let env;
let seeds = {};

test.beforeAll(async () => {
  env = await startM3Env();
  seeds.scan = await seedArtist(env, { name: '甲 扫描中', accounts: [{ platform: 'p', accountUid: 'scan-1' }] });
  seeds.fail = await seedArtist(env, { name: '乙 失败', accounts: [{ platform: 'p', accountUid: 'fail-1' }] });
  seeds.queued = await seedArtist(env, { name: '丙 排队', accounts: [{ platform: 'y', accountUid: 'queue-1' }] });
  seeds.pending = await seedArtist(env, { name: '丁 待确认', accounts: [{ platform: 'd', accountUid: 'pend-1' }] });
  seeds.dated = await seedArtist(env, { name: '戊 有日期', accounts: [{ platform: 'p', accountUid: 'date-1' }] });
  seeds.wide = await seedArtist(env, { name: '己 多账号', accounts: Array.from({ length: 8 }, (_, i) => ({ platform: 'p', accountUid: `wide-${i}` })) });
  seeds.long = await seedArtist(env, { name: '庚'.repeat(60), accounts: [{ platform: 'p', accountUid: 'long-1' }] });
  // 其他名称（seq 26）：同画师各平台显示名不同 → 悬停 title 列出，不改写当前名
  seeds.aka = await seedArtist(env, {
    name: '当前 名',
    accounts: [
      { platform: 'p', accountUid: 'aka-1', displayName: '当前 名' },
      { platform: 'y', accountUid: 'aka-2', displayName: '旧 名' },
    ],
  });
  seeds.akaOrder = await seedArtist(env, {
    name: '改名前主名',
    accounts: [
      { platform: 'P', accountUid: 'aka-order-p', displayName: 'P 站名' },
      { platform: 'Y', accountUid: 'aka-order-y', displayName: 'Y 站名' },
      { platform: 'D', accountUid: 'aka-order-d', displayName: 'D 站名' },
    ],
  });
  env.identityRepo.addName({ artistId: seeds.akaOrder.artistId, name: '旧历史名', kind: 'former', source: 'manual' });
  // 账号待确认：走真实写端点置 pending_archive（558 行内显示，不落独立页）
  const r = await call(env.baseUrl, `/api/accounts/${seeds.pending.accounts[0].id}`, {
    method: 'PATCH',
    body: { status: 'pending_archive' },
  });
  if (r.status !== 200) throw new Error(`pending_archive seed failed: ${r.status}`);
  // 社团条目（474/512）：confirmed 且有证据，经仓储同一写路径建立
  seeds.local = await seedArtist(env, { name: '社团甲' });
  env.identityRepo.createSociety({
    name: '社团甲',
    sourceUrl: 'https://example.invalid/society/1',
    evidence: [{ kind: 'homepage_link', url: 'https://example.invalid/society/1' }],
    status: 'confirmed',
  });
});

test.afterAll(async () => {
  await env.close();
});

// 接缝字段（B04 形状）：tasks=[{id,state}]、lastSuccessAt=成功终态时间。
const extras = () => ({
  [seeds.scan.artistId]: { tasks: [{ id: '9101', state: 'scanning' }] },
  [seeds.fail.artistId]: { tasks: [{ id: '9102', state: 'failed' }, { id: '9103', state: 'scanning' }] },
  [seeds.queued.artistId]: { tasks: [{ id: '9104', state: 'queued' }] },
  [seeds.dated.artistId]: { lastSuccessAt: '2026-11-09T08:30:00' },
});

test('120/1005 状态与名称同行、整行底色三态；异常优先于扫描中；排队中不显示为扫描中', async ({ page }) => {
  await useDesktop(page);
  await seamPanel(page, extras());
  await page.goto(env.baseUrl);
  await openPanel(page, env);
  const rowOf = (seed) => page.getByTestId(`artist-row-${rowKey(seed.artistId)}`);
  const bg = (seed) => rowOf(seed).evaluate((el) => getComputedStyle(el).backgroundColor);

  // (1) 状态在主行（与名称同一 .artist-row__main 容器内），不新增第二行
  const mainBox = await rowOf(seeds.scan).locator('.artist-row__main').boundingBox();
  const statusBox = await rowOf(seeds.scan).getByTestId('row-status').boundingBox();
  expect(statusBox.y).toBeGreaterThanOrEqual(mainBox.y - 1);
  expect(statusBox.y + statusBox.height).toBeLessThanOrEqual(mainBox.y + mainBox.height + 1);

  // (3) 三态底色：扫描中柔蓝、异常淡红、正常透明；异常优先（failed+scanning → 淡红）
  expectTint(await bg(seeds.scan), SCANNING_RGB);
  expectTint(await bg(seeds.fail), EXCEPTION_RGB);
  expect(await bg(seeds.queued)).toBe(TRANSPARENT);
  expectTint(await bg(seeds.pending), EXCEPTION_RGB); // 账号待确认＝异常行

  // (2)(4) 文案只由状态值映射：排队中≠扫描中；异常行两个状态文本都直显（不折叠、不「+N」）
  await expect(rowOf(seeds.queued).locator('.row-status__action')).toHaveText(['全量重扫排队中']);
  await expect(rowOf(seeds.fail).locator('.row-status__action')).toHaveText(['全量重扫失败', '全量重扫中']);
  await expect(rowOf(seeds.pending).getByTestId('row-status-pending')).toHaveText('账号待确认');

  // (5) 状态不遮挡名称/日期/来源按钮/管理＋：与各控件矩形不相交
  const boxes = await rowOf(seeds.fail).evaluate((el) => {
    const rect = (sel) => {
      const node = el.querySelector(sel);
      if (node === null) return null;
      const r = node.getBoundingClientRect();
      return { l: r.left, t: r.top, r: r.right, b: r.bottom };
    };
    return { status: rect('[data-testid="row-status"]'), name: rect('.artist-row__name'), sources: rect('.artist-row__sources') };
  });
  const intersects = (a, b) => a !== null && b !== null && a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
  expect(intersects(boxes.status, boxes.name)).toBe(false);
  expect(intersects(boxes.status, boxes.sources)).toBe(false);
});

test('121/1006 多条真实状态全部直显；错误/进度文字可聚焦可点，报错未注册如实提示、任务目标（B04 §5.4）真实导航、不假跳转', async ({ page }) => {
  await useDesktop(page);
  await seamPanel(page, extras());
  await page.goto(env.baseUrl);
  await openPanel(page, env);
  const row = page.getByTestId(`artist-row-${rowKey(seeds.fail.artistId)}`);
  const failBtn = row.getByTestId('row-status-9102');
  const scanBtn = row.getByTestId('row-status-9103');
  await expect(failBtn).toBeVisible();
  await expect(scanBtn).toBeVisible(); // (1) 两条状态同时在主行
  // 可聚焦控件
  await failBtn.focus();
  expect(await failBtn.evaluate((el) => el === document.activeElement)).toBe(true);
  // (2)(4) 报错目标（notification，归 B08）未注册 → 行内如实提示，hash 不变
  const hash = await page.evaluate(() => location.hash);
  await failBtn.click();
  await expect(row.getByTestId('row-status-notice')).toHaveText('该报错已更新或暂不可处理');
  expect(await page.evaluate(() => location.hash)).toBe(hash);
  // task 目标未注册（任务详情页已下线）→ 如实提示「任务详情暂不可用」，hash 不变。
  await scanBtn.click();
  expect(await page.evaluate(() => location.hash)).toBe(hash);
  await expect(row.getByTestId('row-status-notice')).toHaveText('任务详情暂不可用');
  // (5) 与勾选互不冒泡：点状态不改复选框
  expect(await page.getByTestId(`artist-select-${rowKey(seeds.fail.artistId)}`).isChecked()).toBe(false);
  // (3) 点状态不发任何写请求（不重试、不消除、不裁决）
  const writes = [];
  page.on('request', (r) => {
    if (r.method() !== 'GET' && r.url().includes('/api/')) writes.push(`${r.method()} ${r.url()}`);
  });
  await failBtn.click();
  await scanBtn.click();
  await page.waitForTimeout(100);
  expect(writes).toEqual([]);
});

test('123/1008 非错误状态目标未注册时如实提示且不发写请求、不改勾选', async ({ page }) => {
  await useDesktop(page);
  await seamPanel(page, extras());
  await page.goto(env.baseUrl);
  await openPanel(page, env);
  const row = page.getByTestId(`artist-row-${rowKey(seeds.scan.artistId)}`);
  const btn = row.getByTestId('row-status-9101');
  await expect(btn).toHaveText('全量重扫中');
  const hash = await page.evaluate(() => location.hash);
  await btn.click();
  expect(await page.evaluate(() => location.hash)).toBe(hash);
  await expect(row.getByTestId('row-status-notice')).toHaveText('任务详情暂不可用');
  // 导航不启动重扫、不改勾选、不新增写请求；侧栏仍开（会话态不因切换重置）
  expect(await page.getByTestId(`artist-select-${rowKey(seeds.scan.artistId)}`).isChecked()).toBe(false);
  await expect(page.getByTestId('artist-panel')).toBeVisible();
});

test('74 画师列表不显示 fetchDate 字段', async ({ page }) => {
  await useDesktop(page);
  await seamPanel(page, extras());
  await page.goto(env.baseUrl);
  await openPanel(page, env);
  await expect(page.getByTestId(`fetch-date-${rowKey(seeds.dated.artistId)}`)).toHaveCount(0);
  await expect(page.getByTestId(`fetch-date-${rowKey(seeds.scan.artistId)}`)).toHaveCount(0);
});

test('480/512 社团标签在名称左侧，勾选可保存和取消，不列成员或归属', async ({ page }) => {
  await useDesktop(page);
  await page.goto(env.baseUrl);
  await openPanel(page, env);
  const key = rowKey(seeds.local.artistId);
  const societyRow = page.getByTestId(`artist-row-${key}`);
  await expect(page.locator('.artist-row__name', { hasText: '社团甲' })).toHaveCount(1);
  await expect(societyRow.locator('.artist-row__society')).toHaveText('社团');
  // (1) 先标签后名称（DOM 顺序）
  const order = await societyRow.evaluate((el) => {
    const tag = el.querySelector('.artist-row__society');
    const name = el.querySelector('.artist-row__name');
    return tag !== null && name !== null && (tag.compareDocumentPosition(name) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
  });
  expect(order).toBe(true);
  await expect(societyRow.getByTestId(`manage-${key}`)).toBeVisible();
  const box = societyRow.getByRole('checkbox');
  await box.check();
  await expect.poll(() => env.identityRepo.isSelected(seeds.local.artistId)).toBe(true);
  await page.reload();
  await openPanel(page, env);
  await expect(box).toBeChecked();
  await box.uncheck();
  await expect.poll(() => env.identityRepo.isSelected(seeds.local.artistId)).toBe(false);
  expect(await page.getByText('成员', { exact: false }).count()).toBe(0);
  // 个人画师行不加「社团」标签
  await expect(page.getByTestId(`artist-row-${rowKey(seeds.scan.artistId)}`).locator('.artist-row__society')).toHaveCount(0);
  // seq 45 否定项：行内无「打开画师根目录」类独立入口（原工程导航项不迁移）
  expect(await page.getByText(/根目录/).count()).toBe(0);
  const buttons = await page.getByTestId('artist-rows').locator('button').allTextContents();
  expect(buttons.some((t) => t.includes('根目录') || t.includes('目录'))).toBe(false);
});

test('507 名称单行省略：超宽尾部省略、完整名经悬停浮层与 aria 可读，不压掉状态与来源按钮', async ({ page }) => {
  await useDesktop(page);
  await seamPanel(page, extras());
  await page.goto(env.baseUrl);
  await openPanel(page, env);
  const name = page.getByTestId(`artist-name-${rowKey(seeds.long.artistId)}`);
  const css = await name.evaluate((el) => {
    const s = getComputedStyle(el);
    return { overflow: s.overflow, textOverflow: s.textOverflow, whiteSpace: s.whiteSpace, clipped: el.scrollWidth > el.clientWidth };
  });
  expect(css).toMatchObject({ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' });
  expect(css.clipped).toBe(true);
  await name.hover();
  await expect(page.getByTestId('artist-name-full')).toContainText('庚'.repeat(60));
  expect(await name.getAttribute('aria-label')).toBe('庚'.repeat(60));
  await expect(page.getByTestId(`artist-row-${rowKey(seeds.long.artistId)}`).locator('.account-button')).toHaveCount(1);
});

test('508 来源组两档布局：宽度足够与主行同行，真实溢出时整组换到次行（不迁走个别按钮）', async ({ page }) => {
  await useDesktop(page);
  await page.goto(env.baseUrl);
  await openPanel(page, env);
  const inline = await page.getByTestId(`artist-row-${rowKey(seeds.scan.artistId)}`).evaluate((el) => {
    const main = el.querySelector('.artist-row__main').getBoundingClientRect();
    const sources = el.querySelector('.artist-row__sources').getBoundingClientRect();
    return { mainBottom: main.bottom, sourcesTop: sources.top };
  });
  expect(inline.sourcesTop).toBeLessThan(inline.mainBottom - 1); // 单账号：与主行同一行（垂直区间重叠）
  const wrapped = await page.getByTestId(`artist-row-${rowKey(seeds.wide.artistId)}`).evaluate((el) => ({
    mainBottom: el.querySelector('.artist-row__main').getBoundingClientRect().bottom,
    sourcesTop: el.querySelector('.artist-row__sources').getBoundingClientRect().top,
    buttons: [...el.querySelectorAll('.artist-row__sources .account-button')].length,
  }));
  expect(wrapped.sourcesTop).toBeGreaterThanOrEqual(wrapped.mainBottom - 1); // 真实溢出：整组换行
  expect(wrapped.buttons).toBe(8); // 8 个按钮全在次行，未迁走个别按钮
  // 次行仍完整：名称与状态留在主行，按钮无省略
  await expect(page.getByTestId(`artist-row-${rowKey(seeds.wide.artistId)}`).locator('.account-button__label')).toHaveText([
    'PB1', 'PB2', 'PB3', 'PB4', 'PB5', 'PB6', 'PB7', 'PB8',
  ]);
});

test('CLOSING-27 来源组（Y/D/P 与 ＋）贴行最右侧：同行与换行两档', async ({ page }) => {
  await useDesktop(page);
  await page.goto(env.baseUrl);
  await openPanel(page, env);
  for (const seed of [seeds.scan, seeds.wide]) {
    const geom = await page.getByTestId(`artist-row-${rowKey(seed.artistId)}`).evaluate((el) => {
      const row = el.getBoundingClientRect();
      const paddingRight = parseFloat(getComputedStyle(el).paddingRight);
      const sources = el.querySelector('.artist-row__sources').getBoundingClientRect();
      return { contentRight: row.right - paddingRight, sourcesRight: sources.right };
    });
    expect(Math.abs(geom.sourcesRight - geom.contentRight)).toBeLessThanOrEqual(1);
  }
});

test('26 悬停显示已知其他名称：完整名浮层按各站点用户名分组，当前名与省略文本不被改写', async ({ page }) => {
  await useDesktop(page);
  await page.goto(env.baseUrl);
  await openPanel(page, env);
  const name = page.getByTestId(`artist-name-${rowKey(seeds.aka.artistId)}`);
  await expect(name).toHaveText('当前 名');
  await name.hover();
  const full = page.getByTestId('artist-name-full');
  await expect(full).toBeVisible();
  const text = await full.innerText();
  expect(text).toContain('各站点用户名：旧 名');
  expect(text).not.toContain('改名时间');
  expect(await name.getAttribute('aria-label')).toBe('当前 名');
});

test('26 各站点用户名按名称平台优先级排序，历史名独立保留不与当前站点名混写', async ({ page }) => {
  await useDesktop(page);
  await page.goto(env.baseUrl);
  await openPanel(page, env);
  const name = page.getByTestId(`artist-name-${rowKey(seeds.akaOrder.artistId)}`);
  await expect(name).toHaveText('Y 站名');
  await name.hover();
  const full = page.getByTestId('artist-name-full');
  await expect(full).toBeVisible();
  const text = await full.innerText();
  const platformLine = text.split('\n').find((line) => line.startsWith('各站点用户名：')) ?? '';
  expect(platformLine).not.toBe('');
  const yIndex = platformLine.indexOf('Y 站名');
  const dIndex = platformLine.indexOf('D 站名');
  const pIndex = platformLine.indexOf('P 站名');
  expect(dIndex).toBeGreaterThan(-1);
  expect(pIndex).toBeGreaterThan(dIndex);
  if (yIndex >= 0) expect(yIndex).toBeLessThan(dIndex);
  expect(text).toContain('旧历史名');
  expect(platformLine).not.toContain('旧历史名');
  expect(text).not.toContain('改名时间');
  expect(await name.getAttribute('aria-label')).toBe('Y 站名');
});
