// M5 来源管理模态与候选区 e2e：seq 126（屏幕居中独立模态、Esc 只关模态、焦点圈定、背景不可操作、
// 添加/改名/标无效/恢复/删除全走真实写端点）、513（新增回执不遮挡列表、不自动滚动；仅点击
// 「查看画师」才按稳定画师 id 定位，不可见时如实提示）、505（候选摘要与「查看依据」展开、
// 无主页写「未核实」、无候选编号如实说明、确认失败不假成功）。
//
// 505 的数据面：识别结果由 POST /api/identify 产出（B02 出网侧），本批不实现出网识别，用例按
// 端点契约注入候选响应（不新建绑定工作台、不改后端算法），只验展示与确认路径。
import { test, expect, startM3Env, seedArtist, openPanel, rowKey, useDesktop, call } from '../fixtures/m5-env.js';

let env;
let seeds = {};

test.beforeAll(async () => {
  env = await startM3Env();
  seeds.main = await seedArtist(env, { name: '甲 来源管理', accounts: [{ platform: 'p', accountUid: 'sm-1' }] });
  seeds.named = await seedArtist(env, { name: '乙 待改名', accounts: [{ platform: 'y', accountUid: 'sm-2' }] });
  seeds.refreshFail = await seedArtist(env, { name: '丙 回执失败', accounts: [{ platform: 'p', accountUid: 'sm-3' }] });
  await Promise.all(
    Array.from({ length: 24 }, (_, i) =>
      seedArtist(env, { name: `填充 ${String(i + 1).padStart(2, '0')}`, accounts: [{ platform: 'p', accountUid: `sm-fill-${i}` }] }),
    ),
  );
});

test.afterAll(async () => {
  await env.close();
});

test('126 叠加式模态：居中、侧栏保持、Esc 只关模态、焦点圈定在模态内、背景点击不生效', async ({ page }) => {
  await useDesktop(page);
  await page.goto(env.baseUrl);
  await openPanel(page, env);
  await page.getByTestId(`artist-select-${rowKey(seeds.main.artistId)}`).check();
  await expect(page.getByTestId('selected-counts')).toContainText('已选 1');
  await page.getByTestId(`manage-${rowKey(seeds.main.artistId)}`).click();
  const modal = page.getByTestId('source-manager');
  await expect(modal).toBeVisible();
  // (1) 屏幕居中，不在侧栏内替换列表；侧栏仍在（叠加，不悬挂第二浮层）
  const geo = await page.evaluate(() => {
    const d = document.querySelector('[data-testid="source-manager"] [role="dialog"], [data-testid="source-manager"] .source-modal__dialog').getBoundingClientRect();
    return { cx: d.left + d.width / 2, cy: d.top + d.height / 2, vw: window.innerWidth, vh: window.innerHeight };
  });
  expect(Math.abs(geo.cx - geo.vw / 2)).toBeLessThanOrEqual(2);
  expect(Math.abs(geo.cy - geo.vh / 2)).toBeLessThanOrEqual(2);
  await expect(page.getByTestId('artist-panel')).toBeVisible();
  await expect(page.getByTestId('panel-list')).toBeVisible();
  await expect(page.getByTestId('selected-counts')).toContainText('已选 1'); // 勾选保留
  // (2) 焦点在模态内（首个可聚焦控件），有标题与关闭按钮
  expect(await page.evaluate(() => document.querySelector('[data-testid="source-manager"]').contains(document.activeElement))).toBe(true);
  await expect(page.getByTestId('source-manager-title')).toContainText('来源管理 · 甲 来源管理');
  await expect(page.getByTestId('source-manager-close')).toBeVisible();
  // (3) 背景危险点击被遮罩拦截：点模态外空白不关侧栏、不跳页
  const hash = await page.evaluate(() => location.hash);
  await page.mouse.click(1100, 700);
  await expect(page.getByTestId('artist-panel')).toBeVisible();
  expect(await page.evaluate(() => location.hash)).toBe(hash);
  // Tab 首尾循环：末位 → 首位
  const focusables = page.locator('[data-testid="source-manager"] .source-modal__dialog button, [data-testid="source-manager"] .source-modal__dialog input, [data-testid="source-manager"] .source-modal__dialog select');
  const last = focusables.last();
  await last.focus();
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => document.querySelector('[data-testid="source-manager"]').contains(document.activeElement))).toBe(true);
  // (2) Esc 只关模态
  await page.keyboard.press('Escape');
  await expect(modal).toHaveCount(0);
  await expect(page.getByTestId('artist-panel')).toBeVisible();
  await expect(page.getByTestId('selected-counts')).toContainText('已选 1');
});

