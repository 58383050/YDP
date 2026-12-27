// 现行裁决：画师列表移除“其他来源”入口与别名按钮，来源账号继续由行内来源按钮展示。
import { test, expect, startM3Env, seedArtist, openPanel, rowKey, useDesktop, seamPanel } from '../fixtures/m5-env.js';

let env;
let seeds;

test.beforeAll(async () => {
  env = await startM3Env();
  seeds = {
    withAccounts: await seedArtist(env, { name: '有来源', accounts: [{ platform: 'p', accountUid: 'os-a' }] }),
    withoutAccounts: await seedArtist(env, { name: '无来源', accounts: [{ platform: 'p', accountUid: 'os-b' }] }),
  };
});

test.afterAll(async () => {
  await env.close();
});

test('其他来源与别名入口按现行裁决从画师列表移除', async ({ page }) => {
  await useDesktop(page);
  await seamPanel(page, {
    [seeds.withAccounts.artistId]: {
      otherSources: [{ platform: 'y', accounts: [{ id: 9001, accountUid: 'y-1', displayName: 'Y 名' }] }],
      aliases: ['旧名'],
    },
  });
  await page.goto(env.baseUrl);
  await openPanel(page, env);
  await expect(page.getByTestId(`other-sources-${rowKey(seeds.withAccounts.artistId)}`)).toHaveCount(0);
  await expect(page.getByTestId(`other-sources-${rowKey(seeds.withoutAccounts.artistId)}`)).toHaveCount(0);
  await expect(page.getByTestId('other-sources-popover')).toHaveCount(0);
  await expect(page.getByTestId(`artist-row-${rowKey(seeds.withAccounts.artistId)}`).getByTestId('account-buttons')).toBeVisible();
});

test('悬停、勾选与列表操作不会重新生成其他来源浮层', async ({ page }) => {
  await useDesktop(page);
  await page.goto(env.baseUrl);
  await openPanel(page, env);
  const row = page.getByTestId(`artist-row-${rowKey(seeds.withAccounts.artistId)}`);
  await row.hover();
  await row.getByRole('checkbox').check();
  await expect(page.getByTestId('other-sources-popover')).toHaveCount(0);
  await page.getByTestId('panel-search').fill('有来源');
  await page.getByTestId('panel-search').press('Enter');
  await expect(page.getByTestId('other-sources-popover')).toHaveCount(0);
});
