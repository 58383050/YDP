// M5「其他来源」浮层 e2e：seq 465/466（单一入口、一源一条、同源多账号稳定编号）、
// 467（限高＋浮层内滚动，上限取视口可用高度）、468（依入口位置摆放、不脱出视口）、
// 469/470（同入口再点/外点关闭、同一时刻只开一个、不串画师数据）、471（列表滚动重定位/离开可视区关闭）、
// 500/501（原位刷新与最后一个来源消失即关闭；筛选排除即关闭；不通过下标或相邻行转指他人）。
//
// B04 接缝：otherSources 由 B04 产出。用例经 fixtures/m5-env.js#seamPanel 并入真实响应
//（画师 id、行位置、名称全部真实），账号条目为浮层契约形状；记录侧验收归 B04。
import { test, expect, startM3Env, seedArtist, openPanel, rowKey, useDesktop, seamPanel, call } from '../fixtures/m5-env.js';

let env;
let seeds = {};
let extras = {};

const yAccounts = [
  { id: 9001, accountUid: 'y-9001', displayName: 'Y 来源甲' },
  { id: 9002, accountUid: 'y-9002', displayName: 'Y 来源乙' },
];
const dAccounts = [{ id: 9003, accountUid: 'd-9003', displayName: 'D 来源甲' }];

test.beforeAll(async () => {
  env = await startM3Env();
  seeds.a = await seedArtist(env, { name: '甲 有他源', accounts: [{ platform: 'p', accountUid: 'os-a' }] });
  seeds.b = await seedArtist(env, { name: '乙 有他源', accounts: [{ platform: 'p', accountUid: 'os-b' }] });
  seeds.c = await seedArtist(env, { name: '丙 多他源', accounts: [{ platform: 'p', accountUid: 'os-c' }] });
  seeds.d = await seedArtist(env, { name: '丁 无他源', accounts: [{ platform: 'p', accountUid: 'os-d' }] });
  // 填充画师：列表必须可滚动（471 的「行离开可视区」与 467 的底端入口都依赖真实溢出）
  await Promise.all(
    Array.from({ length: 30 }, (_, i) =>
      seedArtist(env, { name: `填充 ${String(i + 1).padStart(2, '0')}`, accounts: [{ platform: 'p', accountUid: `fill-${i}` }] }),
    ),
  );
  extras = {
    [seeds.a.artistId]: {
      otherSources: [
        { platform: 'y', accounts: yAccounts },
        { platform: 'd', accounts: dAccounts },
      ],
    },
    [seeds.b.artistId]: {
      otherSources: [{ platform: 'd', accounts: dAccounts }],
    },
    [seeds.c.artistId]: {
      // 12 个来源 → 内容必然超过视口可用高度（467）
      otherSources: Array.from({ length: 12 }, (_, i) => ({
        platform: `s${i}`,
        accounts: [{ id: 9500 + i, accountUid: `s-${i}`, displayName: `来源 ${i}` }],
      })),
    },
  };
});

test.afterAll(async () => {
  await env.close();
});

// 真实的全局刷新触发点：人工处置端点会发布 panel-changed（SSE），前端重取读取面。
// B 行作为触发器（其自身按钮停用与浮层无关），不新建测试专用推送通道；两次触发交替
// disable/normal——同一动作重复提交是 noop（不发布），交替才有真实状态变更。
let triggerCount = 0;
async function refreshViaAction() {
  triggerCount += 1;
  const r = await call(env.baseUrl, `/api/accounts/${seeds.b.accounts[0].id}/action`, {
    method: 'POST',
    body: { action: triggerCount % 2 === 1 ? 'disable' : 'normal' },
  });
  if (r.status !== 200 || r.body.applied !== true) {
    throw new Error(`refresh trigger failed: ${r.status} ${JSON.stringify(r.body)}`);
  }
}

