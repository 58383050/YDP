// B05 M2 e2e：瀑布流本体负向枚举族（seq 2/5/6/14/15/17/18/19/20/21/22/24/25/32/36/38/42/47）
// ＋ B05-R5 视觉基线计算样式断言（方案 §10 表：waterfall.spec.js 含 B05-R5）。
// 枚举口径：页面可见文本＋全部 data-testid＋可交互构件（button/a/input/aria-label/placeholder）
// 三面合一后按词表计命中，0 命中＝缺席可证（判据＝方案 §7 各行验法原文，不归纳）。
// 夹具＝waterfall-env（进程内真实服务＋临时真库＋dist/web），种子经既有域内真实写者。
import { test, expect } from '../fixtures/proof.js';
import { startWaterfallEnv, seedWaterfall } from '../fixtures/waterfall-env.js';

async function ensureTheme(page, wantDark) {
  const btn = page.getByTestId('topbar-theme');
  if ((await btn.getAttribute('aria-pressed')) !== String(wantDark)) await btn.click();
  await expect.poll(() => btn.getAttribute('aria-pressed')).toBe(String(wantDark));
}

let env;
let ids; // { artistId, roundId, workIds }；workIds[i] 对应 sourcePid 100+i，postedAt 递增（旧→新）

test.beforeAll(async () => {
  env = await startWaterfallEnv();
  ids = await seedWaterfall(env); // 12 张；workIds[0]（pid 100）已下载在盘、workIds[1]（pid 101）已删除
});

test.afterAll(async () => {
  await env.close();
});

// 三面枚举扫描：可见文本 + data-testid + 可交互构件标注
async function scanPage(page) {
  return page.evaluate(() => {
    const ids = [...document.querySelectorAll('[data-testid]')].map((el) => el.getAttribute('data-testid'));
    const interactives = [...document.querySelectorAll('button, a, input, select, [role="button"]')].map(
      (el) =>
        `${el.getAttribute('aria-label') ?? ''} ${el.getAttribute('placeholder') ?? ''} ${el.getAttribute('title') ?? ''} ${el.textContent ?? ''}`,
    );
    return `${document.body.innerText}\n${ids.join('|')}\n${interactives.join('|')}`;
  });
}

function countMatches(hay, words) {
  const lower = hay.toLowerCase();
  return words.filter((w) => lower.includes(w.toLowerCase())).length;
}

async function openHome(page) {
  await page.goto(env.baseUrl);
  await expect(page.getByTestId('waterfall-page')).toBeVisible();
  await expect(page.getByTestId('waterfall-masonry')).toBeVisible();
  await expect(page.locator('[data-testid^="waterfall-item-"]').first()).toBeVisible();
}

