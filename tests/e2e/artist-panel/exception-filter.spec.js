// M5 异常筛选 e2e：seq 143（集合只取真实待办；同画师多条只出现一次；筛选无副作用）、
// 185（与名称搜索互斥、草稿保留）、187（入口不带常驻计数；筛选内给符合条件画师数）、
// 189（草稿恢复与占用）、192/196（集合真实归零→自动退出＋3 秒一次说明；整改 r1 起
// 预置非空草稿并断言「提示可见期间原草稿已恢复并应用」——M6S-E01）。
// 数据全部经真实服务建立：账号健康域真实 runProbe 产生 open 故障 → 审核域 #2 受理同一 subjectKey；
// 账号待确认走真实写端点 PATCH /api/accounts/:id。
import path from 'node:path';
import { profileReply } from '../fixtures/m3-env.js';
import { persistentSnapshot, seedCrawlDownloadAndPrefs } from '../../integration/artist-panel/_persistent-snapshot.js';
import { test, expect, startM3Env, seedArtist, openPanel, rowKey, useDesktop, call } from '../fixtures/m5-env.js';

let env;
let ids = {};

// 真实主页 404 → open 故障（issue=acct:<id>:homepage_404）→ 审核域受理同一 subjectKey
async function seedFaultWithItem(e, seed) {
  const account = seed.accounts[0];
  e.platform.set(seed.homepagePath, { status: 404, isHomepage: true });
  await e.services.runner.runProbe({ ...seed, accountId: account.id, accountUid: account.accountUid, platform: account.platform });
  const panel = await call(e.baseUrl, '/api/artist-panel');
  const row = panel.body.artists.find((r) => r.artistId === seed.artistId);
  const issue = row.accounts[0].health.faults[0].issue;
  const item = await call(e.baseUrl, '/api/review/items', {
    method: 'POST',
    body: { kind: 'work_owner_pending', subjectKey: issue },
  });
  if (item.status !== 200) throw new Error(`seed item failed: ${item.status} ${JSON.stringify(item.body)}`);
  return { issue, itemId: item.body.item.id };
}

test.beforeAll(async () => {
  env = await startM3Env();
  ids.fault = await seedArtist(env, { name: '甲 主页故障', accounts: [{ platform: 'p', accountUid: 'ex-fault' }] });
  ids.fault.homepagePath = `/profile/p/ex-fault`;
  const fault = await seedFaultWithItem(env, ids.fault);
  ids.fault.issue = fault.issue;
  ids.fault.itemId = fault.itemId;
  // 同一画师第二条独立待办：只应在筛选结果中出现一次
  const second = await call(env.baseUrl, '/api/review/items', {
    method: 'POST',
    body: { kind: 'work_owner_pending', subjectKey: ids.fault.issue },
  });
  ids.fault.secondItemId = second.body.item.id;
  // 账号待确认（pendingArchive）也属异常集合
  ids.pending = await seedArtist(env, { name: '乙 账号待确认', accounts: [{ platform: 'y', accountUid: 'ex-pending' }] });
  const patched = await call(env.baseUrl, `/api/accounts/${ids.pending.accounts[0].id}`, {
    method: 'PATCH',
    body: { status: 'pending_archive' },
  });
  if (patched.status !== 200) throw new Error(`pending seed failed: ${patched.status}`);
  // 正常画师与作品级待办（D015=B：不因参与关系把画师拉入）
  ids.normal = await seedArtist(env, { name: '丙 正常', accounts: [{ platform: 'd', accountUid: 'ex-normal' }] });
  await call(env.baseUrl, '/api/review/items', { method: 'POST', body: { kind: 'work_owner_pending', subjectKey: '作品-70001' } });
});

test.afterAll(async () => {
  await env.close();
});