test('465/466/468 入口只在有真实来源时出现；一源一条、同源多账号 Y1/Y2；浮层依入口摆放不脱出视口', async ({ page }) => {
  await useDesktop(page);
  await seamPanel(page, extras);
  await page.goto(env.baseUrl);
  await openPanel(page, env);
  const rowA = page.getByTestId(`artist-row-${rowKey(seeds.a.artistId)}`);
  const entry = page.getByTestId(`other-sources-${rowKey(seeds.a.artistId)}`);
  await expect(entry).toHaveCount(1); // 单一紧凑入口
  // 无真实记录 → 入口不存在（不建空假浮层）
  await expect(page.getByTestId(`other-sources-${rowKey(seeds.d.artistId)}`)).toHaveCount(0);
  // 打开只由明确点击触发：悬停/勾选不开
  await entry.hover();
  await expect(page.getByTestId('other-sources-popover')).toHaveCount(0);
  await page.getByTestId(`artist-select-${rowKey(seeds.a.artistId)}`).check();
  await expect(page.getByTestId('other-sources-popover')).toHaveCount(0);
  await entry.click();
  const pop = page.getByTestId('other-sources-popover');
  await expect(pop).toBeVisible();
  // 一源一条；同源多账号编号稳定（Y1/Y2），不按同名合并、不跨平台拼组
  const sources = pop.getByTestId('other-source');
  await expect(sources).toHaveCount(2);
  await expect(sources.nth(0).locator('.other-sources__platform')).toHaveText('y');
  await expect(sources.nth(0).getByTestId('other-source-account')).toHaveText(['Y1', 'Y2']);
  await expect(sources.nth(1).getByTestId('other-source-account')).toHaveText(['D']);
  // 位置：贴入口下方、右缘对齐入口右缘（就近摆放），不脱出视口
  const [entryBox, popBox] = await Promise.all([entry.boundingBox(), pop.boundingBox()]);
  expect(Math.abs(popBox.y - (entryBox.y + entryBox.height))).toBeLessThanOrEqual(2);
  expect(Math.abs(popBox.x + popBox.width - (entryBox.x + entryBox.width))).toBeLessThanOrEqual(2);
  expect(popBox.x).toBeGreaterThanOrEqual(0);
  expect(popBox.y + popBox.height).toBeLessThanOrEqual(800);
  await expect(rowA.getByTestId(`artist-name-${rowKey(seeds.a.artistId)}`)).toBeVisible(); // 行本体仍在
  // 浮层不覆盖来源管理＋（几何不相交）
  const overlapped = await page.evaluate(() => {
    const pop = document.querySelector('[data-testid="other-sources-popover"]').getBoundingClientRect();
    const manage = document.querySelector('[data-testid^="manage-a"]').getBoundingClientRect();
    return pop.left < manage.right && manage.left < pop.right && pop.top < manage.bottom && manage.top < pop.bottom;
  });
  expect(overlapped).toBe(false);
});

test('469/470 同入口再点关闭、外点关闭；同一时刻只开一个浮层，切到另一画师不串数据', async ({ page }) => {
  await useDesktop(page);
  await seamPanel(page, extras);
  await page.goto(env.baseUrl);
  await openPanel(page, env);
  const entryA = page.getByTestId(`other-sources-${rowKey(seeds.a.artistId)}`);
  const entryB = page.getByTestId(`other-sources-${rowKey(seeds.b.artistId)}`);
  const pop = page.getByTestId('other-sources-popover');
  await entryA.click();
  await expect(pop).toHaveCount(1);
  await entryA.click(); // 同入口再点 = 关闭
  await expect(pop).toHaveCount(0);
  // 外点关闭（点侧栏头部空白，不触发后方控件副作用）
  await entryA.click();
  await expect(pop).toHaveCount(1);
  const hash = await page.evaluate(() => location.hash);
  await page.getByTestId('panel-title').click();
  await expect(pop).toHaveCount(0);
  expect(await page.evaluate(() => location.hash)).toBe(hash);
  // 甲打开时点乙入口：先关甲，仅一个浮层，内容为乙自己的来源
  await entryA.click();
  await expect(pop.getByTestId('other-source')).toHaveCount(2);
  await entryB.click();
  await expect(pop).toHaveCount(1);
  await expect(pop.getByTestId('other-source')).toHaveCount(1);
  await expect(pop.getByTestId('other-source-account')).toHaveText(['D']);
  // 关闭按钮
  await pop.getByTestId('other-sources-close').click();
  await expect(pop).toHaveCount(0);
});

