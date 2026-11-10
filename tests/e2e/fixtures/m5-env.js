// M5 画师侧栏 e2e 夹具：复用 M3 组合根同型装配（真实 API + 临时真库 + dist/web），
// 只补三件事——画师建档便捷函数、侧栏开合、以及 B04 接缝字段的注入点。
//
// 接缝注入（seamPanel）说明：读取面 query.js 本批不产出 tasks / lastSuccessAt / otherSources
// （B04 提供），组件按约定形状渲染这些字段（RowStatus props tasks、ArtistRow entry.lastSuccessAt、
// OtherSourcesPopover sources）。为验证「字段到了就正确显示」这一侧，用例在真实响应上并入这些
// 字段——画师 id、账号 id、名称、平台全部取自真实记录，不新建账号、不发明链接；
// 字段产出侧（B04）由目标批验收，本文件不冒充其产出。
import { test, expect, shot } from './proof.js';
import { startM3Env, seedAccount, call } from './m3-env.js';

export { test, expect, shot, startM3Env, seedAccount, call };

// 画师建档（身份域仓储）＋账号经真实写端点（POST /api/accounts，人工入口②）。
export async function seedArtist(env, { name, accounts = [] }) {
  const artistId = env.identityRepo.createArtist({ status: 'confirmed' });
  // 当期名称与文件夹收录同一路径（repository.setCurrentName，来源 manual）；名称是画师行的显示键。
  env.identityRepo.setCurrentName(artistId, name, 'manual');
  const created = [];
  for (const account of accounts) {
    const r = await call(env.baseUrl, '/api/accounts', {
      method: 'POST',
      body: {
        artistId,
        platform: account.platform,
        accountUid: account.accountUid,
        displayName: account.displayName ?? name,
      },
    });
    if (r.status !== 200) throw new Error(`seed account failed: ${r.status} ${JSON.stringify(r.body)}`);
    // 写入端点原样返回仓储行（SQL 列名 account_uid/display_name）：此处收敛成用例消费的稳定形状，
    // 不改变服务端返回契约（读取面 GET /api/artist-panel 才是前端契约）。
    const row = r.body.account;
    created.push({ id: row.id, platform: row.platform, accountUid: row.account_uid, displayName: row.display_name });
  }
  return { artistId, accounts: created };
}

// 侧栏开合：顶栏「画师」按钮是唯一开合入口（shell/store.js togglePanel）。
export async function openPanel(page, env) {
  if (!page.url().startsWith(env.baseUrl)) await page.goto(env.baseUrl);
  const panel = page.getByTestId('artist-panel');
  if ((await panel.count()) === 0) await page.getByTestId('panel-toggle').click();
  await expect(panel).toBeVisible();
  return panel;
}

// 行内定位符（ArtistRow 的 rowKey 规则：a + 画师 id）。
export const rowKey = (artistId) => `a${artistId}`;

// 勾选集合是持久事实（真相在库）：用例需要确定起点时经真实写端点归零，不直写 SQL。
export async function callSelection(env, artistId, selected) {
  const r = await call(env.baseUrl, `/api/artists/${artistId}/selection`, {
    method: 'POST',
    body: { selected },
  });
  if (r.status !== 200) throw new Error(`selection failed: ${r.status} ${JSON.stringify(r.body)}`);
  return r.body;
}

// 读取面接缝注入：只改真实响应里的行，不新增行、不改账号集合。
export async function seamPanel(page, extras) {
  await page.route(
    (url) => url.pathname === '/api/artist-panel',
    async (route) => {
      if (route.request().method() !== 'GET') return route.continue();
      const response = await route.fetch();
      const json = await response.json();
      for (const row of json.artists) {
        const extra = extras[row.artistId];
        if (extra) Object.assign(row, extra);
      }
      await route.fulfill({ response, json });
    },
  );
}

// 固定视口（几何断言的可复现前提）：侧栏宽 500px、列表可见高度都按此计算。
export async function useDesktop(page) {
  await page.setViewportSize({ width: 1200, height: 800 });
}
