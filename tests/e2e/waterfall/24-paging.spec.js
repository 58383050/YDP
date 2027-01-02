// B05 M2 e2e：分页与页级定位（seq 118/119 连续浏览、121 跳页失败、664 长图跨屏窗口、24 多页定位）。
// 与 waterfall.spec.js 的共享 12 张基线分开：本组各用例自起环境（45 张多页 / 长图 / 双页作品），
// 不改共享夹具。判据＝方案 §7 各行验法原文。
import { test, expect } from '../fixtures/proof.js';
import { startWaterfallEnv, seedWaterfall, PNG_2PX } from '../fixtures/waterfall-env.js';

// 1.2-10：本文件只从瀑布流根节点的 data-wf-* 只读属性取快照（不回读组件实例）。
// DOM 属性都是字符串：version/page 用 Number 归一，viewId 保持字符串，items 用卡片计数。
const SELS = { root: '[data-testid="waterfall-page"]' };

const readView = (sel) => {
  const root = document.querySelector(sel);
  return {
    version: Number(root.dataset.wfVersion),
    viewId: root.dataset.wfView,
    page: Number(root.dataset.wfPage),
    items: Number(root.dataset.wfCount),
  };
};

const readPaged = (arg) => {
  const root = document.querySelector(arg.root);
  return {
    version: Number(root.dataset.wfVersion),
    page: Number(root.dataset.wfPage),
    items: Number(root.dataset.wfCount),
  };
};

const pendingIdle = (sel) => document.querySelector(sel).dataset.wfPending === '0';

// 根节点可能尚未挂载（waitForFunction 只等版本相符），故未挂载时返回 false 继续轮询。
const readVersion = (arg) => {
  const root = document.querySelector(arg.root);
  return root != null && Number(root.dataset.wfVersion) === arg.version;
};

// 避免 click() 滚动触发 NextPage 的 IntersectionObserver 抢先加载末页并卸载按钮。
async function clickLoadMore(page) {
  const more = page.getByTestId('waterfall-load-more');
  await expect(more).toBeVisible();
  await more.dispatchEvent('click');
}

test('118/119 首屏 40 张＋加载更多取回 45 张（最终页数由服务端快照出料）', async ({ page }) => {
  const multi = await startWaterfallEnv();
  try {
    await seedWaterfall(multi, { count: 45 });
    // 抓首屏那次真实响应（再发一次 GET 会重建快照、使客户端持有的 version 失效，故不重复取数）
    const [first] = await Promise.all([
      page.waitForResponse((r) => /\/api\/waterfall\?/.test(r.url())),
      page.goto(multi.baseUrl),
    ]);
    const payload = await first.json();
    expect(payload.page).toBe(1);
    expect(payload.pageCount).toBe(2); // 末页页码随载荷出料，前端不按当前页长度猜
    const root = page.getByTestId('waterfall-page');
    await expect(root).toHaveAttribute('data-wf-count', '40'); // 页容量 40＝服务端 paging.PAGE_SIZE 唯一权威
    const more = page.getByTestId('waterfall-load-more');
    await expect(more).toBeVisible();
    // 双击「加载更多」：同一目标页在途期间只允许一次发起、一次追加（G121 原子提交）；
    // 延迟 400ms 使两次点击都落在同一在途窗口内。
    let pageRequests = 0;
    await page.route('**/api/waterfall/page?*', async (route) => {
      pageRequests += 1;
      await new Promise((resolve) => setTimeout(resolve, 400));
      await route.continue();
    });
    const secondPage = page.waitForResponse((r) => r.url().includes('/api/waterfall/page?'));
    await more.dblclick();
    const page2Payload = await (await secondPage).json();
    await expect(root).toHaveAttribute('data-wf-count', '45');
    expect(pageRequests).toBe(1); // 重复点击没有第二次发起
    // 追加后无重复卡：同一 cardInstanceKey（workId＋pageKey）只出现一次
    const allKeys = [...payload.items, ...page2Payload.items].map((item) => `${item.workId}#${item.pageKey ?? ''}`);
    expect(new Set(allKeys).size).toBe(45);
    const domKeys = await page.evaluate((sel) =>
      [...document.querySelector(sel).querySelectorAll('[data-work-id]')]
        .map((el) => `${el.dataset.workId}#${el.dataset.pageKey === 'single' ? '' : el.dataset.pageKey}`),
    SELS.root);
    expect(new Set(domKeys).size).toBe(domKeys.length);
    await expect(more).toHaveCount(0); // 末页（page === pageCount）→ 入口消失
  } finally {
    await multi.close();
  }
});