test('467 限高与内部滚动：上限取视口可用高度，滚到底可见最后一条来源，不牵动侧栏', async ({ page }) => {
  await useDesktop(page);
  await seamPanel(page, extras);
  await page.goto(env.baseUrl);
  await openPanel(page, env);
  await page.getByTestId(`artist-row-${rowKey(seeds.c.artistId)}`).scrollIntoViewIfNeeded();
  await page.getByTestId(`other-sources-${rowKey(seeds.c.artistId)}`).click();
  const pop = page.getByTestId('other-sources-popover');
  await expect(pop).toBeVisible();
  const listScrollBefore = await page.getByTestId('panel-list').evaluate((el) => el.scrollTop);
  const geom = await pop.evaluate((el) => {
    const s = getComputedStyle(el);
    const body = el.querySelector('[data-testid="other-sources-body"]');
    return {
      maxHeight: el.getBoundingClientRect().height,
      viewport: window.innerHeight,
      bodyScrollable: body.scrollHeight > body.clientHeight,
      lastText: [...el.querySelectorAll('[data-testid="other-source"]')].at(-1).textContent,
    };
  });
  expect(geom.maxHeight).toBeLessThanOrEqual(geom.viewport - 16 * 2 + 1); // 视口可用高度 − 安全边距
  expect(geom.bodyScrollable).toBe(true); // 超高在内容区内部滚动，不新增折叠层
  expect(geom.lastText).toContain('11'); // 最后一条来源真实可达
  // 浮层内滚动不牵动侧栏列表
  await page.getByTestId('other-sources-body').evaluate((el) => {
    el.scrollTop = el.scrollHeight;
  });
  expect(await page.getByTestId('panel-list').evaluate((el) => el.scrollTop)).toBe(listScrollBefore);
});

test('471 列表滚动时按真实位置重定位；原行离开可视区即关闭（不保留悬空浮层）', async ({ page }) => {
  await useDesktop(page);
  await seamPanel(page, extras);
  await page.goto(env.baseUrl);
  await openPanel(page, env);
  const entry = page.getByTestId(`other-sources-${rowKey(seeds.a.artistId)}`);
  await entry.click();
  const pop = page.getByTestId('other-sources-popover');
  const before = (await pop.boundingBox()).y;
  // 小幅滚动：行仍在可视区 → 保持打开并跟随新位置
  await page.getByTestId('panel-list').evaluate((el) => {
    el.scrollTop = el.scrollTop + 60;
    el.dispatchEvent(new Event('scroll'));
  });
  await expect(pop).toHaveCount(1);
  const after = (await pop.boundingBox()).y;
  expect(after).toBeLessThan(before); // 锚点随行上移
  // 滚到行完全离开可视区 → 自动关闭
  await page.getByTestId('panel-list').evaluate((el) => {
    el.scrollTop = el.scrollHeight;
    el.dispatchEvent(new Event('scroll'));
  });
  await expect(pop).toHaveCount(0);
});

test('500/501 原位刷新：来源增删后按稳定画师身份刷新；最后一个来源消失即关闭且入口消失；筛选排除即关闭', async ({ page }) => {
  await useDesktop(page);
  await seamPanel(page, extras);
  await page.goto(env.baseUrl);
  await openPanel(page, env);
  const entry = page.getByTestId(`other-sources-${rowKey(seeds.a.artistId)}`);
  const pop = page.getByTestId('other-sources-popover');
  await entry.click();
  await expect(pop.getByTestId('other-source-account')).toHaveText(['Y1', 'Y2', 'D']);
  // 来源集合发生增补（B04 记录变化）→ 全局刷新 → 原位刷新，不关闭
  extras[seeds.a.artistId].otherSources[0].accounts.push({ id: 9004, accountUid: 'y-9004', displayName: 'Y 来源丙' });
  await refreshViaAction();
  await expect(pop.getByTestId('other-source-account')).toHaveText(['Y1', 'Y2', 'Y3', 'D']);
  await expect(pop).toHaveCount(1); // 仍有有效账号 → 保持打开
  // 最后一个来源消失 → 浮层关闭、入口消失
  extras[seeds.a.artistId].otherSources = [];
  await refreshViaAction();
  await expect(pop).toHaveCount(0);
  await expect(page.getByTestId(`other-sources-${rowKey(seeds.a.artistId)}`)).toHaveCount(0);
  // 501：搜索排除该画师时关闭浮层，不转指相邻行
  extras[seeds.a.artistId].otherSources = [{ platform: 'y', accounts: yAccounts }];
  await refreshViaAction(); // 来源重新出现（记录变化）→ 入口随读取面回来
  await page.getByTestId('panel-search').fill('');
  await page.getByTestId('panel-search').press('Enter');
  await expect(page.getByTestId(`artist-row-${rowKey(seeds.a.artistId)}`)).toBeVisible();
  await entry.click();
  await expect(pop).toHaveCount(1);
  await page.getByTestId('panel-search').fill('乙');
  await page.getByTestId('panel-search').press('Enter');
  await expect(page.getByTestId(`artist-row-${rowKey(seeds.a.artistId)}`)).toHaveCount(0);
  await expect(pop).toHaveCount(0);
});