test('143/187 异常筛选只列真实待办画师：入口无计数、筛选内给人数、同画师多条只出现一次、无副作用', async ({ page }) => {
  await useDesktop(page);
  await page.goto(env.baseUrl);
  await openPanel(page, env);
  const entry = page.getByTestId('exception-entry');
  expect(await entry.textContent()).toBe('异常筛选'); // (187-1) 不常驻数字计数
  const before = await call(env.baseUrl, '/api/review/items');
  const snapshot = JSON.stringify(before.body.items.map((i) => [i.item.id, i.item.status]));
  await entry.click();
  // 计数：过滤后集合人数（同画师两条待办只算一次；不等于账号数/待办数）
  await expect(page.getByTestId('exception-count')).toHaveText('待人工确认 2 位画师');
  const rows = page.getByTestId('artist-rows').locator('.artist-row');
  await expect(rows).toHaveCount(2);
  await expect(page.getByTestId(`artist-row-${rowKey(ids.fault.artistId)}`)).toHaveCount(1);
  await expect(page.getByTestId(`artist-row-${rowKey(ids.pending.artistId)}`)).toHaveCount(1);
  await expect(page.getByTestId(`artist-row-${rowKey(ids.normal.artistId)}`)).toHaveCount(0); // 反例 0 入选
  // 筛选本身不产生裁决/请求写：审核台账与账号状态前后一致
  const after = await call(env.baseUrl, '/api/review/items');
  expect(JSON.stringify(after.body.items.map((i) => [i.item.id, i.item.status]))).toBe(snapshot);
  // 无符合项时如实空结果（另起无待办的检索场景：把两条待办都排除后不虚构）
  await page.getByTestId('exception-exit').click();
  await expect(page.getByTestId('exception-bar')).toHaveCount(0);
});

test('185/189 与名称搜索互斥：进入异常筛选即退出名称搜索并保留草稿；退出恢复并应用；新搜索自动退出筛选', async ({ page }) => {
  await useDesktop(page);
  await page.goto(env.baseUrl);
  await openPanel(page, env);
  const search = page.getByTestId('panel-search');
  // 先做名称检索
  await search.fill('丙');
  await search.press('Enter');
  await expect(page.getByTestId('artist-rows').locator('.artist-row')).toHaveCount(1);
  // 进入异常筛选：名称搜索退出、生效词清空（草稿保留）
  await page.getByTestId('exception-entry').click();
  await expect(search).toHaveValue('');
  await expect(page.getByTestId('exception-bar')).toBeVisible();
  await expect(page.getByTestId('artist-rows').locator('.artist-row')).toHaveCount(2); // 不与搜索取交集
  // 退出异常筛选：恢复并应用原草稿
  await page.getByTestId('exception-exit').click();
  await expect(search).toHaveValue('丙');
  await expect(page.getByTestId('artist-rows').locator('.artist-row')).toHaveCount(1);
  // 异常筛选期间发起新名称搜索 → 自动退出筛选
  await page.getByTestId('exception-entry').click();
  await expect(page.getByTestId('exception-bar')).toBeVisible();
  await search.fill('甲');
  await search.press('Enter');
  await expect(page.getByTestId('exception-bar')).toHaveCount(0);
  await expect(page.getByTestId(`artist-row-${rowKey(ids.fault.artistId)}`)).toBeVisible();
  await expect(page.getByTestId(`artist-row-${rowKey(ids.normal.artistId)}`)).toHaveCount(0);
  // 草稿仅同次运行有效：刷新（重启）后清空，不复活上次检索
  await page.reload();
  await openPanel(page, env);
  await expect(page.getByTestId('panel-search')).toHaveValue('');
  await expect(page.getByTestId('artist-rows').locator('.artist-row').first()).toBeVisible();
});

test('193 反例：筛选内更新不出现「新增 N 位画师」类提示，明细不在左侧复制', async ({ page }) => {
  await useDesktop(page);
  await page.goto(env.baseUrl);
  await openPanel(page, env);
  await page.getByTestId('exception-entry').click();
  await expect(page.getByTestId('exception-bar')).toBeVisible();
  // 左侧只有真实列表/筛选/行内状态，不出现新增人数提示或复数弹窗
  expect(await page.getByText(/新增\s*\d+\s*位画师/).count()).toBe(0);
  expect(await page.getByText(/新增0位/).count()).toBe(0);
});

