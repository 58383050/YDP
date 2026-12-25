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

test('274 各站点页签滚动记忆独立保存：按页签键隔离、非数值归零、非法键不落账', () => {
  const ui = getPanelUi();
  for (const key of Object.keys(ui.dashboardScroll)) delete ui.dashboardScroll[key];
  setDashboardScroll('P', 300);
  setDashboardScroll('Y', 12);
  setDashboardScroll('D', Number.NaN); // 非数值＝0，不伪装保留
  assert.equal(ui.dashboardScroll.P, 300);
  assert.equal(ui.dashboardScroll.Y, 12);
  assert.equal(ui.dashboardScroll.D, 0);
  setDashboardScroll('G', { left: 240, right: 460 });
  assert.deepEqual(ui.dashboardScroll.G, { left: 240, right: 460 });
  assert.equal(ui.dashboardScroll.P, 300, '各页签位置互不串用');
  setDashboardScroll('', 9);
  setDashboardScroll(null, 9);
  setDashboardScroll(123, 9);
  assert.ok(!('' in ui.dashboardScroll));
  assert.ok(!('123' in ui.dashboardScroll));
  assert.equal(ui.dashboardScroll.S, undefined, '未保存页签不产生伪造条目');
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