test('126(5)/513 添加来源：真实写端点入库、回执不遮挡不滚动；仅「查看画师」定位，不可见如实提示', async ({ page }) => {
  await useDesktop(page);
  await page.goto(env.baseUrl);
  await openPanel(page, env);
  const list = page.getByTestId('panel-list');
  await page.getByTestId(`manage-${rowKey(seeds.main.artistId)}`).click();
  await expect(page.getByTestId('source-manager')).toBeVisible();
  // 列表位置以「添加前」为准（打开模态时浏览器可能已把目标行滚入视口，那不属于新增回执的位移）
  await list.evaluate((el) => {
    el.scrollTop = 200;
    el.dispatchEvent(new Event('scroll'));
  });
  const before = await list.evaluate((el) => el.scrollTop);
  await page.getByTestId('source-manager-new-platform').selectOption('D');
  await page.getByTestId('source-manager-new-uid').fill('sm-new-1');
  await page.getByTestId('source-manager-new-name').fill('新增来源');
  await page.getByTestId('source-manager-add').click();
  // 写成功 → 列表重取（单一事实源），新账号出现在同一画师下
  await expect(page.getByTestId('source-manager-accounts').getByTestId('source-manager-account')).toHaveCount(2);
  await expect(page.getByTestId('source-manager-accounts')).toContainText('sm-new-1');
  await page.getByTestId('source-manager-close').click(); // 关模态看回执（回执在侧栏列表内）
  // 回执：非弹窗、非二次确认；列表位置不变（不自动滚动/置顶）
  const receipt = page.getByTestId('added-receipt');
  await expect(receipt).toContainText('已添加 新增来源');
  // 不置顶、不滚到新增行：仍在原浏览位置（浏览器滚动锚定会随回执插入做像素级补偿）
  const after = await list.evaluate((el) => el.scrollTop);
  expect(after).toBeGreaterThan(0);
  expect(Math.abs(after - before)).toBeLessThanOrEqual(60);
  // 点「查看画师」才按稳定 id 定位（滚到该行）
  await page.getByTestId('added-view').click();
  await expect(page.getByTestId(`artist-row-${rowKey(seeds.main.artistId)}`)).toBeInViewport();
  // 当前筛选使其不可见 → 不假称已定位
  await page.getByTestId('panel-search').fill('乙');
  await page.getByTestId('panel-search').press('Enter');
  await expect(page.getByTestId(`artist-row-${rowKey(seeds.main.artistId)}`)).toHaveCount(0);
  await page.getByTestId('added-view').click();
  await expect(page.getByTestId('added-miss')).toHaveText('该画师不在当前筛选结果中');
});

test('513 写成功但面板重取失败：回执不得用写前旧名冒充新主名', async ({ page }) => {
  await useDesktop(page);
  await page.goto(env.baseUrl);
  await openPanel(page, env);
  let failPanel = false;
  page.on('request', (request) => {
    if (request.method() === 'POST' && new URL(request.url()).pathname === '/api/accounts') failPanel = true;
  });
  await page.route(
    (url) => url.pathname === '/api/artist-panel',
    (route) => failPanel
      ? route.fulfill({ status: 500, json: { error: 'panel_read_failed' } })
      : route.continue(),
  );
  await page.getByTestId(`manage-${rowKey(seeds.refreshFail.artistId)}`).click();
  await page.getByTestId('source-manager-new-platform').selectOption('D');
  await page.getByTestId('source-manager-new-uid').fill('sm-refresh-fail');
  await page.getByTestId('source-manager-new-name').fill('新主名不可丢');
  await page.getByTestId('source-manager-add').click();
  await page.getByTestId('source-manager-close').click();

  const receipt = page.getByTestId('added-receipt');
  await expect(receipt).toBeVisible();
  const text = await receipt.innerText();
  expect(text).not.toContain('已添加 丙 回执失败');
  expect(text).toMatch(/新主名不可丢|刷新失败|读取失败/);
});