test('121 跳页失败保留旧页并给出原因（与刷新失败同一提示位）', async ({ page }) => {
  const multi = await startWaterfallEnv();
  try {
    await seedWaterfall(multi, { count: 45 });
    await page.goto(multi.baseUrl);
    const root = page.getByTestId('waterfall-page');
    await expect(root).toHaveAttribute('data-wf-count', '40');
    await page.route('**/api/waterfall/page?*', (route) => route.fulfill({ status: 500, body: 'seek-down' }));
    await clickLoadMore(page);
    const notice = page.getByTestId('waterfall-refresh-error');
    await expect(notice).toBeVisible();
    await expect(notice).toContainText('HTTP 500');
    await expect(root).toHaveAttribute('data-wf-count', '40'); // 旧页原样保留、可继续浏览
    await expect(page.getByTestId('waterfall-error')).toHaveCount(0); // 不是整页错误块
    await page.unroute('**/api/waterfall/page?*');
    await clickLoadMore(page);
    await expect(notice).toHaveCount(0); // 恢复后提示消失
    await expect(root).toHaveAttribute('data-wf-count', '45');
  } finally {
    await multi.close();
  }
});

test('664 长图跨屏仍渲染：滚动进图内时卡片元素存在且尺寸>0', async ({ page }) => {
  const multi = await startWaterfallEnv();
  try {
    const ids = await seedWaterfall(multi, { count: 45 });
    // 第一张（postedAt 最早＝页首）设为合法长图 800x16000：跨度远大于一屏
    multi.db.prepare('UPDATE work_version SET resolution = ? WHERE work_id = ?').run('800x16000', ids.workIds[0]);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(multi.baseUrl);
    await expect(page.getByTestId('waterfall-masonry')).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, 2500));
    await page.waitForTimeout(200);
    const holder = page.locator(`[data-testid="waterfall-item-${ids.workIds[0]}"]`);
    const box = await holder.boundingBox();
    expect(box.height).toBeGreaterThan(2500); // 长图容器高于滚动量
    expect(box.y + box.height).toBeGreaterThan(0);
    expect(box.y).toBeLessThan(0); // 容器跨越视口上沿
    // 覆盖视口的容器内必须有真卡片（不是空占位）：元素在、且尺寸>0
    await expect(holder.getByTestId('waterfall-card')).toHaveCount(1);
    const cover = holder.getByTestId('card-cover');
    await expect(cover).toBeVisible();
    const size = await cover.boundingBox();
    expect(size.width).toBeGreaterThan(0);
    expect(size.height).toBeGreaterThan(0);
  } finally {
    await multi.close();
  }
});