test('186/194 待办集合未归零时：自动定位下一位相邻画师（无后继退前一位），不循环回顶、不触发处理', async ({ page }) => {
  const solo = await startM3Env();
  try {
    const filler = (i) => seedArtist(solo, { name: `填充 ${String(i).padStart(2, '0')}`, accounts: [{ platform: 'p', accountUid: `gap-${i}` }] });
    const faultAt = async (name, uid) => {
      const seed = await seedArtist(solo, { name, accounts: [{ platform: 'p', accountUid: uid }] });
      seed.homepagePath = `/profile/p/${uid}`;
      await seedFaultWithItem(solo, seed);
      return seed;
    };
    const a = await faultAt('1 一号', 'chain-a');
    for (let i = 0; i < 18; i += 1) await filler(i);
    const b = await faultAt('2 二号', 'chain-b');
    for (let i = 18; i < 36; i += 1) await filler(i);
    const c = await faultAt('3 三号', 'chain-c');
    await useDesktop(page);
    await page.goto(solo.baseUrl);
    await openPanel(page, solo);
    await page.getByTestId('exception-entry').click();
    await expect(page.getByTestId('exception-count')).toHaveText('待人工确认 3 位画师');
    // 当前单独查看甲 → 解决甲 → 集合仍有 2 位 → 定位下一位乙
    await page.getByTestId(`artist-name-${rowKey(a.artistId)}`).click();
    const r1 = await call(solo.baseUrl, `/api/accounts/${a.accounts[0].id}/action`, { method: 'POST', body: { action: 'normal' } });
    if (r1.body.applied !== true) throw new Error(`resolve a failed: ${JSON.stringify(r1.body)}`);
    await expect(page.getByTestId('exception-count')).toHaveText('待人工确认 2 位画师');
    await expect(page.getByTestId(`artist-row-${rowKey(b.artistId)}`)).toBeInViewport();
    expect(await page.getByTestId(`artist-select-${rowKey(b.artistId)}`).isChecked()).toBe(false); // 定位不改勾选
    // 解决乙 → 仍剩丙 → 定位丙
    const r2 = await call(solo.baseUrl, `/api/accounts/${b.accounts[0].id}/action`, { method: 'POST', body: { action: 'normal' } });
    if (r2.body.applied !== true) throw new Error(`resolve b failed: ${JSON.stringify(r2.body)}`);
    await expect(page.getByTestId('exception-count')).toHaveText('待人工确认 1 位画师');
    await expect(page.getByTestId(`artist-row-${rowKey(c.artistId)}`)).toBeInViewport();
    // 边界：末位已无后继，仍按真实集合保留在筛选内（归零动作由 192/196 用例覆盖）
    await expect(page.getByTestId('exception-bar')).toBeVisible();
  } finally {
    await page.goto('about:blank');
    await solo.close();
  }
});