test('126(5) 改名/标无效/恢复/删除：全部经真实 PATCH/DELETE 生效，失败不假成功', async ({ page }) => {
  await useDesktop(page);
  await page.goto(env.baseUrl);
  await openPanel(page, env);
  await page.getByTestId(`manage-${rowKey(seeds.named.artistId)}`).click();
  const accounts = page.getByTestId('source-manager-account');
  await expect(accounts).toHaveCount(1);
  // 改名
  await accounts.getByTestId('source-manager-rename').click();
  await accounts.getByTestId('source-manager-rename-input').fill('乙 改名后');
  await accounts.getByTestId('source-manager-rename-save').click();
  await expect(accounts.getByTestId('source-manager-name')).toHaveText('乙 改名后');
  // 标无效 → 恢复
  await accounts.getByTestId('source-manager-invalidate').click();
  await expect(accounts.getByTestId('source-manager-status')).toHaveText('待归档确认');
  await accounts.getByTestId('source-manager-restore').click();
  await expect(accounts.getByTestId('source-manager-status')).toHaveText('正常');
  // 删除 → 空态
  await accounts.getByTestId('source-manager-delete').click();
  await expect(page.getByTestId('source-manager-empty')).toHaveText('该画师暂无已绑定账号');
  // 空 UID 不提交（本就无请求）
  await page.getByTestId('source-manager-add').click();
  await expect(page.getByTestId('source-manager-error')).toHaveText('请填写稳定账号 UID。');
});

test('505 候选摘要与依据展开：只显示基本信息、缺主页写未核实、弱证据空依据如实说明、无候选编号不假确认', async ({ page }) => {
  await useDesktop(page);
  const candidates = [
    {
      platform: 'p',
      accountUid: '55501',
      displayName: '候选甲',
      homepageUrl: 'https://example.invalid/profile/p/55501',
      strength: 'strong',
      evidence: [{ kind: 'homepage_link', url: 'https://example.invalid/profile/p/55501' }],
      queued: true,
      candidateId: 42,
      conflicts: ['y:55501'],
    },
    {
      platform: 'y',
      accountUid: '55502',
      displayName: '',
      homepageUrl: '',
      strength: 'weak',
      evidence: [],
    },
  ];
  await page.route(
    (url) => url.pathname === '/api/identify',
    (route) => route.fulfill({ json: { outcome: 'ok', candidates } }),
  );
  await page.goto(env.baseUrl);
  await openPanel(page, env);
  await page.getByTestId('panel-search').fill('https://example.invalid/profile/p/55501');
  await page.getByTestId('panel-search').press('Enter');
  const panel = page.getByTestId('search-candidates');
  await expect(panel).toBeVisible();
  await expect(page.getByTestId('candidates-title')).toHaveText('识别结果（2）');
  const items = page.getByTestId('candidate-item');
  await expect(items).toHaveCount(2);
  // (1) 默认摘要：名称/平台/UID/主页；缺主页如实写「未核实」，无显示名不编造
  await expect(items.nth(0).getByTestId('candidate-name')).toHaveText('候选甲');
  await expect(items.nth(0).getByTestId('candidate-platform')).toHaveText('p');
  await expect(items.nth(0).getByTestId('candidate-uid')).toHaveText('55501');
  await expect(items.nth(0).getByTestId('candidate-home')).toHaveText('https://example.invalid/profile/p/55501');
  await expect(items.nth(1).getByTestId('candidate-home')).toHaveText('主页未核实');
  await expect(items.nth(1).getByTestId('candidate-name')).toHaveText('（无显示名）');
  // 依据默认收起；展开后给出真实已有依据与冲突说明
  await expect(page.getByTestId('candidate-evidence')).toHaveCount(0);
  await items.nth(0).getByTestId('candidate-evidence-toggle').click();
  await expect(items.nth(0).getByTestId('candidate-evidence')).toContainText('强证据');
  const evidenceText = (await items.nth(0).getByTestId('candidate-evidence-item').innerText())
    .replace(/\s+/g, ' ')
    .replace(/：\s+/g, '：')
    .trim();
  expect(evidenceText).toBe('homepage_link：https://example.invalid/profile/p/55501');
  await expect(items.nth(0).getByTestId('candidate-conflict')).toContainText('只读冲突');
  // 收起不影响候选选择（按钮仍在）
  await items.nth(0).getByTestId('candidate-evidence-toggle').click();
  await expect(page.getByTestId('candidate-evidence')).toHaveCount(0);
  await expect(items.nth(0).getByTestId('candidate-confirm')).toBeVisible();
  // 弱证据且无依据 → 如实说明；无 candidateId → 不提供确认按钮
  await items.nth(1).getByTestId('candidate-evidence-toggle').click();
  await expect(items.nth(1).getByTestId('candidate-evidence')).toContainText('弱证据');
  await expect(items.nth(1).getByTestId('candidate-evidence-empty')).toHaveText('未获得可核实的匹配依据');
  // 多候选走合作作品批量导入：没有单条确认按钮，但该候选仍在批量选择面内。
  await expect(items.nth(1).getByTestId('candidate-checkbox')).toBeVisible();
  await expect(items.nth(1).getByTestId('candidate-confirm')).toHaveCount(0);
  // 确认走固定写路径；本环境无该候选 → 如实失败，不假成功、不重试
  const confirmCalls = [];
  page.on('request', (r) => {
    if (r.url().includes('/api/binding-candidates/')) confirmCalls.push(r.url());
  });
  await items.nth(0).getByTestId('candidate-confirm').click();
  await expect(page.getByTestId('candidate-error')).toHaveText(/确认(未生效|失败)/);
  expect(confirmCalls).toHaveLength(1);
  // 关闭候选区不影响列表
  await page.getByTestId('candidates-close').click();
  await expect(panel).toHaveCount(0);
  await expect(page.getByTestId('artist-rows')).toBeVisible();
});

