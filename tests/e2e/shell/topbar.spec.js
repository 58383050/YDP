// B05 M3 顶栏 e2e（seq 106/108/109/110/130/456/457/458/459/460/462/993/995/1014/991）：
// 进程内真实服务（waterfall-env：真实 API＋临时真库＋dist/web），快捷图标顺序/窄屏/渐隐/吸附/
// 滚动显隐/直达/退出确认全部走真实界面。
import { test, expect, shot } from '../fixtures/proof.js';
import { startWaterfallEnv, seedWaterfall } from '../fixtures/waterfall-env.js';

let env;

test.beforeAll(async () => {
  env = await startWaterfallEnv();
  await seedWaterfall(env, { count: 45 }); // 两逻辑页＋足够纵向滚动
});

test.afterAll(async () => {
  await env.close();
});

const actionButtons = (page) => page.getByTestId('topbar-actions').locator('button');

test('108/110/458/993/995 单条顶栏：左信息区＋右侧八项全序固定', async ({ page }) => {
  await page.goto(env.baseUrl);
  await expect(page.getByTestId('waterfall-page')).toBeVisible();
  expect(await page.locator('header.v-toolbar').count()).toBe(1); // 单条工具栏
  expect(await page.locator('.v-navigation-drawer').count()).toBe(0); // 无左主导航
  await expect(page.getByTestId('topbar-info')).toBeVisible();
  await expect(page.getByTestId('topbar-actions')).toBeVisible();

  const buttons = actionButtons(page);
  await expect(buttons).toHaveCount(8);
  const ids = await buttons.evaluateAll((els) => els.map((el) => el.getAttribute('data-testid')));
  expect(ids).toEqual([
    'misc-search-entry',
    'panel-toggle',
    'topbar-downloads',
    'dashboard-toggle',
    'topbar-theme',
    'topbar-fullscreen',
    'topbar-settings',
    'topbar-exit',
  ]);
  // 严格/宽松仍在右下角原控件，不搬到顶栏（不造第二套）。
  await expect(page.getByTestId('view-filter-control')).toBeVisible();
  await expect(page.getByTestId('topbar-actions').getByText('严格')).toHaveCount(0);
});

test('128/457 杂图反查图标随主题切换，按下后直达反查页', async ({ page }, testInfo) => {
  await page.goto(env.baseUrl);
  const entry = page.getByTestId('misc-search-entry');
  const icon = entry.locator('svg path');
  const theme = page.getByTestId('topbar-theme');
  await expect(entry).toHaveAccessibleName('杂图反查');
  for (const [mode, fill, hover, active] of [
    ['light', 'rgb(95, 99, 104)', 'rgb(240, 243, 248)', 'rgb(226, 232, 242)'],
    ['dark', 'rgb(255, 255, 255)', 'rgb(46, 46, 46)', 'rgb(58, 58, 58)'],
  ]) {
    if (mode === 'dark') await theme.click();
    await expect(icon).toBeVisible();
    await expect(icon).toHaveCSS('fill', fill);
    await entry.hover();
    await expect(entry).toHaveCSS('background-color', hover);
    await shot(testInfo, page, mode, { fullPage: false });
    await page.mouse.down();
    await expect(entry).toHaveCSS('background-color', active);
    await page.mouse.up();
    await expect(page.getByTestId('misc-search-page')).toBeVisible();
    expect(new URL(page.url()).hash).toBe('#/misc-search');
    await page.goBack();
    await expect(page.getByTestId('waterfall-page')).toBeVisible();
  }
  await theme.click();
});

test('456 下载与仪表盘相邻（中间无其他项），且各自独立可点', async ({ page }) => {
  await page.goto(env.baseUrl);
  const buttons = actionButtons(page);
  await expect(buttons).toHaveCount(8);
  const ids = await buttons.evaluateAll((els) => els.map((el) => el.getAttribute('data-testid')));
  expect(ids.indexOf('dashboard-toggle') - ids.indexOf('topbar-downloads')).toBe(1);
  // 下载目标面（717/724）：点击打开 DownloadPanel，不改路由。
  await page.getByTestId('topbar-downloads').click();
  await expect(page.getByTestId('download-panel')).toBeVisible();
  expect(new URL(page.url()).hash).toBe('');
});

test('130/1014 仪表盘顶栏直达：点击只导航不触发抓取，0 任务也可进', async ({ page }) => {
  await page.goto(env.baseUrl);
  const crawlRequests = [];
  page.on('request', (req) => {
    if (req.url().includes('/api/crawl') || req.url().includes('/api/dashboard/tasks')) crawlRequests.push(req.url());
  });
  await page.getByTestId('dashboard-toggle').click();
  await expect(page.getByTestId('dashboard-page')).toBeVisible();
  expect(new URL(page.url()).hash).toBe('#/dashboard');
  expect(crawlRequests.length).toBe(0);
  // S04 四内页签仍在内容区，不上全局顶栏。
  await expect(page.getByTestId('dashboard-tabs')).toBeVisible();
  await expect(page.getByTestId('topbar-actions')).not.toContainText('端口监控');
});