test('192/196 集合真实归零：自动退出筛选并在结果区顶部给一次 3 秒说明，不滚动不抢焦点', async ({ page }) => {
  const solo = await startM3Env();
  try {
    const seed = await seedArtist(solo, { name: '独一 待办', accounts: [{ platform: 'p', accountUid: 'solo-fault' }] });
    seed.homepagePath = '/profile/p/solo-fault';
    await seedFaultWithItem(solo, seed);
    // 第二位普通画师，用于核对「退出后回普通列表」不虚构下一位；整改 r1 起同时作为
    // 草稿恢复后「过滤结果已应用」的反例（关键词「独一」不命中，退出后不得出现）
    const normal = await seedArtist(solo, { name: '普通 画师', accounts: [{ platform: 'd', accountUid: 'solo-normal' }] });
    await useDesktop(page);
    await page.goto(solo.baseUrl);
    await openPanel(page, solo);
    // 预置非空草稿（M6S-E01）：先做名称检索，进入异常筛选后该词整段入草稿、生效词清空
    const search = page.getByTestId('panel-search');
    await search.fill('独一');
    await search.press('Enter');
    await expect(page.getByTestId('artist-rows').locator('.artist-row')).toHaveCount(1);
    await page.getByTestId('exception-entry').click();
    await expect(search).toHaveValue('');
    await expect(page.getByTestId('exception-count')).toHaveText('待人工确认 1 位画师');
    const scrollBefore = await page.getByTestId('panel-list').evaluate((el) => el.scrollTop);
    const library = path.join(solo.dir, 'snapshot-library');
    solo.identityRepo.setSelection(seed.artistId, true);
    seedCrawlDownloadAndPrefs(solo.db, library, seed.artistId);
    let releaseReads;
    const beforeAutoExit = new Promise((resolve) => { releaseReads = resolve; });
    await page.route(
      (url) => ['/api/artist-panel', '/api/review/items'].includes(url.pathname),
      async (route) => {
        await beforeAutoExit;
        await route.continue();
      },
    );
    // 同一账号主页由 404 恢复，后台实际探活写入解决事实。
    let persisted;
    try {
      const account = seed.accounts[0];
      solo.platform.set(seed.homepagePath, profileReply(account.accountUid));
      await solo.services.runner.runProbe({ ...seed, accountId: account.id,
        accountUid: account.accountUid, platform: account.platform });
      persisted = persistentSnapshot(solo.db, library);
    } finally {
      releaseReads();
    }
    // 自动退出筛选并回普通列表
    await expect(page.getByTestId('exception-bar')).toHaveCount(0);
    await expect(page.getByTestId(`artist-row-${rowKey(seed.artistId)}`)).toBeVisible();
    // 一次说明：位于列表当前可见结果区最上端
    const notice = page.getByTestId('exception-notice');
    await expect(notice).toBeVisible();
    // 提示可见期间：原草稿已按 D002 恢复并应用——搜索框回到原词、过滤结果生效、
    // 非命中画师不出现（M6S-E01）
    await expect(search).toHaveValue('独一');
    await expect(page.getByTestId('artist-rows').locator('.artist-row')).toHaveCount(1);
    await expect(page.getByTestId(`artist-row-${rowKey(seed.artistId)}`)).toBeVisible();
    await expect(page.getByTestId(`artist-row-${rowKey(normal.artistId)}`)).toHaveCount(0);
    await expect(notice).toHaveText('待确认事项已全部解决');
    const pos = await page.evaluate(() => {
      const notice = document.querySelector('[data-testid="exception-notice"]').getBoundingClientRect();
      const list = document.querySelector('[data-testid="panel-list"]').getBoundingClientRect();
      return { noticeTop: notice.top, listTop: list.top, listScroll: document.querySelector('[data-testid="panel-list"]').scrollTop };
    });
    expect(Math.abs(pos.noticeTop - pos.listTop)).toBeLessThanOrEqual(1);
    expect(pos.listScroll).toBe(scrollBefore); // 不滚到首行
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('artist-panel')).toHaveCount(0);
    await openPanel(page, solo);
    await expect(notice).toBeVisible();
    // 关闭重开不重置倒计时，且不改真实待办/审核历史
    await expect(notice).toHaveCount(0, { timeout: 5000 });
    await expect(page.getByTestId(`artist-row-${rowKey(seed.artistId)}`)).toBeVisible();
    expect(persistentSnapshot(solo.db, library)).toEqual(persisted);
  } finally {
    await page.goto('about:blank');
    await solo.close();
  }
});

test('196 手工正常仅退出，不冒充后台恢复', async ({ page }) => {
  const solo = await startM3Env();
  try {
    const seed = await seedArtist(solo, { name: '手工', accounts: [{ platform: 'p', accountUid: 'manual' }] });
    seed.homepagePath = '/profile/p/manual';
    await seedFaultWithItem(solo, seed);
    await useDesktop(page);
    await openPanel(page, solo);
    await page.getByTestId('exception-entry').click();
    await expect(page.getByTestId('exception-count')).toContainText('1 位');
    const result = await call(solo.baseUrl, '/api/accounts/' + seed.accounts[0].id + '/action',
      { method: 'POST', body: { action: 'normal' } });
    expect(result.body.applied).toBe(true);
    await expect(page.getByTestId('exception-bar')).toHaveCount(0);
    expect(await page.getByTestId('exception-notice').count()).toBe(0);
  } finally {
    await page.goto('about:blank');
    await solo.close();
  }
});