test('505 识别不确定/不可达：如实说明未产生候选，不伪造结论', async ({ page }) => {
  await useDesktop(page);
  let outcome = 'uncertain';
  await page.route(
    (url) => url.pathname === '/api/identify',
    (route) => route.fulfill({ json: { outcome, candidates: [] } }),
  );
  await page.goto(env.baseUrl);
  await openPanel(page, env);
  await page.getByTestId('panel-search').fill('https://example.invalid/profile/y/9');
  await page.getByTestId('panel-search').press('Enter');
  await expect(page.getByTestId('candidates-outcome')).toHaveText('无法确认该地址对应哪位画师，未产生候选。');
  outcome = 'unreachable';
  await page.getByTestId('panel-search').press('Enter');
  await expect(page.getByTestId('candidates-outcome')).toHaveText('该地址当前不可访问，未产生候选。');
});

const CONFIRM_CANDIDATE = {
  platform: 'p',
  accountUid: '55501',
  displayName: '候选甲',
  homepageUrl: 'https://example.invalid/profile/p/55501',
  strength: 'strong',
  evidence: [{ kind: 'homepage_link', url: 'https://example.invalid/profile/p/55501' }],
  queued: true,
  candidateId: 42,
};

const CONFIRM_FAILURES = [
  { name: '404 候选不存在', status: 404, error: 'candidate_not_found' },
  { name: '409 候选已处理', status: 409, error: 'candidate_not_pending' },
  { name: '500 服务端错误', status: 500, error: 'database_locked' },
  { name: '网络中断', abort: true },
];