// seq 501/522：浮层合法性只跟随「更新后仍可见的结果集」。过滤掉锚定画师时不经外部点击也必须关闭。
// 过滤为 0 条命中＝二审实测的原始场景（entries=0 而 popoverArtist 仍在）；锚定行在首屏（不触发
// 点击滚动），此后只用键盘（focus＋type＋Enter），document 上零 mousedown、列表零 scroll，
// 排除「外点」「滚动重定位」两条旁路。
test('501/522 过滤掉锚定画师后浮层随结果集关闭（不经外部点击），不转指相邻行', async ({ page }) => {
  await useDesktop(page);
  await seamPanel(page, extras);
  await page.goto(env.baseUrl);
  await openPanel(page, env);
  const entry = page.getByTestId(`other-sources-${rowKey(seeds.a.artistId)}`);
  const pop = page.getByTestId('other-sources-popover');
  const list = page.getByTestId('panel-list');
  await entry.click();
  await expect(pop).toHaveCount(1);
  expect(await list.evaluate((el) => el.scrollTop)).toBe(0); // 锚定行在首屏，点击未滚动列表
  await page.evaluate(() => {
    window.__mousedowns = 0;
    window.__scrolls = 0;
    document.addEventListener('mousedown', () => {
      window.__mousedowns += 1;
    }, true);
  });
  await list.evaluate((el) => {
    el.addEventListener('scroll', () => {
      window.__scrolls += 1;
    }, true);
  });
  const search = page.getByTestId('panel-search');
  await search.evaluate((el) => el.focus());
  await page.keyboard.type('不存在的画师');
  await expect(search).toHaveValue('不存在的画师');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('artist-rows').locator('[data-kind="artist"]')).toHaveCount(0);
  await expect(page.getByTestId(`artist-row-${rowKey(seeds.a.artistId)}`)).toHaveCount(0);
  await expect(pop).toHaveCount(0);
  expect(await page.evaluate(() => window.__scrolls)).toBe(0); // 关闭不是滚动触发的
  expect(await page.evaluate(() => window.__mousedowns)).toBe(0); // 关闭不是外点触发的
});

// seq 501/522：排序变化不强制关闭——仍可见则按入口最新几何重定位；移出可视区才关闭。
test('501/522 排序后浮层随入口重定位；移出可视区即关闭（均不经外部点击）', async ({ page }) => {
  await useDesktop(page);
  await seamPanel(page, {
    ...extras,
    [seeds.a.artistId]: { ...extras[seeds.a.artistId], folderModifiedAt: Date.UTC(2026, 0, 1) },
  });
  await page.goto(env.baseUrl);
  await openPanel(page, env);
  const entry = page.getByTestId(`other-sources-${rowKey(seeds.a.artistId)}`);
  const pop = page.getByTestId('other-sources-popover');
  await entry.click();
  await expect(pop).toHaveCount(1);
  await page.evaluate(() => {
    window.__mousedowns = 0;
    document.addEventListener('mousedown', () => {
      window.__mousedowns += 1;
    }, true);
  });
  const pickSort = (value) =>
    page.getByTestId('panel-sort').evaluate((el, next) => {
      el.value = next;
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }, value);
  const before = await entry.boundingBox();
  const popBefore = await pop.boundingBox();
  // 名称序 → 日期序：近期修改的甲移到首行，浮层跟随新位置。
  await pickSort('date');
  await expect(page.getByTestId(`artist-row-${rowKey(seeds.a.artistId)}`)).toHaveCount(1);
  await expect(pop).toHaveCount(1);
  const after = await entry.boundingBox();
  const popAfter = await pop.boundingBox();
  expect(after.y).toBeLessThan(before.y); // 行确实移动
  expect(popAfter.y).toBeLessThan(popBefore.y);
  expect(Math.abs(popAfter.y - (after.y + after.height))).toBeLessThanOrEqual(2); // 贴新入口下方
  // 缩短视口后，甲仍可见。切回名称序将它排到视口外，浮层随即关闭。
  await page.setViewportSize({ width: 1200, height: Math.floor(before.y) - 8 });
  await expect(pop).toHaveCount(1);
  await pickSort('name');
  await expect(pop).toHaveCount(0);
  const outside = await entry.evaluate((el) => {
    const body = document.querySelector('[data-testid="panel-list"]').getBoundingClientRect();
    const row = el.getBoundingClientRect();
    return row.top > body.bottom || row.bottom < body.top;
  });
  expect(outside).toBe(true);
  expect(await page.evaluate(() => window.__mousedowns)).toBe(0);
});