test('2 无新增搜索模块', async ({ page }) => {
  await openHome(page);
  const hay = await scanPage(page);
  expect(countMatches(hay, ['搜索', 'search', '作品id', '标签搜索'])).toBe(0);
  // B05 M3：顶栏页码框是页码输入（seq 111），搜索判定只看瀑布流内容区。
  const inputs = await page.locator('[data-testid="waterfall-page"] input, [data-testid="waterfall-page"] [role="searchbox"]').count();
  expect(inputs).toBe(0); // 无搜索输入构件（黑名单输入在模态内，未开不存在）
  // 乙段生产链锚点：来源/ID 展示位（seq 668 沿用旧版位）＋hover「打开」＋右键「打开原站页面」
  await expect(page.getByTestId('card-source').first()).toHaveText('Y 100');
  await page.addInitScript(() => {
    window.__opens = [];
    window.open = (...args) => {
      window.__opens.push(args);
      return null;
    };
  });
  await page.reload();
  await expect(page.getByTestId('waterfall-masonry')).toBeVisible();
  const firstCard = page.locator('[data-testid^="waterfall-item-"]').first();
  await firstCard.hover();
  await firstCard.getByTestId('card-open-external').click();
  let opens = await page.evaluate(() => window.__opens);
  expect(opens).toEqual([['https://yande.re/post/show/100', '_blank', 'noopener']]);
  // 右键菜单（冻结原件 L9752—9763 onCtxMenu：页面级单菜单，按坐标开合）：
  // 右键前菜单容器不存在；右键后出现在点击坐标附近；Esc 关闭后容器消失。
  const menus = page.locator('.v-menu__content');
  expect(await menus.count()).toBe(0);
  const box = await firstCard.boundingBox();
  const clickX = Math.round(box.x + 150);
  const clickY = Math.round(box.y + 100);
  await firstCard.click({ button: 'right', position: { x: 150, y: 100 } });
  await expect(menus).toHaveCount(1);
  const ctxMenu = menus.first();
  await expect(ctxMenu).toBeVisible();
  const menuBox = await ctxMenu.boundingBox();
  // 坐标误差阈值 24px（Vuetify absolute 菜单会把内容贴到锚点；offset-y 允许向下让位）
  expect(Math.abs(menuBox.x - clickX)).toBeLessThanOrEqual(24);
  expect(menuBox.y - clickY).toBeGreaterThanOrEqual(-8);
  expect(menuBox.y - clickY).toBeLessThanOrEqual(32);
  const menuItem = ctxMenu.getByTestId('ctx-open-external');
  await expect(menuItem).toBeVisible();
  await expect(menuItem).toContainText('打开原站页面');
  await menuItem.click();
  await expect(menus).toHaveCount(0); // 选中项后关闭（close-on-content-click 默认）
  // Esc 关闭：再开一次后按键，容器消失且不打开任何页面
  await firstCard.click({ button: 'right', position: { x: 150, y: 100 } });
  await expect(menus).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(menus).toHaveCount(0);
  opens = await page.evaluate(() => window.__opens);
  expect(opens).toEqual([
    ['https://yande.re/post/show/100', '_blank', 'noopener'],
    ['https://yande.re/post/show/100', '_blank', 'noopener'],
  ]);
});

test('5 无多图URL导出', async ({ page }) => {
  await openHome(page);
  expect(countMatches(await scanPage(page), ['导出', '多图', '批量下载', '批量导出', '导出链接'])).toBe(0);
});

test('6 无标签文本导出', async ({ page }) => {
  await openHome(page);
  expect(countMatches(await scanPage(page), ['复制标签', '导出标签', '标签导出', '标签文本', '复制译文'])).toBe(0);
  // 既有标签展示与黑名单名单导出不受影响：黑名单模态内「复制名单」仍在（本面唯一复制入口）
  await page.getByTestId('filter-blacklist').click();
  await expect(page.getByTestId('blacklist-modal')).toBeVisible();
  await expect(page.getByTestId('blacklist-copy')).toContainText('复制名单');
});

test('14 无收藏星标', async ({ page }) => {
  await openHome(page);
  expect(countMatches(await scanPage(page), ['收藏', '星标', 'favorite', '收藏夹'])).toBe(0);
});

test('15 无随机入口', async ({ page }) => {
  await openHome(page);
  expect(countMatches(await scanPage(page), ['随机'])).toBe(0);
});

test('17 无构图筛选', async ({ page }) => {
  await openHome(page);
  expect(countMatches(await scanPage(page), ['横图', '竖图', '宽高比', '构图'])).toBe(0);
});

test('18 无时间区间筛选', async ({ page }) => {
  await openHome(page);
  expect(countMatches(await scanPage(page), ['时间区间', '日期', '起止', '区间'])).toBe(0);
  // 发布时间排序不取消（随 seq 667 生产链）：旧→新，页首＝最早 postedAt（workIds[0]）
  const firstWorkId = await page.locator('[data-testid^="waterfall-item-"]').first().getAttribute('data-work-id');
  expect(firstWorkId).toBe(String(ids.workIds[0]));
});

test('19 无格式筛选', async ({ page }) => {
  await openHome(page);
  expect(countMatches(await scanPage(page), ['格式', 'jpg', 'png', 'webm', 'gif'])).toBe(0);
});

test('20 无大小筛选', async ({ page }) => {
  await openHome(page);
  expect(countMatches(await scanPage(page), ['文件大小', '大小', 'MB', 'KB'])).toBe(0);
});

test('21 无分辨率筛选', async ({ page }) => {
  await openHome(page);
  expect(countMatches(await scanPage(page), ['分辨率'])).toBe(0);
});

test('22 无评分筛选', async ({ page }) => {
  await openHome(page);
  expect(countMatches(await scanPage(page), ['评分', 'score'])).toBe(0);
});