for (const scenario of CONFIRM_FAILURES) {
  test(`505 候选确认失败中文：${scenario.name}`, async ({ page }) => {
    await useDesktop(page);
    await page.route(
      (url) => url.pathname === '/api/identify',
      (route) => route.fulfill({ json: { outcome: 'ok', candidates: [CONFIRM_CANDIDATE] } }),
    );
    await page.route(
      '**/api/binding-candidates/42/confirm',
      (route) => scenario.abort
        ? route.abort('failed')
        : route.fulfill({ status: scenario.status, json: { error: scenario.error } }),
    );
    await page.goto(env.baseUrl);
    await openPanel(page, env);
    await page.getByTestId('panel-search').fill('https://example.invalid/profile/p/55501');
    await page.getByTestId('panel-search').press('Enter');
    const confirm = page.getByTestId('candidate-confirm');
    await expect(confirm).toBeVisible();
    const calls = [];
    page.on('request', (request) => {
      if (request.url().includes('/api/binding-candidates/42/confirm')) calls.push(request.url());
    });
    await confirm.click();
    const error = page.getByTestId('candidate-error');
    await expect(error).toBeVisible();
    await expect(error).toContainText(/确认/);
    const text = await error.innerText();
    expect(text).not.toMatch(/candidate_not_found|candidate_not_pending|database_locked/);
    expect(text).not.toMatch(/[a-z]+_[a-z]+/);
    expect(calls).toHaveLength(1);
    await expect(page.getByTestId('search-candidates')).toBeVisible();
    await expect(confirm).toBeEnabled();
  });
}

test('505 批量部分失败：成功项保留、失败项中文并可单项重试，不重复写', async ({ page }) => {
  await useDesktop(page);
  const candidates = [
    {
      platform: 'p',
      accountUid: 'batch-1',
      displayName: '批量甲',
      homepageUrl: 'https://example.invalid/profile/p/batch-1',
      strength: 'strong',
      evidence: [{ kind: 'homepage_link', url: 'https://example.invalid/profile/p/batch-1' }],
      queued: true,
    },
    {
      platform: 'y',
      accountUid: 'batch-2',
      displayName: '批量乙',
      homepageUrl: 'https://example.invalid/profile/y/batch-2',
      strength: 'strong',
      evidence: [{ kind: 'homepage_link', url: 'https://example.invalid/profile/y/batch-2' }],
      queued: true,
    },
  ];
  const imports = [];
  await page.route(
    (url) => url.pathname === '/api/identify',
    (route) => {
      const body = route.request().postDataJSON();
      if (!body.selection) return route.fulfill({ json: { outcome: 'ok', candidates } });
      imports.push(body.selection.uid);
      if (body.selection.uid === 'batch-1') {
        return route.fulfill({ json: { candidates: [{ account: { id: 9001, artist_id: 777 } }] } });
      }
      if (imports.filter((uid) => uid === 'batch-2').length === 1) {
        return route.fulfill({ json: { error: 'candidate_not_found' } });
      }
      return route.fulfill({ json: { candidates: [{ account: { id: 9002, artist_id: 778 } }] } });
    },
  );
  await page.goto(env.baseUrl);
  await openPanel(page, env);
  await page.getByTestId('panel-search').fill('https://example.invalid/profile/p/batch-search');
  await page.getByTestId('panel-search').press('Enter');
  const items = page.getByTestId('candidate-item');
  await expect(items).toHaveCount(2);
  await items.nth(0).getByTestId('candidate-checkbox').check();
  await items.nth(1).getByTestId('candidate-checkbox').check();
  await page.getByTestId('candidate-batch-import').click();

  await expect(items.nth(0).getByTestId('candidate-associated')).toHaveText('已导入画师 #777');
  const failure = items.nth(1).getByRole('alert');
  await expect(failure).toBeVisible();
  const failureText = await failure.innerText();
  expect(failureText).not.toMatch(/[a-z]+_[a-z]+/);
  expect(failureText).toMatch(/[\u4e00-\u9fff]/);
  await expect(items.nth(0).getByTestId('candidate-associated')).toHaveText('已导入画师 #777');

  await items.nth(1).getByTestId('candidate-retry').click();
  await expect(items.nth(1).getByTestId('candidate-associated')).toHaveText('已导入画师 #778');
  expect(imports.filter((uid) => uid === 'batch-1')).toHaveLength(1);
  expect(imports.filter((uid) => uid === 'batch-2')).toHaveLength(2);
});