test('R-25 仪表盘支持 Esc 与再次点击返回瀑布流', async ({ page }, testInfo) => {
  await page.goto(env.baseUrl);
  const toggle = page.getByTestId('dashboard-toggle');
  const waterfall = page.getByTestId('waterfall-page');
  const dashboard = page.getByTestId('dashboard-page');
  await expect(toggle).toHaveAccessibleName('仪表盘');
  await toggle.click();
  await expect(dashboard).toBeVisible();
  await shot(testInfo, page, 'dashboard');
  await page.getByTestId('topbar-settings').click();
  await expect(page.getByTestId('settings-drawer')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('settings-drawer')).toHaveCount(0);
  await expect(dashboard).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(waterfall).toBeVisible();
  await shot(testInfo, page, 'escape');
  await toggle.click();
  await expect(dashboard).toBeVisible();
  await toggle.click();
  await expect(waterfall).toBeVisible();
  await shot(testInfo, page, 'toggle');
});

test('106/991 滚动显隐：下滚收起、上滑恢复、回顶恢复；聚焦输入时不收起', async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 520 });
  await page.goto(env.baseUrl);
  const bar = page.getByTestId('topbar');
  await expect(bar).toBeVisible();
  // 滚动断言前先等卡片出齐（M4 增了标签表预取等启动读请求，首屏高度到位前 scrollTo 会被钳制在 0）
  await expect(page.locator('[data-work-id]').first()).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.body.scrollHeight)).toBeGreaterThan(1200);

  await page.evaluate(() => window.scrollTo(0, 600));
  await expect(bar).toHaveClass(/sv-hidden/);
  // 位移出视口（150ms 过渡结束后），但不改文档流。
  await expect.poll(async () => (await bar.boundingBox()).y).toBeLessThan(0);

  await page.evaluate(() => window.scrollBy(0, -120));
  await expect(bar).not.toHaveClass(/sv-hidden/);
  await expect.poll(async () => (await bar.boundingBox()).y).toBeGreaterThanOrEqual(0);

  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(bar).not.toHaveClass(/sv-hidden/);

  // 聚焦页码输入（顶栏内）后下滚：工具条不得收起（输入/选择期间保持可达）。
  await page.getByTestId('page-input').focus();
  await page.evaluate(() => window.scrollTo(0, 700));
  await expect(bar).not.toHaveClass(/sv-hidden/);
  // 不改变页面状态：筛选保持、页码保持。
  await expect(page.getByTestId('topbar-page-state')).toHaveAttribute('data-page', '1');
});

test('457/459/460/462 窄屏八项单行、仅快捷区横滚、边缘渐隐、滑动吸附、重进回首位', async ({ page }) => {
  await page.setViewportSize({ width: 380, height: 700 });
  await page.goto(env.baseUrl);
  const strip = page.getByTestId('topbar-actions').locator('div').first();
  const buttons = actionButtons(page);
  await expect(buttons).toHaveCount(8);

  const top = await buttons.evaluateAll((els) => els.map((el) => el.offsetTop));
  expect(new Set(top).size).toBe(1, '窄屏快捷入口必须单行，不拆两行');
  const metrics = await strip.evaluate((el) => ({ scrollWidth: el.scrollWidth, clientWidth: el.clientWidth, left: el.scrollLeft }));
  expect(metrics.scrollWidth).toBeGreaterThan(metrics.clientWidth);
  expect(metrics.left).toBe(0);
  const pageOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(pageOverflow).toBeLessThanOrEqual(1); // 整页/正文不横滚

  await expect(page.getByTestId('topbar-fade-left')).toHaveCount(0);
  await expect(page.getByTestId('topbar-fade-right')).toBeVisible();
  await expect(page.getByTestId('topbar-actions')).not.toContainText('更多');

  // 滚到中段 → 两端渐隐；滚到右端 → 右渐隐消失（按真实位置判定）。
  await strip.evaluate((el) => {
    el.scrollLeft = Math.floor((el.scrollWidth - el.clientWidth) / 2);
  });
  await expect(page.getByTestId('topbar-fade-left')).toBeVisible();
  await strip.evaluate((el) => {
    el.scrollLeft = el.scrollWidth;
  });
  await expect(page.getByTestId('topbar-fade-right')).toHaveCount(0);
  await expect(page.getByTestId('topbar-fade-left')).toBeVisible();

  // 滑动结束吸附到按钮起始边界（含可滚上限），不截半按钮。
  await strip.evaluate((el) => {
    el.scrollLeft = 0;
  });
  await strip.evaluate((el) => {
    el.scrollLeft = 37;
  });
  await page.waitForTimeout(350);
  const snapped = await strip.evaluate((el) => el.scrollLeft);
  const boundaries = await buttons.evaluateAll((els) => {
    const starts = [0];
    let at = 0;
    els.forEach((el, i) => {
      at += el.offsetWidth + (i === els.length - 1 ? 0 : 4);
      starts.push(at);
    });
    return starts;
  });
  const maxScroll = await strip.evaluate((el) => el.scrollWidth - el.clientWidth);
  expect([...boundaries, maxScroll]).toContain(snapped);

  // 离开再回来 → 回首个入口（seq 462）；普通渲染/重绘不重置由「只在该事件发生」保证。
  await strip.evaluate((el, max) => {
    el.scrollLeft = max;
  }, maxScroll);
  await page.getByTestId('dashboard-toggle').click();
  await expect(page.getByTestId('dashboard-page')).toBeVisible();
  await page.goto(env.baseUrl);
  await expect(page.getByTestId('waterfall-page')).toBeVisible();
  expect(await strip.evaluate((el) => el.scrollLeft)).toBe(0);
});