test('25 无EXIF模块', async ({ page }) => {
  await openHome(page);
  expect(countMatches(await scanPage(page), ['exif', '元数据'])).toBe(0);
});

test('32 无来源URL复制', async ({ page }) => {
  await openHome(page);
  expect(countMatches(await scanPage(page), ['复制链接', '复制url', '复制地址', '复制来源', '复制页面'])).toBe(0);
  // 外链随 seq 2 保留：hover「打开」与右键项仍在（新标签直达，非复制）
  const firstCard = page.locator('[data-testid^="waterfall-item-"]').first();
  await firstCard.hover();
  await expect(firstCard.getByTestId('card-open-external')).toBeVisible();
});

test('36 无外部程序打开', async ({ page }) => {
  await openHome(page);
  expect(countMatches(await scanPage(page), ['外部程序', '使用外部', '其他程序', '图片查看器'])).toBe(0);
  // 内置预览与定位保留：定位（reveal）动作在卡上
  const firstCard = page.locator('[data-testid^="waterfall-item-"]').first();
  await firstCard.hover();
  await expect(firstCard.getByTestId('card-reveal')).toBeVisible();
});

test('38 无路径复制', async ({ page }) => {
  await openHome(page);
  expect(countMatches(await scanPage(page), ['复制路径', '路径', 'relpath'])).toBe(0);
});

test('42 无低资源模式', async ({ page }) => {
  await openHome(page);
  expect(countMatches(await scanPage(page), ['低资源', '省流', '性能模式', '低功耗'])).toBe(0);
});

test('47 无最近浏览历史', async ({ page }) => {
  await openHome(page);
  expect(countMatches(await scanPage(page), ['浏览历史', '最近浏览', '历史记录', '看过'])).toBe(0);
});

test('24 卡片定位动作直达既有 reveal 端点（随 696 证据，spawn 注入桩）', async ({ page }) => {
  await openHome(page);
  expect(env.spawnCalls).toEqual([]);
  const firstCard = page.locator('[data-testid^="waterfall-item-"]').first();
  await firstCard.hover();
  await firstCard.getByTestId('card-reveal').click();
  // 服务端 spawn 数组参数（无 shell 拼接）：explorer /select,<library_root+rel_path>
  await expect.poll(() => env.spawnCalls.length, { timeout: 5000 }).toBe(1);
  expect(env.spawnCalls).toEqual([
    ['explorer', ['/select,', `${env.libRoot}\\artistA\\100 artistA.png`], { detached: true, stdio: 'ignore' }],
  ]);
});