test('24 多页卡片定位：p1 卡定位到 p1 自己的文件（不取同作品 p0）', async ({ page }) => {
  const multi = await startWaterfallEnv();
  try {
    const artistId = multi.seed.artist();
    const round = multi.seed.round();
    const sourcePid = 100;
    const pages = [{ pageKey: 'p0', resolution: '800x600' }, { pageKey: 'p1', resolution: '900x500' }];
    const workId = multi.seed.work({
      source: 'Y',
      sourcePid,
      originUrl: `https://yande.re/post/show/${sourcePid}`,
      postedAt: 1700000000000,
      tags: ['touhou'],
      pages,
    });
    multi.seed.release({ roundId: round.id, artistId, source: 'Y', workId });
    for (const { pageKey } of pages) {
      multi.seed.localFile({
        artistId,
        relPath: `artistA/${sourcePid} ${pageKey} artistA.png`,
        bytes: PNG_2PX,
        versionId: multi.seed.versionIdOf(workId, pageKey),
      });
    }
    await page.goto(multi.baseUrl);
    await expect(page.locator('[data-page-key="p0"]')).toHaveCount(1);
    await expect(page.locator('[data-page-key="p1"]')).toHaveCount(1);
    // p1：spawn 必须收到 p1 自己的文件（页级身份随请求下发，仓库按该页匹配）
    const p1 = page.locator('[data-page-key="p1"]');
    await p1.getByTestId('card-cover').click({ button: 'right' });
    const response = page.waitForResponse((r) =>
      r.url() === `${multi.baseUrl}/api/waterfall/reveal` && r.request().method() === 'POST');
    await page.getByTestId('ctx-reveal').click();
    const reveal = await response;
    const body = await reveal.json();
    expect(reveal.status(), JSON.stringify(body)).toBe(200);
    expect(body.ok).toBe(true);
    expect(multi.spawnCalls).toEqual([
      ['explorer', ['/select,', `${multi.libRoot}\\artistA\\100 p1 artistA.png`], { detached: true, stdio: 'ignore' }],
    ]);
    // 对照 p0：同一条链按页匹配，取 p0 自己的文件
    const p0 = page.locator('[data-page-key="p0"]');
    await p0.getByTestId('card-cover').click({ button: 'right' });
    await page.getByTestId('ctx-reveal').click();
    await expect.poll(() => multi.spawnCalls.length, { timeout: 5000 }).toBe(2);
    expect(multi.spawnCalls[1]).toEqual([
      'explorer', ['/select,', `${multi.libRoot}\\artistA\\100 p0 artistA.png`], { detached: true, stdio: 'ignore' },
    ]);
  } finally {
    await multi.close();
  }
});

// G-CAND-122：用户明确刷新后建立的新快照是新 G121 目标所属版本，等待中的旧快照跳页必须失效。
// 真实 UI 交错：分页在途 → 切严格/宽松（/refresh 提交新版本）→ 放行旧页响应。
test('121/122 旧视图在途页不得回滚新筛选（G-CAND-122）', async ({ page }) => {
  const multi = await startWaterfallEnv();
  try {
    await seedWaterfall(multi, { count: 45 });
    await page.goto(multi.baseUrl);
    const root = page.getByTestId('waterfall-page');
    await expect(root).toHaveAttribute('data-wf-count', '40');
    // 旧视图第 2 页响应由服务端真实生成，仅延迟送到浏览器
    let release;
    const held = new Promise((resolve) => { release = resolve; });
    let received;
    const gotPage = new Promise((resolve) => { received = resolve; });
    await page.route('**/api/waterfall/page?*', async (route) => {
      const response = await route.fetch();
      received();
      await held;
      await route.fulfill({ response });
    });
    await clickLoadMore(page);
    await gotPage;
    const refresh = page.waitForResponse((r) => r.url().endsWith('/api/waterfall/refresh'));
    await page.getByTestId('filter-mode').click();
    const fresh = await (await refresh).json();
    await page.waitForFunction(readVersion, { root: SELS.root, version: fresh.version });
    expect(fresh.version).toBeGreaterThan(1); // 新筛选快照确已提交
    release(); // 放行旧视图响应：必须失效
    await page.waitForFunction(pendingIdle, SELS.root);
    const after = await page.evaluate(readView, SELS.root);
    expect(after).toEqual({ version: fresh.version, viewId: fresh.viewId, page: 1, items: 40 });
    await expect(root).toHaveAttribute('data-wf-count', '40'); // 旧页的 5 张未追加进新视图
  } finally {
    await multi.close();
  }
});

