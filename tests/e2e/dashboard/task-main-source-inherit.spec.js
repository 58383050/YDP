// B04 M5 整改 r7b / R3-B02：主来源详情跨任务继承必须在真实产品生命周期（含 detail=null
// 加载空窗）成立——进度面与最近一轮面都要成立；低频来源子详情仍按 G352 清空；
// 新任务有可信异常时仍按 Y>P>D 异常优先。行为级断言直接读 aria-expanded / DOM，不用 VNode 探针。
import { test, expect } from '../fixtures/proof.js';
import { installTaskRoutes, taskDetail } from './_task-payload.js';

const BASE = 'http://127.0.0.1:15199';

// 只清掉 Y 的可信异常：让「无异常 → 沿用上一任务已展开主来源」成为切任务时的唯一判定，
// 与二审复现口径（newP.hasAnomaly=false；expected="P"）一致。带异常时的 Y>P>D 异常优先
// 仍由 task-state.js 单测唯一覆盖，并另以任务 2（未清异常）在本文件实测保留，不重造夹具语义。
function withoutAnomaly(id) {
  const d = taskDetail(id);
  return { ...d, sourceProgress: d.sourceProgress.map((s) => ({ ...s, hasAnomaly: false })) };
}

test.beforeEach(async ({ page }) => {
  await installTaskRoutes(page);
  // 后注册优先：仅覆盖任务 1/3 的详情出口，其余（列表/ui-prefs/任务2）仍走 installTaskRoutes。
  await page.route(
    (url) => /^\/api\/dashboard\/tasks\/(1|3)$/.test(url.pathname),
    (route) => {
      const id = Number(new URL(route.request().url()).pathname.split('/').pop());
      return route.fulfill({
        status: 200, contentType: 'application/json', body: JSON.stringify(withoutAnomaly(id)),
      });
    },
  );
  await page.goto(`${BASE}/#/dashboard`);
  await expect(page.getByTestId('dashboard-page')).toBeVisible();
  await page.getByTestId('dashboard-tab-tasks').click();
  await expect(page.getByTestId('task-page')).toBeVisible();
  await page.getByTestId('task-filter').selectOption('all');
});

test('338/339 R7B-B02 进度面：主来源 P 详情跨任务继承（真实 detail=null 加载空窗）', async ({ page }) => {
  await page.locator('[data-testid="task-row"][data-task-id="1"]').click();
  await expect(page.getByTestId('task-detail-id')).toHaveText('任务 #1');
  await page.getByTestId('task-group-head-progress').click();
  // 无异常载荷下首次打开为全收起，此处是用户真实手动展开主来源 P。
  await page.getByTestId('task-source-head-P').click();
  await expect(page.getByTestId('task-source-head-P')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByTestId('task-source-body-P')).toBeVisible();

  // 切到同样有 P 的任务 3：TasksPage.selectTask 先 detail=null（272/278），
  // TaskDetail 的 v-if="detail" 把来源子组件整体卸载，新详情到达后重建。
  await page.locator('[data-testid="task-row"][data-task-id="3"]').click();
  await expect(page.getByTestId('task-detail-id')).toHaveText('任务 #3');
  await expect(page.getByTestId('task-source-head-P')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByTestId('task-source-body-P')).toBeVisible();

  // 新任务有可信异常时仍按 Y>P>D 异常优先（任务 2 未清异常，走 installTaskRoutes 原载荷）。
  await page.locator('[data-testid="task-row"][data-task-id="2"]').click();
  await expect(page.getByTestId('task-detail-id')).toHaveText('任务 #2');
  await expect(page.getByTestId('task-source-head-Y')).toHaveAttribute('aria-expanded', 'true');
});

test('338/339 R7B-B02 最近一轮面：主来源 P 详情跨任务继承 + G352 低频子详情清空', async ({ page }) => {
  await page.locator('[data-testid="task-row"][data-task-id="3"]').click();
  await expect(page.getByTestId('task-detail-id')).toHaveText('任务 #3');
  await page.getByTestId('task-group-head-lastRound').click();
  const tlr = page.getByTestId('task-last-round');
  // 主来源 P 通栏详情展开。
  const pCard = tlr.locator('[data-testid="task-last-round-source"][data-source="P"]');
  await pCard.click();
  await expect(pCard).toHaveAttribute('aria-expanded', 'true');
  await expect(tlr.getByTestId('task-last-round-detail')).toBeVisible();
  // 低频来源 K 子详情同时展开（该面 G350 允许多开）。
  const osg = tlr.getByTestId('other-sources');
  await osg.getByTestId('other-sources-header').click();
  await osg.locator('[data-source="K"]').getByTestId('other-source-row').click();
  await expect(osg.locator('[data-source="K"]').getByTestId('other-source-detail')).toHaveCount(1);

  // 切到同样有 P 的任务 1（同样经历 detail=null 空窗销毁重建）。
  await page.locator('[data-testid="task-row"][data-task-id="1"]').click();
  await expect(page.getByTestId('task-detail-id')).toHaveText('任务 #1');
  await expect(pCard).toHaveAttribute('aria-expanded', 'true');
  await expect(tlr.getByTestId('task-last-round-detail')).toBeVisible();
  // G348：任务 1 无真实低频来源，整组隐藏；父组开合是会话态，切回任务 3 仍展开。
  await expect(tlr.getByTestId('other-sources')).toHaveCount(0);
  await page.locator('[data-testid="task-row"][data-task-id="3"]').click();
  await expect(page.getByTestId('task-detail-id')).toHaveText('任务 #3');
  const reopened = tlr.getByTestId('other-sources');
  await expect(reopened).toHaveAttribute('data-open', '1');
  // G352：低频来源子详情不继承，重建后为收起。
  await expect(reopened.getByTestId('other-source-detail')).toHaveCount(0);
});
