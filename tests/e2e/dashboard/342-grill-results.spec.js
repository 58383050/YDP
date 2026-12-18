import { test, expect } from '../fixtures/proof.js';

test('342/366 D011 D012 翻页后展开画师直显 P 详情、失败和未归源事件', async ({ page }) => {
  await page.route('**/api/dashboard/results*', route => {
    const current = Number(new URL(route.request().url()).searchParams.get('page') || 1);
    const groups = Array.from({ length: current === 1 ? 20 : 1 }, (_, i) => ({
      artistId: (current - 1) * 20 + i + 1, name: '画师' + i, participated: ['P'], summary: {},
      taskEvents: [{ taskId: 7, kind: 'failure', reason: '未归源事件' }],
      sources: [{ key: 'P', main: true, validDetail: 37, basicDetail: 40,
        pageInfo: { complete: 4, total: 5 },
        evidence: [{ taskId: 7, kind: 'failure', reason: '详情超时' }] }],
    }));
    return route.fulfill({ json: { batchId: 'b', page: current, pageCount: 2, pageSize: 20,
      total: 21, sourceOptions: [{ key: 'P' }], overview: { kpis: [], sources: [] }, groups } });
  });
  await page.goto('/#/dashboard');
  await page.getByTestId('dashboard-tab-results').click();
  await page.getByTestId('results-page-2').click();
  const group = page.locator('[data-artist-id="21"]');
  await group.getByTestId('artist-group-head').click();
  for (const text of ['37', '40', '4/5', '详情超时']) await expect(group.getByTestId('artist-source')).toContainText(text);
  await expect(group).toContainText('未归源事件');
});