test('121/122 旧视图在途页失败不写入新视图提示（G-CAND-122）', async ({ page }) => {
  const multi = await startWaterfallEnv();
  try {
    await seedWaterfall(multi, { count: 45 });
    await page.goto(multi.baseUrl);
    const root = page.getByTestId('waterfall-page');
    await expect(root).toHaveAttribute('data-wf-count', '40');
    let release;
    const held = new Promise((resolve) => { release = resolve; });
    let received;
    const gotPage = new Promise((resolve) => { received = resolve; });
    await page.route('**/api/waterfall/page?*', async (route) => {
      received();
      await held;
      await route.fulfill({ status: 500, body: 'stale-seek' });
    });
    await clickLoadMore(page);
    await gotPage;
    const refresh = page.waitForResponse((r) => r.url().endsWith('/api/waterfall/refresh'));
    await page.getByTestId('filter-mode').click();
    const fresh = await (await refresh).json();
    await page.waitForFunction(readVersion, { root: SELS.root, version: fresh.version });
    release(); // 旧视图失败：与当前视图无关
    await page.waitForFunction(pendingIdle, SELS.root);
    await expect(page.getByTestId('waterfall-refresh-error')).toHaveCount(0);
    await expect(root).toHaveAttribute('data-wf-count', '40'); // 新视图画面未被旧失败影响
  } finally {
    await multi.close();
  }
});

// G-CAND-118/119/122：两次筛选刷新的响应乱序时，旧响应不得把已提交的新筛选写回旧版本——
// 版本一旦倒退，随后闲置状态下的正常「加载更多」会被服务端判 stale_view（409），浏览链失效。
// 真实两次 /refresh（服务端生成快照），只延迟第一个响应送达；不伪造 JSON、不调组件方法。
test('118/119 乱序刷新不得回滚视图，加载更多仍可用', async ({ page }) => {
  const multi = await startWaterfallEnv();
  try {
    const { workIds } = await seedWaterfall(multi, { count: 45, linkLocalVersions: true });
    await page.goto(multi.baseUrl);
    await expect(page.getByTestId('waterfall-page')).toHaveAttribute('data-wf-count', '40');
    let release;
    const held = new Promise((resolve) => { release = resolve; });
    let firstReady;
    const firstFetched = new Promise((resolve) => { firstReady = resolve; });
    let calls = 0;
    await page.route('**/api/waterfall/refresh', async (route) => {
      const order = ++calls;
      const response = await route.fetch();
      if (order > 1) {
        await route.fulfill({ response });
        return;
      }
      firstReady();
      await held;
      await route.fulfill({ response });
    });
    await page.getByTestId('filter-mode').click(); // R1 → 新版本，响应挂起
    await firstFetched;
    const second = page.waitForResponse((r) => r.url().endsWith('/api/waterfall/refresh'));
    await page.getByTestId('filter-mode').click(); // R2 → 更高版本，正常送达
    const fresh = await (await second).json();
    await page.waitForFunction(readVersion, { root: SELS.root, version: fresh.version });
    const oldArrived = page.waitForResponse((r) => r.url().endsWith('/api/waterfall/refresh'));
    release(); // 放行旧响应：必须被丢弃
    await oldArrived;
    await expect(page.getByTestId('filter-mode')).toHaveAccessibleName('仅排除已下载');
    expect(await page.evaluate(readPaged, SELS)).toEqual({ version: fresh.version, page: 1, items: 40 });
    // 宽松筛选排除两张已取得作品。旧响应若回滚版本，加载更多会返回 409。
    const next = page.waitForResponse((r) => r.url().includes('/api/waterfall/page?'));
    await clickLoadMore(page);
    expect((await next).status()).toBe(200);
    await expect(page.getByTestId('waterfall-load-more')).toHaveCount(0);
    await expect.poll(() => page.evaluate(readPaged, SELS))
      .toEqual({ version: fresh.version, page: 2, items: 43 });
    for (const workId of workIds.slice(0, 2)) {
      await expect(page.getByTestId(`waterfall-item-${workId}`)).toHaveCount(0);
    }
  } finally {
    await multi.close();
  }
});

