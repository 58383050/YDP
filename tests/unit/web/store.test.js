// B04 M3 S04 会话态单元（领域脱离 UI）：seq 274 各页滚动记忆、seq 223/231/273 端口卡
// 展开上限与逐出、seq 218 crawl-changed 订阅链的 store 半区（SSE 事件 → bump → 订阅者
// 重取回调）。服务端发布半区由 tests/unit/crawl/port-observer.test.js「221/233 portsView」
// 覆盖；两侧在 e2e 以界面行为验收（tests/e2e/dashboard/*.spec.js）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  getPanelUi,
  setDashboardScroll,
  togglePortExpanded,
  bumpCrawlRevision,
  onCrawlChanged,
} from '../../../src/web/shell/store.js';

test('274 各内页滚动记忆独立保存：键限四内页、不串用、非法键不落账', () => {
  const ui = getPanelUi();
  for (const key of ['ports', 'tasks', 'results', 'runtime']) ui.dashboardScroll[key] = 0;
  setDashboardScroll('ports', 300);
  setDashboardScroll('runtime', 12);
  setDashboardScroll('tasks', Number.NaN); // 非数值＝0，不伪装保留
  assert.equal(ui.dashboardScroll.ports, 300);
  assert.equal(ui.dashboardScroll.runtime, 12);
  assert.equal(ui.dashboardScroll.tasks, 0);
  // 277/E09：任务页左右两栏各自滚动，位置作为同一份会话记忆保存（不另建第二套状态）。
  setDashboardScroll('tasks', { left: 240, right: 460 });
  assert.deepEqual(ui.dashboardScroll.tasks, { left: 240, right: 460 });
  assert.equal(ui.dashboardScroll.ports, 300, '任务页两栏位置不串用其他页');
  setDashboardScroll('unknown', 9); // 键外不落账（274：只四内页）
  assert.ok(!('unknown' in ui.dashboardScroll));
  assert.equal(ui.dashboardScroll.results, 0, '未保存页保持 0，不串用他页位置');
});

test('273/231 端口卡展开上限两张：第三张自动收起最早展开者，收起＝移除，跨页共用同一持有者', () => {
  const ui = getPanelUi();
  ui.portExpanded.length = 0; // 测试内复位（store 单一持有者）
  togglePortExpanded(7911);
  togglePortExpanded(7912);
  assert.deepEqual([...ui.portExpanded], [7911, 7912]);
  togglePortExpanded(7913); // 223/231：上限两张，最早展开者（7911）被逐出，无提示
  assert.deepEqual([...ui.portExpanded], [7912, 7913]);
  togglePortExpanded(7913); // 再点同口＝收起（移除）
  assert.deepEqual([...ui.portExpanded], [7912]);
  togglePortExpanded(7913);
  assert.deepEqual([...ui.portExpanded], [7912, 7913], '273：收起后可再次展开（同一实现，无第二套状态）');
});

test('218 crawl-changed 订阅链：bump 通知全部订阅者并携带计数；退订函数生效；不携带业务载荷', () => {
  const seen = [];
  const off = onCrawlChanged((rev) => seen.push(rev));
  bumpCrawlRevision();
  assert.equal(seen.length, 1);
  assert.equal(typeof seen[0], 'number', '载荷只有修订计数，变更数据由消费方经只读 GET 重取');
  const before = seen[0];
  off();
  bumpCrawlRevision();
  assert.equal(seen.length, 1, '退订后不再收到通知');
  assert.equal(seen[0], before);
});