test('109/994 退出入口一次点击进确认；取消不动任何状态；失败如实提示且不判成功', async ({ page }) => {
  await page.goto(env.baseUrl);
  const exitRequests = [];
  page.on('request', (req) => {
    if (req.url().endsWith('/api/exit')) exitRequests.push(req.url());
  });
  const pageState = page.getByTestId('topbar-page-state');
  const before = await pageState.getAttribute('data-page');

  await page.getByTestId('topbar-exit').click();
  await expect(page.getByTestId('exit-confirm-dialog')).toBeVisible();
  expect(exitRequests.length).toBe(0); // 点击只进确认，不直接杀进程
  await page.getByTestId('exit-cancel').click();
  await expect(page.getByTestId('exit-confirm-dialog')).toHaveCount(0);
  await expect(pageState).toHaveAttribute('data-page', before);
  expect(exitRequests.length).toBe(0);

  // 夹具无 /api/exit（真实主进程端点由集成用例验）：失败必须如实回显、进程/界面存活。
  await page.getByTestId('topbar-exit').click();
  await page.getByTestId('exit-confirm').click();
  await expect(page.getByTestId('exit-error')).toBeVisible();
  await expect(page.getByTestId('topbar')).toBeVisible();
  await expect(page.getByTestId('waterfall-page')).toBeVisible();
  expect(new URL(page.url()).hash).toBe('');
});

test('107/992 无界面语言切换入口；全屏入口存在且失败/退出如实反馈', async ({ page }) => {
  await page.goto(env.baseUrl);
  const text = `${await page.getByTestId('topbar').innerText()}\n${await page.getByTestId('topbar-settings').click().then(async () => {
    const t = await page.getByTestId('settings-drawer').innerText();
    await page.getByTestId('settings-close').click();
    return t;
  })}`;
  expect(/语言|language/i.test(text)).toBe(false);

  const fullscreenSupported = await page.evaluate(() => document.fullscreenEnabled);
  await page.getByTestId('topbar-fullscreen').click();
  if (fullscreenSupported) {
    const entered = await page.evaluate(() => document.fullscreenElement != null);
    if (entered) {
      await expect(page.getByTestId('topbar-fullscreen')).toHaveAccessibleName('退出全屏');
      // headless Chrome 不响应 Escape 退出全屏，改用等价 API 触发退出路径（界面文案须如实跟随）。
      await page.evaluate(() => document.exitFullscreen());
      await expect(page.getByTestId('topbar-fullscreen')).toHaveAccessibleName('全屏');
    } else {
      await expect(page.getByTestId('topbar-notice')).toContainText('全屏');
    }
  } else {
    await expect(page.getByTestId('topbar-notice')).toContainText('全屏');
  }
});

test('85 顶栏设置面：只有日志入口与键位配置，不含主题/语言第二入口', async ({ page }) => {
  await page.goto(env.baseUrl);
  await page.getByTestId('topbar-settings').click();
  const dialog = page.getByTestId('settings-drawer');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByTestId('logs-toggle')).toBeVisible();
  await expect(dialog.getByTestId('binding-list.selectAll')).toHaveValue('Ctrl+A');
  await expect(dialog.getByTestId('binding-pageInput.prev')).toHaveValue('ArrowUp');
  await expect(dialog).not.toContainText('主题');
  await expect(dialog).not.toContainText('语言');
});