// M2S6-02（G-CAND-118/119/122）：已销毁首屏实例的迟到响应不得回写共享视图。真实序列：
// 首屏 GET 在途 → 顶栏 S04 离开（WaterfallPage 销毁）→ 期间新增一件作品 → 浏览器返回挂载新实例
// 并提交新视图（46 张）→ 放行旧实例（45 张）的响应。旧响应若写入，视图会退回旧文档与旧成员。
test('118/119 已销毁首屏实例的迟到响应不回写共享视图，加载更多仍可用', async ({ page }) => {
  const multi = await startWaterfallEnv();
  try {
    await seedWaterfall(multi, { count: 45 });
    let release;
    const held = new Promise((resolve) => { release = resolve; });
    let firstReady;
    const firstFetched = new Promise((resolve) => { firstReady = resolve; });
    let released;
    const oldFulfilled = new Promise((resolve) => { released = resolve; });
    let calls = 0;
    let oldView = null;
    await page.route((url) => url.pathname === '/api/waterfall', async (route) => {
      const order = ++calls;
      const response = await route.fetch();
      if (order === 1) {
        const body = await response.json();
        oldView = { viewId: body.viewId, version: body.version };
        firstReady();
        await held;
      }
      await route.fulfill({ response });
      if (order === 1) released();
    });
    await page.goto(multi.baseUrl);
    await firstFetched;
    await page.getByTestId('dashboard-toggle').click(); // 真实顶栏按钮 → WaterfallPage 销毁
    await page.waitForURL('**/#/dashboard');
    // 离开期间后台新增一件已发布作品（真实域内写者）：新文档 = 46 张，与旧文档的 45 张可区分
    const artistId = multi.seed.artist(); // 勾选画师才在合法发布集合内
    const round = multi.seed.round();
    const late = multi.seed.work({ source: 'Y', sourcePid: '999', postedAt: 1800000000000, tags: [] });
    multi.seed.release({ roundId: round.id, artistId, source: 'Y', workId: late });
    const second = page.waitForResponse((r) => new URL(r.url()).pathname === '/api/waterfall');
    await page.goBack(); // 浏览器返回：新 Page 实例 + 新文档
    const fresh = await (await second).json();
    await page.waitForFunction(readVersion, { root: SELS.root, version: fresh.version });
    expect(fresh.viewId).not.toBe(oldView.viewId);
    release();
    await oldFulfilled; // 旧响应已送达浏览器
    await expect(page.getByTestId('waterfall-refresh-error')).toHaveCount(0);
    const after = await page.evaluate(readView, SELS.root);
    expect(after).toEqual({ viewId: fresh.viewId, version: fresh.version, page: 1, items: 40 });
    // 共享视图未被旧文档覆盖：正常「加载更多」200，且取回的是新文档的末页（6 张→46）
    const next = page.waitForResponse((r) => r.url().includes('/api/waterfall/page?'));
    await clickLoadMore(page);
    expect((await next).status()).toBe(200);
    await expect(page.getByTestId('waterfall-page')).toHaveAttribute('data-wf-count', '46');
  } finally {
    await multi.close();
  }
});

// M2S6-05（G-CAND-118/119/122）：另一浏览文档（同 context 第二页签）首次加载只建立它自己的
// 冻结视图，不撤销第一页签仍合法的分页。
test('118/119 两页签各自冻结分页：第二页签首次加载不使第一页签分页过期', async ({ page }) => {
  const multi = await startWaterfallEnv();
  try {
    await seedWaterfall(multi, { count: 45 });
    await page.goto(multi.baseUrl);
    const root = page.getByTestId('waterfall-page');
    await expect(root).toHaveAttribute('data-wf-count', '40');
    const read = (p) => p.evaluate(readView, SELS.root);
    const one = await read(page);
    const second = await page.context().newPage();
    await second.goto(multi.baseUrl);
    await expect(second.getByTestId('waterfall-page')).toHaveAttribute('data-wf-count', '40');
    const two = await read(second);
    expect(two.viewId).not.toBe(one.viewId); // 两个文档各有自己的视图身份
    // 第一页签没有刷新、没有改筛选：分页仍对它的冻结快照有效
    await page.bringToFront();
    const next = page.waitForResponse((r) => r.url().includes('/api/waterfall/page?'));
    await clickLoadMore(page);
    expect((await next).status()).toBe(200);
    await expect(root).toHaveAttribute('data-wf-count', '45');
    expect((await read(page)).page).toBe(2); // 页码与画面同源提交（G121）
    await second.close();
  } finally {
    await multi.close();
  }
});