test('B05-R5 视觉基线：多列原始比例＋8px 间距＋4px 圆角＋gainsboro 卡底＋遮罩按主题分支取原件值（计算样式）', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 }); // 断点表 → 3 列（<1500）
  await openHome(page);
  const grid = page.getByTestId('waterfall-masonry');
  await expect(grid).toHaveCSS('display', 'grid');
  await expect(grid).toHaveCSS('column-gap', '8px'); // 唯一权威 tokens.waterfall.cardGapPx（P12）
  const items = page.locator('[data-testid^="waterfall-item-"]');
  await expect(items).toHaveCount(12);
  // 原始比例：不只是「跨度大小」，而是实测卡高/卡宽＝h/w（M2S6-01）。比例基准＝实际列宽
  // （视口扣页面内边距后 1fr 分配的真实卡宽）；与 h/w 的差只允许 ceil 的 <1px（含逐卡实测）。
  const geom = await page.evaluate(() => {
    return [...document.querySelectorAll('[data-testid^="waterfall-item-"]')].map((el) => {
      const rect = el.querySelector('[data-testid="card-cover"]').getBoundingClientRect();
      const [w, h] = String(el.getAttribute('data-resolution')).split('x').map(Number);
      return { width: rect.width, height: rect.height, error: rect.height - (rect.width * h) / w };
    });
  });
  expect(geom.length).toBe(12);
  for (const g of geom) {
    expect(g.width).toBeGreaterThan(0);
    expect(Math.abs(g.error)).toBeLessThan(1);
  }
  // 跨度随比例变化（竖图高于横图）；不以此代替上面的数值比例断言
  const spans = await items.evaluateAll((els) => els.map((el) => Number(el.style.gridRowEnd.replace('span ', ''))));
  expect(Math.max(...spans)).toBeGreaterThan(Math.min(...spans));
  // 紧凑卡片：4px 圆角（L66 .posts-image-card / .post-image-v）
  const card = items.first().getByTestId('waterfall-card');
  await expect(card).toHaveCSS('border-radius', '4px');
  await expect(card.getByTestId('card-cover')).toHaveCSS('border-radius', '4px');
  await expect(card.getByTestId('card-cover')).toHaveCSS('background-color', 'rgb(220, 220, 220)'); // gainsboro
  // 遮罩构件两支（L66）：.posts-image-type 暗=rgba(0,0,0,.4) / .theme--light=rgba(255,255,255,.4)；
  // .posts-image-wh（状态角标）原件无 light 覆写 → 两主题均暗遮罩。
  const sourceTag = page.getByTestId('card-source').first();
  await expect(sourceTag).toHaveCSS('background-color', 'rgba(255, 255, 255, 0.4)'); // 默认 light 主题
  const badge = page.locator('[data-testid="card-status"][data-status="downloaded"]').first();
  await expect(badge).toHaveCSS('background-color', 'rgba(0, 0, 0, 0.4)');
  await expect(badge).toHaveText('已下载');  const deleted = page.locator('[data-testid="card-status"][data-status="deleted"]').first();
  await expect(deleted).toHaveText('图片已删除');
  // 真实切到暗色主题（顶栏第四项入口，theme.spec.js 先例）：
  // 来源位取暗分支，状态角标不变（原件无 light 覆写）
  await ensureTheme(page, true);
  await expect(sourceTag).toHaveCSS('background-color', 'rgba(0, 0, 0, 0.4)');
  await expect(badge).toHaveCSS('background-color', 'rgba(0, 0, 0, 0.4)');
  await ensureTheme(page, false);
  await expect(sourceTag).toHaveCSS('background-color', 'rgba(255, 255, 255, 0.4)');
  // 悬停显隐（L66 .posts-image-actions）：默认不可见，hover 后可见
  const actions = items.first().getByTestId('card-actions');
  await expect(actions).toHaveCSS('visibility', 'hidden');
  await items.first().hover();
  await expect(actions).toHaveCSS('visibility', 'visible');
  // M4 起预览有真实消费者（seq 690）：卡片与瀑布流各增 open 事件，封面即点击入口。
  // 不新造键盘面：原件封面是 <img role=button tabindex=0>，本工程封面为背景层 div，
  // 只保留与原浏览行为等价的鼠标点击（不预置无键位处理的伪按钮语义）。
  // 监听集合保留实例读取：事件无 DOM 等价物，理由见 1.2-11 报告。
  const surface = await page.evaluate(() => {
    const masonry = document.querySelector('.wf-grid').__vue__;
    const card = document.querySelector('.posts-image-card').__vue__;
    const cover = document.querySelector('[data-testid="card-cover"]');
    return {
      card: Object.keys(card.$listeners),
      masonry: Object.keys(masonry.$listeners),
      role: cover.getAttribute('role'),
      tabindex: cover.getAttribute('tabindex'),
      cursor: getComputedStyle(cover).cursor,
    };
  });
  expect(surface.card.sort()).toEqual(['ctx', 'open', 'reveal']);
  expect(surface.masonry.sort()).toEqual(['ctx', 'open', 'reveal']);
  expect(surface.role).toBeNull();
  expect(surface.tabindex).toBeNull();
  expect(surface.cursor).toBe('auto');
});

// G122（M2 r1 整改 M2F-05）：刷新失败不用局部结果覆盖完整旧快照——旧已提交页面保持可用，
// 错误以非阻塞提示呈现。注入 POST /api/waterfall/refresh 500，经真实刷新路径（切换筛选）触发。
test('122 刷新失败保留旧已提交页面可用并给出错误提示', async ({ page }) => {
  await openHome(page);
  const items = page.locator('[data-testid^="waterfall-item-"]');
  await expect(items).toHaveCount(12);
  await page.route('**/api/waterfall/refresh', (route) => route.fulfill({ status: 500, body: 'refresh-down' }));
  await page.getByTestId('filter-strict').click(); // onStrictChange → refreshView
  // 旧已提交页面不得被顶掉：卡片仍在、仍可交互（hover 动作条），且没有整页错误块
  await expect(items).toHaveCount(12);
  const firstCard = items.first();
  await expect(firstCard.getByTestId('card-cover')).toBeVisible();
  await firstCard.hover();
  await expect(firstCard.getByTestId('card-actions')).toHaveCSS('visibility', 'visible');
  await expect(page.getByTestId('waterfall-error')).toHaveCount(0);
  await expect(page.getByTestId('waterfall-masonry')).toBeVisible();
  // 错误以非阻塞提示条呈现（含失败原因）
  const notice = page.getByTestId('waterfall-refresh-error');
  await expect(notice).toBeVisible();
  await expect(notice).toContainText('HTTP 500');
  // 撤掉注入后真实刷新成功：提示消失、页面仍是完整画面（同一刷新路径的恢复分支）
  await page.unroute('**/api/waterfall/refresh');
  await page.getByTestId('filter-lenient').click();
  await expect(notice).toHaveCount(0);
  await expect(items).toHaveCount(12);
});

// seq 663（M1 欠账，与 700 同面）：F5 后位置只走既有 651 锚点路径——不改 scrollRestoration、
// 不新增 beforeunload/scrollTo 策略；重载后锚点卡仍在视口内（不是被强制回顶）。
test('663 F5 位置恢复沿用锚点路径（history.scrollRestoration 未被改写）', async ({ page }) => {
  await openHome(page);
  expect(await page.evaluate(() => history.scrollRestoration)).toBe('auto');
  await page.mouse.wheel(0, 1200);
  await page.waitForTimeout(200);
  await page.reload();
  await expect(page.getByTestId('waterfall-masonry')).toBeVisible();
  // 651 锚点粒度＝页首作品：重载后该卡必须在视口内（服务端按锚点归页 + 前端 scrollIntoView）
  await page.waitForFunction(
    (workId) => {
      const el = document.querySelector(`[data-work-id="${workId}"]`);
      if (!el) return false;
      const r = el.getBoundingClientRect();
      return r.bottom > 0 && r.top < window.innerHeight;
    },
    String(ids.workIds[0]),
    { timeout: 5000 },
  );
  expect(await page.evaluate(() => history.scrollRestoration)).toBe('auto');
});

// seq 697：单一列数控件；选项集＝冻结原件 :8751 allColList（保存→即时变列→刷新保持→自动回断点表）。
const COLUMN_VALUES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 20];

test('697 列数单一设置：全档可选、>8 档生效并刷新保持、自动回断点表', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 }); // 断点表 → 3 列
  await openHome(page);
  const grid = page.getByTestId('waterfall-masonry');
  const tracks = () => grid.evaluate((el) => el.style.gridTemplateColumns);
  expect(await tracks()).toBe('repeat(3, 1fr)');

  await page.getByTestId('topbar-settings').click();
  await expect(page.getByTestId('settings-dialog')).toBeVisible();
  // 同名单选组逐档等于原件 allColList（含自动与 >8 档），不出现第二组列数/布局设置
  expect(await page.locator('input[name="wf-columns"]').evaluateAll((els) => els.map((el) => Number(el.value)))).toEqual(
    COLUMN_VALUES,
  );
  await page.getByTestId('columns-12').check(); // >8 原有合法档
  await page.getByTestId('columns-save').click();
  await expect(page.getByTestId('columns-message')).toHaveText('列数已保存');
  await page.getByTestId('settings-close').click();
  await expect(grid).toBeVisible();
  expect(await tracks()).toBe('repeat(12, 1fr)'); // 即时变列（无值信号 → 重读同一偏好）

  await page.reload();
  await expect(grid).toBeVisible();
  expect(await tracks()).toBe('repeat(12, 1fr)'); // 刷新保持

  await page.getByTestId('topbar-settings').click();
  await expect(page.getByTestId('columns-12')).toBeChecked(); // 打开回填 >8 当前值
  await page.getByTestId('columns-0').check();
  await page.getByTestId('columns-save').click();
  await expect(page.getByTestId('columns-message')).toHaveText('列数已保存');
  await page.getByTestId('settings-close').click();
  expect(await tracks()).toBe('repeat(3, 1fr)'); // 自动档回断点表
});
